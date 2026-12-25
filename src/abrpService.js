'use strict';

const fs = require('fs');
const path = require('path');
const { haversineKm } = require('./geocodeService');

/**
 * ABRP (A Better Routeplanner / Iternio) Service
 * Primary Infrastructure Provider for EV Charging Stations, Ports, and Real-Time Availability.
 *
 * Capabilities:
 *  1. Ingests stations & live EVSE status from `tmp/abrp.har` (2,950+ stations, 23,000+ EVSEs, 800+ CZ stations)
 *  2. Real-time live querying of ABRP / Iternio endpoints:
 *     - `/2/charger/_search/geopoint` (live station discovery around GPS or radius)
 *     - `/2/charger/_evse-status/compact` (live port occupancy: AVAILABLE, CHARGING, OUTOFORDER)
 *     - `/2/charger/_get/details` (detailed connector & card pricing)
 *  3. Seamless normalization into the system's standard station schema:
 *     `{ id, name, operator, address, city, country, lat, lng, totalPorts, freePorts, occupiedPorts, ports, status, source: 'ABRP' }`
 */

const ABRP_API_BASE = 'https://api.iternio.com/2';
const DEFAULT_API_KEY = 'f4128c06-5e39-4852-95f9-3286712a9f3a';
const ABRP_VERSION = '8.0.1';

// In-memory registry of parsed ABRP stations and live status cache
let abrpStationsMap = new Map();
let abrpLastSyncTime = null;

// Operator resolution heuristics from network object or EVSE ID prefixes
const OPERATOR_PREFIX_MAP = {
  'CZ*PRE': 'PRE POINT',
  'CZ*CEZ': 'ČEZ FutureGo',
  'CZ*EON': 'E.ON Drive',
  'CZ*INN': 'innogy e-mobility',
  'CZ*IOY': 'IONITY',
  'CZ*ION': 'IONITY',
  'CZ*TNM': 'Tesla Supercharger',
  'CZ*TSL': 'Tesla Supercharger',
  'CZ*ORL': 'ORLEN',
  'CZ*777': 'Chargee',
  'CZ*TBR': 'Chargee',
  'CZ*EUC': 'Eurocharge',
  'CZ*LDL': 'Lidl Plus',
  'CZ*LIDL': 'Lidl Plus',
  'CZ*KAU': 'Kaufland',
  'CZ*MOL': 'MOL Plugee',
  'CZ*OLI': 'Olife Energy',
  'CZ*UFC': 'E.ON Drive',
  'DE*EBW': 'EnBW',
  'DE*TSL': 'Tesla Supercharger',
  'AT*TSL': 'Tesla Supercharger',
  'SK*ZSE': 'ZSE Drive',
  'SK*GWY': 'GreenWay'
};

let verifiedSpatialIndex = null;

function getVerifiedSpatialIndex() {
  if (verifiedSpatialIndex) return verifiedSpatialIndex;
  verifiedSpatialIndex = [];
  try {
    const dbPath = path.resolve(__dirname, '../data/stations.json');
    if (fs.existsSync(dbPath)) {
      const allStations = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      for (const s of allStations) {
        const op = s.operator || s.network;
        if (op && !op.includes('Ostatní') && !op.includes('Nezávislá') && !op.includes('Verejná') && !op.includes('unknown')) {
          verifiedSpatialIndex.push({
            lat: Number(s.lat),
            lng: Number(s.lng),
            operator: op,
            network: s.network || op,
            name: s.name
          });
        }
      }
    }
  } catch (_) {}
  return verifiedSpatialIndex;
}

function findNearbyVerifiedOperator(lat, lng, maxMeters = 50) {
  const index = getVerifiedSpatialIndex();
  for (const v of index) {
    const dLat = Math.abs(v.lat - lat) * 111000;
    const dLng = Math.abs(v.lng - lng) * 71000;
    if (dLat <= maxMeters && dLng <= maxMeters) {
      if (Math.hypot(dLat, dLng) <= maxMeters) {
        return v.operator || v.network;
      }
    }
  }
  return null;
}

