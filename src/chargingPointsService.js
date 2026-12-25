'use strict';

const { discoverEuDataPortalDatasets } = require('./euDataPortalService');
const { fetchOcmLiveApi, syncOcmCountryFromExport } = require('./openChargeMapService');
const { stripDiacritics, haversineKm } = require('./geocodeService');

/**
 * Module 3 (Part A): Static Charging Points Registry & Query Engine ("Get Charging Points")
 * Separated from dynamic port status & tariff math for fast country/viewport loading,
 * country-level statistics (Stations vs. Physical Charging Points / EVSEs), and modular sync.
 */

const COUNTRY_LABELS = {
  CZ: 'Česko',
  SK: 'Slovensko',
  DE: 'Nemecko',
  AT: 'Rakúsko',
  PL: 'Poľsko',
  HU: 'Maďarsko',
  CH: 'Švajčiarsko',
  HR: 'Chorvátsko',
  SI: 'Slovinsko',
  IT: 'Taliansko',
  DK: 'Dánsko',
  FR: 'Francúzsko',
  GB: 'Veľká Británia'
};

function parseBbox(bboxStr = '') {
  if (!bboxStr) return null;
  const parts = String(bboxStr).split(',').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [a, b, c, d] = parts;
  return {
    minLat: Math.min(a, c),
    maxLat: Math.max(a, c),
    minLng: Math.min(b, d),
    maxLng: Math.max(b, d)
  };
}

/**
 * Computes fast breakdown of Charging Stations (lokality) AND Physical Charging Points (konektory/body) per country
 */
function getChargingPointsSummary(stations = []) {
  const byCountryMap = new Map();
  let totalStations = 0;
  let totalChargingPoints = 0;
  let totalFreePoints = 0;
  let totalAcPoints = 0;
  let totalDcPoints = 0;
  let totalUfcPoints = 0;

  for (const st of stations) {
    const iso = String(st.country || 'EU').toUpperCase();
    const pts = Number(st.totalPorts) || Number(st.stalls) || 2;
    const free = Number(st.freePorts) || 0;
    totalStations += 1;
    totalChargingPoints += pts;
    totalFreePoints += free;

    let entry = byCountryMap.get(iso);
    if (!entry) {
      entry = {
        country: iso,
        countryName: COUNTRY_LABELS[iso] || iso,
        stationsCount: 0,
        chargingPointsCount: 0,
        freePointsCount: 0,
        acPoints: 0,
        dcPoints: 0,
        ufcPoints: 0,
        sources: new Set()
      };
      byCountryMap.set(iso, entry);
    }

    entry.stationsCount += 1;
    entry.chargingPointsCount += pts;
    entry.freePointsCount += free;
    if (st.source) entry.sources.add(st.source);

    if (Array.isArray(st.ports) && st.ports.length > 0) {
      for (const p of st.ports) {
        if (p.technology === 'UFC' || Number(p.powerKw) >= 150) {
          entry.ufcPoints += 1;
          totalUfcPoints += 1;
        } else if (p.technology === 'DC' || Number(p.powerKw) >= 40) {
          entry.dcPoints += 1;
          totalDcPoints += 1;
        } else {
          entry.acPoints += 1;
          totalAcPoints += 1;
        }
      }
    } else {
      const kw = Number(st.maxPowerKw) || 22;
      if (kw >= 150) {
        entry.ufcPoints += pts;
        totalUfcPoints += pts;
      } else if (kw >= 40) {
        entry.dcPoints += pts;
        totalDcPoints += pts;
      } else {
        entry.acPoints += pts;
        totalAcPoints += pts;
      }
    }
  }

  const countries = [...byCountryMap.values()]
    .map((c) => ({
      ...c,
      sources: [...c.sources]
    }))
    .sort((a, b) => b.chargingPointsCount - a.chargingPointsCount);

  return {
    totalStations,
    totalChargingPoints,
    totalFreePoints,
    breakdownByPower: {
      acPoints: totalAcPoints,
      dcPoints: totalDcPoints,
      ufcPoints: totalUfcPoints
    },
    countries
  };
}

function toCompactChargingPoint(st) {
  return {
    id: st.id,
    ocmId: st.ocmId || undefined,
    name: st.name,
    network: st.network,
    country: st.country,
    city: st.city,
    address: st.address,
    lat: st.lat,
    lng: st.lng,
    maxPowerKw: st.maxPowerKw,
    technologies: st.technologies,
    stalls: st.stalls || st.totalPorts || 2,
    totalPorts: st.totalPorts || st.stalls || 2,
    freePorts: st.freePorts ?? 1,
    occupiedPorts: st.occupiedPorts || 0,
    outOfServicePorts: st.outOfServicePorts || 0,
    availabilityStatus: st.availabilityStatus || 'AVAILABLE',
    connectors: st.connectors || [],
    ports: st.ports || [],
    statusMode: st.statusMode || (String(st.id).startsWith('ocm-') ? 'OCM_OPERATIONAL' : 'ESTIMATED'),
    source: st.source,
    distanceKm: st.distanceKm !== undefined ? st.distanceKm : undefined
  };
}

