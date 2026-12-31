'use strict';

if (!process.env.NODE_TLS_REJECT_UNAUTHORIZED) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');

const { SEED_ROWS, COLUMNS } = require('./seedData');
const { generateXlsxBuffer, generateCsvString } = require('./xlsxService');
const {
  getOllamaConfig,
  updateOllamaConfig,
  checkOllamaStatus,
  parsePdfPricelist,
  listTmpPdfFiles,
  chatWithAgent,
  normalizeExtractedRow
} = require('./pdfAgent');
const {
  STATION_SEED_VERSION,
  SEED_STATIONS,
  normalizeNetworkName,
  buildStationPorts,
  refreshLivePortAvailability,
  fetchMultiProviderStations,
  getStationProvidersStatus,
  updateStationProvidersConfig,
  getApiProviderKeys,
  canCallProvider,
  recordProviderCall,
  getRegistrySyncMeta,
  updateRegistrySyncConfig,
  syncOnlineNationalRegistries
} = require('./stationsService');
const { discoverEuDataPortalDatasets } = require('./euDataPortalService');
const {
  getChargingPointsSummary,
  queryChargingPoints,
  syncChargingPointsModular
} = require('./chargingPointsService');
const {
  getChargingPointsStatusSnapshot,
  getSingleChargingPointDetailedStatus,
  refreshChargingPointsLiveStatus
} = require('./chargingStatusService');
const { listTmpHarFiles, parseHarPricelistAndStations } = require('./harAgent');
const { checkOctopusStatus, syncOctopusDataFromUserPayload } = require('./octopusService');
const {
  stripDiacritics,
  haversineKm,
  geocodeAddressOrTown,
  reverseGeocodeCoordinates
} = require('./geocodeService');
const {
  refreshCnbRates,
  loadCachedCnbFromDisk,
  convertCurrencyViaCnb,
  getCnbRatesSnapshot
} = require('./cnbService');
const {
  loadAbrpFromHar,
  fetchAbrpLiveNear,
  fetchAbrpLiveStatus,
  getAllAbrpStations,
  queryAbrpStations
} = require('./abrpService');
const {
  getAbrpAuthStatus,
  refreshAbrpToken,
  ensureFreshAbrpSession,
  loginWithAbrpPassword,
  importAbrpToken
} = require('./abrpAuthService');
const {
  isAbrpAssetPath,
  proxyAbrpAsset,
  serveMappedAbrpScreen
} = require('./abrpProxyService');
const {
  listCards,
  updateCardTariff,
  toggleCardActive,
  addCustomCard,
  deleteCustomCard,
  compareCardsForStation
} = require('./cardPriceService');
const {
  PROVIDER_DEFINITIONS,
  getSanitizedAccounts,
  authenticateProvider,
  logoutProvider,
  generateTeslaOAuthParams,
  exchangeTeslaCode,
  refreshTeslaToken,
  fetchTeslaLivePricing,
  recordProviderError,
  clearProviderError,
  getActiveProviderErrors
} = require('./providerAuthService');
const {
  DEFAULT_CACHE_DAYS,
  resolveStationBestPrice,
  batchResolveBestPrices,
  getPriceCacheStatus,
  clearPriceCache,
  getOnlinePricesLast30Days,
  saveOnlinePriceToCache,
  fetchOnlineStationPrices
} = require('./stationPriceCacheService');
const { createAuthManager } = require('./authService');
const webAuthnService = require('./webAuthnService');
const systemUpdateService = require('./systemUpdateService');

// Auto-load .env file from project root if present
function loadDotEnvFile(envPath) {
  try {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx > 0) {
          const key = line.slice(0, eqIdx).trim();
          let val = line.slice(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (process.env[key] === undefined) {
            process.env[key] = val;
          }
        }
      }
    }
  } catch (_) {}
}

loadDotEnvFile(path.resolve(__dirname, '..', '.env'));

const REQUIRE_AUTH =
  (process.env.REQUIRE_AUTH === 'true' || process.env.REQUIRE_AUTH === '1') &&
  process.env.NODE_ENV !== 'test';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const WORKSPACE_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(WORKSPACE_DIR, 'public');

const DEFAULT_CURRENCY_RATES = {
  EUR: 1.0,
  CZK: 25.2,
  PLN: 4.3,
  GBP: 0.85,
  CHF: 0.94
};

function resolveWritableDataDir() {
  const candidates = [
    process.env.DATA_DIR,
    path.join(WORKSPACE_DIR, 'data'),
    path.join(os.tmpdir(), 'charging-ev-cars-data')
  ].filter(Boolean);

  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const probeFile = path.join(dir, '.write-probe');
      fs.writeFileSync(probeFile, 'ok', 'utf8');
      fs.unlinkSync(probeFile);
      return dir;
    } catch (_) {}
  }
  return null;
}

const DATA_DIR = resolveWritableDataDir();
const STATIONS_FILE = DATA_DIR ? path.join(DATA_DIR, 'stations.json') : null;
const SETTINGS_FILE = DATA_DIR ? path.join(DATA_DIR, 'settings.json') : null;

const authManager = createAuthManager(DATA_DIR);

let state = {
  version: 2,
  updatedAt: new Date().toISOString(),
  currencyRates: { ...DEFAULT_CURRENCY_RATES },
  prices: [],
  stations: []
};

function loadState() {
  let settings = {};
  if (SETTINGS_FILE && fs.existsSync(SETTINGS_FILE)) {
    try {
      settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) || {};
    } catch (_) {}
  }

  // Local pricelists from files created before are completely removed/forbidden.
  // Only online prices from the last 30 days are allowed.
  state.prices = getOnlinePricesLast30Days(DEFAULT_CACHE_DAYS);

  let loadedStations = null;
  if (
    STATIONS_FILE &&
    fs.existsSync(STATIONS_FILE) &&
    settings.stationSeedVersion === STATION_SEED_VERSION
  ) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STATIONS_FILE, 'utf8'));
      if (Array.isArray(parsed) && parsed.length >= 1000 && parsed[0]?.ports) {
        loadedStations = parsed;
      }
    } catch (_) {}
  } else if (STATIONS_FILE && fs.existsSync(STATIONS_FILE)) {
    // Upgrade stale synthetic station DB to v3 street-verified OSM stations while keeping custom/HAR entries
    try {
      const oldStations = JSON.parse(fs.readFileSync(STATIONS_FILE, 'utf8'));
      const customOnes = Array.isArray(oldStations)
        ? oldStations.filter((s) => String(s.id || '').startsWith('custom-') || String(s.id || '').startsWith('har-'))
        : [];
      loadedStations = [...SEED_STATIONS.map((s) => ({ ...s })), ...customOnes];
    } catch (_) {}
  }
  state.stations = loadedStations || SEED_STATIONS.map((s) => ({ ...s }));

  // Pre-load and merge ABRP Primary Infrastructure stations from tmp/abrp.har
  try {
    const abrpLoadRes = loadAbrpFromHar();
    if (abrpLoadRes && abrpLoadRes.ok) {
      const abrpList = getAllAbrpStations();
      const existingIds = new Set(state.stations.map((s) => s.id));
      const existingAbrpIds = new Set(state.stations.map((s) => s.abrpId).filter(Boolean));
      let addedAbrp = 0;
      for (const ast of abrpList) {
        if (!existingIds.has(ast.id) && !existingAbrpIds.has(ast.abrpId)) {
          state.stations.unshift(ast);
          existingIds.add(ast.id);
          addedAbrp++;
        }
      }
      if (addedAbrp > 0) {
        console.log(`[ABRP Primary Service] Merged ${addedAbrp} ABRP stations into active database (total: ${state.stations.length})`);
      }
    }
  } catch (err) {
    console.warn('[ABRP Primary Service] Could not pre-load ABRP stations:', err.message);
  }

  if (settings.currencyRates) {
    state.currencyRates = { ...DEFAULT_CURRENCY_RATES, ...settings.currencyRates };
  }
  if (DATA_DIR) {
    const loadedCnb = loadCachedCnbFromDisk(DATA_DIR);
    if (loadedCnb) {
      const snap = getCnbRatesSnapshot();
      state.currencyRates = { ...state.currencyRates, ...snap.unitsPerEur };
    }
  }
  if (settings.registrySync) {
    updateRegistrySyncConfig(settings.registrySync);
  }
  if (settings.ollama) {
    updateOllamaConfig(settings.ollama);
  }
  if (settings.stationProviders) {
    updateStationProvidersConfig(settings.stationProviders);
  }
  if (settings.version) {
    state.version = Math.max(4, settings.version);
  } else {
    state.version = 4;
  }

  saveState();
}

function saveState() {
  state.updatedAt = new Date().toISOString();
  if (!DATA_DIR) return;
  try {
    if (STATIONS_FILE) {
      fs.writeFileSync(STATIONS_FILE, JSON.stringify(state.stations), 'utf8');
    }
    if (SETTINGS_FILE) {
      fs.writeFileSync(
        SETTINGS_FILE,
        JSON.stringify(
          {
            version: state.version,
            stationSeedVersion: STATION_SEED_VERSION,
            updatedAt: state.updatedAt,
            currencyRates: state.currencyRates,
            registrySync: getRegistrySyncMeta(),
            ollama: getOllamaConfig()
          },
          null,
          2
        ),
        'utf8'
      );
    }
  } catch (_) {}
}

function convertCurrency(amount, fromCur, toCur, rates = state.currencyRates) {
  return convertCurrencyViaCnb(amount, fromCur, toCur, rates);
}

function parseFreeMinutesLimit(freeMinStr, isNight = false) {
  if (!freeMinStr && freeMinStr !== 0) return Infinity;
  const s = String(freeMinStr).trim().toLowerCase();
  if (s === '0' || s === '-' || s.includes('bez limitu') || s.includes('unlimited') || s.includes('neobmedz')) {
    return Infinity;
  }
  const nums = s.match(/\d+/g);
  if (!nums || nums.length === 0) return Infinity;
  if (nums.length >= 2 && isNight) return Number(nums[1]);
  return Number(nums[0]);
}

const COUNTRY_ALIASES = {
  SK: ['sk', 'slovensko', 'slovakia'],
  CZ: ['cz', 'cesko', 'česko', 'czechia', 'cr'],
  AT: ['at', 'rakusko', 'rakúsko', 'austria', 'europa'],
  DE: ['de', 'nemecko', 'německo', 'germany', 'europa'],
  PL: ['pl', 'polsko', 'poľsko', 'poland', 'europa'],
  HU: ['hu', 'madarsko', 'maďarsko', 'hungary', 'europa'],
  SI: ['si', 'slovinsko', 'slovenia', 'europa'],
  HR: ['hr', 'chorvatsko', 'chorvátsko', 'croatia', 'europa'],
  IT: ['it', 'taliansko', 'italsko', 'italy', 'europa'],
  DK: ['dk', 'dansko', 'dánsko', 'denmark', 'europa'],
  FR: ['fr', 'francuzsko', 'francúzsko', 'france', 'europa'],
  GB: ['gb', 'uk', 'velka britania', 'veľká británia', 'united kingdom', 'europa'],
  CH: ['ch', 'svajciarsko', 'švajčiarsko', 'switzerland', 'europa'],
  EU: ['eu', 'europa', 'európa']
};

function matchesCountryValue(rowCountry = '', filterCountry = '') {
  if (!filterCountry) return true;
  const rc = String(rowCountry).trim().toLowerCase();
  const fc = String(filterCountry).trim().toLowerCase();
  if (rc === fc || (rc.length >= 4 && fc.length >= 4 && (rc.includes(fc) || fc.includes(rc)))) return true;

  for (const [iso, aliases] of Object.entries(COUNTRY_ALIASES)) {
    if (iso.toLowerCase() === fc || aliases.includes(fc)) {
      if (iso.toLowerCase() === rc || aliases.some((a) => a === rc || (a.length >= 4 && rc.length >= 4 && rc.includes(a)))) return true;
    }
  }
  return false;
}