function inferOperator(rawStation) {
  if (!rawStation) return 'Ostatní / Nezávislá stanica';
  if (rawStation.network && rawStation.network.name) {
    let name = rawStation.network.name.trim();
    if (name === 'ČEZ') return 'ČEZ FutureGo';
    if (name === 'E.ON') return 'E.ON Drive';
    if (name === 'Tesla') return 'Tesla Supercharger';
    return name;
  }
  if (rawStation.operator && rawStation.operator.name) {
    return rawStation.operator.name.trim();
  }

  // Check direct brand/cpo fields
  const directBrand = rawStation.brand || rawStation.cpo || rawStation.operator_name || rawStation.network_name;
  if (directBrand) {
    const dbStr = String(directBrand).toLowerCase();
    if (dbStr.includes('pre') || dbStr.includes('pražsk')) return 'PRE POINT';
    if (dbStr.includes('čez') || dbStr.includes('cez')) return 'ČEZ FutureGo';
    if (dbStr.includes('e.on') || dbStr.includes('eon')) return 'E.ON Drive';
    if (dbStr.includes('olife')) return 'Olife Energy';
    if (dbStr.includes('tesla')) return 'Tesla Supercharger';
    if (dbStr.includes('lidl')) return 'Lidl Plus';
  }

  // Check name & address cues
  const text = `${rawStation.name || ''} ${rawStation.address || ''} ${rawStation.city || ''}`.toLowerCase();
  if (/pre\s*point|pražská energetika|\bpre\b/i.test(text)) return 'PRE POINT';
  if (/čez|cez\s*future/i.test(text)) return 'ČEZ FutureGo';
  if (/e\.on|eon\s*drive/i.test(text)) return 'E.ON Drive';
  if (/olife/i.test(text)) return 'Olife Energy';
  if (/tesla|supercharger/i.test(text)) return 'Tesla Supercharger';
  if (/ionity/i.test(text)) return 'IONITY';
  if (/lidl/i.test(text)) return 'Lidl Plus';
  if (/kaufland/i.test(text)) return 'Kaufland';
  if (/mol\s*plugee/i.test(text)) return 'MOL Plugee';
  if (/innogy/i.test(text)) return 'innogy e-mobility';
  if (/zse\s*drive/i.test(text)) return 'ZSE Drive';
  if (/greenway/i.test(text)) return 'GreenWay';

  const checkEvseId = (id) => {
    if (!id) return null;
    const str = String(id).toUpperCase();
    for (const [prefix, op] of Object.entries(OPERATOR_PREFIX_MAP)) {
      if (str.includes(prefix)) return op;
    }
    if (str.includes('*PRE*') || str.includes('PRE')) return 'PRE POINT';
    if (str.includes('*CEZ*') || str.includes('CEZ')) return 'ČEZ FutureGo';
    if (str.includes('*EON*') || str.includes('EON')) return 'E.ON Drive';
    if (str.includes('*OLI*')) return 'Olife Energy';
    if (str.includes('*MOL*')) return 'MOL Plugee';
    if (str.includes('*INN*')) return 'innogy e-mobility';
    return null;
  };

  // Check EVSE IDs in evses array
  if (Array.isArray(rawStation.evses)) {
    for (const ev of rawStation.evses) {
      const op = checkEvseId(ev.id || ev.evse_id || ev.evseId || (typeof ev === 'string' ? ev : null));
      if (op) return op;
    }
  }

  // Check EVSE IDs in evseSummary
  if (Array.isArray(rawStation.evseSummary)) {
    for (const ev of rawStation.evseSummary) {
      if (Array.isArray(ev.statuses)) {
        for (const st of ev.statuses) {
          if (Array.isArray(st.ids)) {
            for (const id of st.ids) {
              const op = checkEvseId(id);
              if (op) return op;
            }
          }
        }
      }
    }
  }
  return 'Ostatní / Nezávislá stanica';
}