/**
 * Filtered, Spatial & Paginated Static Charging Points Query (`GET /api/charging-points`)
 */
function queryChargingPoints(stations = [], query = {}) {
  let list = stations;

  if (query.country) {
    const allowed = new Set(
      String(query.country)
        .split(',')
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean)
    );
    if (allowed.size > 0) {
      list = list.filter((s) => allowed.has(String(s.country || '').toUpperCase()));
    }
  }

  if (query.network) {
    const allowedNet = new Set(
      String(query.network)
        .split(',')
        .map((n) => n.trim().toLowerCase())
        .filter(Boolean)
    );
    if (allowedNet.size > 0) {
      list = list.filter((s) => allowedNet.has(String(s.network || '').toLowerCase()));
    }
  }

  const minPower = Number(query.minPowerKw != null ? query.minPowerKw : query.minPower);
  if (Number.isFinite(minPower) && minPower > 0) {
    list = list.filter((s) => {
      const maxP = Number(s.maxPowerKw) || 0;
      if (maxP >= minPower) return true;
      if (Array.isArray(s.ports)) {
        return s.ports.some((p) => Number(p.powerKw || 0) >= minPower);
      }
      return false;
    });
  }

  const maxPower = Number(query.maxPowerKw != null ? query.maxPowerKw : query.maxPower);
  if (Number.isFinite(maxPower) && maxPower > 0) {
    list = list.filter((s) => (Number(s.maxPowerKw) || 0) <= maxPower);
  }

  const reqSpeed = String(query.technology || query.speed || '').toUpperCase();
  if (reqSpeed && reqSpeed !== 'ALL') {
    list = list.filter((s) => {
      const maxP = Number(s.maxPowerKw) || 0;
      const techs = Array.isArray(s.technologies) ? s.technologies.map((t) => String(t).toUpperCase()) : [];
      const hasPorts = Array.isArray(s.ports) && s.ports.length > 0;

      if (reqSpeed === 'AC' || reqSpeed === 'SLOW') {
        return techs.includes('AC') || maxP <= 43 || (hasPorts && s.ports.some((p) => p.technology === 'AC' || Number(p.powerKw) <= 43));
      }
      if (reqSpeed === 'DC' || reqSpeed === 'FAST') {
        return techs.includes('DC') || (maxP >= 40 && maxP < 150) || (hasPorts && s.ports.some((p) => p.technology === 'DC' || (Number(p.powerKw) >= 40 && Number(p.powerKw) < 150)));
      }
      if (reqSpeed === 'UFC' || reqSpeed === 'HPC' || reqSpeed === 'ULTRA') {
        return techs.includes('UFC') || maxP >= 150 || (hasPorts && s.ports.some((p) => p.technology === 'UFC' || Number(p.powerKw) >= 150));
      }
      if (reqSpeed === 'KW_50' || reqSpeed === '50+' || reqSpeed === '50') {
        return maxP >= 50 || (hasPorts && s.ports.some((p) => Number(p.powerKw) >= 50));
      }
      if (reqSpeed === 'KW_150' || reqSpeed === '150+' || reqSpeed === '150') {
        return maxP >= 150 || (hasPorts && s.ports.some((p) => Number(p.powerKw) >= 150));
      }
      if (reqSpeed === 'KW_300' || reqSpeed === '300+' || reqSpeed === '300') {
        return maxP >= 300 || (hasPorts && s.ports.some((p) => Number(p.powerKw) >= 300));
      }
      return techs.includes(reqSpeed);
    });
  }

  if (query.onlyAvailable === 'true' || query.onlyAvailable === true) {
    list = list.filter((s) => Number(s.freePorts) > 0);
  }

  const box = parseBbox(query.bbox);
  if (box) {
    list = list.filter(
      (s) => s.lat >= box.minLat && s.lat <= box.maxLat && s.lng >= box.minLng && s.lng <= box.maxLng
    );
  }

  if (query.q) {
    const qNorm = stripDiacritics(query.q);
    list = list.filter((s) =>
      stripDiacritics(`${s.name} ${s.address} ${s.city} ${s.network}`).includes(qNorm)
    );
  }

  const nearLat = query.nearLat !== undefined ? Number(query.nearLat) : NaN;
  const nearLng = query.nearLng !== undefined ? Number(query.nearLng) : NaN;
  const radiusKm = Number(query.radiusKm) || 0;
  if (Number.isFinite(nearLat) && Number.isFinite(nearLng)) {
    list = list
      .map((s) => ({
        ...s,
        distanceKm: Number(haversineKm(nearLat, nearLng, s.lat, s.lng).toFixed(2))
      }))
      .filter((s) => (radiusKm > 0 ? s.distanceKm <= radiusKm : true))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  const totalStationsMatched = list.length;
  const totalChargingPointsMatched = list.reduce(
    (sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2),
    0
  );

  const offset = Math.max(0, Number(query.offset) || 0);
  const maxLimit = query.limit !== undefined ? Math.min(Math.max(Number(query.limit) || 500, 1), 25000) : 25000;
  const page = list.slice(offset, offset + maxLimit);
  const compact = query.compact === 'true' || query.compact === true;

  const items = compact
    ? page.map((st) => {
        const c = toCompactChargingPoint(st);
        if (query.omitPorts === 'true') {
          delete c.ports;
        }
        return c;
      })
    : page.map(toCompactChargingPoint);

  return {
    totalStations: totalStationsMatched,
    totalChargingPoints: totalChargingPointsMatched,
    offset,
    returnedStations: items.length,
    chargingPoints: items
  };
}

