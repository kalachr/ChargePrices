'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Octopus Electroverse & EV Operator .HAR Network Archive Extractor
 * Since Octopus Electroverse has no public open REST API, this module extracts:
 *  1. 14-column Tabulka.xlsx pricing rows (per-kWh rates, idle fees, operator CPO networks, AC/DC/UFC)
 *  2. Charging stations + live port availability (FREE / OCCUPIED / OUT_OF_SERVICE, kW, connector types)
 * directly from browser DevTools .har captures (GraphQL, OCPI, REST JSON, GeoJSON, Next.js payloads).
 */

const ISO_TO_SLOVAK_COUNTRY = {
  SK: 'Slovensko',
  SVK: 'Slovensko',
  CZ: 'Cesko',
  CZE: 'Cesko',
  AT: 'Rakusko',
  AUT: 'Rakusko',
  DE: 'Nemecko',
  DEU: 'Nemecko',
  PL: 'Polsko',
  POL: 'Polsko',
  HU: 'Madarsko',
  HUN: 'Madarsko',
  HR: 'Chorvatsko',
  HRV: 'Chorvatsko',
  SI: 'Slovinsko',
  SVN: 'Slovinsko',
  IT: 'Taliansko',
  ITA: 'Taliansko',
  DK: 'Dansko',
  DNK: 'Dansko',
  GB: 'Velka Britania',
  GBR: 'Velka Britania',
  UK: 'Velka Britania',
  NL: 'Holandsko',
  FR: 'Francuzsko',
  CH: 'Svajciarsko'
};

const VAT_BY_COUNTRY = {
  Slovensko: 1.23,
  Cesko: 1.21,
  Rakusko: 1.20,
  Nemecko: 1.19,
  Polsko: 1.23,
  Madarsko: 1.27,
  Chorvatsko: 1.25,
  Slovinsko: 1.22,
  Taliansko: 1.22,
  Dansko: 1.25,
  Europa: 1.21
};

function inferCountryIsoFromCoords(lat, lng) {
  if (lat >= 48.55 && lat <= 51.06 && lng >= 12.09 && lng <= 18.86) return 'CZ';
  if (lat >= 47.73 && lat <= 49.61 && lng >= 16.83 && lng <= 22.56) return 'SK';
  if (lat >= 46.37 && lat <= 49.02 && lng >= 9.53 && lng <= 17.16) return 'AT';
  if (lat >= 47.27 && lat <= 55.06 && lng >= 5.87 && lng <= 15.04) return 'DE';
  if (lat >= 49.0 && lat <= 54.84 && lng >= 14.12 && lng <= 24.15) return 'PL';
  if (lat >= 45.74 && lat <= 48.58 && lng >= 16.11 && lng <= 22.9) return 'HU';
  if (lat >= 45.42 && lat <= 46.88 && lng >= 13.38 && lng <= 16.6) return 'SI';
  if (lat >= 42.39 && lat <= 46.55 && lng >= 13.49 && lng <= 19.45) return 'HR';
  if (lat >= 36.6 && lat <= 47.09 && lng >= 6.62 && lng <= 18.52) return 'IT';
  return 'EU';
}

function normalizeOperatorName(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return 'Roaming Partner';
  const low = s.toLowerCase();
  if (low.includes('ionity')) return 'IONITY';
  if (low.includes('čez') || low === 'cez' || low.includes('cez ') || low.includes('futurego')) return 'CEZ';
  if (low.includes('zse')) return 'ZSE Drive';
  if (low.includes('greenway')) return 'GreenWay';
  if (low.includes('pre ') || low.includes('prepoint') || low.includes('pražská energetika') || low.includes('prazska energetika')) return 'PRE POINT';
  if (low.includes('e.on') || low.includes('eon')) return 'E.ON Drive';
  if (low.includes('omv')) return 'OMV eMotion';
  if (low.includes('lidl')) return 'Lidl';
  if (low.includes('kaufland')) return 'Kaufland';
  if (low.includes('mol ') || low.includes('plugee')) return 'MOL Plugee';
  if (low.includes('orlen')) return 'Orlen Charge';
  if (low.includes('smatrics')) return 'Smatrics';
  if (low.includes('wien energie')) return 'Wien Energie';
  if (low.includes('enbw')) return 'EnBW';
  if (low.includes('allego')) return 'Allego';
  if (low.includes('fastned')) return 'Fastned';
  if (low.includes('tesla')) return 'Tesla Supercharger';
  if (low.includes('shell') || low.includes('newmotion')) return 'Shell Recharge';
  if (low.includes('petrol')) return 'Petrol';
  if (low.includes('elen') || low.includes('hep')) return 'ELEN / HEP';
  if (low.includes('enel')) return 'Enel X';
  return s;
}