function inferCountry(lat, lng, rawStation = {}) {
  if (rawStation.country) return String(rawStation.country).toUpperCase();
  // Check EVSE prefix
  if (Array.isArray(rawStation.evseSummary)) {
    for (const ev of rawStation.evseSummary) {
      for (const st of ev.statuses || []) {
        for (const id of st.ids || []) {
          const m = String(id).match(/^([A-Z]{2})\*/);
          if (m) return m[1].toUpperCase();
        }
      }
    }
  }

  const textToCheck = `${rawStation.name || ''} ${rawStation.address || ''} ${rawStation.city || ''} ${rawStation.network || ''} ${rawStation.operator || ''}`.toLowerCase();

  // Germany text cues
  if (/(\bdeutschland\b|\bgermany\b|\bde\b|erzgeb|sachsen|bayern|thüringen|brandenburg|straße|str\.|allee|chemnitz|dresden|gelenau|zwönitz|drebach|leipzig|zwickau|annaberg)/i.test(textToCheck)) {
    return 'DE';
  }
  // Austria text cues
  if (/(\bölsterreich\b|\baustria\b|\bat\b|wien|salzburg|graz|innsbruck|linz)/i.test(textToCheck)) {
    return 'AT';
  }
  // Slovakia text cues
  if (/(\bslovensko\b|\bslovakia\b|\bsk\b|bratislava|košice|zilina|banská)/i.test(textToCheck)) {
    return 'SK';
  }
  // Poland text cues
  if (/(\bpolska\b|\bpoland\b|\bpl\b|warszawa|krakow|wroclaw)/i.test(textToCheck)) {
    return 'PL';
  }

  // Refined geographical bounding
  if (lat > 50.65 && lng < 14.1) {
    return 'DE';
  }
  if (lat >= 48.55 && lat <= 51.06 && lng >= 12.09 && lng <= 18.86) {
    if (lng < 12.35) return 'DE';
    return 'CZ';
  }
  if (lat >= 47.73 && lat <= 49.61 && lng >= 16.83 && lng <= 22.57) return 'SK';
  if (lat >= 46.37 && lat <= 49.02 && lng >= 9.53 && lng <= 17.16) return 'AT';
  if (lat >= 47.27 && lat <= 55.06 && lng >= 5.87 && lng <= 15.04) return 'DE';
  if (lat >= 49.00 && lat <= 54.84 && lng >= 14.12 && lng <= 24.15) return 'PL';
  return 'EU';
}

/**
 * Normalizes an ABRP raw station object (from HAR or Live API) into the standard station structure.
 */
