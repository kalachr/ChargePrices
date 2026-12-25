'use strict';

/**
 * Module 1: European Open Data Portal (`data.europa.eu`) & National DCAT-AP Catalog Service
 * Discovers and harvests official EU Member State EV charging datasets (AFIR / NAPCORE / DATEX II):
 *  - Static Charging Points (`EnergyInfrastructureTablePublication`, GeoJSON, CSV, JSON, FeatureServer)
 *  - Dynamic Charging Status (`EnergyInfrastructureStatusPublication`, OICP `EVSEStatuses`)
 */

const EU_HUB_SEARCH_URL = 'https://data.europa.eu/api/hub/search/search';
const CZ_NKOD_SPARQL_URL = 'https://data.gov.cz/sparql';

const COUNTRY_QUERY_TERMS = {
  CZ: 'dobíjecí stanice',
  SK: 'nabíjacie stanice',
  AT: 'Ladestationen Elektrofahrzeuge',
  DE: 'Ladesäulenregister Elektromobilität',
  PL: 'stacje ładowania pojazdów elektrycznych',
  HU: 'elektromos töltőállomás',
  SI: 'polnilne postaje za električna vozila',
  HR: 'punionice za električna vozila',
  FR: 'bornes de recharge véhicules électriques IRVE',
  IT: 'colonnine di ricarica veicoli elettrici',
  DK: 'ladestationer elbiler',
  CH: 'Ladestationen Elektromobilität',
  GB: 'electric vehicle charging points'
};

// Curated verified high-reliability EU Open Data & NAPCORE endpoints indexed via data.europa.eu
const VERIFIED_EU_ENDPOINTS = {
  CZ: {
    country: 'CZ',
    portal: 'data.europa.eu / data.gov.cz (MPO ČR)',
    staticFeeds: [
      {
        id: 'cz-mpo-arcgis',
        title: 'MPO ČR – Národní evidence veřejných dobíjecích stanic (FeatureServer)',
        type: 'ARCGIS_FEATURESERVER',
        url: 'https://gis.brno.cz/ags1/rest/services/Hosted/ODAE_dobijeci_stanice_atribut_fast/FeatureServer/0/query'
      },
      {
        id: 'cz-mpo-eu-csv',
        title: 'data.europa.eu – Veřejné dobíjecí stanice v ČR (CSV Open Data)',
        type: 'CSV',
        url: 'https://data.brno.cz/api/download/v1/items/0214aa59d4ad481683345703467f35f1/csv?layers=0'
      }
    ],
    dynamicStatusFeeds: []
  },
  DE: {
    country: 'DE',
    portal: 'data.europa.eu / GovData / Mobilithek (Bundesnetzagentur)',
    staticFeeds: [
      {
        id: 'de-bnetza-arcgis',
        title: 'Bundesnetzagentur – Offizielles Ladesäulenregister Deutschland',
        type: 'ARCGIS_FEATURESERVER',
        url: 'https://services2.arcgis.com/jUpNdisbWqRpMo35/arcgis/rest/services/Ladesaeulen_in_Deutschland/FeatureServer/0/query'
      }
    ],
    dynamicStatusFeeds: []
  },
  CH: {
    country: 'CH',
    portal: 'data.europa.eu / opendata.swiss (SFOE Ich-Tanke-Strom)',
    staticFeeds: [
      {
        id: 'ch-sfoe-oicp-data',
        title: 'SFOE BFE – Ladeinfrastruktur Elektromobilität (Static EVSE Registry)',
        type: 'OICP_DATA_JSON',
        url: 'https://data.geo.admin.ch/ch.bfe.ladestellen-elektromobilitaet/data/oicp/ch.bfe.ladestellen-elektromobilitaet.json'
      }
    ],
    dynamicStatusFeeds: [
      {
        id: 'ch-sfoe-oicp-status',
        title: 'SFOE BFE – Live EVSE Availability Status (Updated every 2 min)',
        type: 'OICP_STATUS_JSON',
        url: 'https://data.geo.admin.ch/ch.bfe.ladestellen-elektromobilitaet/status/oicp/ch.bfe.ladestellen-elektromobilitaet.json'
      }
    ]
  },
  AT: {
    country: 'AT',
    portal: 'data.europa.eu / data.gv.at / E-Control Ladestellenverzeichnis',
    staticFeeds: [
      {
        id: 'at-econtrol-nap',
        title: 'E-Control Austria – National Access Point Ladestellen',
        type: 'REST_JSON',
        url: 'https://api.e-control.at/charge/1.0/search/stations?includeUnavailable=true'
      }
    ],
    dynamicStatusFeeds: [
      {
        id: 'at-econtrol-status',
        title: 'E-Control Austria – Dynamic Charging Point Availability',
        type: 'REST_JSON',
        url: 'https://api.e-control.at/charge/1.0/search/stations?includeUnavailable=true'
      }
    ]
  },
  HR: {
    country: 'HR',
    portal: 'data.europa.eu / data.gov.hr Geoportal',
    staticFeeds: [
      {
        id: 'hr-eu-geojson',
        title: 'data.europa.eu – Geoportal punionice za električna vozila (GeoJSON)',
        type: 'GEOJSON',
        url: 'https://opendata.arcgis.com/api/v3/datasets/4a4fc728724b4d319c27a9f647a0bb62_0/downloads/data?format=geojson&spatialRefId=4326&where=1%3D1'
      }
    ],
    dynamicStatusFeeds: []
  }
};