function matchesTechnology(rowTech = '', requestedTech = 'ALL') {
  if (!requestedTech || requestedTech === 'ALL') return true;
  const rt = String(rowTech).toUpperCase();
  const req = String(requestedTech).toUpperCase();
  if (req === 'AC') return rt.includes('AC');
  if (req === 'DC') return rt.includes('DC') && !rt.startsWith('UFC');
  if (req === 'UFC') {
    return (
      rt.includes('UFC') ||
      rt.includes('ULTRA') ||
      rt.includes('DRIVEX') ||
      rt.includes('NAD 50') ||
      rt.includes('150') ||
      rt.includes('100 KW') ||
      rt.includes('HPC')
    );
  }
  return rt.toLowerCase().includes(req.toLowerCase());
}

function matchesStationNetwork(row, stationNetwork, stationCountry) {
  const rowNet = String(row.network || '').toLowerCase();
  const targetNet = String(stationNetwork || '').toLowerCase();
  const normRowNet = rowNet.replace(/č/g, 'c').replace(/ž/g, 'z');
  const normTargetNet = targetNet.replace(/č/g, 'c').replace(/ž/g, 'z');

  const directMatch =
    normRowNet === normTargetNet ||
    (normTargetNet && (normRowNet.includes(normTargetNet) || normTargetNet.includes(normRowNet)));

  if (directMatch) {
    if (!stationCountry) return true;
    if (matchesCountryValue(row.country, stationCountry)) return true;
  }

  if (stationCountry) {
    const isWildcardPartner =
      rowNet.includes('ostatn') ||
      rowNet.includes('všetci partneri') ||
      rowNet.includes('vsetci partneri') ||
      rowNet.includes('zahraničn') ||
      rowNet.includes('zahranicn');

    if (isWildcardPartner && matchesCountryValue(row.country, stationCountry)) {
      return true;
    }
  }

  return false;
}

function matchesTariffSmart(rowTariff = '', requestedTariff = '', isRoamingRow = false) {
  if (!requestedTariff || requestedTariff === '*' || requestedTariff === 'ALL') return true;
  const rt = String(rowTariff).toLowerCase().trim();
  const req = String(requestedTariff).toLowerCase().trim();
  if (rt === req || rt.includes(req) || req.includes(rt)) return true;

  const baseReq = req.split('-')[0].split('(')[0].trim();
  const baseRt = rt.split('-')[0].split('(')[0].trim();
  if (baseReq.length >= 3 && (rt.includes(baseReq) || baseRt.includes(baseReq))) return true;

  if (
    isRoamingRow &&
    (rt.includes('všetky') ||
      rt.includes('vsetky') ||
      rt.includes('roaming') ||
      rt === 'standard' ||
      rt.includes('basic, standard, premium'))
  ) {
    return true;
  }
  return false;
}

function parseMultiList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val).split('|').flatMap((part) => part.split(',')).map((v) => v.trim()).filter(Boolean);
}

function parseWalletSubscriptions(walletInput) {
  if (!walletInput) return [];
  if (Array.isArray(walletInput)) {
    return walletInput
      .map((item) => {
        if (typeof item === 'string') {
          const [cardOwner, tariff] = item.split('::');
          return { cardOwner: (cardOwner || '').trim(), tariff: (tariff || '').trim() };
        }
        if (item && typeof item === 'object') {
          return { cardOwner: String(item.cardOwner || '').trim(), tariff: String(item.tariff || '').trim() };
        }
        return null;
      })
      .filter((x) => x && x.cardOwner);
  }
  if (typeof walletInput === 'string') {
    try {
      if (walletInput.startsWith('[')) {
        return parseWalletSubscriptions(JSON.parse(walletInput));
      }
    } catch (_) {}
    return walletInput
      .split('|')
      .map((pair) => {
        const [cardOwner, tariff] = pair.split('::');
        return { cardOwner: (cardOwner || '').trim(), tariff: (tariff || '').trim() };
      })
      .filter((x) => x.cardOwner);
  }
  return [];
}

function calculateBestPrices({
  prices = state.prices,
  country = '',
  category = '',
  cardOwner = '',
  network = '',
  tariff = '',
  wallet = [],
  technology = 'ALL',
  kwh = 40,
  minutes = 45,
  includeVat = true,
  includeMonthlyFee = false,
  sessionsPerMonth = 4,
  isNight = false,
  targetCurrency = 'EUR',
  limit = 50
}) {
  const safeKwh = Math.max(1, Number(kwh) || 40);
  const safeMinutes = Math.max(0, Number(minutes) || 45);
  const safeSessions = Math.max(1, Number(sessionsPerMonth) || 4);

  const cardOwnersFilter = parseMultiList(cardOwner);
  const networksFilter = parseMultiList(network);
  const tariffsFilter = parseMultiList(tariff);
  const countriesFilter = parseMultiList(country);
  const categoriesFilter = parseMultiList(category);
  const walletSubs = parseWalletSubscriptions(wallet);

  const candidates = prices.filter((row) => {
    if (typeof row.priceVat !== 'number' || row.priceVat <= 0) return false;

    if (countriesFilter.length > 0) {
      const matchedCountry = countriesFilter.some((c) => matchesCountryValue(row.country, c));
      if (!matchedCountry) return false;
    }

    if (categoriesFilter.length > 0) {
      const matchedCat = categoriesFilter.some((c) =>
        String(row.category || '').toLowerCase() === c.toLowerCase()
      );
      if (!matchedCat) return false;
    }

    const isRoamingRow = !String(row.category || '').toLowerCase().includes('domaca') &&
      !String(row.category || '').toLowerCase().includes('domáca');

    if (walletSubs.length > 0) {
      const matchedWallet = walletSubs.some((sub) => {
        const ownerMatch = String(row.cardOwner || '').toLowerCase() === sub.cardOwner.toLowerCase();
        if (!ownerMatch) return false;
        return matchesTariffSmart(row.tariff, sub.tariff, isRoamingRow);
      });
      if (!matchedWallet) return false;
    } else {
      if (cardOwnersFilter.length > 0) {
        const matchedOwner = cardOwnersFilter.some((o) =>
          String(row.cardOwner || '').toLowerCase() === o.toLowerCase()
        );
        if (!matchedOwner) return false;
      }

      if (tariffsFilter.length > 0) {
        const matchedTariff = tariffsFilter.some((t) =>
          matchesTariffSmart(row.tariff, t, isRoamingRow)
        );
        if (!matchedTariff) return false;
      }
    }

    if (networksFilter.length > 0) {
      const matchedNet = networksFilter.some((n) =>
        matchesStationNetwork(row, n, countriesFilter[0] || '')
      );
      if (!matchedNet) return false;
    }

    if (!matchesTechnology(row.technology, technology)) {
      return false;
    }

    return true;
  });

  const scored = candidates.map((row) => {
    const unitPriceNative = includeVat ? Number(row.priceVat) : Number(row.priceNoVat);
    const overtimeRateNative = includeVat
      ? (typeof row.overtimeVat === 'number' ? row.overtimeVat : 0)
      : (typeof row.overtimeNoVat === 'number' ? row.overtimeNoVat : 0);

    const freeMinLimit = parseFreeMinutesLimit(row.freeMinutes, isNight);
    const overtimeMinutes = Number.isFinite(freeMinLimit)
      ? Math.max(0, safeMinutes - freeMinLimit)
      : 0;

    const energyCostNative = safeKwh * unitPriceNative;
    const overtimeCostNative = overtimeMinutes * overtimeRateNative;
    const monthlyFeeVal = typeof row.monthlyFeeVat === 'number' ? row.monthlyFeeVat : 0;
    const amortizedMonthlyNative = includeMonthlyFee ? (monthlyFeeVal / safeSessions) : 0;

    const totalNative = energyCostNative + overtimeCostNative + amortizedMonthlyNative;
    const totalConverted = convertCurrency(totalNative, row.currency, targetCurrency);
    const effectivePerKwhConverted = totalConverted / safeKwh;
    const unitPriceConverted = convertCurrency(unitPriceNative, row.currency, targetCurrency);

    return {
      ...row,
      calculation: {
        kwh: safeKwh,
        minutes: safeMinutes,
        includeVat,
        includeMonthlyFee,
        unitPriceNative: Math.round(unitPriceNative * 100) / 100,
        unitPriceConverted: Math.round(unitPriceConverted * 100) / 100,
        energyCostNative: Math.round(energyCostNative * 100) / 100,
        freeMinLimit: Number.isFinite(freeMinLimit) ? freeMinLimit : null,
        overtimeMinutes,
        overtimeCostNative: Math.round(overtimeCostNative * 100) / 100,
        amortizedMonthlyNative: Math.round(amortizedMonthlyNative * 100) / 100,
        totalNative: Math.round(totalNative * 100) / 100,
        nativeCurrency: row.currency,
        totalConverted: Math.round(totalConverted * 100) / 100,
        effectivePerKwhConverted: Math.round(effectivePerKwhConverted * 100) / 100,
        targetCurrency
      }
    };
  });

  scored.sort((a, b) => a.calculation.totalConverted - b.calculation.totalConverted);

  const best = scored[0] || null;
  const worst = scored[scored.length - 1] || null;
  const maxSavings = best && worst
    ? Math.round((worst.calculation.totalConverted - best.calculation.totalConverted) * 100) / 100
    : 0;

  return {
    params: {
      country,
      category,
      cardOwner,
      network,
      tariff,
      wallet: walletSubs,
      technology,
      kwh: safeKwh,
      minutes: safeMinutes,
      includeVat,
      includeMonthlyFee,
      targetCurrency
    },
    totalMatches: scored.length,
    bestOption: best,
    maxSavingsConverted: maxSavings,
    results: scored.slice(0, Math.min(Number(limit) || 50, 300))
  };
}

function enrichStationsWithBestPrices(stations, queryParams = {}) {
  const kwh = Number(queryParams.kwh) || 40;
  const minutes = Number(queryParams.minutes) || 45;
  const technology = queryParams.technology || 'ALL';
  const cardOwner = queryParams.cardOwner || '';
  const tariff = queryParams.tariff || '';
  const wallet = queryParams.wallet || '';
  const targetCurrency = queryParams.targetCurrency || 'EUR';
  const includeVat = queryParams.includeVat !== 'false' && queryParams.includeVat !== false;

  const memoCache = new Map();

  return stations.map((st) => {
    const maxPortP = Array.isArray(st.ports) && st.ports.length > 0
      ? Math.max(0, ...st.ports.map((p) => Number(p.powerKw || 0)))
      : 0;
    const maxP = Math.max(Number(st.maxPowerKw) || 0, maxPortP);
    const techs = Array.isArray(st.technologies) ? st.technologies.map((t) => String(t).toUpperCase()) : [];
    const hasUfc = techs.includes('UFC') || maxP >= 150 || (Array.isArray(st.ports) && st.ports.some((p) => p.technology === 'UFC' || Number(p.powerKw) >= 150));
    const hasDc = techs.includes('DC') || (maxP >= 40 && maxP < 150) || (Array.isArray(st.ports) && st.ports.some((p) => p.technology === 'DC' || (Number(p.powerKw) >= 40 && Number(p.powerKw) < 150)));
    const hasAc = techs.includes('AC') || maxP <= 43 || (Array.isArray(st.ports) && st.ports.some((p) => p.technology === 'AC' || Number(p.powerKw) <= 43));

    let stationTech = 'AC';
    if (technology === 'ALL' || technology === 'AUTO' || !technology) {
      stationTech = hasUfc ? 'UFC' : (hasDc ? 'DC' : 'AC');
    } else if (technology === 'UFC') {
      stationTech = hasUfc ? 'UFC' : (hasDc ? 'DC' : 'AC');
    } else if (technology === 'DC') {
      stationTech = hasDc ? 'DC' : (hasUfc ? 'UFC' : 'AC');
    } else if (technology === 'AC') {
      stationTech = hasAc ? 'AC' : (hasDc ? 'DC' : 'UFC');
    } else {
      stationTech = technology;
    }

    const effectiveKw = maxP || (stationTech === 'UFC' ? 150 : (stationTech === 'DC' ? 50 : 22));
    const speedTier = stationTech === 'UFC' ? 'UFC (150+ kW)' : (stationTech === 'DC' ? 'DC (50-149 kW)' : 'AC (do 22 kW)');

    const stationNetwork = st.network || st.operator || st.networkName || '';
    const cacheKey = `${st.country}|${stationNetwork}|${stationTech}`;
    let cachedResult = memoCache.get(cacheKey);

    if (!cachedResult) {
      const calc = calculateBestPrices({
        prices: state.prices,
        country: st.country,
        cardOwner,
        network: stationNetwork,
        tariff,
        wallet,
        technology: stationTech,
        kwh,
        minutes,
        includeVat,
        targetCurrency,
        limit: 3
      });

      cachedResult = {
        bestPrice: calc.bestOption
          ? {
              cardOwner: calc.bestOption.cardOwner,
              tariff: calc.bestOption.tariff,
              network: calc.bestOption.network,
              technology: calc.bestOption.technology,
              priceVat: calc.bestOption.priceVat,
              currency: calc.bestOption.currency,
              totalConverted: calc.bestOption.calculation.totalConverted,
              effectivePerKwhConverted: calc.bestOption.calculation.effectivePerKwhConverted,
              targetCurrency
            }
          : null,
        topOptions: calc.results.map((r) => ({
          cardOwner: r.cardOwner,
          tariff: r.tariff,
          technology: r.technology,
          priceVat: r.priceVat,
          currency: r.currency,
          freeMinutes: r.freeMinutes,
          totalConverted: r.calculation.totalConverted,
          effectivePerKwhConverted: r.calculation.effectivePerKwhConverted,
          targetCurrency
        }))
      };
      memoCache.set(cacheKey, cachedResult);
    }

    return {
      ...st,
      maxPowerKw: effectiveKw,
      chargingSpeedTier: speedTier,
      bestPrice: cachedResult.bestPrice,
      topOptions: cachedResult.topOptions
    };
  });
}

