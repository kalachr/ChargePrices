'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Module 2: Open Charge Map Dual Adapter (`ocm-export` Keyless Open Data + Live `API v3`)
 * - Uses official Open Charge Map `referencedata.json` (`src/ocmReferenceMap.json`) for exact
 *   CountryID (`64 = CZ`, `204 = SK`, `19 = AT`, `87 = DE`, `177 = PL`, etc.), OperatorID,
 *   ConnectionTypeID (`33 = CCS2`, `25/1036 = Type 2`, `2 = CHAdeMO`), and StatusTypeID mapping.
 * - Keyless Bulk Sync: Streams verified country POIs from `openchargemap/ocm-export` CDN (`raw.githubusercontent.com`).
 * - Live Spatial API: Calls `https://api.openchargemap.io/v3/poi` when optional `OCM_API_KEY` is set.
 */

const OCM_REF_FILE = path.join(__dirname, 'ocmReferenceMap.json');
let ocmRef = {
  countriesById: { 64: { iso: 'CZ', title: 'Czech Republic' }, 204: { iso: 'SK', title: 'Slovakia' } },
  operatorsById: {},
  connectionTypesById: {},
  statusTypesById: {}
};

try {
  if (fs.existsSync(OCM_REF_FILE)) {
    ocmRef = JSON.parse(fs.readFileSync(OCM_REF_FILE, 'utf8'));
  }
} catch (_) {}

function mapOcmConnectorType(connTypeId, connTitle = '') {
  const t = String(connTitle || ocmRef.connectionTypesById?.[connTypeId] || '').toUpperCase();
  if (connTypeId === 33 || connTypeId === 32 || t.includes('CCS')) return 'CCS2';
  if (connTypeId === 2 || t.includes('CHADEMO')) return 'CHAdeMO';
  if (connTypeId === 27 || connTypeId === 30 || t.includes('TESLA') || t.includes('NACS')) return 'CCS2 / Tesla';
  return 'Type 2';
}

function mapOcmStatusToPortStatus(statusTypeId = 50) {
  // 50 = Operational, 75 = Partly Operational, 30 = Temporarily Unavailable, 100 = Not Operational, 150 = Planned, 200 = Removed
  if (statusTypeId === 100 || statusTypeId === 150 || statusTypeId === 200) return 'OUT_OF_SERVICE';
  if (statusTypeId === 30) return 'OCCUPIED';
  return 'FREE';
}