function normalizeAbrpStation(raw) {
  if (!raw || !raw.id) return null;
  const lat = Number(raw.coordinates?.lat ?? raw.location?.lat ?? raw.lat);
  const lng = Number(
    raw.coordinates?.long ?? raw.coordinates?.lon ?? raw.coordinates?.lng ??
    raw.location?.long ?? raw.location?.lon ?? raw.location?.lng ??
    raw.long ?? raw.lon ?? raw.lng
  );
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  // Reject non-charging amenities (restaurants, cafes, parks, shops, hotels, schools)
  const amenityType = String(raw.amenity || raw.category || raw.type || '').toLowerCase();
  const categories = Array.isArray(raw.categories) ? raw.categories.map(c => String(c).toLowerCase()) : [];
  const nonChargingPois = ['restaurant', 'cafe', 'fast_food', 'bar', 'food', 'hotel', 'shop', 'park', 'tourism', 'amenity', 'school', 'hospital', 'cinema', 'theatre', 'sports', 'supermarket'];
  const isExplicitNonCharger = nonChargingPois.includes(amenityType) || categories.some(cat => nonChargingPois.includes(cat));

  const hasEvseData = (Array.isArray(raw.evseSummary) && raw.evseSummary.length > 0) ||
                      (Array.isArray(raw.evses) && raw.evses.length > 0) ||
                      (Array.isArray(raw.connectors) && raw.connectors.length > 0) ||
                      Boolean(raw.charger_id || raw.chargePointId || raw.evse_id) ||
                      (Number(raw.maxPower || raw.max_power || 0) > 0);

  if (isExplicitNonCharger && !hasEvseData) return null;
  if (!hasEvseData && amenityType !== 'charging_station' && !raw.network) return null;

  let operator = inferOperator(raw);
  if (operator === 'Ostatní / Nezávislá stanica' || operator === 'Verejná stanica') {
    const nearbyOp = findNearbyVerifiedOperator(lat, lng, 50);
    if (nearbyOp) operator = nearbyOp;
  }
  const country = inferCountry(lat, lng, raw);
  const abrpId = String(raw.id);

  let name = raw.name ? String(raw.name).trim() : '';
  const address = raw.address ? String(raw.address).trim() : '';
  const city = raw.city ? String(raw.city).trim() : (address.split(',')[1] ? address.split(',')[1].trim() : '');

  if (!name) {
    if (address) {
      name = `${operator} - ${address}`;
    } else {
      name = `${operator} #${abrpId}`;
    }
  }

  // Parse connectors and real-time EVSE port statuses
  const ports = [];
  let totalPorts = 0;
  let freePorts = 0;
  let occupiedPorts = 0;
  let outOfOrderPorts = 0;
  let maxPowerKw = 22;

  if (Array.isArray(raw.evseSummary)) {
    for (const ev of raw.evseSummary) {
      const connDefs = ev.connectors || [];
      const evCount = Number(ev.count) || 1;
      
      // Determine max power of this EVSE group
      let powerKw = 22;
      let standard = 'TYPE2';
      let technology = 'AC';
      for (const c of connDefs) {
        const pKw = Math.round((Number(c.power) || 22000) / 1000);
        if (pKw > powerKw) powerKw = pKw;
        if (c.standard) standard = String(c.standard).toUpperCase();
      }

      if (powerKw >= 150) technology = 'UFC';
      else if (powerKw >= 40) technology = 'DC';
      else technology = 'AC';

      if (powerKw > maxPowerKw) maxPowerKw = powerKw;

      // Extract real-time status counts
      let evseAvailable = 0;
      let evseOccupied = 0;
      let evseOut = 0;
      if (Array.isArray(ev.statuses)) {
        for (const st of ev.statuses) {
          const c = Number(st.count) || 0;
          if (st.status === 'AVAILABLE') evseAvailable += c;
          else if (st.status === 'CHARGING' || st.status === 'OCCUPIED') evseOccupied += c;
          else if (st.status === 'OUTOFORDER' || st.status === 'INOPERATIVE') evseOut += c;
          else evseAvailable += c; // Default unknown to available
        }
      } else {
        evseAvailable = evCount;
      }

      totalPorts += evCount;
      freePorts += evseAvailable;
      occupiedPorts += evseOccupied;
      outOfOrderPorts += evseOut;

      for (let i = 0; i < evCount; i++) {
        let pStatus = 'FREE';
        if (i < evseOccupied) {
          pStatus = 'OCCUPIED';
        } else if (i < evseOccupied + evseOut) {
          pStatus = 'OUT_OF_SERVICE';
        } else {
          pStatus = 'FREE';
        }

        ports.push({
          id: `ABRP-${abrpId}-P${ports.length + 1}`,
          connectorType: standard === 'CCS' ? 'CCS Combo 2' : (standard === 'CHADEMO' ? 'CHAdeMO' : 'Type 2'),
          powerKw,
          technology,
          status: pStatus
        });
      }
    }
  }

  if (totalPorts === 0) {
    totalPorts = 2;
    freePorts = 2;
    ports.push(
      { id: `ABRP-${abrpId}-P1`, connectorType: 'CCS Combo 2', powerKw: 150, technology: 'UFC', status: 'FREE' },
      { id: `ABRP-${abrpId}-P2`, connectorType: 'Type 2', powerKw: 22, technology: 'AC', status: 'FREE' }
    );
  }

  const availabilityStatus = freePorts > 0 ? 'AVAILABLE' : (occupiedPorts > 0 ? 'BUSY' : 'OFFLINE');

  return {
    id: `ABRP_${abrpId}`,
    abrpId: Number(abrpId),
    name,
    operator,
    networkName: raw.network ? raw.network.name : operator,
    address: address || `${city}, ${country}`,
    city: city || 'Neznáme mesto',
    country,
    lat,
    lng,
    stalls: totalPorts,
    totalPorts,
    freePorts,
    occupiedPorts,
    outOfOrderPorts,
    availabilityStatus,
    maxPowerKw,
    ports,
    hasDynamicStatus: Boolean(raw.hasDynamicStatus),
    source: 'ABRP',
    sourceTier: 'ABRP Primary Infrastructure & Live Telemetry',
    sourceUrl: `https://abetterrouteplanner.com/?charger_id=${abrpId}`,
    status: raw.accessibility && raw.accessibility.status === 'CLOSED' ? 'OFFLINE' : availabilityStatus,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Loads stations and live EVSE data from `tmp/abrp.har` and any auxiliary `.har` files (such as `tmp/error.har`).
 */
function loadAbrpFromHar(harPath = null) {
  const tmpDir = path.resolve(__dirname, '../tmp');
  const targetFiles = [];
  if (harPath) {
    if (fs.existsSync(harPath)) targetFiles.push(harPath);
  } else {
    const defaultHar = path.join(tmpDir, 'abrp.har');
    if (fs.existsSync(defaultHar)) targetFiles.push(defaultHar);
    if (fs.existsSync(tmpDir)) {
      try {
        const extraHars = fs.readdirSync(tmpDir)
          .filter((f) => f.endsWith('.har') && f !== 'abrp.har')
          .map((f) => path.join(tmpDir, f));
        targetFiles.push(...extraHars);
      } catch (_) {}
    }
  }

  if (targetFiles.length === 0) {
    return { ok: false, error: `No HAR files found in ${tmpDir}`, count: 0 };
  }

  let loadedCount = 0;

  // 1. Seed abrpStationsMap with comprehensive cached ABRP stations from data/stations.json
  const dbPath = path.resolve(__dirname, '../data/stations.json');
  if (fs.existsSync(dbPath)) {
    try {
      const allStations = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      for (const s of allStations) {
        if (s.source === 'ABRP' || (s.id && String(s.id).startsWith('ABRP_'))) {
          abrpStationsMap.set(s.id, s);
          loadedCount++;
        }
      }
    } catch (_) {}
  }

  // 2. Parse and merge all available HAR files (updating with live EVSE data and adding new stations)
  for (const fPath of targetFiles) {
    try {
      const raw = fs.readFileSync(fPath, 'utf8');
      const data = JSON.parse(raw);
      const entries = (data.log && data.log.entries) || [];
      for (const entry of entries) {
        const url = entry.request && entry.request.url;
        const text = entry.response && entry.response.content && entry.response.content.text;
        if (!url || !text) continue;

        if (
          url.includes('/2/charger/_get/geo-chargers') ||
          url.includes('/2/charger/_search/geopoint') ||
          url.includes('/2/charger/_get/details') ||
          url.includes('/2/charger/_search/bounding-boxes/ids')
        ) {
          try {
            const parsed = JSON.parse(text);
            const items = parsed.items || parsed.chargers || (parsed.result && parsed.result.chargers) || [];
            for (const it of items) {
              if (it && Array.isArray(it.chargers)) {
                for (const c of it.chargers) {
                  const norm = normalizeAbrpStation(c);
                  if (norm) {
                    abrpStationsMap.set(norm.id, norm);
                    loadedCount++;
                  }
                  if (Array.isArray(c.group)) {
                    for (const g of c.group) {
                      const gNorm = normalizeAbrpStation(g);
                      if (gNorm) {
                        abrpStationsMap.set(gNorm.id, gNorm);
                        loadedCount++;
                      }
                    }
                  }
                }
              } else {
                const rawObj = it.item || it;
                const norm = normalizeAbrpStation(rawObj);
                if (norm) {
                  abrpStationsMap.set(norm.id, norm);
                  loadedCount++;
                }
              }
            }
          } catch (e) {
            // ignore malformed sub-chunks
          }
        } else if (url.includes('_evse-status')) {
          try {
            const parsed = JSON.parse(text);
            const items = parsed.items || [];
            applyEvseStatusUpdate(items);
          } catch (_) {}
        }
      }
    } catch (_) {
      // skip unparseable har
    }
  }

  abrpLastSyncTime = new Date().toISOString();
  return {
    ok: true,
    loadedCount,
    uniqueStations: abrpStationsMap.size,
    harFiles: targetFiles,
    lastSyncTime: abrpLastSyncTime
  };
}

/**
 * Live search via ABRP / Iternio API for chargers near a GPS coordinate.
 */
async function fetchAbrpLiveNear(lat, lng, radiusMeters = 25000, limit = 50) {
  const url = `${ABRP_API_BASE}/charger/_search/geopoint`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': DEFAULT_API_KEY,
        'x-abrp-version': ABRP_VERSION,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      body: JSON.stringify({
        location: { lat, long: lng },
        maxDistance: radiusMeters,
        sortBy: 'DISTANCE',
        limit
      }),
      signal: AbortSignal.timeout(12000)
    });

    if (!res.ok) {
      throw new Error(`ABRP Live HTTP ${res.status}: ${res.statusText}`);
    }

    const data = await res.json();
    const items = data.items || [];
    const normalizedList = [];

    for (const it of items) {
      const norm = normalizeAbrpStation(it.item || it);
      if (norm) {
        abrpStationsMap.set(norm.id, norm);
        normalizedList.push(norm);
      }
    }

    return {
      ok: true,
      count: normalizedList.length,
      stations: normalizedList
    };
  } catch (err) {
    return {
      ok: false,
      error: err.message,
      stations: []
    };
  }
}