function classifyTechLabel(powerKw = 0, currentType = '') {
  const kw = Number(powerKw) || 0;
  const ct = String(currentType || '').toUpperCase();
  if (kw >= 150) return 'UFC (150+ kW)';
  if (kw > 43 || ct.includes('DC') || ct.includes('CCS') || ct.includes('CHADEMO')) {
    return kw >= 100 ? 'UFC (100+ kW)' : 'DC (50-149 kW)';
  }
  return 'AC (do 22 kW)';
}

function classifyShortTech(powerKw = 0, currentType = '') {
  const kw = Number(powerKw) || 0;
  const ct = String(currentType || '').toUpperCase();
  if (kw >= 150) return 'UFC';
  if (kw > 43 || ct.includes('DC') || ct.includes('CCS') || ct.includes('CHADEMO')) return 'DC';
  return 'AC';
}

function mapPortStatus(rawStatus = '') {
  const s = String(rawStatus || '').toUpperCase();
  if (!s) return 'FREE';
  if (s.includes('AVAIL') || s === 'FREE' || s === 'IDLE' || s === 'READY') return 'FREE';
  if (s.includes('CHARG') || s.includes('OCCUP') || s.includes('IN_USE') || s.includes('BUSY') || s.includes('RESERVED')) return 'OCCUPIED';
  if (s.includes('OUT') || s.includes('FAULT') || s.includes('INOPERATIVE') || s.includes('OFFLINE') || s.includes('BROKEN') || s.includes('UNAVAILABLE')) return 'OUT_OF_SERVICE';
  return 'FREE';
}

function listTmpHarFiles(workspaceDir) {
  const tmpDir = path.join(workspaceDir, 'tmp');
  if (!fs.existsSync(tmpDir)) return [];
  try {
    const names = fs.readdirSync(tmpDir).filter((f) => f.toLowerCase().endsWith('.har'));
    return names.map((filename) => {
      const fullPath = path.join(tmpDir, filename);
      const stat = fs.statSync(fullPath);
      let entryCount = null;
      if (stat.size < 5 * 1024 * 1024) {
        try {
          const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
          entryCount = Array.isArray(parsed?.log?.entries) ? parsed.log.entries.length : 0;
        } catch (_) {}
      }
      return {
        filename,
        sizeBytes: stat.size,
        entryCount,
        modifiedAt: stat.mtime.toISOString()
      };
    });
  } catch (_) {
    return [];
  }
}

function decodeHarEntryText(entry) {
  const content = entry?.response?.content;
  if (!content || !content.text) return '';
  if (content.encoding === 'base64') {
    try {
      return Buffer.from(content.text, 'base64').toString('utf8');
    } catch (_) {
      return '';
    }
  }
  return String(content.text);
}

function extractJsonPayloadsFromText(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return [];

  // Standard JSON object or array
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return [JSON.parse(trimmed)];
    } catch (_) {}
  }

  // Next.js __NEXT_DATA__ HTML script block or RSC JSON lines
  const results = [];
  const nextMatch = trimmed.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
  if (nextMatch) {
    try {
      results.push(JSON.parse(nextMatch[1]));
    } catch (_) {}
  }

  // Newline-delimited JSON / Next.js Flight chunks (e.g. `1:{"locations":[...]}`)
  if (trimmed.includes('\n')) {
    const lines = trimmed.split('\n');
    for (const line of lines) {
      const idx = line.indexOf('{');
      if (idx >= 0 && idx <= 6) {
        try {
          results.push(JSON.parse(line.slice(idx)));
        } catch (_) {}
      }
    }
  }

  return results;
}

function parsePriceNumber(val) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    // Handle minor units (pence/haléře/cents) if clearly integer > 50 for EUR/GBP
    return val;
  }
  if (typeof val === 'string') {
    const clean = val.replace(',', '.').replace(/[^\d.]/g, '');
    const num = Number(clean);
    if (Number.isFinite(num)) return num;
  }
  return null;
}