function normalizeOcmPoiToStation(poi, fallbackIso = '', normalizeNetworkFn = (x) => x || 'Roaming Partner') {
  if (!poi || !poi.AddressInfo || poi.StatusTypeID === 200) return null;
  const addr = poi.AddressInfo;
  const lat = Number(addr.Latitude);
  const lng = Number(addr.Longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;

  const countryEntry = ocmRef.countriesById?.[addr.CountryID];
  const country = String(
    addr.Country?.ISOCode || countryEntry?.iso || fallbackIso || 'EU'
  ).toUpperCase();

  const opTitle = poi.OperatorInfo?.Title || ocmRef.operatorsById?.[poi.OperatorID] || '';
  const rawTitle = String(addr.Title || '').trim();
  const street = [addr.AddressLine1, addr.AddressLine2].filter(Boolean).join(', ').trim();
  const city = String(addr.Town || addr.StateOrProvince || '').trim();
  const psc = String(addr.Postcode || '').trim();
  const address = [street, [psc, city].filter(Boolean).join(' ')].filter(Boolean).join(', ') || city;
  const network = normalizeNetworkFn(opTitle, `${rawTitle} ${street}`);

  const conns = Array.isArray(poi.Connections) ? poi.Connections : [];
  const ports = [];
  const techSet = new Set();
  let maxPowerKw = 22;
  let portNumber = 1;

  for (const c of conns) {
    const connectorType = mapOcmConnectorType(c.ConnectionTypeID, c.ConnectionType?.Title);
    let kw = Number(c.PowerKW);
    if (!Number.isFinite(kw) || kw <= 0) {
      if (c.Amps && c.Voltage) {
        kw = Math.round((Number(c.Amps) * Number(c.Voltage) * (c.CurrentTypeID === 20 ? 1.732 : 1)) / 1000);
      } else {
        kw = connectorType.includes('CCS') || connectorType === 'CHAdeMO' ? 50 : 22;
      }
    }
    if (kw > maxPowerKw) maxPowerKw = kw;
    const qty = Math.max(1, Math.min(Number(c.Quantity) || 1, 12));
    const technology = kw >= 150 ? 'UFC' : (kw >= 40 || connectorType !== 'Type 2' ? 'DC' : 'AC');
    techSet.add(technology);

    const status = mapOcmStatusToPortStatus(c.StatusTypeID || poi.StatusTypeID || 50);
    for (let i = 0; i < qty && ports.length < 16; i++) {
      ports.push({
        portId: `ocm-${poi.ID}-P${portNumber}`,
        portNumber: portNumber++,
        connectorType,
        technology,
        powerKw: Math.round(kw * 10) / 10,
        status,
        currentSoc: null,
        estRemainingMin: null
      });
    }
  }

  if (ports.length === 0) {
    const fallbackStalls = Math.max(2, Math.min(Number(poi.NumberOfPoints) || 2, 8));
    const fallbackStatus = mapOcmStatusToPortStatus(poi.StatusTypeID || 50);
    techSet.add('AC');
    for (let i = 0; i < fallbackStalls; i++) {
      ports.push({
        portId: `ocm-${poi.ID}-P${i + 1}`,
        portNumber: i + 1,
        connectorType: 'Type 2',
        technology: 'AC',
        powerKw: 22,
        status: fallbackStatus,
        currentSoc: null,
        estRemainingMin: null
      });
    }
  }

  const totalPorts = ports.length;
  const freePorts = ports.filter((p) => p.status === 'FREE').length;
  const occupiedPorts = ports.filter((p) => p.status === 'OCCUPIED').length;
  const outOfServicePorts = ports.filter((p) => p.status === 'OUT_OF_SERVICE').length;

  return {
    id: `ocm-${poi.ID}`,
    ocmId: poi.ID,
    name: rawTitle || `${network} ${city}`.trim(),
    network,
    country,
    city,
    address,
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    maxPowerKw: Math.round(maxPowerKw),
    technologies: Array.from(techSet),
    stalls: totalPorts,
    totalPorts,
    freePorts,
    occupiedPorts,
    outOfServicePorts,
    availabilityStatus: freePorts > 0 ? 'AVAILABLE' : (occupiedPorts > 0 ? 'BUSY' : 'OFFLINE'),
    ports,
    ocmStatusTypeId: poi.StatusTypeID || 50,
    usageCost: poi.UsageCost || null,
    statusSource: 'OCM_OPERATIONAL',
    statusUpdatedAt: poi.DateLastStatusUpdate || new Date().toISOString(),
    isVerifiedReal: true,
    source: 'Open Charge Map'
  };
}

/**
 * Live spatial / country query against `https://api.openchargemap.io/v3/poi` (requires `apiKey`)
 */
async function fetchOcmLiveApi({
  lat = null,
  lng = null,
  radiusKm = 50,
  countryCode = '',
  limit = 400,
  apiKey = '',
  normalizeNetworkFn
} = {}) {
  if (!apiKey) {
    return [];
  }
  const params = new URLSearchParams({
    output: 'json',
    maxresults: String(Math.min(Math.max(Number(limit) || 250, 1), 1000)),
    compact: 'true',
    verbose: 'false',
    key: apiKey
  });
  if (countryCode) {
    params.set('countrycode', String(countryCode).toUpperCase());
  }
  if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
    params.set('latitude', String(lat));
    params.set('longitude', String(lng));
    params.set('distance', String(radiusKm));
    params.set('distanceunit', 'KM');
  }

  const res = await fetch(`https://api.openchargemap.io/v3/poi/?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'X-API-Key': apiKey,
      'User-Agent': 'EV-Charging-Price-Optimizer/3.0'
    },
    signal: AbortSignal.timeout(12000)
  });
  if (!res.ok) {
    throw new Error(`OpenChargeMap API v3 HTTP ${res.status}`);
  }
  const items = await res.json();
  if (!Array.isArray(items)) return [];
  return items
    .map((poi) => normalizeOcmPoiToStation(poi, countryCode, normalizeNetworkFn))
    .filter(Boolean);
}

async function mapConcurrent(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = idx++;
      try {
        results[cur] = await fn(items[cur], cur);
      } catch (_) {
        results[cur] = null;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, () => worker()));
  return results.filter(Boolean);
}

/**
 * Keyless Country Bulk Sync from official `openchargemap/ocm-export` GitHub CDN (`raw.githubusercontent.com`)
 * Uses only 2 metadata calls + parallel raw CDN downloads (no OCM API key required).
 */
async function syncOcmCountryFromExport({
  countryCode = 'CZ',
  maxPois = 650,
  normalizeNetworkFn
} = {}) {
  const iso = String(countryCode || 'CZ').trim().toUpperCase();
  const rootRes = await fetch('https://api.github.com/repos/openchargemap/ocm-export/contents', {
    headers: { Accept: 'application/json', 'User-Agent': 'EV-Charging-Price-Optimizer/3.0' },
    signal: AbortSignal.timeout(10000)
  });
  if (!rootRes.ok) throw new Error(`OCM GitHub Export root HTTP ${rootRes.status}`);
  const rootItems = await rootRes.json();
  const dataDir = Array.isArray(rootItems) ? rootItems.find((x) => x.name === 'data') : null;
  if (!dataDir?.sha) throw new Error('OCM GitHub Export data tree not found');

  const dataTreeRes = await fetch(`https://api.github.com/repos/openchargemap/ocm-export/git/trees/${dataDir.sha}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'EV-Charging-Price-Optimizer/3.0' },
    signal: AbortSignal.timeout(10000)
  });
  if (!dataTreeRes.ok) throw new Error(`OCM GitHub Export data tree HTTP ${dataTreeRes.status}`);
  const dataTree = await dataTreeRes.json();
  const ccEntry = (dataTree.tree || []).find((t) => t.path === iso);
  if (!ccEntry?.url) return [];

  const ccTreeRes = await fetch(ccEntry.url, {
    headers: { Accept: 'application/json', 'User-Agent': 'EV-Charging-Price-Optimizer/3.0' },
    signal: AbortSignal.timeout(12000)
  });
  if (!ccTreeRes.ok) throw new Error(`OCM GitHub Export ${iso} tree HTTP ${ccTreeRes.status}`);
  const ccTree = await ccTreeRes.json();

  const blobs = (ccTree.tree || [])
    .filter((b) => b.path && b.path.endsWith('.json'))
    .sort((a, b) => {
      const na = Number((a.path.match(/\d+/) || [0])[0]);
      const nb = Number((b.path.match(/\d+/) || [0])[0]);
      return nb - na;
    })
    .slice(0, Math.min(Math.max(Number(maxPois) || 400, 10), 1500));

  const pois = await mapConcurrent(blobs, 35, async (blob) => {
    const rawUrl = `https://raw.githubusercontent.com/openchargemap/ocm-export/main/data/${iso}/${blob.path}`;
    const r = await fetch(rawUrl, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    return r.json();
  });

  return pois
    .map((poi) => normalizeOcmPoiToStation(poi, iso, normalizeNetworkFn))
    .filter(Boolean);
}

module.exports = {
  ocmRef,
  mapOcmConnectorType,
  mapOcmStatusToPortStatus,
  normalizeOcmPoiToStation,
  fetchOcmLiveApi,
  syncOcmCountryFromExport
};