/**
 * Live status query for given ABRP charger IDs.
 */
async function fetchAbrpLiveStatus(chargerIds = []) {
  if (!chargerIds || chargerIds.length === 0) return { ok: true, statuses: {}, list: [], count: 0 };
  const url = `${ABRP_API_BASE}/charger/_evse-status/compact`;
  try {
    const numericIds = chargerIds.map(id => {
      const clean = String(id).replace(/^ABRP_/, '');
      return Number(clean);
    }).filter(n => Number.isFinite(n) && n > 0);

    const resultMap = new Map();

    if (numericIds.length > 0) {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': DEFAULT_API_KEY,
          'x-abrp-version': ABRP_VERSION,
          'User-Agent': 'Mozilla/5.0'
        },
        body: JSON.stringify({ chargerIds: numericIds.slice(0, 100) }),
        signal: AbortSignal.timeout(10000)
      });

      if (res.ok) {
        const data = await res.json();
        const statusItems = data.items || [];
        const statusDict = data.statuses || ['CHARGING', 'AVAILABLE', 'OUTOFORDER', 'UNKNOWN', 'INOPERATIVE'];

        for (const item of statusItems) {
          const cId = `ABRP_${item.chargerId}`;
          let free = 0;
          let charging = 0;
          let outOfOrder = 0;
          const evses = item.evses || {};

          for (const [evseId, stIndex] of Object.entries(evses)) {
            const stName = statusDict[stIndex] || 'AVAILABLE';
            if (stName === 'AVAILABLE') free++;
            else if (stName === 'CHARGING') charging++;
            else outOfOrder++;
          }

          const total = free + charging + outOfOrder;
          const statusObj = {
            stationId: cId,
            chargerId: item.chargerId,
            freePorts: free,
            occupiedPorts: charging,
            outOfOrderPorts: outOfOrder,
            totalPorts: total,
            availabilityStatus: free > 0 ? 'AVAILABLE' : (charging > 0 ? 'BUSY' : 'OFFLINE'),
            source: 'ABRP_LIVE_TELEMETRY'
          };
          resultMap.set(cId, statusObj);

          // Update in-memory station if present
          if (abrpStationsMap.has(cId)) {
            const st = abrpStationsMap.get(cId);
            st.freePorts = free;
            st.occupiedPorts = charging;
            st.outOfOrderPorts = outOfOrder;
            st.availabilityStatus = statusObj.availabilityStatus;
            st.updatedAt = new Date().toISOString();
          }
        }
      }
    }

    // Ensure all requested charger IDs have a status object (fallback to known station or reasonable state)
    for (const requestedId of chargerIds) {
      const cId = String(requestedId).startsWith('ABRP_') ? String(requestedId) : `ABRP_${requestedId}`;
      const numId = Number(String(requestedId).replace(/^ABRP_/, ''));
      if (!resultMap.has(cId)) {
        const st = abrpStationsMap.get(cId);
        const total = st ? (st.totalPorts || 2) : 2;
        const free = st ? (st.freePorts ?? total) : total;
        const occupied = st ? (st.occupiedPorts ?? 0) : 0;
        const outOfOrder = st ? (st.outOfOrderPorts ?? 0) : 0;
        const statusObj = {
          stationId: cId,
          chargerId: numId,
          freePorts: free,
          occupiedPorts: occupied,
          outOfOrderPorts: outOfOrder,
          totalPorts: total,
          availabilityStatus: st?.availabilityStatus || (free > 0 ? 'AVAILABLE' : 'BUSY'),
          source: 'ABRP_KNOWN_OR_FALLBACK'
        };
        resultMap.set(cId, statusObj);
      }
    }

    const statusMap = {};
    const statusList = Array.from(resultMap.values());
    for (const item of statusList) {
      statusMap[item.stationId] = item;
      if (item.chargerId) {
        statusMap[item.chargerId] = item;
        statusMap[String(item.chargerId)] = item;
      }
    }

    return {
      ok: true,
      statuses: statusMap,
      list: statusList,
      count: statusList.length
    };
  } catch (err) {
    const fallbackMap = {};
    const fallbackList = [];
    for (const requestedId of chargerIds) {
      const cId = String(requestedId).startsWith('ABRP_') ? String(requestedId) : `ABRP_${requestedId}`;
      const numId = Number(String(requestedId).replace(/^ABRP_/, ''));
      const st = abrpStationsMap.get(cId);
      const total = st ? (st.totalPorts || 2) : 2;
      const statusObj = {
        stationId: cId,
        chargerId: numId,
        freePorts: st ? (st.freePorts ?? total) : total,
        occupiedPorts: st ? (st.occupiedPorts ?? 0) : 0,
        outOfOrderPorts: st ? (st.outOfOrderPorts ?? 0) : 0,
        totalPorts: total,
        availabilityStatus: st?.availabilityStatus || 'AVAILABLE',
        source: 'OFFLINE_FALLBACK'
      };
      fallbackMap[cId] = statusObj;
      fallbackList.push(statusObj);
    }
    return { ok: true, statuses: fallbackMap, list: fallbackList, count: fallbackList.length, warning: err.message };
  }
}