function buildFilterOptions(prices) {
  const unique = (key) => [...new Set(prices.map((r) => r[key]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'sk'));

  const tariffsByOperator = {};
  for (const r of prices) {
    if (!r.cardOwner || !r.tariff) continue;
    if (!tariffsByOperator[r.cardOwner]) tariffsByOperator[r.cardOwner] = new Set();
    tariffsByOperator[r.cardOwner].add(r.tariff);
  }
  const normalizedTariffsByOp = {};
  for (const [op, set] of Object.entries(tariffsByOperator)) {
    normalizedTariffsByOp[op] = [...set].sort((a, b) => String(a).localeCompare(String(b), 'sk'));
  }

  return {
    countries: unique('country'),
    categories: unique('category'),
    cardOwners: unique('cardOwner'),
    networks: unique('network'),
    tariffs: unique('tariff'),
    technologies: unique('technology'),
    currencies: unique('currency'),
    tariffsByOperator: normalizedTariffsByOp
  };
}

// Public-IP Hardened Security Headers
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
    ...extraHeaders
  });
  res.end(body);
}

function requireAuth(req, res) {
  const user = authManager.getRequestUser(req);
  if (!user) {
    sendJson(res, 401, {
      error: 'Vyžaduje sa prihlásenie (Authentication required). Prihláste sa v hornej lište.'
    });
    return null;
  }
  return user;
}

function requireAdmin(req, res) {
  const user = requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'admin') {
    sendJson(res, 403, {
      error: 'Prístup zamietnutý: Táto operácia vyžaduje účet s rolou Administrátor (Admin role required).'
    });
    return null;
  }
  return user;
}

function readRequestBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function serveStaticFile(reqPath, res) {
  const safeRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, safeRel);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    const indexFile = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(indexFile)) {
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/html; charset=utf-8'
      });
      res.end(fs.readFileSync(indexFile));
      return;
    }
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    'Cache-Control': 'no-cache'
  });
  res.end(fs.readFileSync(resolved));
}