const catalogCache = new Map();

function classifyDistributionRole(url = '', title = '', format = '') {
  const hay = `${url} ${title} ${format}`.toLowerCase();
  if (
    hay.includes('statuspublication') ||
    hay.includes('/status/') ||
    hay.includes('availability') ||
    hay.includes('evsestatus')
  ) {
    return 'DYNAMIC_CHARGING_STATUS';
  }
  return 'STATIC_CHARGING_POINTS';
}

function pickLocalizedText(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj.cs || obj.sk || obj.en || obj.de || Object.values(obj)[0] || '';
}

/**
 * Queries official `data.europa.eu` Hub Search API for EV charging datasets in a target country or across EU
 */
async function discoverEuDataPortalDatasets({ country = 'CZ', query = '', limit = 10, force = false } = {}) {
  const iso = String(country || '').trim().toUpperCase();
  const cacheKey = `${iso}|${query}|${limit}`;
  const cached = catalogCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.fetchedAt < 6 * 3600 * 1000) {
    return cached.payload;
  }

  const searchQ = query || COUNTRY_QUERY_TERMS[iso] || 'electric vehicle charging stations';
  const params = new URLSearchParams({
    q: searchQ,
    filter: 'dataset',
    limit: String(Math.min(Math.max(Number(limit) || 10, 1), 30))
  });
  if (iso && iso !== 'EU' && iso !== 'ALL') {
    params.set('facets', JSON.stringify({ country: [iso.toLowerCase()] }));
  }

  const discovered = [];
  let totalPortalHits = 0;
  let livePortalReachable = false;

  try {
    const res = await fetch(`${EU_HUB_SEARCH_URL}?${params.toString()}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EV-Charging-Price-Optimizer/3.0 (EU-AFIR-Client)'
      },
      signal: AbortSignal.timeout(12000)
    });
    if (res.ok) {
      const json = await res.json();
      livePortalReachable = true;
      totalPortalHits = Number(json?.result?.count) || 0;
      const results = Array.isArray(json?.result?.results) ? json.result.results : [];

      for (const item of results) {
        const title = pickLocalizedText(item.title) || item.id;
        const cCode = String(item.country?.id || iso || 'EU').toUpperCase();
        const distributions = (item.distributions || [])
          .map((d) => {
            const url = (Array.isArray(d.download_url) && d.download_url[0]) ||
              (Array.isArray(d.access_url) && d.access_url[0]) ||
              d.download_url ||
              d.access_url ||
              '';
            const fmt = d.format?.id || d.format?.label || '';
            if (!url) return null;
            return {
              format: fmt,
              url: String(url),
              role: classifyDistributionRole(url, title, fmt)
            };
          })
          .filter(Boolean);

        discovered.push({
          id: item.id,
          country: cCode,
          title,
          modified: item.modified || item.issued || null,
          portalUrl: `https://data.europa.eu/data/datasets/${encodeURIComponent(item.id)}`,
          distributions
        });
      }
    }
  } catch (_) {}

  // Also query Czech NKOD SPARQL if country is CZ
  const nkodItems = [];
  if (!iso || iso === 'CZ') {
    try {
      const sparql = `
        PREFIX dcat: <http://www.w3.org/ns/dcat#>
        PREFIX dct: <http://purl.org/dc/terms/>
        SELECT ?dataset ?title ?downloadURL WHERE {
          ?dataset a dcat:Dataset ; dct:title ?title ; dcat:distribution ?dist .
          ?dist dcat:downloadURL ?downloadURL .
          FILTER(CONTAINS(LCASE(STR(?title)), "dobíjecích stanic"))
          FILTER(LANG(?title) = "cs")
        } LIMIT 10
      `;
      const spRes = await fetch(
        `${CZ_NKOD_SPARQL_URL}?query=${encodeURIComponent(sparql)}&format=${encodeURIComponent('application/sparql-results+json')}`,
        { headers: { Accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(8000) }
      );
      if (spRes.ok) {
        const spJson = await spRes.json();
        for (const b of spJson?.results?.bindings || []) {
          nkodItems.push({
            dataset: b.dataset?.value,
            title: b.title?.value,
            downloadUrl: b.downloadURL?.value
          });
        }
      }
    } catch (_) {}
  }

  const payload = {
    source: 'https://data.europa.eu/api/hub/search/search',
    country: iso || 'EU',
    query: searchQ,
    livePortalReachable,
    totalPortalHits,
    verifiedNationalFeeds: iso && VERIFIED_EU_ENDPOINTS[iso] ? [VERIFIED_EU_ENDPOINTS[iso]] : Object.values(VERIFIED_EU_ENDPOINTS),
    nkodCzSparqlDistributions: nkodItems,
    discoveredDatasets: discovered,
    fetchedAt: new Date().toISOString()
  };

  catalogCache.set(cacheKey, { fetchedAt: Date.now(), payload });
  return payload;
}

module.exports = {
  VERIFIED_EU_ENDPOINTS,
  discoverEuDataPortalDatasets
};