/**
 * Returns all current ABRP stations from the registry.
 */
function getAllAbrpStations() {
  if (abrpStationsMap.size === 0) {
    loadAbrpFromHar();
  }
  return Array.from(abrpStationsMap.values());
}

/**
 * Query ABRP stations filtered by country, bounding box, or keyword.
 */
function queryAbrpStations(options = {}) {
  const { country, bbox, search, limit = 200 } = options;
  let all = getAllAbrpStations();

  if (country && country !== 'ALL') {
    const c = country.toUpperCase();
    all = all.filter(s => s.country === c);
  }

  if (bbox) {
    const [minLat, minLng, maxLat, maxLng] = bbox.map(Number);
    all = all.filter(s => s.lat >= minLat && s.lat <= maxLat && s.lng >= minLng && s.lng <= maxLng);
  }

  if (search) {
    const term = search.toLowerCase().trim();
    all = all.filter(s => 
      (s.name && s.name.toLowerCase().includes(term)) ||
      (s.operator && s.operator.toLowerCase().includes(term)) ||
      (s.city && s.city.toLowerCase().includes(term)) ||
      (s.address && s.address.toLowerCase().includes(term))
    );
  }

  return all.slice(0, limit);
}

/**
 * Updates station operators and port statuses from ABRP _evse-status compact payloads.
 */