loadState();

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, SECURITY_HEADERS);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname = parsedUrl.pathname;
    // Normalize /abrp/ or /ChargingPrices/ subpath if reverse-proxied without path stripping
    if (
      (pathname.startsWith('/abrp/') && pathname !== '/abrp/') ||
      (pathname.startsWith('/ChargingPrices/') && pathname !== '/ChargingPrices/') ||
      (pathname.startsWith('/ChargingPrice/') && pathname !== '/ChargingPrice/')
    ) {
      const prefixLen = pathname.startsWith('/ChargingPrices/')
        ? 15
        : pathname.startsWith('/ChargingPrice/')
        ? 14
        : 5;
      const sub = pathname.slice(prefixLen);
      if (
        sub.startsWith('/api/') ||
        sub.startsWith('/settings') ||
        sub.startsWith('/prehlad') ||
        sub.startsWith('/dashboard') ||
        sub.startsWith('/abrp-') ||
        sub === '/index.html' ||
        sub === '/favicon.ico' ||
        /\.(js|css|json|png|svg|ico|map|woff2?|ttf)$/i.test(sub)
      ) {
        pathname = sub;
      }
    }
    const query = Object.fromEntries(parsedUrl.searchParams.entries());
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.headers['x-real-ip'] || req.socket.remoteAddress || 'unknown';

    // Public IP Wall enforcement when REQUIRE_AUTH is enabled
    if (REQUIRE_AUTH && pathname.startsWith('/api/')) {
      const isPublicAuthRoute =
        pathname === '/api/auth/login' ||
        pathname === '/api/auth/register' ||
        pathname === '/api/auth/logout' ||
        pathname === '/api/auth/me' ||
        pathname === '/api/auth/webauthn/login/options' ||
        pathname === '/api/auth/webauthn/login/verify' ||
        pathname === '/api/health' ||
        pathname === '/api/system/version' ||
        pathname === '/api/system/check-update' ||
        pathname === '/api/system/update' ||
        pathname === '/api/webhook/github';
      if (!isPublicAuthRoute) {
        const currentUser = authManager.getRequestUser(req);
        if (!currentUser) {
          sendJson(res, 401, {
            error: 'Vyžaduje sa prihlásenie (Authentication required). Prihláste sa pomocou hesla alebo Face ID / Odtlačku prsta.'
          });
          return;
        }
      }
    }

    // ========================================================================
    // AUTHENTICATION & USER ACCOUNT ENDPOINTS (/api/auth/* & /api/admin/users*)
    // ========================================================================
    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      try {
        const result = authManager.authenticate(payload.username, payload.password, clientIp);
        sendJson(res, 200, result, {
          'Set-Cookie': `ev_auth_token=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800`
        });
      } catch (authErr) {
        sendJson(res, authErr.statusCode || 401, { error: authErr.message });
      }
      return;
    }

    if (pathname === '/api/auth/register' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      try {
        const result = authManager.registerUser({
          username: payload.username,
          password: payload.password,
          displayName: payload.displayName,
          role: 'user',
          createdByAdmin: false
        });
        sendJson(res, 201, result);
      } catch (regErr) {
        sendJson(res, regErr.statusCode || 400, { error: regErr.message });
      }
      return;
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      sendJson(res, 200, { status: 'logged_out' }, {
        'Set-Cookie': 'ev_auth_token=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'
      });
      return;
    }

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const user = authManager.getRequestUser(req);
      sendJson(res, 200, {
        authenticated: Boolean(user),
        requireAuth: REQUIRE_AUTH,
        user: user || null
      });
      return;
    }

    if (pathname === '/api/auth/profile' && req.method === 'PUT') {
      const user = requireAuth(req, res);
      if (!user) return;
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const updatedUser = authManager.updateUserProfile(user.id, payload);
      sendJson(res, 200, { status: 'ok', user: updatedUser });
      return;
    }

    if (pathname === '/api/auth/change-password' && req.method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      try {
        authManager.changePassword(user.id, payload.currentPassword, payload.newPassword, false);
        sendJson(res, 200, { status: 'password_changed' });
      } catch (pwErr) {
        sendJson(res, pwErr.statusCode || 400, { error: pwErr.message });
      }
      return;
    }

    // WEBAUTHN / PASSKEYS ENDPOINTS (Face ID / Touch ID / Android Fingerprint)
    if (pathname === '/api/auth/webauthn/register/options' && req.method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      try {
        const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(':')[0];
        const options = webAuthnService.generateRegistrationOptions({
          user,
          rpId: hostHeader,
          rpName: 'Charging EV Cars'
        });
        sendJson(res, 200, options);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return;
    }

    if (pathname === '/api/auth/webauthn/register/verify' && req.method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      try {
        const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(':')[0];
        const proto = req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http');
        const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
        const expectedOrigin = `${proto}://${host}`;

        const cred = webAuthnService.verifyRegistration({
          response: payload.response,
          challenge: payload.challenge,
          expectedRpId: hostHeader,
          expectedOrigin
        });

        const saved = authManager.addWebAuthnCredential(user.id, cred, payload.deviceName);
        sendJson(res, 200, { status: 'ok', credential: saved });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return;
    }

    if (pathname === '/api/auth/webauthn/login/options' && req.method === 'POST') {
      try {
        const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(':')[0];
        const options = webAuthnService.generateAuthenticationOptions({
          rpId: hostHeader
        });
        sendJson(res, 200, options);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return;
    }

    if (pathname === '/api/auth/webauthn/login/verify' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      try {
        const credId = payload.response?.id;
        if (!credId) {
          sendJson(res, 400, { error: 'Chýba identifikátor biometrického kľúča (Credential ID)' });
          return;
        }

        const match = authManager.findUserByCredentialId(credId);
        if (!match) {
          sendJson(res, 401, {
            error: 'Biometrický kľúč nebol nájdený v systéme. Najprv sa prihláste heslom a pridajte Face ID / Odtlačok prsta v profile.'
          });
          return;
        }

        const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(':')[0];
        const proto = req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http');
        const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
        const expectedOrigin = `${proto}://${host}`;

        const verification = webAuthnService.verifyAuthentication({
          response: payload.response,
          credential: match.credential,
          challenge: payload.challenge,
          expectedRpId: hostHeader,
          expectedOrigin
        });

        authManager.updateCredentialCounter(match.user.id, match.credential.id, verification.newCounter);
        const token = authManager.signToken(match.user);
        sendJson(res, 200, {
          token,
          user: authManager.sanitizeUser(match.user)
        }, {
          'Set-Cookie': `ev_auth_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800`
        });
      } catch (err) {
        sendJson(res, 401, { error: err.message });
      }
      return;
    }

    if (pathname === '/api/auth/webauthn/credentials' && req.method === 'GET') {
      const user = requireAuth(req, res);
      if (!user) return;
      sendJson(res, 200, { credentials: authManager.getWebAuthnCredentials(user.id) });
      return;
    }

    if (pathname.startsWith('/api/auth/webauthn/credentials/') && req.method === 'DELETE') {
      const user = requireAuth(req, res);
      if (!user) return;
      const credId = decodeURIComponent(pathname.slice('/api/auth/webauthn/credentials/'.length));
      const removed = authManager.removeWebAuthnCredential(user.id, credId);
      sendJson(res, 200, { status: removed ? 'ok' : 'not_found', removed });
      return;
    }

    // ADMIN USER MANAGEMENT (/api/admin/users)
    if (pathname === '/api/admin/users' && req.method === 'GET') {
      const admin = requireAdmin(req, res);
      if (!admin) return;
      sendJson(res, 200, { users: authManager.listAllUsers() });
      return;
    }

    if (pathname === '/api/admin/users' && req.method === 'POST') {
      const admin = requireAdmin(req, res);
      if (!admin) return;
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      try {
        const created = authManager.registerUser({
          username: payload.username,
          password: payload.password,
          displayName: payload.displayName,
          role: payload.role === 'admin' ? 'admin' : 'user',
          createdByAdmin: true
        });
        sendJson(res, 201, { status: 'created', user: created.user, users: authManager.listAllUsers() });
      } catch (err) {
        sendJson(res, err.statusCode || 400, { error: err.message });
      }
      return;
    }

    if (pathname.startsWith('/api/admin/users/')) {
      const admin = requireAdmin(req, res);
      if (!admin) return;
      const rest = pathname.slice('/api/admin/users/'.length);
      const parts = rest.split('/');
      const targetUserId = decodeURIComponent(parts[0]);
      const subAction = parts[1] || '';

      if (subAction === 'role' && req.method === 'PUT') {
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        try {
          const updated = authManager.setUserRole(targetUserId, payload.role, admin.id);
          sendJson(res, 200, { status: 'role_updated', user: updated, users: authManager.listAllUsers() });
        } catch (err) {
          sendJson(res, err.statusCode || 400, { error: err.message });
        }
        return;
      }

      if (subAction === 'password' && req.method === 'PUT') {
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        try {
          const updated = authManager.changePassword(targetUserId, '', payload.newPassword, true);
          sendJson(res, 200, { status: 'password_reset', user: updated });
        } catch (err) {
          sendJson(res, err.statusCode || 400, { error: err.message });
        }
        return;
      }

      if (!subAction && req.method === 'DELETE') {
        try {
          const deleted = authManager.deleteUser(targetUserId, admin.id);
          sendJson(res, 200, { status: 'deleted', removed: deleted, users: authManager.listAllUsers() });
        } catch (err) {
          sendJson(res, err.statusCode || 400, { error: err.message });
        }
        return;
      }
    }

    // Server restart endpoint
    if (pathname === '/api/server/restart' && req.method === 'POST') {
      sendJson(res, 200, { ok: true, message: 'Server sa reštartuje...' });
      setTimeout(() => {
        try {
          const { spawn } = require('child_process');
          const restartScript = path.resolve(__dirname, '../scripts/restart-server.js');
          const child = spawn(process.execPath, [restartScript, '--daemon'], {
            detached: true,
            stdio: 'ignore'
          });
          child.unref();
        } catch (_) {}
      }, 250);
      return;
    }

    // ========================================================================
    // GITHUB AUTOMATIC SYSTEM UPDATE ENDPOINTS
    // ========================================================================
    if (pathname === '/api/system/version' && req.method === 'GET') {
      sendJson(res, 200, systemUpdateService.getUpdateStatus());
      return;
    }

    if (pathname === '/api/system/check-update' && req.method === 'POST') {
      const status = await systemUpdateService.checkForUpdates();
      sendJson(res, 200, status);
      return;
    }

    if ((pathname === '/api/system/update' || pathname === '/api/admin/system/update') && req.method === 'POST') {
      const result = systemUpdateService.triggerApplicationUpdate();
      sendJson(res, 200, { ok: true, message: 'Aktualizácia z GitHubu spustená bez nutnosti hesla', ...result });
      return;
    }

    if (pathname === '/api/webhook/github' && req.method === 'POST') {
      const result = systemUpdateService.triggerApplicationUpdate();
      sendJson(res, 200, { ok: true, message: 'GitHub push webhook prijatý, aktualizácia spustená', ...result });
      return;
    }

    // ========================================================================
    // 1. Health check
    // ========================================================================
    if (pathname === '/api/health' && req.method === 'GET') {
      const cpSummary = getChargingPointsSummary(state.stations);
      const czRow = cpSummary.countries.find((c) => c.country === 'CZ') || {
        stationsCount: 0,
        chargingPointsCount: 0
      };
      const cnb = getCnbRatesSnapshot();
      sendJson(res, 200, {
        status: 'ok',
        service: 'ev-charging-price-optimizer',
        version: state.version,
        stationSchemaVersion: STATION_SEED_VERSION,
        updatedAt: state.updatedAt,
        pricesCount: state.prices.length,
        stationsCount: cpSummary.totalStations,
        czStationsCount: czRow.stationsCount,
        czPortsCount: czRow.chargingPointsCount,
        totalPorts: cpSummary.totalChargingPoints,
        freePorts: cpSummary.totalFreePoints,
        chargingPointsSummary: cpSummary,
        cnbValidFor: cnb.validFor,
        cnbLive: cnb.live,
        registrySync: getRegistrySyncMeta(),
        arch: process.arch,
        platform: process.platform
      });
      return;
    }

    // ========================================================================
    // 1b. Official ČNB Exchange Rates API (/api/cnb-rates & /api/cnb-rates/refresh)
    // ========================================================================
    if (pathname === '/api/cnb-rates' && req.method === 'GET') {
      const force = query.refresh === 'true';
      const cnb = await refreshCnbRates({
        date: query.date || '',
        lang: query.lang || 'EN',
        force,
        dataDir: DATA_DIR
      });
      if (cnb.live) {
        state.currencyRates = { ...state.currencyRates, ...cnb.unitsPerEur };
      }
      sendJson(res, 200, getCnbRatesSnapshot());
      return;
    }

    if (pathname === '/api/cnb-rates/refresh' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const cnb = await refreshCnbRates({
        date: payload.date || '',
        lang: payload.lang || 'EN',
        force: true,
        dataDir: DATA_DIR
      });
      if (cnb.live) {
        state.currencyRates = { ...state.currencyRates, ...cnb.unitsPerEur };
        saveState();
      }
      sendJson(res, 200, getCnbRatesSnapshot());
      return;
    }

    // ========================================================================
    // 2. Full Offline-First Startup Sync endpoint (supports ?light=true modular boot)
    // ========================================================================
    if (pathname === '/api/sync' && req.method === 'GET') {
      const [ollamaStatus, cnb] = await Promise.all([
        checkOllamaStatus(),
        refreshCnbRates({ force: false, dataDir: DATA_DIR })
      ]);
      if (cnb && cnb.live) {
        state.currencyRates = { ...state.currencyRates, ...cnb.unitsPerEur };
      }
      const isLight = query.light === 'true';
      const pdfFiles = listTmpPdfFiles(WORKSPACE_DIR);
      const harFiles = listTmpHarFiles(WORKSPACE_DIR);
      const currentUser = authManager.getRequestUser(req);
      const cpSummary = getChargingPointsSummary(state.stations);
      sendJson(res, 200, {
        version: state.version,
        stationSchemaVersion: STATION_SEED_VERSION,
        lightMode: isLight,
        updatedAt: state.updatedAt,
        columns: COLUMNS,
        currencyRates: state.currencyRates,
        cnbRates: getCnbRatesSnapshot(),
        registrySync: getRegistrySyncMeta(),
        chargingPointsSummary: cpSummary,
        filterOptions: buildFilterOptions(state.prices),
        prices: state.prices,
        stations: isLight ? [] : enrichStationsWithBestPrices(state.stations, query),
        stationProviders: getStationProvidersStatus(),
        pdfFiles,
        harFiles,
        ollama: ollamaStatus,
        currentUser: currentUser || null
      });
      return;
    }

    // ========================================================================
    // 3. GET /api/prices (Public Read)
    // ========================================================================
    if (pathname === '/api/prices' && req.method === 'GET') {
      let rows = [...state.prices];

      const filterByField = (fieldKey, paramVal) => {
        if (!paramVal) return;
        const allowed = parseMultiList(paramVal).map((s) => s.toLowerCase());
        if (allowed.length === 0) return;
        rows = rows.filter((r) => allowed.includes(String(r[fieldKey] ?? '').toLowerCase()));
      };

      filterByField('country', query.country);
      filterByField('category', query.category);
      filterByField('cardOwner', query.cardOwner);
      filterByField('network', query.network);
      filterByField('tariff', query.tariff);
      filterByField('currency', query.currency);

      if (query.wallet) {
        const walletSubs = parseWalletSubscriptions(query.wallet);
        if (walletSubs.length > 0) {
          rows = rows.filter((r) => {
            const isRoaming = !String(r.category || '').toLowerCase().includes('domaca');
            return walletSubs.some(
              (sub) =>
                String(r.cardOwner || '').toLowerCase() === sub.cardOwner.toLowerCase() &&
                matchesTariffSmart(r.tariff, sub.tariff, isRoaming)
            );
          });
        }
      }

      if (query.technology && query.technology !== 'ALL') {
        rows = rows.filter((r) => matchesTechnology(r.technology, query.technology));
      }

      if (query.q) {
        const qLower = String(query.q).toLowerCase();
        rows = rows.filter((r) =>
          Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(qLower))
        );
      }

      sendJson(res, 200, {
        total: rows.length,
        filterOptions: buildFilterOptions(state.prices),
        rows
      });
      return;
    }

    // ========================================================================
    // 4. POST /api/prices (STRICT ADMIN ONLY)
    // ========================================================================
    if (pathname === '/api/prices' && req.method === 'POST') {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');

      if (Array.isArray(payload.rows)) {
        const mode = payload.mode || 'append';
        const normalized = payload.rows.map((r, idx) => normalizeExtractedRow(r, state.prices.length + idx + 1));

        if (mode === 'replace') {
          state.prices = normalized;
        } else if (mode === 'upsert') {
          for (const item of normalized) {
            const existingIdx = state.prices.findIndex(
              (p) =>
                p.country === item.country &&
                p.cardOwner === item.cardOwner &&
                p.network === item.network &&
                p.tariff === item.tariff &&
                p.technology === item.technology
            );
            if (existingIdx >= 0) {
              state.prices[existingIdx] = { ...state.prices[existingIdx], ...item, id: state.prices[existingIdx].id };
            } else {
              state.prices.push(item);
            }
          }
        } else {
          state.prices.push(...normalized);
        }

        state.version += 1;
        saveState();
        sendJson(res, 200, {
          status: 'ok',
          mode,
          importedCount: normalized.length,
          totalPrices: state.prices.length,
          version: state.version
        });
        return;
      }

      const newRow = normalizeExtractedRow(payload, state.prices.length + 1);
      newRow.id = `row-${Date.now()}`;
      state.prices.push(newRow);
      state.version += 1;
      saveState();
      sendJson(res, 201, {
        status: 'created',
        row: newRow,
        totalPrices: state.prices.length,
        version: state.version
      });
      return;
    }

    // ========================================================================
    // 5. PUT / DELETE /api/prices/:id (STRICT ADMIN ONLY)
    // ========================================================================
    if (pathname.startsWith('/api/prices/') && pathname !== '/api/prices/reset') {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      const rowId = decodeURIComponent(pathname.slice('/api/prices/'.length));
      const idx = state.prices.findIndex((r) => String(r.id) === String(rowId));
      if (idx === -1) {
        sendJson(res, 404, { error: `Row ${rowId} not found` });
        return;
      }

      if (req.method === 'PUT') {
        const bodyBuf = await readRequestBody(req);
        const patch = JSON.parse(bodyBuf.toString('utf8') || '{}');
        const updated = normalizeExtractedRow({ ...state.prices[idx], ...patch, id: state.prices[idx].id }, idx);
        state.prices[idx] = updated;
        state.version += 1;
        saveState();
        sendJson(res, 200, { status: 'updated', row: updated, version: state.version });
        return;
      }

      if (req.method === 'DELETE') {
        const [removed] = state.prices.splice(idx, 1);
        state.version += 1;
        saveState();
        sendJson(res, 200, { status: 'deleted', removed, totalPrices: state.prices.length, version: state.version });
        return;
      }
    }

    // ========================================================================
    // 6. POST /api/prices/reset (STRICT ADMIN ONLY)
    // ========================================================================
    if (pathname === '/api/prices/reset' && req.method === 'POST') {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      // Only online prices from last 30 days are allowed
      state.prices = getOnlinePricesLast30Days(DEFAULT_CACHE_DAYS);
      state.version += 1;
      saveState();
      sendJson(res, 200, {
        status: 'reset',
        totalPrices: state.prices.length,
        version: state.version,
        source: 'online_last_30_days'
      });
      return;
    }

    // ========================================================================
    // 7. GET or POST /api/best-price
    // ========================================================================
    if (pathname === '/api/best-price' && (req.method === 'GET' || req.method === 'POST')) {
      let params = { ...query };
      if (req.method === 'POST') {
        const bodyBuf = await readRequestBody(req);
        const postBody = JSON.parse(bodyBuf.toString('utf8') || '{}');
        params = { ...params, ...postBody };
      }

      const result = calculateBestPrices({
        prices: state.prices,
        country: params.country || '',
        category: params.category || '',
        cardOwner: params.cardOwner || '',
        network: params.network || '',
        tariff: params.tariff || '',
        wallet: params.wallet || [],
        technology: params.technology || 'ALL',
        kwh: params.kwh ?? 40,
        minutes: params.minutes ?? 45,
        includeVat: params.includeVat !== false && params.includeVat !== 'false',
        includeMonthlyFee: params.includeMonthlyFee === true || params.includeMonthlyFee === 'true',
        sessionsPerMonth: params.sessionsPerMonth ?? 4,
        isNight: params.isNight === true || params.isNight === 'true',
        targetCurrency: params.targetCurrency || 'EUR',
        limit: params.limit ?? 50
      });

      sendJson(res, 200, result);
      return;
    }

    // ========================================================================
    // 8. GET /api/pdf-files & GET /api/har-files
    // ========================================================================
    if (pathname === '/api/pdf-files' && req.method === 'GET') {
      sendJson(res, 200, {
        files: listTmpPdfFiles(WORKSPACE_DIR)
      });
      return;
    }

    if (pathname === '/api/har-files' && req.method === 'GET') {
      sendJson(res, 200, {
        files: listTmpHarFiles(WORKSPACE_DIR)
      });
      return;
    }

    // ========================================================================
    // 8b. POST /api/ai/parse-har (Octopus Electroverse & EV Map .HAR Extractor)
    // ========================================================================
    if (pathname === '/api/ai/parse-har' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req, 90 * 1024 * 1024);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');

      if (payload.autoImport) {
        const admin = requireAdmin(req, res);
        if (!admin) return;
      }

      let harBuffer = null;
      let filename = payload.filename || 'electroverse.com.har';

      if (payload.rawHarText) {
        harBuffer = Buffer.from(String(payload.rawHarText), 'utf8');
      } else if (payload.base64Data) {
        const cleanBase64 = String(payload.base64Data).replace(/^data:[^;]+;base64,/, '');
        harBuffer = Buffer.from(cleanBase64, 'base64');
      } else if (payload.filename) {
        const safeName = path.basename(payload.filename);
        const candidatePath = path.join(WORKSPACE_DIR, 'tmp', safeName);
        if (!fs.existsSync(candidatePath)) {
          sendJson(res, 404, { error: `HAR file not found in tmp/: ${safeName}` });
          return;
        }
        harBuffer = fs.readFileSync(candidatePath);
        filename = safeName;
      } else {
        sendJson(res, 400, { error: 'Provide filename (in tmp/), rawHarText, or base64Data' });
        return;
      }

      const extraction = parseHarPricelistAndStations({
        harBuffer,
        filename,
        defaultCardOwner: payload.cardOwner || 'Octopus Electroverse'
      });

      let importedPrices = 0;
      let importedStations = 0;
      if (payload.autoImport && extraction.stations.length > 0) {
        for (const st of extraction.stations) {
          const exists = state.stations.some(
            (existing) =>
              existing.id === st.id ||
              (Math.abs(existing.lat - st.lat) < 0.0012 && Math.abs(existing.lng - st.lng) < 0.0012)
          );
          if (!exists) {
            state.stations.push(st);
            importedStations++;
          }
        }

        state.version += 1;
        saveState();
      }

      sendJson(res, 200, {
        ...extraction,
        ok: true,
        notice: 'Čítanie lokálnych cenníkov zo súborov bolo odstránené. Povolené sú výhradne online ceny nie staršie ako 30 dní.',
        importedPrices: 0,
        importedStations,
        totalPrices: state.prices.length,
        totalStations: state.stations.length,
        version: state.version
      });
      return;
    }

    // ========================================================================
    // 8c. GET /api/geocode & GET /api/reverse-geocode (Address, Town, Street & GPS)
    // ========================================================================
    if (pathname === '/api/geocode' && req.method === 'GET') {
      const q = String(query.q || '').trim();
      const geo = await geocodeAddressOrTown(q, state.stations, { limit: Number(query.limit) || 10 });

      let newlyAddedStations = 0;
      if (query.autoSyncStations === 'true' && geo.results.length > 0) {
        const top = geo.results[0];
        try {
          const multi = await fetchMultiProviderStations({
            lat: top.lat,
            lng: top.lng,
            radiusKm: 12,
            forceRefresh: false
          });
          for (const st of multi.downloaded) {
            const exists = state.stations.some(
              (ex) => ex.id === st.id || (Math.abs(ex.lat - st.lat) < 0.001 && Math.abs(ex.lng - st.lng) < 0.001)
            );
            if (!exists) {
              state.stations.push(st);
              newlyAddedStations++;
            }
          }
          if (newlyAddedStations > 0) {
            state.version += 1;
            saveState();
          }
        } catch (_) {}
      }

      sendJson(res, 200, {
        ...geo,
        newlyAddedStations,
        totalStations: state.stations.length
      });
      return;
    }

    if (pathname === '/api/reverse-geocode' && req.method === 'GET') {
      const lat = Number(query.lat);
      const lng = Number(query.lng);
      const rev = await reverseGeocodeCoordinates(lat, lng, state.stations);

      let newlyAddedStations = 0;
      if (query.autoSyncStations === 'true' && Number.isFinite(lat) && Number.isFinite(lng)) {
        try {
          const multi = await fetchMultiProviderStations({ lat, lng, radiusKm: 12, forceRefresh: false });
          for (const st of multi.downloaded) {
            const exists = state.stations.some(
              (ex) => ex.id === st.id || (Math.abs(ex.lat - st.lat) < 0.001 && Math.abs(ex.lng - st.lng) < 0.001)
            );
            if (!exists) {
              state.stations.push(st);
              newlyAddedStations++;
            }
          }
          if (newlyAddedStations > 0) {
            state.version += 1;
            saveState();
          }
        } catch (_) {}
      }

      sendJson(res, 200, {
        ...rev,
        lat,
        lng,
        newlyAddedStations,
        totalStations: state.stations.length
      });
      return;
    }

    // ========================================================================
    // 9. POST /api/ai/parse-pdf (Permanently deleted: only online prices from last 30 days allowed)
    // ========================================================================
    if (pathname === '/api/ai/parse-pdf' && req.method === 'POST') {
      sendJson(res, 410, {
        ok: false,
        error: 'Čítanie lokálnych cenníkov zo súborov vytvorených v minulosti bolo natrvalo odstránené. Povolené sú výhradne online ceny nie staršie ako 30 dní.',
        disabled: true,
        rows: [],
        rowCount: 0
      });
      return;
    }

    // ========================================================================
    // 10. POST /api/ai/chat
    // ========================================================================
    if (pathname === '/api/ai/chat' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const response = await chatWithAgent({
        message: payload.message,
        prices: state.prices,
        currencyRates: state.currencyRates
      });
      sendJson(res, 200, response);
      return;
    }

    // ========================================================================
    // 11. GET & POST /api/ai/config (POST requires Admin)
    // ========================================================================
    if (pathname === '/api/ai/config') {
      if (req.method === 'GET') {
        const status = await checkOllamaStatus();
        sendJson(res, 200, {
          ...status,
          currencyRates: state.currencyRates,
          stationProviders: getStationProvidersStatus()
        });
        return;
      }
      if (req.method === 'POST') {
        const admin = requireAdmin(req, res);
        if (!admin) return;

        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        if (payload.ollama) {
          updateOllamaConfig(payload.ollama);
        }
        if (payload.currencyRates) {
          if (Number(payload.currencyRates.CZK) > 0) state.currencyRates.CZK = Number(payload.currencyRates.CZK);
          if (Number(payload.currencyRates.PLN) > 0) state.currencyRates.PLN = Number(payload.currencyRates.PLN);
          if (Number(payload.currencyRates.GBP) > 0) state.currencyRates.GBP = Number(payload.currencyRates.GBP);
          if (Number(payload.currencyRates.CHF) > 0) state.currencyRates.CHF = Number(payload.currencyRates.CHF);
        }
        if (payload.stationProviders) {
          updateStationProvidersConfig(payload.stationProviders);
        }
        saveState();
        const status = await checkOllamaStatus();
        sendJson(res, 200, {
          ...status,
          currencyRates: state.currencyRates,
          stationProviders: getStationProvidersStatus()
        });
        return;
      }
    }

    // ========================================================================
    // 12. GET & POST /api/stations/providers (Multi-Provider Status & Keys)
    // ========================================================================
    if (pathname === '/api/stations/providers') {
      if (req.method === 'GET') {
        sendJson(res, 200, getStationProvidersStatus());
        return;
      }
      if (req.method === 'POST') {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        const updated = updateStationProvidersConfig(payload);
        saveState();
        sendJson(res, 200, updated);
        return;
      }
    }

    // ========================================================================
    // 12b. MODULAR DIVIDED EV INFRASTRUCTURE ARCHITECTURE:
    //   Part 1: EU Open Data Catalog Discovery (`/api/eu-data/catalog`)
    //   Part 2: Static Charging Points Registry (`/api/charging-points`, `/summary`, `/sync`)
    //   Part 3: Dynamic Charging Point Live Status (`/api/charging-points/status`, `/:id/status`, `/status/refresh`)
    // ========================================================================
    if (pathname === '/api/eu-data/catalog' && req.method === 'GET') {
      recordProviderCall('data_europa_eu');
      const catalog = await discoverEuDataPortalDatasets({
        country: query.country || 'CZ',
        query: query.q || '',
        limit: Number(query.limit) || 10,
        force: query.force === 'true'
      });
      sendJson(res, 200, catalog);
      return;
    }

    if (pathname === '/api/charging-points/summary' && req.method === 'GET') {
      sendJson(res, 200, {
        stationSchemaVersion: STATION_SEED_VERSION,
        updatedAt: state.updatedAt,
        ...getChargingPointsSummary(state.stations)
      });
      return;
    }

    if (pathname === '/api/charging-points' && req.method === 'GET') {
      const result = queryChargingPoints(state.stations, query);
      if (query.enrichPrices === 'true') {
        result.chargingPoints = enrichStationsWithBestPrices(result.chargingPoints, query);
      }
      sendJson(res, 200, {
        stationSchemaVersion: STATION_SEED_VERSION,
        ...result
      });
      return;
    }

    if (pathname === '/api/charging-points/sync' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const keys = getApiProviderKeys();
      const syncReport = await syncChargingPointsModular(state.stations, {
        countries: payload.countries || payload.country || ['CZ', 'SK'],
        sources: payload.sources || ['data.europa.eu', 'openchargemap'],
        maxPerCountry: Number(payload.maxPerCountry) || 500,
        ocmApiKey: keys.ocmApiKey,
        normalizeNetworkName,
        syncOnlineNationalRegistries
      });
      if (syncReport.addedCount > 0 || syncReport.updatedCount > 0) {
        state.version += 1;
        saveState();
      }
      sendJson(res, 200, {
        status: 'ok',
        version: state.version,
        stationSchemaVersion: STATION_SEED_VERSION,
        ...syncReport
      });
      return;
    }

    if (pathname === '/api/charging-points/status' && req.method === 'GET') {
      const snapshot = getChargingPointsStatusSnapshot(state.stations, query);
      sendJson(res, 200, snapshot);
      return;
    }

    if (pathname === '/api/charging-points/status/refresh' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const keys = getApiProviderKeys();
      const refreshed = await refreshChargingPointsLiveStatus(state.stations, {
        stationId: payload.stationId || null,
        ids: payload.ids || '',
        country: payload.country || '',
        bbox: payload.bbox || '',
        limit: Number(payload.limit) || 600,
        tomtomApiKey: keys.tomtomApiKey,
        ocmApiKey: keys.ocmApiKey,
        canCallProvider,
        recordProviderCall
      });
      const snapshot = getChargingPointsStatusSnapshot(refreshed.stations, {
        limit: refreshed.stations.length || 1
      });
      sendJson(res, 200, {
        status: 'ok',
        updatedCount: refreshed.updatedCount,
        liveApiUpdatedCount: refreshed.liveApiUpdatedCount,
        summary: snapshot.summary,
        statuses: snapshot.statuses,
        station: payload.stationId ? getSingleChargingPointDetailedStatus(refreshed.stations[0]) : undefined,
        timestamp: new Date().toISOString()
      });
      return;
    }

    if (
      pathname.startsWith('/api/charging-points/') &&
      pathname.endsWith('/status') &&
      pathname !== '/api/charging-points/status' &&
      req.method === 'GET'
    ) {
      const middle = pathname.slice('/api/charging-points/'.length, -'/status'.length);
      const stationId = decodeURIComponent(middle);
      const st = state.stations.find((s) => String(s.id) === String(stationId));
      if (!st) {
        sendJson(res, 404, { error: `Charging station ${stationId} not found` });
        return;
      }
      if (query.refresh === 'true') {
        const keys = getApiProviderKeys();
        await refreshChargingPointsLiveStatus(state.stations, {
          stationId,
          tomtomApiKey: keys.tomtomApiKey,
          ocmApiKey: keys.ocmApiKey,
          canCallProvider,
          recordProviderCall
        });
      }
      sendJson(res, 200, getSingleChargingPointDetailedStatus(st));
      return;
    }

    // ========================================================================
    // 13. GET & POST /api/stations (POST requires Admin)
    // ========================================================================
    if (pathname === '/api/stations' && req.method === 'GET') {
      let stations = [...state.stations];
      if (query.country) {
        const allowed = parseMultiList(query.country).map((c) => c.toUpperCase());
        if (allowed.length > 0) {
          stations = stations.filter((s) => allowed.includes(String(s.country || '').toUpperCase()));
        }
      }
      if (query.network) {
        const allowedNet = parseMultiList(query.network).map((n) => n.toLowerCase());
        if (allowedNet.length > 0) {
          stations = stations.filter((s) => allowedNet.includes(String(s.network || '').toLowerCase()));
        }
      }
      if (query.onlyAvailable === 'true') {
        stations = stations.filter((s) => Number(s.freePorts) > 0);
      }

      const minPower = Number(query.minPowerKw != null ? query.minPowerKw : query.minPower);
      if (Number.isFinite(minPower) && minPower > 0) {
        stations = stations.filter((s) => {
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
        stations = stations.filter((s) => (Number(s.maxPowerKw) || 0) <= maxPower);
      }

      const rawSpeed = String(query.technology || query.speed || '').toUpperCase();
      const speedList = rawSpeed.split(',').map((s) => s.trim()).filter(Boolean);
      if (speedList.length > 0 && !speedList.includes('ALL')) {
        stations = stations.filter((s) => {
          const maxP = Number(s.maxPowerKw) || 0;
          const techs = Array.isArray(s.technologies) ? s.technologies.map((t) => String(t).toUpperCase()) : [];
          const hasPorts = Array.isArray(s.ports) && s.ports.length > 0;
          const hasAcOnly = techs.length > 0 && techs.every((t) => t === 'AC');
          const hasDcTech = techs.includes('DC') || techs.includes('UFC');
          const hasDcPort = hasPorts && s.ports.some((p) => {
            const pt = String(p.technology || '').toUpperCase();
            return pt === 'DC' || pt === 'UFC' || (pt !== 'AC' && Number(p.powerKw) >= 50);
          });
          const hasAcPort = hasPorts && s.ports.some((p) => {
            const pt = String(p.technology || '').toUpperCase();
            return pt === 'AC' || (pt !== 'DC' && pt !== 'UFC' && Number(p.powerKw) <= 43);
          });

          return speedList.some((reqSpeed) => {
            if (reqSpeed === 'AC' || reqSpeed === 'SLOW') {
              return techs.includes('AC') || hasAcPort || (!hasDcTech && maxP <= 43);
            }
            if (reqSpeed === 'DC' || reqSpeed === 'FAST') {
              if (hasAcOnly && !hasDcPort) return false;
              return hasDcTech || hasDcPort || (!techs.length && maxP >= 50);
            }
            if (reqSpeed === 'UFC' || reqSpeed === 'HPC' || reqSpeed === 'ULTRA') {
              if (hasAcOnly && !hasDcPort) return false;
              return techs.includes('UFC') || (hasPorts && s.ports.some((p) => String(p.technology || '').toUpperCase() === 'UFC' || Number(p.powerKw) >= 150)) || (!techs.length && maxP >= 150);
            }
            if (reqSpeed === 'DC_50' || reqSpeed === 'DO_50') {
              if (hasAcOnly && !hasDcPort) return false;
              return (hasDcTech || hasDcPort || maxP >= 40) && maxP <= 50;
            }
            if (reqSpeed === 'DC_100' || reqSpeed === 'DO_100') {
              if (hasAcOnly && !hasDcPort) return false;
              return (hasDcTech || hasDcPort || maxP >= 40) && maxP > 50 && maxP <= 100;
            }
            if (reqSpeed === 'DC_150' || reqSpeed === 'DO_150') {
              if (hasAcOnly && !hasDcPort) return false;
              return (hasDcTech || hasDcPort || maxP >= 40) && maxP > 100 && maxP <= 150;
            }
            if (reqSpeed === 'DC_200' || reqSpeed === 'DO_200') {
              if (hasAcOnly && !hasDcPort) return false;
              return (hasDcTech || hasDcPort || maxP >= 40) && maxP > 150 && maxP <= 200;
            }
            if (reqSpeed === 'DC_GT200' || reqSpeed === 'NAD_200' || reqSpeed === 'GT_200') {
              if (hasAcOnly && !hasDcPort) return false;
              return (hasDcTech || hasDcPort || maxP >= 40) && maxP > 200;
            }
            if (reqSpeed === 'KW_50' || reqSpeed === '50+' || reqSpeed === '50') {
              if (hasAcOnly && !hasDcPort) return false;
              return maxP >= 50 || hasDcPort;
            }
            if (reqSpeed === 'KW_150' || reqSpeed === '150+' || reqSpeed === '150') {
              if (hasAcOnly && !hasDcPort) return false;
              return maxP >= 150 || (hasPorts && s.ports.some((p) => Number(p.powerKw) >= 150));
            }
            if (reqSpeed === 'KW_300' || reqSpeed === '300+' || reqSpeed === '300') {
              if (hasAcOnly && !hasDcPort) return false;
              return maxP >= 300 || (hasPorts && s.ports.some((p) => Number(p.powerKw) >= 300));
            }
            return techs.includes(reqSpeed);
          });
        });
      }

      if (query.q) {
        const qNorm = stripDiacritics(query.q);
        stations = stations.filter((s) =>
          stripDiacritics(`${s.name} ${s.address} ${s.city} ${s.network}`).includes(qNorm)
        );
      }

      const nearLat = query.nearLat !== undefined ? Number(query.nearLat) : (query.lat !== undefined ? Number(query.lat) : NaN);
      const nearLng = query.nearLng !== undefined ? Number(query.nearLng) : (query.lng !== undefined ? Number(query.lng) : NaN);
      const radiusKm = Number(query.radiusKm) || 0;
      if (Number.isFinite(nearLat) && Number.isFinite(nearLng)) {
        stations = stations
          .map((s) => ({
            ...s,
            distanceKm: Number(haversineKm(nearLat, nearLng, s.lat, s.lng).toFixed(2))
          }))
          .filter((s) => (radiusKm > 0 ? s.distanceKm <= radiusKm : true))
          .sort((a, b) => a.distanceKm - b.distanceKm);

        if (query.dedup !== 'false') {
          const deduped = [];
          for (const st of stations) {
            const dupIdx = deduped.findIndex((d) => {
              const dLat = Math.abs(d.lat - st.lat);
              const dLng = Math.abs(d.lng - st.lng);
              if (dLat >= 0.0012 || dLng >= 0.0018) return false;

              // Close physical proximity (< ~45 meters): definitely same physical charging site
              if (dLat < 0.0004 && dLng < 0.00055) return true;

              const op1 = String(d.operator || d.network || '').toLowerCase();
              const op2 = String(st.operator || st.network || '').toLowerCase();
              const nm1 = String(d.name || '').toLowerCase();
              const nm2 = String(st.name || '').toLowerCase();

              const isGen1 = !op1 || op1.includes('ostatn') || op1.includes('nezávisl') || op1.includes('unknown');
              const isGen2 = !op2 || op2.includes('ostatn') || op2.includes('nezávisl') || op2.includes('unknown');

              // Within ~40m: generic operator or operator match
              if (dLat < 0.0004 && dLng < 0.0006) {
                if (isGen1 || isGen2 || op1 === op2 || op1.includes(op2.slice(0, 5)) || op2.includes(op1.slice(0, 5))) {
                  return true;
                }
              }

              // Within ~120m: same brand/operator (e.g. Lidl, Kaufland, Supercharger, Tesla, PRE POINT, ČEZ, E.ON)
              const brandPatterns = ['lidl', 'kaufland', 'supercharger', 'tesla', 'ionity', 'cez', 'čez', 'pre', 'e.on', 'eon', 'zse'];
              for (const bp of brandPatterns) {
                const m1 = op1.includes(bp) || nm1.includes(bp);
                const m2 = op2.includes(bp) || nm2.includes(bp);
                if (m1 && m2) return true;
              }

              return false;
            });

            if (dupIdx === -1) {
              deduped.push(st);
            } else {
              const existing = deduped[dupIdx];
              const isExistingAbrp = String(existing.id).startsWith('ABRP_');
              const isNewAbrp = String(st.id).startsWith('ABRP_');
              if (!isExistingAbrp && isNewAbrp) {
                // Prefer ABRP station because it matches ABRP map markers and has live status
                deduped[dupIdx] = { ...st, distanceKm: Math.min(existing.distanceKm || Infinity, st.distanceKm || Infinity) };
              } else if (isExistingAbrp && !isNewAbrp) {
                if (!existing.address && st.address) existing.address = st.address;
                const exOp = String(existing.operator || existing.network || '').toLowerCase();
                const isExGen = !exOp || exOp.includes('ostatn') || exOp.includes('nezávisl') || exOp.includes('unknown');
                const newOp = st.operator || st.network;
                if (isExGen && newOp) {
                  existing.operator = newOp;
                  existing.network = newOp;
                  existing.networkName = newOp;
                }
                if ((!existing.ports || existing.ports.length === 0) && Array.isArray(st.ports) && st.ports.length > 0) {
                  existing.ports = st.ports;
                  existing.technologies = st.technologies;
                  existing.maxPowerKw = st.maxPowerKw;
                }
              } else {
                const opEx = String(existing.operator || existing.network || '').toLowerCase();
                const opNew = String(st.operator || st.network || '').toLowerCase();
                const isExGen = !opEx || opEx.includes('ostatn') || opEx.includes('nezávisl');
                const isNewGen = !opNew || opNew.includes('ostatn') || opNew.includes('nezávisl');
                if (isExGen && !isNewGen) {
                  deduped[dupIdx] = { ...st, distanceKm: existing.distanceKm };
                }
              }
            }
          }
          stations = deduped;
        }
      }

      const limit = Number(query.limit) || 0;
      let finalStations = stations;
      if (limit > 0 && finalStations.length > limit) {
        finalStations = finalStations.slice(0, limit);
      }

      const enriched = enrichStationsWithBestPrices(finalStations, query);
      sendJson(res, 200, {
        total: enriched.length,
        stations: enriched
      });
      return;
    }

    if (pathname === '/api/stations/bulk' && req.method === 'POST') {
      const admin = requireAdmin(req, res);
      if (!admin) return;
      const bodyBuf = await readRequestBody(req, 30 * 1024 * 1024);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const incoming = Array.isArray(payload.stations) ? payload.stations : [];
      let addedCount = 0;
      for (const st of incoming) {
        if (!Number.isFinite(Number(st.lat)) || !Number.isFinite(Number(st.lng))) continue;
        const exists = state.stations.some(
          (ex) => ex.id === st.id || (Math.abs(ex.lat - st.lat) < 0.0012 && Math.abs(ex.lng - st.lng) < 0.0012)
        );
        if (!exists) {
          state.stations.push(st);
          addedCount++;
        }
      }
      if (addedCount > 0) {
        state.version += 1;
        saveState();
      }
      sendJson(res, 200, { status: 'ok', addedCount, totalStations: state.stations.length, version: state.version });
      return;
    }

    if (pathname === '/api/stations' && req.method === 'POST') {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const id = `custom-st-${Date.now()}`;
      const maxPowerKw = Number(payload.maxPowerKw) || 150;
      const technologies = Array.isArray(payload.technologies) ? payload.technologies : ['AC', 'DC', 'UFC'];
      const stalls = Number(payload.stalls) || 4;
      const portInfo = buildStationPorts(id, maxPowerKw, technologies, stalls);

      const newStation = {
        id,
        name: String(payload.name || 'Nová nabíjacia stanica').trim(),
        network: String(payload.network || 'ZSE Drive').trim(),
        country: String(payload.country || 'SK').trim().toUpperCase(),
        city: String(payload.city || '').trim(),
        address: String(payload.address || '').trim(),
        lat: Number(payload.lat) || 48.1486,
        lng: Number(payload.lng) || 17.1077,
        maxPowerKw,
        technologies,
        stalls: portInfo.totalPorts,
        source: 'Admin Manual Entry',
        ...portInfo
      };
      state.stations.push(newStation);
      state.version += 1;
      saveState();
      sendJson(res, 201, { status: 'created', station: newStation, totalStations: state.stations.length });
      return;
    }

    // ========================================================================
    // 14. POST /api/stations/live-status (Real-time check of free vs occupied ports)
    // ========================================================================
    if (pathname === '/api/stations/live-status' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const updated = await refreshLivePortAvailability(state.stations, payload.stationId || null);
      const totalFreePorts = state.stations.reduce((sum, s) => sum + (Number(s.freePorts) || 0), 0);
      const totalPorts = state.stations.reduce((sum, s) => sum + (Number(s.totalPorts) || 0), 0);

      sendJson(res, 200, {
        status: 'ok',
        updatedStationsCount: updated.length,
        totalStations: state.stations.length,
        totalPorts,
        totalFreePorts,
        station: payload.stationId ? updated[0] || null : undefined,
        timestamp: new Date().toISOString()
      });
      return;
    }

    // ========================================================================
    // 15. POST /api/stations/refresh (Multi-Provider Fetch + Spatial Cache Shield)
    // ========================================================================
    if (pathname === '/api/stations/refresh' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const lat = Number(payload.lat) || 49.8;
      const lng = Number(payload.lng) || 15.5;
      const radiusKm = Number(payload.radiusKm) || 85;

      const multiResult = await fetchMultiProviderStations({
        lat,
        lng,
        radiusKm,
        forceRefresh: Boolean(payload.forceRefresh)
      });

      let addedCount = 0;
      for (const st of multiResult.downloaded) {
        const exists = state.stations.some(
          (existing) =>
            existing.id === st.id ||
            (Math.abs(existing.lat - st.lat) < 0.0012 && Math.abs(existing.lng - st.lng) < 0.0012)
        );
        if (!exists) {
          state.stations.push(st);
          addedCount++;
        }
      }

      if (addedCount > 0) {
        state.version += 1;
        saveState();
      }

      sendJson(res, 200, {
        status: 'ok',
        fromCache: multiResult.fromCache,
        providersUsed: multiResult.providersUsed,
        downloadedCount: multiResult.downloaded.length,
        addedCount,
        totalStations: state.stations.length,
        errors: multiResult.errors,
        providerStatus: multiResult.providerStatus
      });
      return;
    }

    // ========================================================================
    // 15b. Weekly / On-Demand Full Online Registry Sync (/api/stations/sync-online & /api/stations/sync-status)
    // ========================================================================
    if (pathname === '/api/stations/sync-status' && req.method === 'GET') {
      sendJson(res, 200, getRegistrySyncMeta());
      return;
    }

    if (pathname === '/api/stations/sync-online' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');

      if (payload.updateScheduleOnly) {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        const meta = updateRegistrySyncConfig({
          autoSyncEnabled: payload.autoSyncEnabled,
          intervalDays: payload.intervalDays
        });
        saveState();
        sendJson(res, 200, { status: 'schedule_updated', meta });
        return;
      }

      if (payload.intervalDays || typeof payload.autoSyncEnabled === 'boolean') {
        const user = authManager.getRequestUser(req);
        if (user && user.role === 'admin') {
          updateRegistrySyncConfig({
            autoSyncEnabled: payload.autoSyncEnabled,
            intervalDays: payload.intervalDays
          });
        }
      }

      const syncRes = await syncOnlineNationalRegistries(state.stations);
      if (!syncRes.skipped) {
        state.version += 1;
        saveState();
      }
      sendJson(res, 200, syncRes);
      return;
    }

    // ========================================================================
    // 15c. Octopus Electroverse Live Status & Authenticated Sync (/api/octopus/*)
    // ========================================================================
    if (pathname === '/api/octopus/status' && req.method === 'GET') {
      const liveProbe = query.live !== 'false';
      const report = await checkOctopusStatus({
        workspaceDir: WORKSPACE_DIR,
        prices: state.prices,
        liveProbe
      });
      sendJson(res, 200, report);
      return;
    }

    if (pathname === '/api/octopus/sync' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req, 15 * 1024 * 1024);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const result = await syncOctopusDataFromUserPayload({
        rawJsonText: payload.rawJsonText || '',
        locationPk: payload.locationPk || '',
        sessionCookie: payload.sessionCookie || '',
        bearerToken: payload.bearerToken || ''
      });
      sendJson(res, result.ok === false ? 403 : 200, result);
      return;
    }

    // ========================================================================
    // 15d. ABRP (A Better Routeplanner) Primary Infrastructure & Live Telemetry
    // ========================================================================
    if (pathname === '/api/abrp/stations' && req.method === 'GET') {
      const stations = queryAbrpStations({
        country: query.country || '',
        search: query.search || '',
        limit: Number(query.limit) || 200
      });
      sendJson(res, 200, {
        ok: true,
        count: stations.length,
        total: getAllAbrpStations().length,
        stations
      });
      return;
    }

    if (pathname === '/api/abrp/live' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const lat = Number(payload.lat) || 50.087;
      const lng = Number(payload.lng) || 14.421;
      const radiusMeters = Number(payload.radiusMeters) || 30000;
      const limit = Number(payload.limit) || 60;

      const liveRes = await fetchAbrpLiveNear(lat, lng, radiusMeters, limit);
      if (liveRes.ok && Array.isArray(liveRes.stations)) {
        let added = 0;
        const existingIds = new Set(state.stations.map((s) => s.id));
        for (const st of liveRes.stations) {
          if (!existingIds.has(st.id)) {
            state.stations.unshift(st);
            existingIds.add(st.id);
            added++;
          }
        }
        if (added > 0) {
          state.version += 1;
          saveState();
        }
      }
      sendJson(res, 200, liveRes);
      return;
    }

    if (pathname === '/api/abrp/status' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const chargerIds = Array.isArray(payload.chargerIds) ? payload.chargerIds : (payload.stationId ? [payload.stationId] : []);
      const statusRes = await fetchAbrpLiveStatus(chargerIds);
      sendJson(res, 200, statusRes);
      return;
    }

    if (pathname === '/api/abrp/reload' && req.method === 'POST') {
      const reloadRes = loadAbrpFromHar();
      if (reloadRes.ok) {
        const abrpList = getAllAbrpStations();
        const existingIds = new Set(state.stations.map((s) => s.id));
        let added = 0;
        for (const ast of abrpList) {
          if (!existingIds.has(ast.id)) {
            state.stations.unshift(ast);
            existingIds.add(ast.id);
            added++;
          }
        }
        if (added > 0) {
          state.version += 1;
          saveState();
        }
      }
      sendJson(res, 200, reloadRes);
      return;
    }

    if (pathname === '/api/abrp/auth' && req.method === 'GET') {
      const authStatus = getAbrpAuthStatus();
      sendJson(res, 200, authStatus);
      return;
    }

    if (pathname === '/api/abrp/auth/refresh' && req.method === 'POST') {
      const refreshRes = await refreshAbrpToken();
      sendJson(res, refreshRes.ok ? 200 : 400, refreshRes);
      return;
    }

    if (pathname === '/api/abrp/auth/sync' && (req.method === 'GET' || req.method === 'POST')) {
      const syncAuth = await ensureFreshAbrpSession();
      sendJson(res, 200, syncAuth);
      return;
    }

    if (pathname === '/api/abrp/auth/import' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const importRes = importAbrpToken(payload.token || payload);
      sendJson(res, importRes.ok ? 200 : 400, importRes);
      return;
    }

    if (pathname === '/api/abrp/auth/login-direct' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const loginRes = await loginWithAbrpPassword(payload.username || payload.email, payload.password);
      sendJson(res, loginRes.ok ? 200 : 400, loginRes);
      return;
    }

    // Proxy ABRP session user_visit to eliminate CORS status 0 in browser
    if (pathname.startsWith('/api/abrp/proxy/session') && (req.method === 'POST' || req.method === 'OPTIONS' || req.method === 'GET')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': '*'
      });
      res.end(JSON.stringify({ ok: true, status: 'acknowledged' }));
      return;
    }

    // Proxy ABRP SSE Live Telemetry stream (/2/tlm) to eliminate CORS status 0 in browser
    if (pathname === '/api/abrp/proxy/tlm' && (req.method === 'GET' || req.method === 'OPTIONS')) {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': '*'
        });
        res.end();
        return;
      }

      const upstreamUrl = `https://api.iternio.com/2/tlm${parsedUrl.search || ''}`;
      try {
        const authStatus = getAbrpAuthStatus();
        const apiKey = authStatus?.apiKey || 'f4128c06-5e39-4852-95f9-3286712a9f3a';
        const headers = {
          'Accept': 'text/event-stream',
          'x-api-key': apiKey,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        };
        if (authStatus?.idToken) {
          headers['authorization'] = `Bearer ${authStatus.idToken}`;
        }

        const upstreamRes = await fetch(upstreamUrl, { headers });
        res.writeHead(upstreamRes.status, {
          'Content-Type': upstreamRes.headers.get('content-type') || 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*'
        });

        if (upstreamRes.body) {
          const reader = upstreamRes.body.getReader();
          const pump = async () => {
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                res.write(value);
              }
            } catch (_) {} finally {
              res.end();
            }
          };
          pump();
          req.on('close', () => {
            try { reader.cancel(); } catch (_) {}
          });
        } else {
          res.end();
        }
      } catch (err) {
        res.writeHead(502, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
        res.end(`TLM proxy error: ${err.message}`);
      }
      return;
    }

    // ========================================================================
    // 15e. Multi-Card & Tariff Pricing Engine (ČEZ, PRE, Electroverse, Custom)
    // ========================================================================
    if (pathname === '/api/cards' && req.method === 'GET') {
      sendJson(res, 200, listCards());
      return;
    }

    if (pathname === '/api/cards/tariff' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const resTariff = updateCardTariff(payload.cardId, payload.tariffId);
      sendJson(res, resTariff.ok ? 200 : 400, resTariff);
      return;
    }

    if (pathname === '/api/cards/toggle' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const enabled = payload.enabled != null ? payload.enabled : payload.isActive;
      const resToggle = toggleCardActive(payload.cardId, enabled);
      sendJson(res, resToggle.ok ? 200 : 400, resToggle);
      return;
    }

    if (pathname === '/api/cards' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const addRes = addCustomCard(payload);
      sendJson(res, addRes.ok ? 201 : 400, addRes);
      return;
    }

    if (pathname.startsWith('/api/cards/') && req.method === 'DELETE') {
      const cardId = pathname.slice('/api/cards/'.length);
      const delRes = deleteCustomCard(cardId);
      sendJson(res, delRes.ok ? 200 : 400, delRes);
      return;
    }

    if (pathname === '/api/cards/compare' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      let st = payload.station;
      if (!st && payload.stationId) {
        st = state.stations.find((s) => String(s.id) === String(payload.stationId));
      }
      if (!st && (payload.network || payload.country)) {
        st = {
          id: payload.id || 'station-adhoc',
          name: payload.name || 'Nabíjacia stanica',
          network: payload.network || 'PRE POINT',
          country: payload.country || 'CZ',
          technologies: [payload.technology || 'DC']
        };
      }
      if (!st) {
        sendJson(res, 404, { ok: false, error: 'Stanica nenájdená' });
        return;
      }
      const sessionParams = payload.sessionParams ? { ...payload.sessionParams, ...payload } : payload;
      const comparison = compareCardsForStation(st, sessionParams);
      sendJson(res, 200, comparison);
      return;
    }

    // ========================================================================
    // 15e-2. Provider Accounts & Personalized Pricing Setup
    // ========================================================================
    if (pathname === '/api/provider-accounts' && req.method === 'GET') {
      sendJson(res, 200, {
        ok: true,
        providers: getSanitizedAccounts(),
        definitions: PROVIDER_DEFINITIONS,
        providerErrors: getActiveProviderErrors()
      });
      return;
    }

    if (pathname === '/api/provider-accounts/errors' && req.method === 'GET') {
      const activeErrors = getActiveProviderErrors();
      sendJson(res, 200, {
        ok: true,
        errors: activeErrors,
        providerErrors: activeErrors
      });
      return;
    }

    if (pathname === '/api/provider-accounts/clear-error' && req.method === 'POST') {
      try {
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        const providerId = payload.providerId || payload.id;
        if (providerId === 'all') {
          for (const d of PROVIDER_DEFINITIONS) clearProviderError(d.id);
          clearProviderError('abrp');
        } else if (providerId) {
          clearProviderError(providerId);
        }
        const activeErrors = getActiveProviderErrors();
        sendJson(res, 200, { ok: true, errors: activeErrors, providerErrors: activeErrors });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/provider-accounts/reset-cache' && req.method === 'POST') {
      try {
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        const providerId = payload.providerId || payload.id;

        // Clears all stored prices from persistent and in-memory cache
        const clearRes = clearPriceCache();

        if (providerId) {
          clearProviderError(providerId);
        }

        const activeErrors = getActiveProviderErrors();
        sendJson(res, 200, {
          ok: true,
          message: 'Všetky uložené ceny boli úspešne vymazané z pamäte.',
          cleared: clearRes,
          providerId: providerId || 'all',
          providerErrors: activeErrors
        });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/provider-accounts/report-error' && req.method === 'POST') {
      try {
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        const providerId = payload.providerId || payload.id;
        const error = payload.error || payload.message || 'Chyba sťahovania cien z aplikácie';
        if (providerId) {
          recordProviderError(providerId, error, payload.source || 'client');
        }
        const activeErrors = getActiveProviderErrors();
        sendJson(res, 200, { ok: true, errors: activeErrors, providerErrors: activeErrors });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/provider-accounts/login' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const providerId = payload.providerId || payload.id;
      if (!providerId) {
        sendJson(res, 400, { ok: false, error: 'Chýba providerId' });
        return;
      }
      const authResult = await authenticateProvider(providerId, payload);
      sendJson(res, authResult.ok ? 200 : 400, authResult);
      return;
    }

    if (pathname === '/api/provider-accounts/logout' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const providerId = payload.providerId || payload.id;
      if (!providerId) {
        sendJson(res, 400, { ok: false, error: 'Chýba providerId' });
        return;
      }
      const logoutResult = logoutProvider(providerId);
      sendJson(res, logoutResult.ok ? 200 : 400, logoutResult);
      return;
    }

    // Tesla OAuth Helper URL & PKCE generator
    if (pathname === '/api/tesla/oauth-helper' && req.method === 'GET') {
      try {
        const customClientId = query?.clientId || parsedUrl.searchParams.get('clientId') || null;
        const customRedirectUri = query?.redirectUri || parsedUrl.searchParams.get('redirectUri') || null;
        const oauthParams = generateTeslaOAuthParams({ clientId: customClientId, redirectUri: customRedirectUri });
        sendJson(res, 200, { ok: true, ...oauthParams });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    // Tesla Code Exchange
    if (pathname === '/api/tesla/exchange-code' && req.method === 'POST') {
      try {
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        const { code, codeVerifier, clientId, clientSecret, redirectUri } = payload;
        const result = await exchangeTeslaCode(code, codeVerifier, { clientId, clientSecret, redirectUri });
        sendJson(res, result.ok ? 200 : 400, result);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    // Tesla Refresh Token
    if (pathname === '/api/tesla/refresh-token' && req.method === 'POST') {
      try {
        const bodyBuf = await readRequestBody(req);
        const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
        const accounts = loadAccounts();
        const storedRefresh = accounts?.tesla_supercharger?.refreshToken;
        const refreshToken = payload.refreshToken || storedRefresh;
        if (!refreshToken) {
          sendJson(res, 400, { ok: false, error: 'Chýba Tesla refresh token (nie je zadaný ani uložený v účte)' });
          return;
        }
        const refreshed = await refreshTeslaToken(refreshToken, {
          clientId: payload.clientId,
          clientSecret: payload.clientSecret
        });
        if (accounts?.tesla_supercharger) {
          accounts.tesla_supercharger.token = refreshed.accessToken;
          if (refreshed.refreshToken) accounts.tesla_supercharger.refreshToken = refreshed.refreshToken;
          accounts.tesla_supercharger.lastSync = new Date().toISOString();
          accounts.tesla_supercharger.statusMessage = 'Tesla Access Token bol úspešne obnovený cez Refresh Token.';
          const fsAcc = require('fs');
          const pathAcc = require('path');
          fsAcc.writeFileSync(
            pathAcc.resolve(__dirname, '../data/provider_accounts.json'),
            JSON.stringify(accounts, null, 2),
            'utf8'
          );
        }
        sendJson(res, 200, { ok: true, accessToken: refreshed.accessToken, expiresIn: refreshed.expiresIn });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    // Tesla Live Site Pricing
    if (pathname === '/api/tesla/live-site-pricing' && req.method === 'GET') {
      try {
        const siteId = parsedUrl.searchParams.get('siteId');
        const vehicleMakeType = parsedUrl.searchParams.get('vehicleMakeType') || 'TESLA';
        if (!siteId) {
          sendJson(res, 400, { ok: false, error: 'Chýba parameter siteId' });
          return;
        }
        const pricingRes = await fetchTeslaLivePricing(siteId, vehicleMakeType);
        sendJson(res, pricingRes.ok ? 200 : 400, pricingRes);
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    // ========================================================================
    // 15f. Station Price Cache & 30-Day Multi-Operator Best Price Engine
    // ========================================================================
    if (pathname === '/api/stations/prices/cache' && req.method === 'GET') {
      const days = Number(query.days) || DEFAULT_CACHE_DAYS;
      const status = getPriceCacheStatus(days);
      sendJson(res, 200, status);
      return;
    }

    if (pathname === '/api/stations/prices/cache' && req.method === 'DELETE') {
      const clearRes = clearPriceCache();
      sendJson(res, 200, clearRes);
      return;
    }

    if (pathname === '/api/stations/prices/online' && req.method === 'POST') {
      const bodyBuf = await readRequestBody(req, 10 * 1024 * 1024);
      const payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      const stId = payload.stationId || payload.id;
      if (!stId) {
        sendJson(res, 400, { ok: false, error: 'Chýba stationId' });
        return;
      }
      const saved = saveOnlinePriceToCache(stId, payload);
      sendJson(res, 200, { ok: true, saved });
      return;
    }

    if (pathname === '/api/stations/prices/resolve' && req.method === 'POST') {
      let payload = {};
      try {
        const bodyBuf = await readRequestBody(req, 25 * 1024 * 1024);
        payload = JSON.parse(bodyBuf.toString('utf8') || '{}');
      } catch (err) {
        sendJson(res, 400, { error: 'Neplatný payload alebo prekročená veľkosť: ' + err.message });
        return;
      }
      const days = Number(payload.days || payload.maxAgeDays) || DEFAULT_CACHE_DAYS;
      const sessionParams = payload.sessionParams || payload;

      if (Array.isArray(payload.stations) && payload.stations.length > 0) {
        const batchRes = batchResolveBestPrices(payload.stations, sessionParams, days);
        sendJson(res, 200, batchRes);
        return;
      }

      if (payload.station) {
        const singleRes = resolveStationBestPrice(payload.station, sessionParams, days);
        sendJson(res, 200, { ok: true, ...singleRes, providerErrors: getActiveProviderErrors() });
        return;
      }

      if (payload.stationId) {
        const st = state.stations.find((s) => String(s.id) === String(payload.stationId));
        if (!st) {
          sendJson(res, 404, { ok: false, error: 'Stanica nebola nájdená' });
          return;
        }
        const singleRes = resolveStationBestPrice(st, sessionParams, days);
        sendJson(res, 200, { ok: true, ...singleRes });
        return;
      }

      sendJson(res, 400, { error: 'Chýba stanica alebo zoznam staníc' });
      return;
    }

    // ========================================================================
    // 16. GET /api/export/xlsx & /api/export/csv
    // ========================================================================
    if (pathname === '/api/export/xlsx' && req.method === 'GET') {
      const xlsxBuf = generateXlsxBuffer(state.prices);
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="Tabulka.xlsx"',
        'Content-Length': xlsxBuf.length
      });
      res.end(xlsxBuf);
      return;
    }

    if (pathname === '/api/export/csv' && req.method === 'GET') {
      const csvStr = generateCsvString(state.prices);
      const csvBuf = Buffer.from(csvStr, 'utf8');
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="Tabulka.csv"',
        'Content-Length': csvBuf.length
      });
      res.end(csvBuf);
      return;
    }

    // 16. Server-Side ABRP Unified Screen (Zero Iframe!) & Static Asset Proxy
    // Primary View: Root URL '/' directly loads ABRP with HUD.
    // Secondary View: Settings and tables are available at '/settings', '/prehlad' or '?view=settings'
    if (
      (pathname === '/' ||
       pathname === '/tesla' ||
       pathname === '/abrp' ||
       pathname === '/abrp/' ||
       pathname === '/ChargingPrices' ||
       pathname === '/ChargingPrices/' ||
       pathname === '/ChargingPrice' ||
       pathname === '/ChargingPrice/') &&
      req.method === 'GET' &&
      query.view !== 'settings' &&
      query.view !== 'dashboard' &&
      query.view !== 'prehlad'
    ) {
      await serveMappedAbrpScreen(req, res, parsedUrl, { includeHud: true });
      return;
    }

    if (
      (pathname === '/settings' || pathname === '/prehlad' || pathname === '/dashboard') &&
      req.method === 'GET'
    ) {
      serveStaticFile('/index.html', res);
      return;
    }

    if (pathname === '/abrp-mapped' && req.method === 'GET') {
      const includeHud = query.hud !== '0' && query.no_hud !== '1';
      await serveMappedAbrpScreen(req, res, parsedUrl, { includeHud });
      return;
    }

    if (isAbrpAssetPath(pathname) && (req.method === 'GET' || req.method === 'HEAD')) {
      await proxyAbrpAsset(pathname, parsedUrl.search, res, req.method);
      return;
    }

    serveStaticFile(pathname, res);
  } catch (err) {
    sendJson(res, 500, {
      error: err.message || 'Internal Server Error'
    });
  }
});

// Background Schedulers (.unref() so test runners exit cleanly):
//  1) Official ČNB Daily Exchange Rates refresh (on startup + every 6 hours)
//  2) Weekly Full Online Charging Station Registry Sync (checks hourly if nextScheduledSyncAt is due)
refreshCnbRates({ force: false, dataDir: DATA_DIR })
  .then((cnb) => {
    if (cnb && cnb.live) {
      state.currencyRates = { ...state.currencyRates, ...cnb.unitsPerEur };
    }
  })
  .catch(() => {});

const cnbTimer = setInterval(async () => {
  try {
    const cnb = await refreshCnbRates({ force: true, dataDir: DATA_DIR });
    if (cnb && cnb.live) {
      state.currencyRates = { ...state.currencyRates, ...cnb.unitsPerEur };
      saveState();
    }
  } catch (_) {}
}, 6 * 60 * 60 * 1000);
if (typeof cnbTimer.unref === 'function') cnbTimer.unref();

const weeklyStationsTimer = setInterval(async () => {
  try {
    const meta = getRegistrySyncMeta();
    if (!meta.autoSyncEnabled || meta.syncInProgress) return;
    const dueMs = meta.nextScheduledSyncAt ? new Date(meta.nextScheduledSyncAt).getTime() : 0;
    if (Date.now() >= dueMs) {
      console.log('[Weekly Station Sync] Scheduled online registry refresh triggered...');
      const res = await syncOnlineNationalRegistries(state.stations);
      if (!res.skipped) {
        state.version += 1;
        saveState();
        console.log(`[Weekly Station Sync] Completed: ${res.totalStations} total stations (+${res.addedCount} new).`);
      }
    }
  } catch (_) {}
}, 60 * 60 * 1000);
if (typeof weeklyStationsTimer.unref === 'function') weeklyStationsTimer.unref();

if (require.main === module) {
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[EV Charging Optimizer] Port ${PORT} is already in use (another server instance is already running at http://localhost:${PORT}).`);
      console.error(`[EV Charging Optimizer] Open http://localhost:${PORT} in your browser, or run with a different port: set PORT=3001 && npm start`);
      process.exit(1);
    }
    throw err;
  });

  server.listen(PORT, HOST, () => {
    const cpSummary = getChargingPointsSummary(state.stations);
    const czRow = cpSummary.countries.find((c) => c.country === 'CZ');
    console.log(`[EV Charging Optimizer] Server running at http://localhost:${PORT} (bound to ${HOST}:${PORT})`);
    console.log(
      `[EV Charging Optimizer] Loaded ${state.prices.length} pricing rows and ${cpSummary.totalStations} stations (${cpSummary.totalChargingPoints} charging points; CZ: ${czRow?.stationsCount || 0} stations / ${czRow?.chargingPointsCount || 0} charging points).`
    );
  });
}

module.exports = { server, state, calculateBestPrices, authManager };