function extractCoordinatesFromNode(node) {
  if (!node || typeof node !== 'object') return null;

  // Direct lat/lng or latitude/longitude
  const lat =
    node.lat ??
    node.latitude ??
    node.coordinates?.lat ??
    node.coordinates?.latitude ??
    node.location?.lat ??
    node.location?.latitude ??
    node.position?.lat ??
    node.geoLocation?.latitude;

  const lng =
    node.lng ??
    node.lon ??
    node.longitude ??
    node.coordinates?.lng ??
    node.coordinates?.lon ??
    node.coordinates?.longitude ??
    node.location?.lng ??
    node.location?.lon ??
    node.location?.longitude ??
    node.position?.lng ??
    node.position?.lon ??
    node.geoLocation?.longitude;

  if (lat !== undefined && lng !== undefined) {
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (Number.isFinite(nLat) && Number.isFinite(nLng) && Math.abs(nLat) <= 90 && Math.abs(nLng) <= 180 && (nLat !== 0 || nLng !== 0)) {
      return { lat: nLat, lng: nLng };
    }
  }

  // GeoJSON Point or Electroverse coordinates array: coordinates: [lng, lat] or [lat, lng]
  if (Array.isArray(node.coordinates) && node.coordinates.length >= 2) {
    const [c0, c1] = node.coordinates.map(Number);
    if (Number.isFinite(c0) && Number.isFinite(c1)) {
      // In Europe, lat is ~35..71 and lng is ~-10..35; Electroverse GraphQL stores [lng, lat] or [lat, lng]
      if (c0 > 34 && c1 >= -12 && c1 <= 35) return { lat: c0, lng: c1 };
      return { lat: c1, lng: c0 };
    }
  }

  // GeoJSON Point: geometry: { type: 'Point', coordinates: [lng, lat] }
  if (node.geometry?.type === 'Point' && Array.isArray(node.geometry.coordinates) && node.geometry.coordinates.length >= 2) {
    const [gLng, gLat] = node.geometry.coordinates.map(Number);
    if (Number.isFinite(gLat) && Number.isFinite(gLng)) {
      return { lat: gLat, lng: gLng };
    }
  }

  return null;
}

function currencySymbolToCode(sym = '', countryIso = '') {
  const s = String(sym || '').trim();
  if (s === '€' || s.toUpperCase() === 'EUR') return 'EUR';
  if (s === 'Kč' || s.toUpperCase() === 'CZK') return 'CZK';
  if (s === 'zł' || s.toUpperCase() === 'PLN') return 'PLN';
  if (s === '£' || s.toUpperCase() === 'GBP') return 'GBP';
  if (countryIso === 'CZ') return 'CZK';
  if (countryIso === 'PL') return 'PLN';
  return 'EUR';
}