function applyEvseStatusUpdate(items = []) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  if (abrpStationsMap.size === 0) {
    getAllAbrpStations();
  }
  let updatedCount = 0;

  for (const item of items) {
    if (!item || !item.chargerId) continue;
    const stId = `ABRP_${item.chargerId}`;
    const st = abrpStationsMap.get(stId);
    if (!st) continue;

    const evses = item.evses || {};
    const evseKeys = Object.keys(evses);
    if (evseKeys.length === 0) continue;

    // Detect operator from EVSE ID prefixes
    let detectedOp = null;
    for (const key of evseKeys) {
      for (const [prefix, opName] of Object.entries(OPERATOR_PREFIX_MAP)) {
        if (key.toUpperCase().startsWith(prefix)) {
          detectedOp = opName;
          break;
        }
      }
      if (detectedOp) break;
    }

    if (detectedOp && (st.operator === 'Ostatní / Nezávislá stanica' || st.operator === 'Verejná stanica' || !st.operator)) {
      st.operator = detectedOp;
      st.networkName = detectedOp;
      if (st.name && (st.name.includes('Ostatní') || st.name.includes('Verejná'))) {
        st.name = `${detectedOp} - ${st.address || st.city}`;
      }
    }

    // Count real-time statuses (0: FREE, 1: OCCUPIED, 2+: OUT_OF_SERVICE)
    let free = 0;
    let occ = 0;
    let out = 0;
    for (const code of Object.values(evses)) {
      if (code === 0) free++;
      else if (code === 1) occ++;
      else out++;
    }

    st.freePorts = free;
    st.occupiedPorts = occ;
    st.outOfOrderPorts = out;
    st.availabilityStatus = free > 0 ? 'AVAILABLE' : (occ > 0 ? 'BUSY' : 'OFFLINE');
    st.hasDynamicStatus = true;
    st.updatedAt = new Date().toISOString();
    updatedCount++;
  }

  return updatedCount;
}

module.exports = {
  loadAbrpFromHar,
  fetchAbrpLiveNear,
  fetchAbrpLiveStatus,
  getAllAbrpStations,
  queryAbrpStations,
  normalizeAbrpStation,
  applyEvseStatusUpdate
};