/**
 * Modular Online Sync for Charging Points (`POST /api/charging-points/sync`)
 * Can sync a specific country (e.g. `countries: ['CZ']`) or multiple countries from:
 *  - `data.europa.eu` / National Registries (MPO ČR, BNetzA DE, Croatia GeoJSON)
 *  - `openchargemap` (Live OCM API v3 if key set, else keyless `openchargemap/ocm-export` CDN)
 */
async function syncChargingPointsModular(
  currentStations = [],
  {
    countries = ['CZ', 'SK', 'AT', 'PL'],
    sources = ['data.europa.eu', 'openchargemap'],
    maxPerCountry = 500,
    ocmApiKey = '',
    normalizeNetworkName = (x) => x || 'Roaming Partner',
    syncOnlineNationalRegistries = null
  } = {}
) {
  const targetIsos = (Array.isArray(countries) ? countries : String(countries).split(','))
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  const activeSources = new Set(
    (Array.isArray(sources) ? sources : String(sources).split(',')).map((s) => s.trim().toLowerCase())
  );

  const report = {
    countriesRequested: targetIsos,
    sourcesUsed: [],
    euPortalCatalogChecked: [],
    downloadedCount: 0,
    addedCount: 0,
    updatedCount: 0
  };

  // 1. Check data.europa.eu catalog + run official national registry sync (MPO ČR, BNetzA DE)
  if (activeSources.has('data.europa.eu') || activeSources.has('national') || activeSources.has('all')) {
    for (const iso of targetIsos.slice(0, 4)) {
      try {
        const cat = await discoverEuDataPortalDatasets({ country: iso, limit: 3 });
        if (cat.livePortalReachable) {
          report.euPortalCatalogChecked.push({ country: iso, datasetsFound: cat.totalPortalHits });
        }
      } catch (_) {}
    }

    if (
      typeof syncOnlineNationalRegistries === 'function' &&
      (targetIsos.includes('CZ') || targetIsos.includes('DE') || targetIsos.includes('ALL'))
    ) {
      try {
        const natRes = await syncOnlineNationalRegistries(currentStations);
        if (!natRes.skipped) {
          report.downloadedCount += natRes.downloadedCount || 0;
          report.addedCount += natRes.addedCount || 0;
          report.updatedCount += natRes.updatedCount || 0;
          report.sourcesUsed.push(...(natRes.sources || []));
        }
      } catch (_) {}
    }
  }

  // 2. Open Charge Map Per-Country Sync (API v3 if key present, else keyless `ocm-export` CDN)
  if (activeSources.has('openchargemap') || activeSources.has('ocm') || activeSources.has('all')) {
    const byId = new Map(currentStations.map((s, idx) => [s.id, idx]));
    const coordSet = new Set(
      currentStations.map((s) => `${s.country}_${Math.round(s.lat * 1500)}_${Math.round(s.lng * 1500)}`)
    );

    for (const iso of targetIsos) {
      if (iso === 'ALL' || iso === 'EU') continue;
      let ocmFetched = [];
      try {
        if (ocmApiKey) {
          ocmFetched = await fetchOcmLiveApi({
            countryCode: iso,
            limit: maxPerCountry,
            apiKey: ocmApiKey,
            normalizeNetworkFn: normalizeNetworkName
          });
          if (ocmFetched.length > 0) {
            report.sourcesUsed.push(`OpenChargeMap API v3 ${iso} (${ocmFetched.length})`);
          }
        } else {
          ocmFetched = await syncOcmCountryFromExport({
            countryCode: iso,
            maxPois: maxPerCountry,
            normalizeNetworkFn: normalizeNetworkName
          });
          if (ocmFetched.length > 0) {
            report.sourcesUsed.push(`OpenChargeMap Export ${iso} (${ocmFetched.length})`);
          }
        }
      } catch (_) {}

      report.downloadedCount += ocmFetched.length;
      for (const st of ocmFetched) {
        if (byId.has(st.id)) {
          const idx = byId.get(st.id);
          currentStations[idx] = { ...currentStations[idx], ...st };
          report.updatedCount++;
        } else {
          const cKey = `${st.country}_${Math.round(st.lat * 1500)}_${Math.round(st.lng * 1500)}`;
          if (!coordSet.has(cKey)) {
            currentStations.push(st);
            byId.set(st.id, currentStations.length - 1);
            coordSet.add(cKey);
            report.addedCount++;
          }
        }
      }
    }
  }

  report.summary = getChargingPointsSummary(currentStations);
  return report;
}

module.exports = {
  COUNTRY_LABELS,
  getChargingPointsSummary,
  queryChargingPoints,
  syncChargingPointsModular
};