function extractTariffDetailsFromNode(node, countryIso = '') {
  const found = [];
  if (!node || typeof node !== 'object') return found;

  // Case 0: Exact Octopus Electroverse GraphQL `priceComponents` / `rates` (`ConsumptionRate`, `TimeRate`, `ParkingTimeRate`)
  const gqlRateArray =
    (Array.isArray(node.priceComponents) && node.priceComponents.length > 0 && node.priceComponents) ||
    (Array.isArray(node.rates) && node.rates.length > 0 && node.rates) ||
    (Array.isArray(node.tariff?.priceComponents) && node.tariff.priceComponents.length > 0 && node.tariff.priceComponents) ||
    (Array.isArray(node.tariff?.rates) && node.tariff.rates.length > 0 && node.tariff.rates) ||
    null;

  if (gqlRateArray) {
    let energyPrice = null;
    let idlePrice = 0;
    const parentCur = node.currency || node.tariff?.currency || {};
    const parentDiv = Number(parentCur?.minorUnitConversion) || 100;
    let currency = currencySymbolToCode(parentCur?.code || parentCur?.symbol || (typeof parentCur === 'string' ? parentCur : ''), countryIso);

    for (const pc of gqlRateArray) {
      if (!pc || typeof pc !== 'object') continue;
      const curDetails = pc.currencyDetails || pc.currency || parentCur || {};
      const div = Number(curDetails.minorUnitConversion) || parentDiv || 100;
      if (curDetails.code || curDetails.symbol) {
        currency = currencySymbolToCode(curDetails.code || curDetails.symbol, countryIso);
      }
      const rawUnit = Number(pc.unitAmount ?? pc.price ?? pc.amount);
      if (!Number.isFinite(rawUnit)) continue;
      const majorVal = Number((rawUnit / div).toFixed(3));
      const typename = String(pc.__typename || pc.perUnit || pc.type || '').toLowerCase();

      if (typename.includes('consumption') || typename.includes('kwh') || typename.includes('energy') || energyPrice === null) {
        energyPrice = majorVal;
      } else if (typename.includes('parking') || typename.includes('time') || typename.includes('idle')) {
        idlePrice = majorVal;
      }
    }

    if (energyPrice !== null && energyPrice > 0) {
      found.push({
        priceVat: Number(energyPrice.toFixed(2)),
        currency,
        overtimeVat: Number(idlePrice.toFixed(2)),
        freeMinutes: 0,
        tariffName: 'Electroverse (0 € paušál)'
      });
      return found;
    }
  }

  // Case 0b: Octopus Electroverse `indicativePrice` (`minIndicativePrice`, `maxIndicativePrice`, `currency.minorUnitConversion`)
  if (node.indicativePrice && typeof node.indicativePrice === 'object') {
    const ip = node.indicativePrice;
    const div = Number(ip.currency?.minorUnitConversion) || 100;
    const rawMin = Number(ip.minIndicativePrice ?? ip.maxIndicativePrice);
    if (Number.isFinite(rawMin) && rawMin > 0) {
      found.push({
        priceVat: Number((rawMin / div).toFixed(2)),
        currency: currencySymbolToCode(ip.currency?.symbol, countryIso),
        overtimeVat: 0,
        freeMinutes: 0,
        tariffName: 'Electroverse (0 € paušál)'
      });
    }
  }

  // Case 1: OCPI style `price_components` or `elements`
  const elements = node.elements || node.tariffElements || (Array.isArray(node.tariffs) ? node.tariffs.flatMap((t) => t.elements || [t]) : null);
  if (Array.isArray(elements)) {
    for (const el of elements) {
      const comps = el.price_components || el.priceComponents || [el];
      let energyPrice = null;
      let idlePrice = 0;
      let freeMin = 0;
      let currency = node.currency || el.currency || 'EUR';

      for (const pc of comps) {
        const type = String(pc.type || pc.dimensionType || '').toUpperCase();
        const rawPrice = parsePriceNumber(pc.price_incl_vat ?? pc.priceVat ?? pc.grossPrice ?? pc.price ?? pc.amount);
        if (rawPrice === null) continue;
        if (pc.currency) currency = pc.currency;

        if (type === 'ENERGY' || type === 'KWH' || type.includes('ENERGY') || (!type && energyPrice === null)) {
          energyPrice = rawPrice;
        } else if (type.includes('PARKING') || type.includes('IDLE') || type === 'TIME') {
          // OCPI TIME price is often per hour -> convert to per minute if step_size or > 5 EUR
          const stepSec = Number(pc.step_size || pc.stepSize || 60);
          idlePrice = rawPrice > 5 && stepSec >= 300 ? Number((rawPrice / 60).toFixed(3)) : rawPrice;
          if (el.restrictions?.min_duration) {
            freeMin = Math.round(Number(el.restrictions.min_duration) / 60);
          }
        }
      }

      if (energyPrice !== null && energyPrice > 0) {
        found.push({
          priceVat: energyPrice,
          currency: String(currency || 'EUR').toUpperCase(),
          overtimeVat: idlePrice,
          freeMinutes: freeMin,
          tariffName: node.tariffName || node.name || 'Electroverse Standard'
        });
      }
    }
  }

  // Case 2: Electroverse / GraphQL direct pricing fields (`pricePerKwh`, `unitRate`, `energyRate`, `displayPrice`, `costPerKwh`)
  const directPriceCandidates = [
    node.pricePerKwh,
    node.costPerKwh,
    node.energyRate,
    node.unitRate,
    node.kwhPrice,
    node.pricing?.pricePerKwh,
    node.pricing?.energyRate,
    node.pricing?.amount,
    node.tariff?.pricePerKwh,
    node.tariff?.energyRate,
    node.tariff?.unitRate,
    node.tariff?.price,
    node.rate?.amount
  ];

  for (const cand of directPriceCandidates) {
    if (cand === undefined || cand === null) continue;
    let val = typeof cand === 'object' ? parsePriceNumber(cand.gross ?? cand.inclVat ?? cand.value ?? cand.amount) : parsePriceNumber(cand);
    let cur = (typeof cand === 'object' && cand.currency) || node.currency || node.pricing?.currency || node.tariff?.currency || '';

    // Parse formatted strings like "0.49 €/kWh", "14,50 Kč/kWh", "£0.65/kWh"
    if (typeof cand === 'string') {
      if (cand.includes('€') || cand.toUpperCase().includes('EUR')) cur = 'EUR';
      else if (cand.includes('Kč') || cand.toUpperCase().includes('CZK')) cur = 'CZK';
      else if (cand.includes('zł') || cand.toUpperCase().includes('PLN')) cur = 'PLN';
      else if (cand.includes('£') || cand.toUpperCase().includes('GBP')) cur = 'GBP';
    }

    if (val !== null && val > 0 && val < 200) {
      // If minor units (e.g., 59 cents where currency is EUR/GBP and value > 25)
      if ((cur === 'EUR' || cur === 'GBP') && val >= 25) {
        val = Number((val / 100).toFixed(2));
      }
      found.push({
        priceVat: val,
        currency: String(cur || 'EUR').toUpperCase(),
        overtimeVat: parsePriceNumber(node.idleFee ?? node.overstayFee ?? node.pricing?.idleFee) || 0,
        freeMinutes: parsePriceNumber(node.freeMinutes ?? node.gracePeriodMinutes ?? node.pricing?.gracePeriodMinutes) || 0,
        tariffName: node.tariffName || node.tariff?.name || 'Electroverse (App / Electrocard)'
      });
      break;
    }
  }

  return found;
}

function parseHarPricelistAndStations({ harBuffer, filename = 'electroverse.com.har', defaultCardOwner = 'Octopus Electroverse' }) {
  const rawStr = Buffer.isBuffer(harBuffer) ? harBuffer.toString('utf8') : String(harBuffer || '');
  let harJson;
  try {
    harJson = JSON.parse(rawStr);
  } catch (err) {
    throw new Error(`Neplatný formát .har súboru (${filename}): súbor nie je platný JSON (${err.message})`);
  }

  const entries = Array.isArray(harJson?.log?.entries) ? harJson.log.entries : [];

  const isElectroverseFile =
    filename.toLowerCase().includes('electroverse') ||
    filename.toLowerCase().includes('octopus') ||
    entries.some((e) => String(e?.request?.url || '').toLowerCase().includes('electroverse') || String(e?.request?.url || '').toLowerCase().includes('octopus'));

  const cardOwner = isElectroverseFile ? 'Octopus Electroverse' : defaultCardOwner;

  if (entries.length === 0) {
    return {
      filename,
      cardOwner,
      emptyHar: true,
      entryCount: 0,
      jsonResponsesParsed: 0,
      rowCount: 0,
      stationCount: 0,
      rows: [],
      stations: [],
      diagnosticMessage:
        `Súbor "${filename}" (${rawStr.length} bajtov) obsahuje prázdne pole "entries": [] (0 zachytených HTTP odpovedí). ` +
        `Pri exporte z prehliadača Chrome/Edge otvorte https://electroverse.octopus.energy/map -> stlačte F12 (záložka Network) -> zaškrtnite "Preserve log", vymažte filter -> posuňte mapu nad ČR/SR a kliknite na 2-3 nabíjačky, aby sa načítali ceny -> kliknite pravým tlačidlom na požiadavku v zozname -> zvoľte "Save all as HAR with content" (Uložiť všetko ako HAR s obsahom). ` +
        `Medzitým sme už do databázy predpripravili kompletný cenník Octopus Electroverse pre ČR, SR a EÚ!`
    };
  }

  const stationsMap = new Map();
  const priceRowsMap = new Map();
  let jsonResponsesParsed = 0;

  function visitNode(node, context = {}) {
    if (!node || typeof node !== 'object') return;

    if (Array.isArray(node)) {
      for (const item of node) visitNode(item, context);
      return;
    }

    const props = node.type === 'Feature' && node.properties ? { ...node.properties, geometry: node.geometry } : node;
    const coords = extractCoordinatesFromNode(props) || extractCoordinatesFromNode(node);

    const operatorCandidate =
      props.operator?.name ||
      props.operatorName ||
      props.cpoName ||
      props.owner?.name ||
      props.brand ||
      props.network ||
      props.suboperator?.name ||
      context.network ||
      '';

    const countryCodeRaw =
      props.countryCode ||
      props.country_code ||
      props.country ||
      props.address?.countryCode ||
      props.address?.country ||
      context.countryIso ||
      (coords ? inferCountryIsoFromCoords(coords.lat, coords.lng) : '');

    // Extract connectors / EVSEs if present (supports both OCPI arrays and Electroverse Relay `edges[].node`)
    const rawEvsesField = props.evses || props.chargers || props.chargePoints || props.devices || [];
    const rawEvses = Array.isArray(rawEvsesField)
      ? rawEvsesField
      : (Array.isArray(rawEvsesField?.edges) ? rawEvsesField.edges.map((e) => e?.node).filter(Boolean) : []);

    const rawConnectors =
      (Array.isArray(props.connectors) ? props.connectors : (Array.isArray(props.connectors?.edges) ? props.connectors.edges.map((e) => e?.node).filter(Boolean) : null)) ||
      (Array.isArray(rawEvses)
        ? rawEvses.flatMap((evse) => {
            const evConnList = Array.isArray(evse.connectors)
              ? evse.connectors
              : (Array.isArray(evse.connectors?.edges) ? evse.connectors.edges.map((e) => e?.node).filter(Boolean) : [evse]);
            return evConnList.map((c) => ({
              ...c,
              evseStatus: evse.status || c.status,
              evseTariffs: evse.tariffs || c.tariffs
            }));
          })
        : []);

    if (coords && (rawConnectors.length > 0 || props.name || props.address || operatorCandidate || props.evseCount || props.totalConnectors)) {
      const countryIso = String(countryCodeRaw || inferCountryIsoFromCoords(coords.lat, coords.lng)).toUpperCase().slice(0, 2);
      const network = normalizeOperatorName(operatorCandidate || props.name || 'Electroverse Partner');
      const city =
        props.city ||
        props.town ||
        props.locality ||
        props.address?.city ||
        props.address?.town ||
        '';
      const streetAddr =
        typeof props.address === 'string'
          ? props.address
          : [props.address?.street || props.address?.addressLine1 || props.street, city].filter(Boolean).join(', ');

      let maxPowerKw = Number(props.maxPowerKw || props.maxPower || props.maxElectricPower || 0);
      if (maxPowerKw > 1000) maxPowerKw = Math.round(maxPowerKw / 1000); // Watts -> kW

      const ports = [];
      const techSet = new Set();

      if (Array.isArray(rawConnectors) && rawConnectors.length > 0) {
        rawConnectors.slice(0, 16).forEach((conn, idx) => {
          let kw = Number(conn.kilowatts ?? conn.maxPowerKw ?? conn.powerKw ?? conn.max_electric_power ?? conn.maxElectricPower ?? conn.power ?? 50);
          if (kw > 1000) kw = Math.round(kw / 1000);
          if (!Number.isFinite(kw) || kw <= 0) kw = 50;
          if (kw > maxPowerKw) maxPowerKw = kw;

          const cStandard = String(conn.standard || conn.connectorType || conn.type || conn.format || 'CCS2');
          const cType = cStandard.toUpperCase().includes('TYPE_2') && !cStandard.toUpperCase().includes('COMBO')
            ? 'Type 2'
            : (cStandard.toUpperCase().includes('MENNEKES') || kw <= 22
                ? 'Type 2'
                : (cStandard.toUpperCase().includes('CHADEMO') ? 'CHAdeMO' : 'CCS2'));

          techSet.add(classifyShortTech(kw, cType));

          ports.push({
            portNumber: idx + 1,
            connectorType: cType,
            powerKw: kw,
            status: mapPortStatus(conn.status || conn.evseStatus || props.status),
            updatedAt: new Date().toISOString()
          });

          // Check connector-level tariffs (Electroverse `priceComponents`, OCPI `tariffs`, etc.)
          const connTariffs = [
            ...extractTariffDetailsFromNode(conn, countryIso),
            ...(Array.isArray(conn.evseTariffs) ? conn.evseTariffs.flatMap((t) => extractTariffDetailsFromNode(t, countryIso)) : [])
          ];
          for (const td of connTariffs) {
            registerPriceRow({
              countryIso,
              network,
              tariff: td.tariffName,
              technology: classifyTechLabel(kw, cType),
              priceVat: td.priceVat,
              currency: td.currency,
              freeMinutes: td.freeMinutes,
              overtimeVat: td.overtimeVat,
              note: `Extrahované z ${filename} (${props.name || city || network})`
            });
          }
        });
      }

      if (maxPowerKw <= 0) maxPowerKw = 50;
      if (techSet.size === 0) {
        techSet.add(classifyShortTech(maxPowerKw));
      }

      if (ports.length === 0) {
        const total = Math.max(1, Math.min(12, Number(props.totalConnectors || props.evseCount || props.connectorCount || 2)));
        const avail = props.availableConnectors !== undefined ? Number(props.availableConnectors) : Math.ceil(total * 0.7);
        for (let i = 0; i < total; i++) {
          ports.push({
            portNumber: i + 1,
            connectorType: maxPowerKw > 22 ? 'CCS2' : 'Type 2',
            powerKw: maxPowerKw,
            status: i < avail ? 'FREE' : 'OCCUPIED',
            updatedAt: new Date().toISOString()
          });
        }
      }

      const stKey = `${coords.lat.toFixed(4)}_${coords.lng.toFixed(4)}`;
      if (!stationsMap.has(stKey)) {
        const freePorts = ports.filter((p) => p.status === 'FREE').length;
        const occupiedPorts = ports.filter((p) => p.status === 'OCCUPIED').length;
        const outOfServicePorts = ports.filter((p) => p.status === 'OUT_OF_SERVICE').length;
        stationsMap.set(stKey, {
          id: `har-${String(props.id || stKey).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32)}`,
          name: String(props.name || `${network} ${city || 'Charging Station'}`).trim(),
          network,
          country: countryIso,
          city: String(city || '').trim(),
          address: String(streetAddr || city || '').trim(),
          lat: Number(coords.lat.toFixed(6)),
          lng: Number(coords.lng.toFixed(6)),
          maxPowerKw,
          technologies: Array.from(techSet),
          stalls: ports.length,
          totalPorts: ports.length,
          freePorts,
          occupiedPorts,
          outOfServicePorts,
          ports,
          source: `${cardOwner} HAR (${filename})`
        });
      }
    }

    // Extract node-level tariffs even if coordinates aren't on the same object
    const nodeTariffs = extractTariffDetailsFromNode(props);
    if (nodeTariffs.length > 0) {
      const countryIso = String(countryCodeRaw || 'EU').toUpperCase().slice(0, 2);
      const network = normalizeOperatorName(operatorCandidate || context.network || 'Electroverse Partner');
      const kw = Number(props.maxPowerKw || props.powerKw || props.maxElectricPower || context.maxPowerKw || 50);
      const normKw = kw > 1000 ? Math.round(kw / 1000) : kw;
      const tech = classifyTechLabel(normKw, props.connectorType || props.standard || '');

      for (const td of nodeTariffs) {
        registerPriceRow({
          countryIso,
          network,
          tariff: td.tariffName,
          technology: tech,
          priceVat: td.priceVat,
          currency: td.currency,
          freeMinutes: td.freeMinutes,
          overtimeVat: td.overtimeVat,
          note: `Extrahované z HAR (${filename})`
        });
      }
    }

    const nextContext = {
      network: operatorCandidate ? normalizeOperatorName(operatorCandidate) : context.network,
      countryIso: countryCodeRaw ? String(countryCodeRaw).toUpperCase().slice(0, 2) : context.countryIso,
      maxPowerKw: props.maxPowerKw || context.maxPowerKw
    };

    for (const [k, v] of Object.entries(node)) {
      if (k === 'request' || k === 'headers' || k === '_initiator') continue;
      if (v && typeof v === 'object') {
        visitNode(v, nextContext);
      }
    }
  }

  function registerPriceRow({ countryIso, network, tariff, technology, priceVat, currency, freeMinutes, overtimeVat, note }) {
    const country = ISO_TO_SLOVAK_COUNTRY[countryIso] || 'Europa';
    const vatFactor = VAT_BY_COUNTRY[country] || 1.21;
    const cleanVat = Number(Number(priceVat).toFixed(2));
    if (!Number.isFinite(cleanVat) || cleanVat <= 0) return;

    const dedupeKey = `${country}|${cardOwner}|${network}|${tariff}|${technology}|${currency}`;
    const existing = priceRowsMap.get(dedupeKey);
    if (existing) return;

    const cleanOvertime = Number(Number(overtimeVat || 0).toFixed(2));
    priceRowsMap.set(dedupeKey, {
      id: `har-row-${priceRowsMap.size + 1}-${Date.now()}`,
      country,
      category: 'Roaming',
      cardOwner,
      network,
      tariff: tariff || 'Electroverse (0 € paušál)',
      technology,
      priceVat: cleanVat,
      priceNoVat: Number((cleanVat / vatFactor).toFixed(2)),
      currency: currency || (country === 'Cesko' ? 'CZK' : 'EUR'),
      freeMinutes: freeMinutes > 0 ? String(freeMinutes) : 'Bez limitu',
      overtimeVat: cleanOvertime,
      overtimeNoVat: Number((cleanOvertime / vatFactor).toFixed(2)),
      overtimeRateVat: cleanOvertime,
      overtimeRateNoVat: Number((cleanOvertime / vatFactor).toFixed(2)),
      monthlyFeeVat: 0,
      note: note || `HAR import (${filename})`,
      source: `HAR:${filename}`,
      updatedAt: new Date().toISOString()
    });
  }

  let detectedMfaEmailPrompt = false;
  let detectedUnauthorized = false;

  for (const entry of entries) {
    const mime = String(entry?.response?.content?.mimeType || '').toLowerCase();
    const url = String(entry?.request?.url || '').toLowerCase();
    if (
      mime.includes('image') ||
      mime.includes('font') ||
      mime.includes('css') ||
      mime.includes('woff') ||
      url.endsWith('.png') ||
      url.endsWith('.svg') ||
      url.endsWith('.css') ||
      url.endsWith('.woff2')
    ) {
      continue;
    }

    const bodyText = decodeHarEntryText(entry);
    if (!bodyText || bodyText.length < 10) continue;

    if (bodyText.includes('"mfaAttempt"') || bodyText.includes('"attemptUid"') || bodyText.includes('verifyOneTimePasscode')) {
      detectedMfaEmailPrompt = true;
    }
    if (bodyText.includes('"errorCode":"UNAUTHORIZED"') && entry?.response?.status === 403) {
      detectedUnauthorized = true;
    }

    const payloads = extractJsonPayloadsFromText(bodyText);
    if (payloads.length > 0) {
      jsonResponsesParsed += payloads.length;
      for (const payload of payloads) {
        visitNode(payload, {});
      }
    }
  }

  const rows = Array.from(priceRowsMap.values());
  const stations = Array.from(stationsMap.values());

  let diagnosticMessage = `Úspešne extrahovaných ${rows.length} cenníkových položiek a ${stations.length} nabíjacích staníc pre ${cardOwner}.`;
  if (rows.length === 0 && stations.length === 0) {
    if (detectedMfaEmailPrompt || detectedUnauthorized) {
      diagnosticMessage =
        `V súbore HAR bola zistená čakajúca autentifikácia cez e-mailový kód Octopus Electroverse (mfaAttempt / UNAUTHORIZED). ` +
        `Dokončite prihlásenie na electroverse.octopus.energy/map zadaním kódu z e-mailu, kliknite na niekoľko nabíjačiek na mape pre načítanie cien a potom uložte "Save all as HAR with content".`;
    } else {
      diagnosticMessage =
        `Analyzovaných ${entries.length} HTTP záznamov (${jsonResponsesParsed} JSON odpovedí), ale v zachytenej časti neboli žiadne nabíjacie stanice ani tarify. ` +
        `Pri nahrávaní HAR na electroverse.octopus.energy/map kliknite priamo na ikony nabíjačiek na mape, aby prehliadač stiahol JSON s detailom konektorov a kWh cenou.`;
    }
  }

  return {
    filename,
    cardOwner,
    emptyHar: false,
    requiresEmailAuthCode: (detectedMfaEmailPrompt || detectedUnauthorized) && rows.length === 0,
    entryCount: entries.length,
    jsonResponsesParsed,
    rowCount: rows.length,
    stationCount: stations.length,
    rows,
    stations,
    diagnosticMessage
  };
}

module.exports = {
  listTmpHarFiles,
  parseHarPricelistAndStations
};
