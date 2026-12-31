/* eslint-env browser */
'use strict';

const I18N = {
  sk: {
    appTitle: 'Charging Prices',
    appSubtitle: 'EU NAP/NAPCORE • OpenChargeMap • TomTom • HERE • Offline-First',
    btnSync: 'Sync / Offline',
    btnTeslaMode: '🚗 ABRP + Tesla HUD',
    profileLabel: 'Moje karty a tarify (Viac operátorov naraz):',
    colCountry: 'Krajina / Región',
    colCategory: 'Kategória',
    colCardOwner: '1. Vlastník karty / Služba',
    colNetwork: 'Predvolená Nabíjacia sieť / Partner',
    colTariff: '2. Tarif / Program pre túto kartu',
    colTechnology: 'Technológia / Výkon',
    btnSaveProfile: '💾 Uložiť profil',
    btnResetProfile: '✕ Vymazať',
    tabBestPrice: 'Najlepšia cena nabíjania',
    tabMap: 'Mapa staníc, Adresy & GPS',
    tabTable: 'Tabuľka cenníkov (Tabulka.xlsx)',
    tabAi: 'AI Agent, PDF & HAR',
    tabAdmin: 'Admin, Účty & API',
    calcTitle: 'Parametre nabíjania',
    btnUseProfile: 'Použiť moje karty',
    lblKwh: 'Objem energie (kWh)',
    lblMinutes: 'Čas pripojenia (min)',
    lblIncludeVat: 'Ceny s DPH',
    lblIncludeMonthly: 'Započítať paušál (4 nab./mes.)',
    btnFindBest: 'Vypočítať najlepšiu cenu',
    rankedTitle: 'Poradie najvýhodnejších taríf a kariet',
    globalSearchLabel: 'Vyhľadať adresu, ulicu, mesto alebo stanicu:',
    btnSearchAddress: 'Hľadať adresu',
    btnMyLocation: 'GPS Poloha',
    btnDownloadOsm: 'Sync API v okolí',
    stationsListTitle: 'Stanice, Voľné porty & Cena',
    tableTitle: 'Finálna tabuľka cenníkov (14 stĺpcov podľa Tabulka.xlsx)',
    tableSubtitle: 'Filtrovanie podľa ľubovoľného atribútu alebo viacerých kariet z profilu • Priamy export do Excelu (.xlsx / .csv)',
    btnFilterByProfile: 'Filtrovať podľa mojich kariet a taríf',
    btnClearFilters: 'Zobraziť všetky',
    pdfAgentTitle: 'AI Extrakcia PDF Cenníkov do Tabulka.xlsx',
    pdfAgentDesc: 'Nahrajte ľubovoľný PDF cenník operátora alebo vyberte súbor z priečinka tmp/*.pdf. AI Agent prečíta cenník a vytvorí riadky vo formáte Tabulka.xlsx.',
    lblSelectTmpPdf: '1. Vybrať existujúci cenník z tmp/*.pdf',
    dropzoneTitle: '2. Alebo presuňte nový PDF cenník operátora sem (Click / Drag & Drop)',
    aiChatTitle: 'AI Agent Poradca pre Nabíjanie'
  },
  cs: {
    appTitle: 'Charging Prices',
    appSubtitle: 'EU NAP/NAPCORE • OpenChargeMap • TomTom • HERE • Offline-First',
    btnSync: 'Sync / Offline',
    btnTeslaMode: '🚗 ABRP + Tesla HUD',
    profileLabel: 'Moje karty a tarify (Více operátorů najednou):',
    colCountry: 'Země / Region',
    colCategory: 'Kategorie',
    colCardOwner: '1. Vlastník karty / Služba',
    colNetwork: 'Výchozí Nabíjecí síť / Partner',
    colTariff: '2. Tarif / Program pro tuto kartu',
    colTechnology: 'Technologie / Výkon',
    btnSaveProfile: '💾 Uložit profil',
    btnResetProfile: '✕ Vymazat',
    tabBestPrice: 'Nejlepší cena nabíjení',
    tabMap: 'Mapa stanic, Adresy & GPS',
    tabTable: 'Tabulka ceníků (Tabulka.xlsx)',
    tabAi: 'AI Agent, PDF & HAR',
    tabAdmin: 'Admin, Účty & API',
    calcTitle: 'Parametry nabíjení',
    btnUseProfile: 'Použít moje karty',
    lblKwh: 'Objem energie (kWh)',
    lblMinutes: 'Doba připojení (min)',
    lblIncludeVat: 'Ceny s DPH',
    lblIncludeMonthly: 'Započítat paušál (4 nab./měs.)',
    btnFindBest: 'Vypočítat nejlepší cenu',
    rankedTitle: 'Pořadí nejvýhodnějších tarifů a karet',
    globalSearchLabel: 'Vyhledat adresu, ulici, město nebo stanici:',
    btnSearchAddress: 'Hledat adresu',
    btnMyLocation: 'GPS Poloha',
    btnDownloadOsm: 'Sync API v okolí',
    stationsListTitle: 'Stanice, Volné porty & Cena',
    tableTitle: 'Finální tabulka ceníků (14 sloupců dle Tabulka.xlsx)',
    tableSubtitle: 'Filtrování podle libovolného atributu nebo více karet z profilu • Přímý export do Excelu (.xlsx / .csv)',
    btnFilterByProfile: 'Filtrovat podle mých karet a tarifů',
    btnClearFilters: 'Zobrazit všechny',
    pdfAgentTitle: 'AI Extrakce PDF Ceníků do Tabulka.xlsx',
    pdfAgentDesc: 'Nahrajte libovolný PDF ceník operátora nebo vyberte soubor ze složky tmp/*.pdf. AI Agent přečte ceník a vytvoří řádky ve formátu Tabulka.xlsx.',
    lblSelectTmpPdf: '1. Vybrat existující ceník z tmp/*.pdf',
    dropzoneTitle: '2. Nebo přetáhněte nový PDF ceník operátora sem (Click / Drag & Drop)',
    aiChatTitle: 'AI Agent Poradce pro Nabíjení'
  },
  en: {
    appTitle: 'Charging Prices',
    appSubtitle: 'EU NAP/NAPCORE • OpenChargeMap • TomTom • HERE • Offline-First',
    btnSync: 'Sync / Offline',
    btnTeslaMode: '🚗 ABRP + Tesla HUD',
    profileLabel: 'My Cards & Tariffs (Multiple Operators at Once):',
    colCountry: 'Country / Region',
    colCategory: 'Category',
    colCardOwner: '1. Card Owner / Service',
    colNetwork: 'Default Charging Network / Partner',
    colTariff: '2. Tariff / Program for Card',
    colTechnology: 'Technology / Power',
    btnSaveProfile: '💾 Save Profile',
    btnResetProfile: '✕ Clear',
    tabBestPrice: 'Best Charging Price',
    tabMap: 'Stations Map, Address & GPS',
    tabTable: 'Pricing Table (Tabulka.xlsx)',
    tabAi: 'AI Agent, PDF & HAR',
    tabAdmin: 'Admin, Users & APIs',
    calcTitle: 'Charging Parameters',
    btnUseProfile: 'Use My Cards',
    lblKwh: 'Energy Amount (kWh)',
    lblMinutes: 'Session Duration (min)',
    lblIncludeVat: 'Prices incl. VAT',
    lblIncludeMonthly: 'Include Monthly Fee (4x/mo)',
    btnFindBest: 'Calculate Best Price',
    rankedTitle: 'Ranked Cheapest Cards & Tariffs',
    globalSearchLabel: 'Search address, street, city or station:',
    btnSearchAddress: 'Search Address',
    btnMyLocation: 'GPS Location',
    btnDownloadOsm: 'Sync Nearby APIs',
    stationsListTitle: 'Stations, Free Ports & Price',
    tableTitle: 'Final Pricing Table (14 columns matching Tabulka.xlsx)',
    tableSubtitle: 'Filter by any attribute or multiple profile cards • Direct Excel export (.xlsx / .csv)',
    btnFilterByProfile: 'Filter by My Cards & Tariffs',
    btnClearFilters: 'Show All',
    pdfAgentTitle: 'AI PDF Pricelist Extractor to Tabulka.xlsx',
    pdfAgentDesc: 'Upload any operator PDF pricelist or pick a file from tmp/*.pdf. AI Agent parses rows into Tabulka.xlsx.',
    lblSelectTmpPdf: '1. Select existing pricelist from tmp/*.pdf',
    dropzoneTitle: '2. Or drag & drop a new operator PDF pricelist here',
    aiChatTitle: 'AI Charging Advisor Chat'
  }
};

// Application State
const appState = {
  online: navigator.onLine,
  authToken: localStorage.getItem('ev_auth_token') || '',
  currentUser: loadSavedUser(),
  lang: localStorage.getItem('ev_lang') || 'sk',
  targetCurrency: localStorage.getItem('ev_currency') || 'CZK',
  teslaMode: localStorage.getItem('ev_tesla_mode') === 'true',
  version: 0,
  lastSyncAt: null,
  currencyRates: { EUR: 1.0, CZK: 24.425, PLN: 4.41, GBP: 0.835, CHF: 0.926, HUF: 365.3, DKK: 7.476, USD: 1.105 },
  cnbRates: null,
  registrySync: null,
  prices: [],
  stations: [],
  stationProviders: null,
  tariffsByOperator: {},
  pdfFiles: [],
  harFiles: [],
  extractedPreviewRows: [],
  extractedHarRows: [],
  extractedHarStations: [],
  sortCol: 'priceVat',
  sortAsc: true,
  tableFilterByWallet: false,
  userProfile: loadUserProfile(),
  mapInstance: null,
  mapMarkers: [],
  referencePoint: null,
  refMarker: null,
  refCircle: null,
  gpsWatchId: null,
  pickOnMapMode: false
};

function loadSavedUser() {
  try {
    const raw = localStorage.getItem('ev_current_user');
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function saveAuthSession(token, user) {
  appState.authToken = token || '';
  appState.currentUser = user || null;
  try {
    if (token) localStorage.setItem('ev_auth_token', token);
    else localStorage.removeItem('ev_auth_token');
    if (user) localStorage.setItem('ev_current_user', JSON.stringify(user));
    else localStorage.removeItem('ev_current_user');
  } catch (_) {}

  // If user has a server-saved wallet/profile, merge it
  if (user && user.profile && Array.isArray(user.profile.wallet) && user.profile.wallet.length > 0) {
    appState.userProfile = {
      ...appState.userProfile,
      wallet: user.profile.wallet,
      network: user.profile.network || appState.userProfile.network || ''
    };
    localStorage.setItem('ev_user_profile', JSON.stringify(appState.userProfile));
  }

  renderAuthHeaderAndAdminState();
}

function authHeaders(extra = {}) {
  const h = { ...extra };
  if (appState.authToken) {
    h.Authorization = `Bearer ${appState.authToken}`;
  }
  return h;
}

function base64UrlToBuffer(base64url) {
  const base64 = String(base64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4;
  const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function loadWebAuthnCredentials() {
  const listEl = document.getElementById('webAuthnCredentialsList');
  const badgeEl = document.getElementById('webAuthnStatusBadge');
  if (!listEl || !appState.currentUser) return;

  try {
    const res = await fetch('/api/auth/webauthn/credentials', { headers: authHeaders() });
    if (!res.ok) return;
    const data = await res.json();
    const creds = Array.isArray(data.credentials) ? data.credentials : [];

    if (badgeEl) {
      if (creds.length > 0) {
        badgeEl.textContent = `Aktívne (${creds.length} ${creds.length === 1 ? 'zariadenie' : 'zariadenia'})`;
        badgeEl.className = 'port-badge available';
      } else {
        badgeEl.textContent = 'Nenastavené';
        badgeEl.className = 'port-badge';
      }
    }

    if (creds.length === 0) {
      listEl.innerHTML = `<div style="color: var(--text-secondary); font-style: italic; font-size: 0.76rem;">Zatiaľ nie je pridané žiadne biometrické zariadenie.</div>`;
      return;
    }

    listEl.innerHTML = creds.map((c) => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.35rem 0.55rem; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-xs); margin-bottom: 0.35rem;">
        <div>
          <span style="font-weight: 600;">📱 ${escapeHtml(c.deviceName || 'Biometrické zariadenie')}</span>
          <div style="font-size: 0.72rem; color: var(--text-secondary);">Pridané: ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('sk-SK') : 'Nedávno'}</div>
        </div>
        <button type="button" class="btn btn-xs btn-danger" onclick="window.removePasskeyCredential && window.removePasskeyCredential('${escapeHtml(c.id)}')" title="Odstrániť tento biometrický kľúč">🗑️</button>
      </div>
    `).join('');
  } catch (_) {}
}

window.removePasskeyCredential = async function(credId) {
  if (!confirm('Naozaj chcete odstrániť tento biometrický kľúč?')) return;
  try {
    const res = await fetch(`/api/auth/webauthn/credentials/${encodeURIComponent(credId)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Odstránenie zlyhalo');
    showToast('🗑️ Biometrický kľúč bol odstránený');
    loadWebAuthnCredentials();
  } catch (err) {
    showToast(`❌ ${err.message}`);
  }
};

function loadUserProfile() {
  try {
    const raw = localStorage.getItem('ev_user_profile');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.wallet)) {
        parsed.wallet = parsed.cardOwner
          ? [{ cardOwner: parsed.cardOwner, tariff: parsed.tariff || '*' }]
          : [];
      }
      return parsed;
    }
  } catch (_) {}
  return {
    wallet: [], // Array of { cardOwner, tariff }
    network: ''
  };
}

async function persistUserProfile(profile) {
  appState.userProfile = {
    wallet: Array.isArray(profile.wallet) ? profile.wallet : [],
    network: profile.network || ''
  };
  try {
    localStorage.setItem('ev_user_profile', JSON.stringify(appState.userProfile));
  } catch (_) {}

  // Sync to server user account if logged in
  if (appState.authToken && appState.currentUser) {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          profile: {
            wallet: appState.userProfile.wallet,
            network: appState.userProfile.network,
            targetCurrency: appState.targetCurrency,
            lang: appState.lang
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          appState.currentUser = data.user;
          localStorage.setItem('ev_current_user', JSON.stringify(data.user));
        }
      }
    } catch (_) {}
  }
}

// ============================================================================
// IndexedDB + LocalStorage Offline Persistence Layer
// ============================================================================
const IDB_NAME = 'EvChargingOptimizerDB';
const IDB_STORE = 'syncSnapshot';
const REQUIRED_STATION_SCHEMA_VERSION = 6;

function openOfflineDb() {
  return new Promise((resolve) => {
    if (!window.indexedDB) {
      resolve(null);
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, 2);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function saveSnapshotToOfflineCache(snapshot) {
  const payload = { ...snapshot, savedAt: new Date().toISOString() };
  try {
    // Store prices + ČNB rates + metadata in localStorage (compact) and full 7,600+ stations in IndexedDB
    localStorage.setItem(
      'ev_offline_prices_meta',
      JSON.stringify({
        version: payload.version,
        savedAt: payload.savedAt,
        prices: payload.prices,
        currencyRates: payload.currencyRates,
        cnbRates: payload.cnbRates,
        registrySync: payload.registrySync
      })
    );
  } catch (_) {}

  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload, 'latest');
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function loadSnapshotFromOfflineCache() {
  const db = await openOfflineDb();
  if (db) {
    const idbData = await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get('latest');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    if (idbData && Array.isArray(idbData.prices) && idbData.prices.length > 0) {
      // Auto-purge stale pre-v6 station snapshots (e.g. old 1,565 procedural CZ cache) when browser is online
      const cachedCz = Array.isArray(idbData.stations)
        ? idbData.stations.filter((s) => String(s.country || '').toUpperCase() === 'CZ').length
        : 0;
      if (
        navigator.onLine !== false &&
        (idbData.stationSchemaVersion !== REQUIRED_STATION_SCHEMA_VERSION || cachedCz < 4000)
      ) {
        idbData.stations = [];
      }
      return idbData;
    }
  }

  try {
    const raw = localStorage.getItem('ev_offline_prices_meta');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.prices) && parsed.prices.length > 0) return parsed;
    }
  } catch (_) {}
  return null;
}

// ============================================================================
// Client-Side Multi-Card Wallet, ČNB Currency Engine & Geo Helpers (Offline Ready)
// ============================================================================
function convertClientCurrency(amount, fromCur, toCur) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return 0;
  const f = (fromCur || 'EUR').toUpperCase();
  const t = (toCur || 'CZK').toUpperCase();
  if (f === t) return amount;

  // Prefer official Czech National Bank (ČNB) czkPerUnit table (rate / amount)
  const czkMap = appState.cnbRates?.czkPerUnit;
  if (czkMap && Number(czkMap[f]) > 0 && Number(czkMap[t]) > 0) {
    return (amount * Number(czkMap[f])) / Number(czkMap[t]);
  }

  const rates = appState.currencyRates || { EUR: 1, CZK: 24.425, PLN: 4.41, GBP: 0.835, CHF: 0.926 };
  return (amount / (rates[f] || 1)) * (rates[t] || 1);
}

function getCnbRateTooltip(fromCur, toCur) {
  const f = (fromCur || 'EUR').toUpperCase();
  const t = (toCur || 'CZK').toUpperCase();
  if (f === t) return `Rovnaká mena (${f})`;
  const rate = convertClientCurrency(1, f, t);
  const valid = appState.cnbRates?.validFor ? ` (ČNB ${appState.cnbRates.validFor})` : ' (ČNB)';
  return `Kurz${valid}: 1 ${f} = ${rate.toFixed(4)} ${t}`;
}

function stripDiacriticsClient(str = '') {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function haversineKmClient(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseFreeMinClient(freeMinStr) {
  if (!freeMinStr && freeMinStr !== 0) return Infinity;
  const s = String(freeMinStr).trim().toLowerCase();
  if (s === '0' || s === '-' || s.includes('bez limitu') || s.includes('unlimited')) return Infinity;
  const nums = s.match(/\d+/g);
  return nums && nums.length > 0 ? Number(nums[0]) : Infinity;
}

const CLIENT_COUNTRY_ALIASES = {
  SK: ['sk', 'slovensko', 'slovakia'],
  CZ: ['cz', 'cesko', 'česko', 'czechia', 'cr'],
  AT: ['at', 'rakusko', 'rakúsko', 'austria', 'europa'],
  DE: ['de', 'nemecko', 'německo', 'germany', 'europa'],
  PL: ['pl', 'polsko', 'poľsko', 'poland', 'europa'],
  HU: ['hu', 'madarsko', 'maďarsko', 'hungary', 'europa'],
  SI: ['si', 'slovinsko', 'slovenia', 'europa'],
  HR: ['hr', 'chorvatsko', 'chorvátsko', 'croatia', 'europa'],
  FR: ['fr', 'francuzsko', 'francúzsko', 'francie', 'france', 'europa'],
  GB: ['gb', 'uk', 'velka britania', 'veľká británia', 'britain', 'united kingdom', 'europa'],
  CH: ['ch', 'svajciarsko', 'švajčiarsko', 'svycarsko', 'švýcarsko', 'switzerland', 'europa'],
  IT: ['it', 'taliansko', 'italsko', 'italy', 'europa'],
  DK: ['dk', 'dansko', 'dánsko', 'denmark', 'europa'],
  EU: ['eu', 'europa', 'európa']
};

const ISO_TO_CALC_COUNTRY = {
  CZ: 'Cesko',
  SK: 'Slovensko',
  DE: 'Nemecko',
  AT: 'Rakusko',
  PL: 'Polsko',
  HU: 'Madarsko',
  HR: 'Chorvatsko',
  SI: 'Slovinsko',
  FR: 'Francuzsko',
  GB: 'Velka Britania',
  CH: 'Svajciarsko',
  IT: 'Taliansko',
  DK: 'Dansko'
};

function matchesCountryClient(rowCountry = '', filterCountry = '') {
  if (!filterCountry) return true;
  const rc = String(rowCountry).trim().toLowerCase();
  const fc = String(filterCountry).trim().toLowerCase();
  if (rc === fc || (rc.length >= 4 && fc.length >= 4 && (rc.includes(fc) || fc.includes(rc)))) return true;
  for (const [iso, aliases] of Object.entries(CLIENT_COUNTRY_ALIASES)) {
    if (iso.toLowerCase() === fc || aliases.includes(fc)) {
      if (iso.toLowerCase() === rc || aliases.some((a) => a === rc || (a.length >= 4 && rc.length >= 4 && rc.includes(a)))) return true;
    }
  }
  return false;
}

function matchesTechClient(rowTech = '', reqTech = 'ALL') {
  if (!reqTech || reqTech === 'ALL') return true;
  const rt = String(rowTech).toUpperCase();
  const rq = String(reqTech).toUpperCase();
  if (rq === 'AC') return rt.includes('AC');
  if (rq === 'DC') return rt.includes('DC') && !rt.startsWith('UFC');
  if (rq === 'UFC') {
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
  return rt.toLowerCase().includes(rq.toLowerCase());
}

function matchesNetworkClient(row, stationNet, stationCountry) {
  const rowNet = String(row.network || '').toLowerCase();
  const targetNet = String(stationNet || '').toLowerCase();
  if (!targetNet) return true;
  const normRowNet = rowNet.replace(/č/g, 'c').replace(/ž/g, 'z');
  const normTargetNet = targetNet.replace(/č/g, 'c').replace(/ž/g, 'z');
  if (normRowNet === normTargetNet || normRowNet.includes(normTargetNet) || normTargetNet.includes(normRowNet)) {
    if (!stationCountry) return true;
    if (matchesCountryClient(row.country, stationCountry)) return true;
  }
  if (stationCountry) {
    const isWildcard =
      rowNet.includes('ostatn') ||
      rowNet.includes('všetci partneri') ||
      rowNet.includes('vsetci partneri') ||
      rowNet.includes('zahraničn') ||
      rowNet.includes('zahranicn');
    if (isWildcard && matchesCountryClient(row.country, stationCountry)) {
      return true;
    }
  }
  return false;
}

function matchesTariffSmartClient(rowTariff = '', requestedTariff = '', isRoamingRow = false) {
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

function calculateBestPricesLocal({
  country = '',
  cardOwner = '',
  network = '',
  tariff = '',
  wallet = [],
  technology = 'ALL',
  kwh = 40,
  minutes = 45,
  includeVat = true,
  includeMonthlyFee = false,
  targetCurrency = appState.targetCurrency
}) {
  const safeKwh = Math.max(1, Number(kwh) || 40);
  const safeMinutes = Math.max(0, Number(minutes) || 45);
  const activeWallet = Array.isArray(wallet) ? wallet : [];

  const filtered = appState.prices.filter((row) => {
    if (typeof row.priceVat !== 'number' || row.priceVat <= 0) return false;
    if (country && !matchesCountryClient(row.country, country)) return false;

    const isRoaming = !String(row.category || '').toLowerCase().includes('domaca') &&
      !String(row.category || '').toLowerCase().includes('domáca');

    if (cardOwner) {
      if (String(row.cardOwner).toLowerCase() !== cardOwner.toLowerCase()) return false;
      if (tariff && !matchesTariffSmartClient(row.tariff, tariff, isRoaming)) return false;
    } else if (tariff) {
      if (!matchesTariffSmartClient(row.tariff, tariff, isRoaming)) return false;
    } else if (activeWallet.length > 0) {
      const matchedWallet = activeWallet.some(
        (sub) =>
          String(row.cardOwner).toLowerCase() === String(sub.cardOwner).toLowerCase() &&
          matchesTariffSmartClient(row.tariff, sub.tariff, isRoaming)
      );
      if (!matchedWallet) return false;
    }

    if (network && !matchesNetworkClient(row, network, country)) return false;
    if (!matchesTechClient(row.technology, technology)) return false;
    return true;
  });

  const scored = filtered.map((row) => {
    const unitPriceNative = includeVat ? Number(row.priceVat) : Number(row.priceNoVat);
    const overtimeRateNative = includeVat
      ? (typeof row.overtimeVat === 'number' ? row.overtimeVat : 0)
      : (typeof row.overtimeNoVat === 'number' ? row.overtimeNoVat : 0);
    const freeMinLimit = parseFreeMinClient(row.freeMinutes);
    const overtimeMinutes = Number.isFinite(freeMinLimit) ? Math.max(0, safeMinutes - freeMinLimit) : 0;

    const energyCostNative = safeKwh * unitPriceNative;
    const overtimeCostNative = overtimeMinutes * overtimeRateNative;
    const monthlyFeeVal = typeof row.monthlyFeeVat === 'number' ? row.monthlyFeeVat : 0;
    const amortizedMonthlyNative = includeMonthlyFee ? monthlyFeeVal / 4 : 0;

    const totalNative = energyCostNative + overtimeCostNative + amortizedMonthlyNative;
    const totalConverted = convertClientCurrency(totalNative, row.currency, targetCurrency);
    const effectivePerKwhConverted = totalConverted / safeKwh;

    return {
      ...row,
      calculation: {
        kwh: safeKwh,
        minutes: safeMinutes,
        unitPriceNative: Math.round(unitPriceNative * 100) / 100,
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
  return {
    totalMatches: scored.length,
    bestOption: best,
    maxSavingsConverted:
      best && worst
        ? Math.round((worst.calculation.totalConverted - best.calculation.totalConverted) * 100) / 100
        : 0,
    results: scored
  };
}

// ============================================================================
// Sync, Auth UI & Notifications
// ============================================================================
function showToast(msg) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function syncAbrpSessionToCurrentUser() {
  try {
    const res = await fetch('/api/abrp/auth');
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.authenticated && data.user) {
      if (!appState.currentUser) {
        appState.currentUser = {
          username: data.user.name,
          displayName: `${data.user.name} • ${data.vehicle?.name || 'Tesla Model 3 LFP'}`,
          email: data.user.email,
          role: 'driver',
          abrpConnected: true,
          vehicle: data.vehicle,
          directAbrpUrl: data.directAbrpUrl
        };
      }
      const modalAbrpBox = document.getElementById('authAbrpStatusBox');
      const modalAbrpName = document.getElementById('modalAbrpUserName');
      const modalAbrpVeh = document.getElementById('modalAbrpVehicle');
      const modalAbrpLink = document.getElementById('btnModalOpenDirectAbrp');
      if (modalAbrpBox) modalAbrpBox.style.display = 'block';
      if (modalAbrpName) modalAbrpName.textContent = `${data.user.name} (${data.user.email})`;
      if (modalAbrpVeh) modalAbrpVeh.textContent = `Vozidlo: ${data.vehicle?.name || 'Tesla Model 3 LFP 60 kWh'} (${data.vehicle?.typecode || 'tesla:m3:26:60lfp:ccs'})`;
      if (modalAbrpLink && data.directAbrpUrl) modalAbrpLink.href = data.directAbrpUrl;
      renderAuthHeaderAndAdminState();
    }
  } catch (_) {}
}

function renderAuthHeaderAndAdminState() {
  const btn = document.getElementById('btnOpenAuthModal');
  const label = document.getElementById('headerUserLabel');
  const adminBanner = document.getElementById('adminAccessBanner');
  const u = appState.currentUser;
  const isAdmin = u && u.role === 'admin';

  if (btn && label) {
    btn.classList.toggle('admin', Boolean(isAdmin));
    if (u) {
      const isAbrp = Boolean(u.abrpConnected);
      const icon = isAbrp ? '🚗' : (isAdmin ? '🛡️' : '👤');
      const roleText = isAbrp ? 'Tesla M3' : (isAdmin ? 'Admin' : 'User');
      btn.innerHTML = `${icon} <span id="headerUserLabel">${escapeHtml(u.username)} (${roleText})</span>`;
    } else {
      btn.innerHTML = `🔒 <span id="headerUserLabel">Prihlásiť sa / Účet</span>`;
    }
  }

  if (adminBanner) {
    if (isAdmin) {
      adminBanner.innerHTML = `
        <div>
          <span class="winner-tag">🛡️ Admin Prístup Aktívny</span>
          <div style="font-weight: 700; font-size: 1.05rem;">Prihlásený ako <strong>${escapeHtml(u.username)}</strong> (${escapeHtml(u.displayName)})</div>
          <div style="font-size: 0.82rem; color: var(--text-secondary);">Máte plné oprávnenie upravovať cenníky, nahrávať PDF, spravovať API kľúče a priraďovať rolu Admin používateľom.</div>
        </div>
        <button class="btn btn-sm" type="button" onclick="document.getElementById('authModalBackdrop').classList.add('open')">Zmeniť heslo / Účet</button>
      `;
    } else {
      adminBanner.innerHTML = `
        <div>
          <span class="winner-tag" style="background: var(--accent-amber); color: #451a03;">🔒 Ochrana verejnej IP (Read-Only režim)</span>
          <div style="font-weight: 700; font-size: 1.05rem;">Zmena cenníkových dát a systémových nastavení vyžaduje rolu Administrátor</div>
          <div style="font-size: 0.82rem; color: var(--text-secondary);">
            ${u ? `Ste prihlásený ako bežný používateľ (${escapeHtml(u.username)}). Môžete si ukladať vlastné karty a tarify, ale úprava cenníkov je uzamknutá.` : 'Prihláste sa účtom Admin pre úpravu dát alebo si vytvorte bežný účet pre synchronizáciu vašich kariet.'}
          </div>
        </div>
        <button class="btn btn-primary btn-sm" type="button" onclick="document.getElementById('authModalBackdrop').classList.add('open')">🔓 Prihlásiť sa ako Admin</button>
      `;
    }
  }

  // Update Modal View
  refreshAdminCacheStatus();
  const loggedInSec = document.getElementById('authLoggedInSection');
  const formsSec = document.getElementById('authFormsSection');
  if (loggedInSec && formsSec) {
    if (u) {
      loggedInSec.style.display = 'block';
      formsSec.style.display = 'none';
      document.getElementById('modalCurrentUserName').textContent = `${u.displayName} (@${u.username})`;
      document.getElementById('modalCurrentUserRole').textContent = `Rola účtu: ${u.role.toUpperCase()} • Karty v profile: ${appState.userProfile.wallet?.length || 0}`;
      loadWebAuthnCredentials();
    } else {
      loggedInSec.style.display = 'none';
      formsSec.style.display = 'block';
    }
  }

  if (isAdmin) {
    loadAdminUsersList();
  }
}

async function loadAdminUsersList() {
  const tbody = document.getElementById('adminUsersTbody');
  if (!tbody || !appState.authToken || appState.currentUser?.role !== 'admin') return;
  try {
    const res = await fetch('/api/admin/users', { headers: authHeaders() });
    if (!res.ok) return;
    const data = await res.json();
    renderAdminUsersTable(data.users || []);
  } catch (_) {}
}

function renderAdminUsersTable(users) {
  const tbody = document.getElementById('adminUsersTbody');
  if (!tbody) return;
  tbody.innerHTML = users.map((u) => {
    const isSelf = appState.currentUser && appState.currentUser.id === u.id;
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    const walletCount = u.profile?.wallet?.length || 0;
    return `
      <tr>
        <td><strong>${escapeHtml(u.username)}</strong></td>
        <td>${escapeHtml(u.displayName)}</td>
        <td><span class="port-badge ${u.role === 'admin' ? 'available' : ''}">${u.role.toUpperCase()}</span></td>
        <td>${walletCount} kariet</td>
        <td style="display: flex; gap: 0.35rem;">
          <button class="btn btn-sm btn-toggle-role" data-id="${escapeHtml(u.id)}" data-role="${nextRole}">
            ${u.role === 'admin' ? 'Nastaviť User' : '🛡️ Nastaviť Admin'}
          </button>
          ${!isSelf ? `<button class="btn btn-danger btn-sm btn-del-user" data-id="${escapeHtml(u.id)}">🗑️</button>` : ''}
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.btn-toggle-role').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const role = btn.getAttribute('data-role');
      const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}/role`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ role })
      });
      const data = await res.json();
      if (res.ok) {
        renderAdminUsersTable(data.users || []);
        showToast(`Rola používateľa zmenená na ${role.toUpperCase()}`);
      } else {
        showToast(data.error || 'Chyba pri zmene roly');
      }
    });
  });

  tbody.querySelectorAll('.btn-del-user').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        renderAdminUsersTable(data.users || []);
        showToast('Používateľský účet bol odstránený');
      } else {
        showToast(data.error || 'Chyba pri mazaní účtu');
      }
    });
  });
}

function renderProvidersStatus(providerStatus) {
  const container = document.getElementById('providersStatusList');
  if (!container || !providerStatus?.providers) return;
  container.innerHTML = providerStatus.providers.map((p) => `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.45rem 0.65rem; border-radius: 8px; background: rgba(15, 23, 42, 0.7); border: 1px solid var(--border-color); font-size: 0.78rem;">
      <div>
        <strong>${escapeHtml(p.name)}</strong>
        <div style="font-size: 0.72rem; color: var(--text-secondary);">${escapeHtml(p.tier)}</div>
      </div>
      <div style="text-align: right;">
        <span class="port-badge ${p.enabled ? 'available' : ''}">${p.enabled ? 'Aktívne' : 'Voliteľný kľúč'}</span>
        <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 2px;">Dnes: ${p.usedToday} / ${escapeHtml(p.dailyLimit)}</div>
      </div>
    </div>
  `).join('') + `<div style="font-size: 0.75rem; color: var(--accent-blue); margin-top: 0.25rem;">⚡ Lokálna priestorová cache ušetrila dnes <strong>${providerStatus.cacheHitsToday || 0}</strong> externých API volaní (TTL ${providerStatus.cacheTtlMinutes} min).</div>`;
}

function renderCnbStatusUI() {
  const cnb = appState.cnbRates;
  const headerTxt = document.getElementById('cnbHeaderRateText');
  const thCnb = document.getElementById('thCnbConverted');
  const adminBox = document.getElementById('cnbAdminStatusBox');

  const eurCzk = cnb?.czkPerUnit?.EUR || appState.currencyRates?.CZK || 24.425;
  const gbpCzk = cnb?.czkPerUnit?.GBP || 29.238;
  const chfCzk = cnb?.czkPerUnit?.CHF || 26.363;
  const plnCzk = cnb?.czkPerUnit?.PLN || 5.539;

  if (headerTxt) {
    if (appState.targetCurrency === 'CZK') {
      headerTxt.textContent = `ČNB: 1 € = ${Number(eurCzk).toFixed(2)} Kč`;
    } else if (appState.targetCurrency === 'EUR') {
      headerTxt.textContent = `ČNB: 1 € = ${Number(eurCzk).toFixed(3)} CZK`;
    } else {
      const unitCzk = cnb?.czkPerUnit?.[appState.targetCurrency];
      headerTxt.textContent = unitCzk
        ? `ČNB: 1 ${appState.targetCurrency} = ${Number(unitCzk).toFixed(2)} Kč`
        : `ČNB Kurz (${appState.targetCurrency})`;
    }
  }

  if (thCnb) {
    thCnb.textContent = `🏦 Prepočet ČNB (${appState.targetCurrency})`;
  }

  if (adminBox) {
    const validStr = cnb?.validFor ? `Platnosť lístka: <strong>${escapeHtml(cnb.validFor)}</strong> (poradie #${cnb.order || '-'})` : 'Záložný offline kurz ČNB';
    const liveBadge = cnb?.live
      ? '<span class="port-badge available">LIVE api.cnb.cz</span>'
      : '<span class="port-badge">Offline Cache</span>';
    adminBox.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem;">
        <div>${liveBadge} &nbsp; ${validStr}</div>
        <div style="font-size:0.78rem; color:var(--text-secondary);">
          1 EUR = <strong>${Number(eurCzk).toFixed(3)} CZK</strong> •
          1 GBP = <strong>${Number(gbpCzk).toFixed(3)} CZK</strong> •
          1 CHF = <strong>${Number(chfCzk).toFixed(3)} CZK</strong> •
          1 PLN = <strong>${Number(plnCzk).toFixed(3)} CZK</strong>
        </div>
      </div>
    `;
  }

  const units = cnb?.unitsPerEur || appState.currencyRates;
  if (units) {
    const elCzk = document.getElementById('cfgRateCzk');
    const elPln = document.getElementById('cfgRatePln');
    const elGbp = document.getElementById('cfgRateGbp');
    const elChf = document.getElementById('cfgRateChf');
    if (elCzk && units.CZK) elCzk.value = Number(units.CZK).toFixed(3);
    if (elPln && units.PLN) elPln.value = Number(units.PLN).toFixed(3);
    if (elGbp && units.GBP) elGbp.value = Number(units.GBP).toFixed(3);
    if (elChf && units.CHF) elChf.value = Number(units.CHF).toFixed(3);
  }
}

function renderRegistrySyncUI() {
  const meta = appState.registrySync;
  const box = document.getElementById('registrySyncStatusBox');
  const sel = document.getElementById('cfgSyncIntervalDays');
  if (sel && meta?.intervalDays) {
    sel.value = String(meta.intervalDays);
  }
  if (!box) return;
  const totalPts = appState.stations.reduce((sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2), 0);
  const czStations = appState.stations.filter((s) => String(s.country).toUpperCase() === 'CZ');
  const czCount = czStations.length;
  const czPoints = czStations.reduce((sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2), 0);
  if (!meta) {
    box.textContent = 'Plánovač online synchronizácie pripravený (interval: každých 7 dní + živé dopyty na mape).';
    return;
  }
  const lastStr = meta.lastFullSyncAt ? new Date(meta.lastFullSyncAt).toLocaleString('sk-SK') : 'Predvolený online harvest';
  const nextStr = meta.nextScheduledSyncAt ? new Date(meta.nextScheduledSyncAt).toLocaleString('sk-SK') : 'o 7 dní';
  box.innerHTML = `
    <div>📡 Reálne lokality: <strong>${appState.stations.length.toLocaleString('sk-SK')} staníc</strong> (<strong>${totalPts.toLocaleString('sk-SK')} nabíjacích bodov</strong>) • 🇨🇿 ČR: <strong>${czCount.toLocaleString('sk-SK')} staníc / ${czPoints.toLocaleString('sk-SK')} bodov</strong> (MPO ČR + Open Charge Map + <code>data.europa.eu</code> + OSM)</div>
    <div style="margin-top:2px;">⏱️ Posledný online sync: <strong>${escapeHtml(lastStr)}</strong> • Ďalší automatický sync: <strong>${escapeHtml(nextStr)}</strong> (každých ${meta.intervalDays || 7} dní)</div>
    ${meta.lastSyncSummary ? `<div style="margin-top:2px; color:var(--accent-blue);">${escapeHtml(meta.lastSyncSummary)}</div>` : ''}
  `;
}

function updateSyncStatusBadge(isOnline, subtitle = '') {
  appState.online = isOnline;
  const pill = document.getElementById('syncStatusPill');
  const txt = document.getElementById('syncStatusText');
  const totalPts = appState.stations.reduce((sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2), 0);
  if (pill && txt) {
    if (isOnline) {
      pill.classList.remove('offline');
      txt.textContent = subtitle || `Online (${appState.stations.length.toLocaleString('sk-SK')} staníc • ${totalPts.toLocaleString('sk-SK')} bodov)`;
    } else {
      pill.classList.add('offline');
      txt.textContent = subtitle || `Offline Cache (${appState.stations.length.toLocaleString('sk-SK')} staníc)`;
    }
  }

  const metricsEl = document.getElementById('offlineCacheMetrics');
  if (metricsEl) {
    metricsEl.textContent = `Uložené v offline pamäti (IndexedDB v${REQUIRED_STATION_SCHEMA_VERSION}): ${appState.prices.length} cenníkových riadkov, ${appState.stations.length.toLocaleString('sk-SK')} nabíjacích staníc (${totalPts.toLocaleString('sk-SK')} nabíjacích bodov) • Posledná synchronizácia: ${appState.lastSyncAt ? new Date(appState.lastSyncAt).toLocaleString() : 'Teraz'}`;
  }
}

async function syncWithServer(silent = false) {
  try {
    // Part 1 (Light Metadata + Prices + ČNB FX + Country Charging Points Summary)
    const res = await fetch('/api/sync?light=true', {
      cache: 'no-store',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const fromSwOfflineCache = res.headers.get('X-Offline-SW-Cache') === '1';
    const data = await res.json();

    if (Array.isArray(data.prices) && data.prices.length > 0) {
      appState.prices = data.prices;
      appState.chargingPointsSummary = data.chargingPointsSummary || null;
      appState.currencyRates = data.currencyRates || appState.currencyRates;
      appState.cnbRates = data.cnbRates || appState.cnbRates;
      appState.registrySync = data.registrySync || appState.registrySync;
      appState.pdfFiles = Array.isArray(data.pdfFiles) ? data.pdfFiles : [];
      appState.harFiles = Array.isArray(data.harFiles) ? data.harFiles : [];
      appState.tariffsByOperator = data.filterOptions?.tariffsByOperator || {};
      appState.stationProviders = data.stationProviders || null;
      appState.version = data.version || 4;
      appState.lastSyncAt = data.updatedAt || new Date().toISOString();

      if (fromSwOfflineCache) {
        const cached = await loadSnapshotFromOfflineCache();
        if (cached && Array.isArray(cached.stations) && cached.stations.length > 0) {
          appState.stations = cached.stations;
        }
        renderCnbStatusUI();
        renderRegistrySyncUI();
        updateSyncStatusBadge(false, `⚠️ Server zastavený – Offline PWA Cache (${appState.stations.length} staníc)`);
        refreshAllViews();
        if (!silent) showToast('⚠️ Backend server (npm start) je zastavený – bežíte z Offline PWA Cache');
        return false;
      }

      if (data.currentUser) {
        saveAuthSession(appState.authToken, data.currentUser);
      } else if (appState.authToken) {
        saveAuthSession('', null);
      }

      // Render Calculator, ČNB Rates & Table immediately while Part 2 fetches static charging points
      updateOllamaBadge(data.ollama);
      renderProvidersStatus(appState.stationProviders);
      renderCnbStatusUI();
      if (appState.stations.length === 0) {
        refreshAllViews();
      }

      // Part 2 ("Get Charging Points" — Dedicated Static Charging Points Registry Endpoint)
      const cpRes = await fetch('/api/charging-points?compact=true', {
        cache: 'no-store',
        headers: authHeaders()
      });
      if (cpRes.ok) {
        const cpData = await cpRes.json();
        if (Array.isArray(cpData.chargingPoints) && cpData.chargingPoints.length > 0) {
          appState.stations = cpData.chargingPoints;
        }
      }

      await saveSnapshotToOfflineCache({
        version: appState.version,
        stationSchemaVersion: data.stationSchemaVersion || REQUIRED_STATION_SCHEMA_VERSION,
        updatedAt: appState.lastSyncAt,
        prices: appState.prices,
        stations: appState.stations,
        chargingPointsSummary: appState.chargingPointsSummary,
        currencyRates: appState.currencyRates,
        cnbRates: appState.cnbRates,
        registrySync: appState.registrySync,
        tariffsByOperator: appState.tariffsByOperator,
        pdfFiles: appState.pdfFiles,
        harFiles: appState.harFiles
      });

      renderRegistrySyncUI();
      updateSyncStatusBadge(true);
      refreshAllViews();
      if (!silent) {
        const totPts = appState.stations.reduce((sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2), 0);
        showToast(`Synchronizované: ${appState.prices.length} cenníkov • ${appState.stations.length.toLocaleString('sk-SK')} staníc (${totPts.toLocaleString('sk-SK')} bodov)`);
      }
      return true;
    }
  } catch (_) {
    const cached = await loadSnapshotFromOfflineCache();
    if (cached) {
      appState.prices = cached.prices || [];
      appState.stations = cached.stations || [];
      appState.chargingPointsSummary = cached.chargingPointsSummary || null;
      appState.currencyRates = cached.currencyRates || appState.currencyRates;
      appState.cnbRates = cached.cnbRates || appState.cnbRates;
      appState.registrySync = cached.registrySync || appState.registrySync;
      appState.tariffsByOperator = cached.tariffsByOperator || {};
      appState.pdfFiles = cached.pdfFiles || [];
      appState.harFiles = cached.harFiles || [];
      appState.version = cached.version || 4;
      appState.lastSyncAt = cached.savedAt || cached.updatedAt;
      renderCnbStatusUI();
      renderRegistrySyncUI();
      updateSyncStatusBadge(false, `Offline z predošlého štartu (${appState.stations.length} staníc)`);
      refreshAllViews();
      if (!silent) showToast('Server je offline – načítané dáta z predošlého štartu (IndexedDB)');
      return false;
    }
    updateSyncStatusBadge(false, 'Offline (Žiadna cache)');
  }
  return false;
}

function updateOllamaBadge(ollamaInfo) {
  const badge = document.getElementById('ollamaBadge');
  if (!badge) return;
  if (ollamaInfo && ollamaInfo.online) {
    badge.classList.remove('offline');
    badge.textContent = `Ollama Online (${ollamaInfo.config?.model || 'LLM'})`;
  } else {
    badge.classList.add('offline');
    badge.textContent = 'AI Fallback Parser Ready';
  }
  if (ollamaInfo?.config) {
    const urlInput = document.getElementById('cfgOllamaUrl');
    const modelInput = document.getElementById('cfgOllamaModel');
    if (urlInput) urlInput.value = ollamaInfo.config.baseUrl || 'http://localhost:11434';
    if (modelInput) modelInput.value = ollamaInfo.config.model || 'llama3.2:3b';
  }
}

// ============================================================================
// Multi-Card & Multi-Tariff Wallet UI
// ============================================================================
function uniqueSorted(arr) {
  return [...new Set(arr.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'sk'));
}

function populateSelect(selectId, items, defaultLabel, selectedVal) {
  const el = document.getElementById(selectId);
  if (!el) return;
  const current = selectedVal !== undefined ? selectedVal : el.value;
  el.innerHTML = `<option value="">${defaultLabel}</option>` +
    items.map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join('');
  if (current && items.includes(current)) {
    el.value = current;
  }
}

function updateProfileTariffDropdown() {
  const selectedOwner = document.getElementById('profCardOwner')?.value || '';
  const tariffEl = document.getElementById('profTariff');
  if (!tariffEl) return;

  let tariffs = [];
  if (selectedOwner && appState.tariffsByOperator[selectedOwner]) {
    tariffs = appState.tariffsByOperator[selectedOwner];
  } else if (selectedOwner) {
    tariffs = uniqueSorted(
      appState.prices.filter((r) => r.cardOwner === selectedOwner).map((r) => r.tariff)
    );
  } else {
    tariffs = uniqueSorted(appState.prices.map((r) => r.tariff));
  }

  tariffEl.innerHTML = `<option value="*">Všetky tarify operátora (${tariffs.length})</option>` +
    tariffs.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
}

function renderWalletChips() {
  const container = document.getElementById('walletChipsContainer');
  const lbl = document.getElementById('calcWalletCountLabel');
  const wallet = appState.userProfile.wallet || [];

  if (lbl) {
    lbl.textContent = wallet.length > 0 ? `${wallet.length} aktívnych kariet/taríf` : 'všetky dostupné karty';
  }
  if (!container) return;

  if (wallet.length === 0) {
    container.innerHTML = `<span style="font-size: 0.78rem; color: var(--text-muted);">Nemáte vybrané konkrétne karty – porovnávajú sa všetky karty a tarify na trhu. Pridajte si vyššie svoje karty z viacerých operátorov (napr. ZSE Drive + ČEZ + PRE POINT + E.ON).</span>`;
    return;
  }

  container.innerHTML = `<span style="font-size: 0.78rem; color: var(--accent-green); font-weight: 700;">Aktívne karty v mojom profile (${wallet.length}):</span>` +
    wallet.map((sub, idx) => `
      <span class="wallet-chip">
        💳 <strong>${escapeHtml(sub.cardOwner)}</strong> • ${escapeHtml(sub.tariff === '*' ? 'Všetky tarify' : sub.tariff)}
        <button type="button" data-remove-idx="${idx}" title="Odobrať kartu z profilu">×</button>
      </span>
    `).join('');

  container.querySelectorAll('button[data-remove-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-remove-idx'));
      appState.userProfile.wallet.splice(idx, 1);
      persistUserProfile(appState.userProfile);
      renderWalletChips();
      refreshAllViews();
    });
  });
}

function populateAllFilterOptions() {
  const countries = uniqueSorted(appState.prices.map((r) => r.country));
  const categories = uniqueSorted(appState.prices.map((r) => r.category));
  const cardOwners = uniqueSorted(appState.prices.map((r) => r.cardOwner));
  const networks = uniqueSorted(appState.prices.map((r) => r.network));
  const tariffs = uniqueSorted(appState.prices.map((r) => r.tariff));
  const technologies = uniqueSorted(appState.prices.map((r) => r.technology));
  const currencies = uniqueSorted(appState.prices.map((r) => r.currency));

  populateSelect('profCardOwner', cardOwners, '— Vyberte operátora karty —');
  updateProfileTariffDropdown();
  populateSelect('profNetwork', networks, '— Všetky nabíjacie siete —', appState.userProfile.network);
  renderWalletChips();

  populateSelect('calcCountry', countries, 'Všetky krajiny');
  populateSelect('calcCardOwner', cardOwners, 'Všetci vlastníci kariet (podľa môjho profilu)');
  populateSelect('calcNetwork', networks, 'Všetky nabíjacie siete', appState.userProfile.network);
  populateSelect('calcTariff', tariffs, 'Všetky tarify / programy (podľa môjho profilu)');

  const stationNetworks = uniqueSorted([
    ...appState.stations.map((s) => s.network),
    ...networks
  ]);
  populateSelect('mapFilterNetwork', stationNetworks, '🔌 Všetky siete', appState.userProfile.network);

  populateSelect('tblFilterCountry', countries, 'Krajina / Región (Všetky)');
  populateSelect('tblFilterCategory', categories, 'Kategória (Všetky)');
  populateSelect('tblFilterCardOwner', cardOwners, 'Vlastník karty / Služba (Všetci)');
  populateSelect('tblFilterNetwork', networks, 'Nabíjacia sieť / Partner (Všetky)', appState.userProfile.network);
  populateSelect('tblFilterTariff', tariffs, 'Tarif / Program (Všetky)');
  populateSelect('tblFilterTech', technologies, 'Technológia / Výkon (Všetky)');
  populateSelect('tblFilterCurrency', currencies, 'Mena (Všetky)');

  const pdfSelect = document.getElementById('selectTmpPdf');
  if (pdfSelect && appState.pdfFiles.length > 0) {
    const prev = pdfSelect.value;
    pdfSelect.innerHTML = `<option value="">— Vyberte PDF súbor z tmp/ (${appState.pdfFiles.length} súborov) —</option>` +
      appState.pdfFiles.map((f) => `<option value="${escapeHtml(f.filename)}">${escapeHtml(f.filename)} (${Math.round(f.sizeBytes / 1024)} KB)</option>`).join('');
    if (prev) pdfSelect.value = prev;
  }

  const harSelect = document.getElementById('selectTmpHar');
  if (harSelect && appState.harFiles.length > 0) {
    const prevHar = harSelect.value;
    harSelect.innerHTML = `<option value="">— Vyberte .har súbor z tmp/ (${appState.harFiles.length} súborov) —</option>` +
      appState.harFiles.map((f) => `<option value="${escapeHtml(f.filename)}">${escapeHtml(f.filename)} (${(f.sizeBytes / 1024).toFixed(1)} KB)</option>`).join('');
    if (prevHar) harSelect.value = prevHar;
  }

  const badgePrices = document.getElementById('badgePricesCount');
  if (badgePrices) badgePrices.textContent = String(appState.prices.length);
  const badgeStations = document.getElementById('badgeStationsCount');
  if (badgeStations) {
    const totalPts = appState.stations.reduce((sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2), 0);
    badgeStations.textContent =
      appState.stations.length > 0
        ? `${appState.stations.length.toLocaleString('sk-SK')} (${totalPts.toLocaleString('sk-SK')} bodov)`
        : '0';
  }
  updateMapCountryDropdownCounts();
  renderCnbStatusUI();
  renderRegistrySyncUI();
}

const COUNTRY_META_UI = {
  CZ: { flag: '🇨🇿', name: 'Česko' },
  DE: { flag: '🇩🇪', name: 'Nemecko' },
  SK: { flag: '🇸🇰', name: 'Slovensko' },
  AT: { flag: '🇦🇹', name: 'Rakúsko' },
  CH: { flag: '🇨🇭', name: 'Švajčiarsko' },
  HU: { flag: '🇭🇺', name: 'Maďarsko' },
  PL: { flag: '🇵🇱', name: 'Poľsko' },
  IT: { flag: '🇮🇹', name: 'Taliansko' },
  DK: { flag: '🇩🇰', name: 'Dánsko' },
  HR: { flag: '🇭🇷', name: 'Chorvátsko' },
  FR: { flag: '🇫🇷', name: 'Francúzsko' },
  GB: { flag: '🇬🇧', name: 'Veľká Británia' },
  SI: { flag: '🇸🇮', name: 'Slovinsko' }
};

function updateMapCountryDropdownCounts() {
  const sel = document.getElementById('mapFilterCountry');
  if (!sel || appState.stations.length === 0) return;
  const counts = new Map();
  let allSt = 0;
  let allPts = 0;
  for (const st of appState.stations) {
    const iso = String(st.country || 'EU').toUpperCase();
    const pts = Number(st.totalPorts) || Number(st.stalls) || 2;
    allSt += 1;
    allPts += pts;
    const prev = counts.get(iso) || { st: 0, pts: 0 };
    prev.st += 1;
    prev.pts += pts;
    counts.set(iso, prev);
  }
  Array.from(sel.options).forEach((opt) => {
    const val = String(opt.value || '').toUpperCase();
    if (!val) {
      opt.textContent = `🌍 Všetky krajiny EÚ (${allSt.toLocaleString('sk-SK')} staníc • ${allPts.toLocaleString('sk-SK')} bodov)`;
      return;
    }
    const meta = COUNTRY_META_UI[val] || { flag: '🇪🇺', name: val };
    const c = counts.get(val) || { st: 0, pts: 0 };
    opt.textContent = `${meta.flag} ${meta.name} (${c.st.toLocaleString('sk-SK')} staníc / ${c.pts.toLocaleString('sk-SK')} bodov)`;
  });
}

// ============================================================================
// Tab 1: Best Price Calculator Rendering
// ============================================================================
function renderBestPriceCalculation() {
  const kwh = Number(document.getElementById('calcKwh')?.value) || 40;
  const minutes = Number(document.getElementById('calcMinutes')?.value) || 45;
  const technology = document.getElementById('calcTech')?.value || 'ALL';
  const country = document.getElementById('calcCountry')?.value || '';
  const cardOwner = document.getElementById('calcCardOwner')?.value || '';
  const network = document.getElementById('calcNetwork')?.value || '';
  const tariff = document.getElementById('calcTariff')?.value || '';
  const useWallet = document.getElementById('calcUseWallet')?.checked !== false;
  const includeVat = document.getElementById('calcIncludeVat')?.checked !== false;
  const includeMonthlyFee = document.getElementById('calcIncludeMonthly')?.checked === true;

  const kwhLbl = document.getElementById('valKwhLabel');
  if (kwhLbl) kwhLbl.textContent = `${kwh} kWh`;
  const minLbl = document.getElementById('valMinLabel');
  if (minLbl) minLbl.textContent = `${minutes} min`;

  const activeWallet = useWallet ? (appState.userProfile.wallet || []) : [];

  const res = calculateBestPricesLocal({
    country,
    cardOwner,
    network,
    tariff,
    wallet: activeWallet,
    technology,
    kwh,
    minutes,
    includeVat,
    includeMonthlyFee,
    targetCurrency: appState.targetCurrency
  });

  const winnerContainer = document.getElementById('bestWinnerContainer');
  const grid = document.getElementById('bestResultsGrid');
  const countSpan = document.getElementById('calcMatchesCount');
  if (countSpan) countSpan.textContent = `${res.totalMatches} vyhovujúcich cenníkov`;

  if (!res.bestOption) {
    if (winnerContainer) winnerContainer.innerHTML = '';
    if (grid) {
      grid.innerHTML = `<div style="padding: 1.5rem; color: var(--text-secondary);">Pre zvolenú kombináciu filtrov sa nenašla žiadna cenníková položka. Skúste odškrtnúť obmedzenie na karty v profile alebo uvoľniť filter siete.</div>`;
    }
    return;
  }

  const w = res.bestOption;
  const c = w.calculation;
  const unitConvertedWinner = convertClientCurrency(c.unitPriceNative, w.currency, c.targetCurrency);
  if (winnerContainer) {
    winnerContainer.innerHTML = `
      <div class="winner-banner">
        <div>
          <span class="winner-tag">★ Najvýhodnejšia karta pre toto nabíjanie</span>
          <div class="winner-title">${escapeHtml(w.cardOwner)} → ${escapeHtml(w.network)}</div>
          <div style="font-size: 0.9rem; color: var(--text-secondary); margin-top: 0.2rem;">
            Tarif: <strong>${escapeHtml(w.tariff)}</strong> • Výkon: <strong>${escapeHtml(w.technology)}</strong> • Krajina: <strong>${escapeHtml(w.country)}</strong>
          </div>
          <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.35rem;">
            Voľné minúty: <strong>${escapeHtml(w.freeMinutes)}</strong> • Po limite: <strong>${escapeHtml(w.overtimeVat)} ${escapeHtml(w.currency)}/min</strong> • Mesačný paušál: <strong>${escapeHtml(w.monthlyFeeVat)} ${escapeHtml(w.currency)}</strong>
          </div>
        </div>
        <div class="winner-price-box">
          <div class="winner-total">${c.effectivePerKwhConverted.toFixed(2)} ${escapeHtml(c.targetCurrency)}/kWh</div>
          <div class="winner-sub">
            Odhad relácie: <strong>${c.totalConverted.toFixed(2)} ${escapeHtml(c.targetCurrency)}</strong>
            (${c.unitPriceNative} ${escapeHtml(w.currency)}/kWh${w.currency !== c.targetCurrency ? ` ≈ ${unitConvertedWinner.toFixed(2)} ${escapeHtml(c.targetCurrency)}/kWh • 🏦 ČNB` : ''})
          </div>
          ${res.maxSavingsConverted > 0 ? `<div style="font-size: 0.78rem; color: var(--accent-green); margin-top: 0.25rem;">Úspora až ${res.maxSavingsConverted.toFixed(2)} ${escapeHtml(c.targetCurrency)} oproti najdrahšej karte</div>` : ''}
        </div>
      </div>
    `;
  }

  if (grid) {
    grid.innerHTML = res.results.slice(0, 36).map((item, idx) => {
      const calc = item.calculation;
      const techUpper = String(item.technology).toUpperCase();
      const techClass = techUpper.includes('UFC') || techUpper.includes('ULTRA') ? 'ufc' : (techUpper.includes('DC') ? 'dc' : '');
      const unitConv = convertClientCurrency(calc.unitPriceNative, item.currency, calc.targetCurrency);
      return `
        <div class="price-card ${idx === 0 ? 'rank-1' : ''}">
          <div>
            <div class="price-card-top">
              <span class="rank-badge">#${idx + 1} • ${escapeHtml(item.country)}</span>
              <span class="tech-pill ${techClass}">${escapeHtml(item.technology)}</span>
            </div>
            <div style="font-weight: 700; font-size: 1rem; margin-top: 0.45rem;">
              ${escapeHtml(item.cardOwner)}
            </div>
            <div style="font-size: 0.84rem; color: var(--accent-blue); font-weight: 600;">
              Sieť: ${escapeHtml(item.network)} • Tarif: ${escapeHtml(item.tariff)}
            </div>
            <div style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 0.35rem;">
              Voľné min: ${escapeHtml(item.freeMinutes)} ${calc.overtimeMinutes > 0 ? `(nadčas ${calc.overtimeMinutes} min: +${calc.overtimeCostNative.toFixed(2)} ${escapeHtml(item.currency)})` : ''}
              • Paušál: ${escapeHtml(item.monthlyFeeVat)} ${escapeHtml(item.currency)}
            </div>
            ${item.note ? `<div style="font-size: 0.73rem; color: var(--text-muted); margin-top: 0.25rem;">${escapeHtml(item.note)}</div>` : ''}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: flex-end; border-top: 1px solid var(--border-color); padding-top: 0.55rem;">
            <div title="${escapeHtml(getCnbRateTooltip(item.currency, calc.targetCurrency))}">
              <div style="font-size: 0.74rem; color: var(--text-secondary);">Základná sadzba</div>
              <div style="font-weight: 700;">${calc.unitPriceNative} ${escapeHtml(item.currency)}/kWh</div>
              ${item.currency !== calc.targetCurrency ? `<div style="font-size: 0.71rem; color: var(--accent-blue);">🏦 ${unitConv.toFixed(2)} ${escapeHtml(calc.targetCurrency)}/kWh</div>` : ''}
            </div>
            <div style="text-align: right;">
              <div style="font-size: 1.2rem; font-weight: 800; color: ${idx === 0 ? 'var(--accent-green)' : 'var(--text-primary)'};">
                ${calc.effectivePerKwhConverted.toFixed(2)} ${escapeHtml(calc.targetCurrency)}/kWh
              </div>
              <div style="font-size: 0.73rem; color: var(--text-secondary);">
                Relácia: ${calc.totalConverted.toFixed(2)} ${escapeHtml(calc.targetCurrency)}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function applyStationToCalculator(st) {
  if (!st) return;
  const calcCountry = document.getElementById('calcCountry');
  const calcNetwork = document.getElementById('calcNetwork');
  const calcTech = document.getElementById('calcTech');

  const mappedCountry = ISO_TO_CALC_COUNTRY[String(st.country || '').toUpperCase()] || '';
  if (calcCountry && mappedCountry) {
    const opt = Array.from(calcCountry.options).find(
      (o) => stripDiacriticsClient(o.value) === stripDiacriticsClient(mappedCountry)
    );
    if (opt) calcCountry.value = opt.value;
  }

  if (calcNetwork && st.network) {
    const netOpt = Array.from(calcNetwork.options).find(
      (o) => stripDiacriticsClient(o.value) === stripDiacriticsClient(st.network) ||
             stripDiacriticsClient(o.value).includes(stripDiacriticsClient(st.network))
    );
    calcNetwork.value = netOpt ? netOpt.value : '';
  }

  if (calcTech && Array.isArray(st.technologies)) {
    if (st.technologies.includes('UFC')) calcTech.value = 'UFC';
    else if (st.technologies.includes('DC')) calcTech.value = 'DC';
    else calcTech.value = 'AC';
  }

  switchTab('tab-best');
  renderBestPriceCalculation();
  showToast(`⚡ Kalkulačka nastavená pre: ${st.name} (${st.network})`);
}

async function searchStationsForCalculator({ query = '', lat = null, lng = null } = {}) {
  const listEl = document.getElementById('calcNearestStationsList');
  if (!listEl) return;
  listEl.style.display = 'flex';
  listEl.innerHTML = `<div style="font-size:0.78rem; color:var(--text-secondary);">🔎 Vyhľadávam najbližšie nabíjacie stanice...</div>`;

  let refLat = lat;
  let refLng = lng;
  let matches = [];

  if (!Number.isFinite(refLat) && query) {
    // 1. Direct local station match by street/name/town
    const qNorm = stripDiacriticsClient(query);
    matches = appState.stations
      .filter((s) => stripDiacriticsClient(`${s.name} ${s.address} ${s.city} ${s.network}`).includes(qNorm))
      .slice(0, 8);

    // 2. Geocode online/offline to get coordinates & nearby real stations
    try {
      const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(query)}&autoSyncStations=true`);
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        if (geoData.newlyAddedStations > 0) await syncWithServer(true);
        if (Array.isArray(geoData.results) && geoData.results.length > 0) {
          refLat = geoData.results[0].lat;
          refLng = geoData.results[0].lng;
        }
      }
    } catch (_) {}
  } else if (Number.isFinite(refLat) && Number.isFinite(refLng)) {
    try {
      const revRes = await fetch(`/api/reverse-geocode?lat=${refLat}&lng=${refLng}&autoSyncStations=true`);
      if (revRes.ok) {
        const revData = await revRes.json();
        if (revData.newlyAddedStations > 0) await syncWithServer(true);
        const geoIn = document.getElementById('calcGeoInput');
        if (geoIn && revData.label) geoIn.value = revData.label;
      }
    } catch (_) {}
  }

  if (Number.isFinite(refLat) && Number.isFinite(refLng)) {
    const byDist = appState.stations
      .map((s) => ({ ...s, distanceKm: haversineKmClient(refLat, refLng, s.lat, s.lng) }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 8);
    const seen = new Set(matches.map((m) => m.id));
    for (const s of byDist) {
      if (!seen.has(s.id)) {
        matches.push(s);
        seen.add(s.id);
      }
    }
    matches = matches.slice(0, 10);
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="font-size:0.78rem; color:var(--accent-amber);">Žiadna stanica sa nenašla pre „${escapeHtml(query)}“. Skúste názov mesta alebo ulice.</div>`;
    return;
  }

  listEl.innerHTML = matches.map((st, idx) => `
    <button
      type="button"
      class="btn btn-sm calc-station-pick"
      data-idx="${idx}"
      style="justify-content: space-between; text-align: left; width: 100%; font-weight: 500;"
    >
      <span>
        <strong>${escapeHtml(st.name)}</strong>
        <span style="font-size:0.73rem; color:var(--text-secondary);"> • ${escapeHtml(st.network)} (${st.maxPowerKw} kW) • ${escapeHtml(st.address || st.city || '')}</span>
      </span>
      ${typeof st.distanceKm === 'number' ? `<span class="distance-badge">📍 ${st.distanceKm.toFixed(2)} km</span>` : `<span class="port-badge available">${escapeHtml(st.country)}</span>`}
    </button>
  `).join('');

  listEl.querySelectorAll('.calc-station-pick').forEach((btn) => {
    btn.addEventListener('click', () => {
      const picked = matches[Number(btn.getAttribute('data-idx'))];
      if (picked) applyStationToCalculator(picked);
    });
  });
}

// ============================================================================
// Tab 2: 3,650+ Stations Map with Viewport Clustering, 30-Day Price Cache & Multi-Operator Best Price
// ============================================================================
const STATION_PRICE_CACHE_KEY = 'ev_station_price_cache_v2';
const STATION_PRICE_DAYS_KEY = 'ev_station_price_cache_days';
let localPriceCache = null;
let stationPriceMemo = new Map();

function getStationPriceCacheDays() {
  const inputEl = document.getElementById('mapPriceCacheDays');
  if (inputEl) {
    const val = Number(inputEl.value);
    if (Number.isFinite(val) && val > 0) return Math.min(365, Math.max(1, Math.round(val)));
  }
  const saved = Number(localStorage.getItem(STATION_PRICE_DAYS_KEY));
  if (Number.isFinite(saved) && saved > 0) return Math.min(365, Math.max(1, Math.round(saved)));
  return 30; // default 30 days
}

function loadLocalStationPriceCache() {
  if (localPriceCache) return localPriceCache;
  try {
    const raw = localStorage.getItem(STATION_PRICE_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        localPriceCache = parsed;
        // Purge any stale test card fixtures from client cache
        let pruned = false;
        for (const [id, entry] of Object.entries(localPriceCache)) {
          if (entry && (
            String(entry.bestOperator || '').includes('Test Karta') ||
            String(entry.bestOperator || '').includes('Moja Firemn') ||
            String(entry.bestTariff || '').includes('Firemný Paušál')
          )) {
            delete localPriceCache[id];
            pruned = true;
          }
        }
        if (pruned) saveLocalStationPriceCache();
        return localPriceCache;
      }
    }
  } catch (_) {}
  localPriceCache = {};
  return localPriceCache;
}

function saveLocalStationPriceCache() {
  if (!localPriceCache) return;
  try {
    localStorage.setItem(STATION_PRICE_CACHE_KEY, JSON.stringify(localPriceCache));
  } catch (_) {}
}

function clearLocalStationPriceCache() {
  localPriceCache = {};
  try {
    localStorage.removeItem(STATION_PRICE_CACHE_KEY);
  } catch (_) {}
  stationPriceMemo.clear();
  fetch('/api/stations/prices/cache', { method: 'DELETE' }).catch(() => {});
  showToast('🔄 Cache cien staníc bola vyčistená. Prepočítavam stanice znova...');
  refreshAdminCacheStatus();
  initOrUpdateMap();
}

async function refreshAdminCacheStatus() {
  const el = document.getElementById('adminCacheStatusText');
  if (!el) return;
  try {
    const res = await fetch('/api/stations/prices/cache?days=30');
    if (res.ok) {
      const data = await res.json();
      const count = data?.totalEntries || data?.count || Object.keys(localPriceCache || {}).length || 0;
      el.innerHTML = `V 30-dňovej pamäti je uložených <strong>${count}</strong> cien staníc. Ceny sa načítavajú online priamo z aplikácií operátorov. Režim: Online / Offline 30 dní.`;
      return;
    }
  } catch (_) {}
  const count = Object.keys(localPriceCache || {}).length || 0;
  el.innerHTML = `V lokálnej 30-dňovej pamäti je uložených <strong>${count}</strong> staníc. Režim: Online / Offline 30 dní.`;
}

function determineClientPriceTier(effectivePerKwh, currency = 'CZK') {
  const rate = Number(effectivePerKwh) || 0;
  if (currency === 'EUR') {
    if (rate <= 0.42) return 'green';
    if (rate <= 0.60) return 'yellow';
    return 'red';
  }
  if (rate <= 10.50) return 'green';
  if (rate <= 15.00) return 'yellow';
  return 'red';
}

function getPriceTierLabel(tier) {
  if (tier === 'green') return '🟢 Lacná';
  if (tier === 'yellow') return '🟡 Stredná';
  return '🔴 Drahá';
}

function getMemoizedStationPricing(station) {
  const filterTech = document.getElementById('mapFilterTech')?.value || 'ALL';
  const kwh = Number(document.getElementById('calcKwh')?.value) || 40;
  const minutes = Number(document.getElementById('calcMinutes')?.value) || 45;
  const includeVat = document.getElementById('calcIncludeVat')?.checked !== false;
  const targetCurrency = appState.targetCurrency || 'CZK';
  const cacheDays = getStationPriceCacheDays();
  const maxAgeMs = cacheDays * 24 * 60 * 60 * 1000;

  const maxP = Number(station.maxPowerKw) || 0;
  const techs = Array.isArray(station.technologies) ? station.technologies.map(t => String(t).toUpperCase()) : [];
  const hasUfc = techs.includes('UFC') || maxP >= 150;
  const hasDc = techs.includes('DC') || (maxP >= 40 && maxP < 150);
  const hasAc = techs.includes('AC') || maxP <= 43;

  let techToQuery = 'AC';
  if (filterTech === 'ALL' || filterTech === 'KW_50' || filterTech === 'KW_150' || filterTech === 'KW_300') {
    techToQuery = hasUfc ? 'UFC' : (hasDc ? 'DC' : 'AC');
  } else if (filterTech === 'UFC') {
    techToQuery = hasUfc ? 'UFC' : (hasDc ? 'DC' : 'AC');
  } else if (filterTech === 'DC') {
    techToQuery = hasDc ? 'DC' : (hasUfc ? 'UFC' : 'AC');
  } else if (filterTech === 'AC') {
    techToQuery = hasAc ? 'AC' : (hasDc ? 'DC' : 'UFC');
  } else {
    techToQuery = filterTech;
  }

  const stId = String(station.id || `${station.lat}_${station.lng}`);
  const persistentKey = `${stId}_${station.network || ''}_${techToQuery}_${targetCurrency}`;

  // 1. Check persistent 30-day cache
  const pCache = loadLocalStationPriceCache();
  const cachedEntry = pCache[persistentKey];
  if (cachedEntry && cachedEntry.timestamp && (Date.now() - cachedEntry.timestamp) < maxAgeMs) {
    const ageDays = Number(((Date.now() - cachedEntry.timestamp) / (24 * 60 * 60 * 1000)).toFixed(1));
    return {
      best: cachedEntry.best,
      top3: cachedEntry.top3,
      tier: cachedEntry.tier || determineClientPriceTier(cachedEntry.best?.calculation?.effectivePerKwhConverted, targetCurrency),
      bestOperator: cachedEntry.bestOperator || cachedEntry.best?.cardOwner || 'Operátor',
      fromCache: true,
      ageDays,
      cacheDays
    };
  }

  // 2. Check transient memory memo
  const memoKey = `${persistentKey}_${kwh}_${minutes}_${includeVat}`;
  if (stationPriceMemo.has(memoKey)) {
    return stationPriceMemo.get(memoKey);
  }

  // 3. Compute best price across ALL available operators (wallet: [] so every operator is evaluated)
  const calc = calculateBestPricesLocal({
    country: station.country,
    wallet: [], // evaluate all available operators!
    network: station.network,
    technology: techToQuery,
    kwh,
    minutes,
    includeVat,
    targetCurrency
  });

  const best = calc.bestOption;
  const top3 = calc.results.slice(0, 3);
  const effectivePerKwh = best?.calculation?.effectivePerKwhConverted || 0;
  const tier = determineClientPriceTier(effectivePerKwh, targetCurrency);
  const bestOperator = best?.cardOwner || station.network || 'Operátor';

  const val = {
    best,
    top3,
    tier,
    bestOperator,
    fromCache: false,
    ageDays: 0,
    cacheDays
  };

  stationPriceMemo.set(memoKey, val);

  // Persist into 30-day cache
  pCache[persistentKey] = {
    best,
    top3,
    tier,
    bestOperator,
    timestamp: Date.now()
  };
  saveLocalStationPriceCache();

  return val;
}

function setReferenceLocation({ lat, lng, label = '', source = 'GPS', zoom = 13 }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  appState.referencePoint = { lat, lng, label: label || `${lat.toFixed(5)}, ${lng.toFixed(5)}`, source };

  const banner = document.getElementById('activeLocationBanner');
  const bannerTxt = document.getElementById('activeLocationText');
  const radiusKm = Number(document.getElementById('mapRadiusKm')?.value) || 0;
  if (banner && bannerTxt) {
    banner.classList.add('visible');
    bannerTxt.innerHTML = `📍 Referenčný bod (${escapeHtml(source)}): <strong>${escapeHtml(appState.referencePoint.label)}</strong> (${lat.toFixed(4)}, ${lng.toFixed(4)}) ${radiusKm > 0 ? `• Filter okruhu: <strong>do ${radiusKm} km</strong>` : '• Zoradené podľa vzdialenosti'}`;
  }

  if (appState.mapInstance && window.L) {
    if (zoom) appState.mapInstance.setView([lat, lng], zoom);
    renderReferenceOverlayOnMap();
  }
  initOrUpdateMap();
}

function renderReferenceOverlayOnMap() {
  if (!appState.mapInstance || !window.L) return;
  if (appState.refMarker) {
    appState.refMarker.remove();
    appState.refMarker = null;
  }
  if (appState.refCircle) {
    appState.refCircle.remove();
    appState.refCircle = null;
  }
  const ref = appState.referencePoint;
  if (!ref) return;

  const pinIcon = window.L.divIcon({
    className: 'custom-gps-ref-icon',
    html: `<div class="gps-pulse-pin" title="${escapeHtml(ref.label)}"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
  appState.refMarker = window.L.marker([ref.lat, ref.lng], { icon: pinIcon })
    .addTo(appState.mapInstance)
    .bindPopup(`<strong>📍 ${escapeHtml(ref.label)}</strong><br/><span style="font-size:11px;">${ref.lat.toFixed(5)}, ${ref.lng.toFixed(5)} (${escapeHtml(ref.source)})</span>`);

  const radiusKm = Number(document.getElementById('mapRadiusKm')?.value) || 0;
  if (radiusKm > 0) {
    appState.refCircle = window.L.circle([ref.lat, ref.lng], {
      radius: radiusKm * 1000,
      color: '#38bdf8',
      weight: 1.5,
      fillColor: '#0284c7',
      fillOpacity: 0.08
    }).addTo(appState.mapInstance);
  }
}

function clearReferenceLocation() {
  appState.referencePoint = null;
  if (appState.gpsWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(appState.gpsWatchId);
    appState.gpsWatchId = null;
    const liveBtn = document.getElementById('btnToggleLiveGps');
    if (liveBtn) liveBtn.classList.remove('btn-success');
  }
  if (appState.refMarker) {
    appState.refMarker.remove();
    appState.refMarker = null;
  }
  if (appState.refCircle) {
    appState.refCircle.remove();
    appState.refCircle = null;
  }
  const banner = document.getElementById('activeLocationBanner');
  if (banner) banner.classList.remove('visible');
  initOrUpdateMap();
}

function getFilteredStations() {
  stationPriceMemo = new Map();
  const country = document.getElementById('mapFilterCountry')?.value || '';
  const network = document.getElementById('mapFilterNetwork')?.value || '';
  const tech = document.getElementById('mapFilterTech')?.value || 'ALL';
  const priceTier = document.getElementById('mapFilterPriceTier')?.value || 'ALL';
  const timeLimit = document.getElementById('mapFilterTimeLimit')?.value || 'ALL';
  const citySearch = stripDiacriticsClient((document.getElementById('mapSearchCity')?.value || '').trim());
  const onlyFree = document.getElementById('mapFilterOnlyFree')?.checked === true;
  const ref = appState.referencePoint;
  const radiusKm = Number(document.getElementById('mapRadiusKm')?.value) || 0;

  const list = appState.stations
    .filter((st) => {
      if (country && String(st.country).toUpperCase() !== country.toUpperCase()) return false;
      if (network && String(st.network).toLowerCase() !== network.toLowerCase()) return false;
      if (tech !== 'ALL') {
        const maxP = Number(st.maxPowerKw) || 0;
        const techs = Array.isArray(st.technologies) ? st.technologies.map((t) => String(t).toUpperCase()) : [];
        const hasPorts = Array.isArray(st.ports) && st.ports.length > 0;

        if (tech === 'AC') {
          if (!techs.includes('AC') && maxP > 43 && (!hasPorts || !st.ports.some((p) => p.technology === 'AC' || Number(p.powerKw) <= 43))) return false;
        } else if (tech === 'DC') {
          if (!techs.includes('DC') && (maxP < 40 || maxP >= 150) && (!hasPorts || !st.ports.some((p) => p.technology === 'DC' || (Number(p.powerKw) >= 40 && Number(p.powerKw) < 150)))) return false;
        } else if (tech === 'UFC') {
          if (!techs.includes('UFC') && maxP < 150 && (!hasPorts || !st.ports.some((p) => p.technology === 'UFC' || Number(p.powerKw) >= 150))) return false;
        } else if (tech === 'KW_50') {
          if (maxP < 50 && (!hasPorts || !st.ports.some((p) => Number(p.powerKw) >= 50))) return false;
        } else if (tech === 'KW_150') {
          if (maxP < 150 && (!hasPorts || !st.ports.some((p) => Number(p.powerKw) >= 150))) return false;
        } else if (tech === 'KW_300') {
          if (maxP < 300 && (!hasPorts || !st.ports.some((p) => Number(p.powerKw) >= 300))) return false;
        } else if (!techs.includes(tech)) {
          return false;
        }
      }
      if (onlyFree && !(Number(st.freePorts) > 0)) return false;
      if (citySearch) {
        const hay = stripDiacriticsClient(`${st.name} ${st.city} ${st.address} ${st.network}`);
        if (!hay.includes(citySearch)) return false;
      }
      return true;
    })
    .map((st) => {
      const pricing = getMemoizedStationPricing(st);
      const distanceKm = ref ? haversineKmClient(ref.lat, ref.lng, st.lat, st.lng) : null;
      return {
        ...st,
        distanceKm,
        computedBest: pricing.best,
        computedTop3: pricing.top3,
        computedTier: pricing.tier || 'green',
        computedBestOperator: pricing.bestOperator || (pricing.best ? pricing.best.cardOwner : 'Operátor'),
        computedFromCache: Boolean(pricing.fromCache),
        computedAgeDays: pricing.ageDays || 0,
        computedCacheDays: pricing.cacheDays || 30
      };
    })
    .filter((st) => {
      if (priceTier !== 'ALL' && st.computedTier !== priceTier) {
        return false;
      }
      if (timeLimit !== 'ALL') {
        const best = st.computedBest;
        const fm = Number(best?.freeMinutes != null ? best.freeMinutes : (st.freeMin != null ? st.freeMin : 0));
        const ov = Number(best?.overtimeRateMin != null ? best.overtimeRateMin : (best?.overtimeVat != null ? best.overtimeVat : (st.overtimeRateMin || 0)));
        const isUnlimited = ov === 0 || fm >= 480 || !Number.isFinite(fm) || Boolean(st.isUnlimited);
        if (timeLimit === 'UNLIMITED') {
          if (!isUnlimited) return false;
        } else if (timeLimit === '3H') {
          if (!isUnlimited && fm < 180) return false;
        } else if (timeLimit === '2H') {
          if (!isUnlimited && fm < 120) return false;
        } else if (timeLimit === '1H') {
          if (!isUnlimited && fm < 60) return false;
        }
      }
      if (ref && radiusKm > 0 && typeof st.distanceKm === 'number') {
        return st.distanceKm <= radiusKm;
      }
      return true;
    });

  if (ref) {
    list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
  }
  return list;
}

function renderMapStatsStrip(stations) {
  const strip = document.getElementById('mapLiveStatsStrip');
  if (!strip) return;
  const totalPorts = stations.reduce((acc, s) => acc + (Number(s.totalPorts) || s.stalls || 2), 0);
  const freePorts = stations.reduce((acc, s) => acc + (Number(s.freePorts) ?? 1), 0);
  const occupiedPorts = stations.reduce((acc, s) => acc + (Number(s.occupiedPorts) || 0), 0);
  const outPorts = stations.reduce((acc, s) => acc + (Number(s.outOfServicePorts) || 0), 0);
  const selectedCountry = document.getElementById('mapFilterCountry')?.value || '';
  const czSub = !selectedCountry
    ? (() => {
        const czList = stations.filter((s) => String(s.country).toUpperCase() === 'CZ');
        const czPts = czList.reduce((acc, s) => acc + (Number(s.totalPorts) || s.stalls || 2), 0);
        return czList.length > 0
          ? ` • <span style="color: var(--accent-blue);">🇨🇿 ČR: <strong>${czList.length.toLocaleString('sk-SK')}</strong> staníc / <strong>${czPts.toLocaleString('sk-SK')}</strong> bodov</span>`
          : '';
      })()
    : '';

  strip.innerHTML = `
    <div>
      🔌 Vo filtri celkom: <strong>${stations.length.toLocaleString('sk-SK')}</strong> nabíjacích staníc (<strong>${totalPorts.toLocaleString('sk-SK')}</strong> fyzických nabíjacích bodov)${czSub}
    </div>
    <div style="display: flex; flex-wrap: wrap; gap: 0.85rem;">
      <span style="color: #4ade80; font-weight: 700;">🟢 Voľné práve teraz: ${freePorts.toLocaleString('sk-SK')} bodov</span>
      <span style="color: #f87171; font-weight: 700;">🔴 Obsadené: ${occupiedPorts.toLocaleString('sk-SK')}</span>
      ${outPorts > 0 ? `<span style="color: #94a3b8;">⚪ Mimo prevádzky: ${outPorts}</span>` : ''}
    </div>
  `;
}

function formatPortsHtml(st) {
  const ports = Array.isArray(st.ports) ? st.ports : [];
  if (ports.length === 0) return '';
  return `<div class="ports-grid">` +
    ports.slice(0, 8).map((p) => {
      const cls = p.status === 'FREE' ? 'free' : (p.status === 'OCCUPIED' ? 'occupied' : 'offline');
      const statusText =
        p.status === 'FREE'
          ? '🟢 Voľný'
          : (p.status === 'OCCUPIED'
              ? `🔴 ${p.currentSoc ? p.currentSoc + '%' : 'Obsadený'}${p.estRemainingMin ? ' (~' + p.estRemainingMin + 'm)' : ''}`
              : '⚪ Porucha');
      return `
        <div class="port-slot ${cls}">
          <span><strong>#${p.portNumber} ${escapeHtml(p.connectorType)}</strong> (${p.powerKw}kW)</span>
          <span>${statusText}</span>
        </div>
      `;
    }).join('') +
    `</div>`;
}

function initOrUpdateMap() {
  const allFiltered = getFilteredStations();
  renderMapStatsStrip(allFiltered);

  const leafletDiv = document.getElementById('leafletMap');
  const canvasEl = document.getElementById('offlineMapCanvas');

  if (window.L && leafletDiv) {
    if (canvasEl) canvasEl.style.display = 'none';
    leafletDiv.style.display = 'block';

    if (!appState.mapInstance) {
      appState.mapInstance = window.L.map('leafletMap').setView([49.8, 15.5], 7);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap • MPO ČR • BNetzA • SFOE'
      }).addTo(appState.mapInstance);

      appState.mapInstance.on('moveend zoomend', () => {
        renderViewportMarkersAndSidebar(getFilteredStations());
      });

      appState.mapInstance.on('click', async (ev) => {
        if (!appState.pickOnMapMode) return;
        appState.pickOnMapMode = false;
        document.getElementById('btnPickOnMap')?.classList.remove('btn-primary');
        const { lat, lng } = ev.latlng;
        let label = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        try {
          const r = await fetch(`/api/reverse-geocode?lat=${lat}&lng=${lng}&autoSyncStations=true`);
          if (r.ok) {
            const d = await r.json();
            if (d.label) label = d.label;
            if (d.newlyAddedStations > 0) await syncWithServer(true);
          }
        } catch (_) {}
        setReferenceLocation({ lat, lng, label, source: 'Bod na mape', zoom: Math.max(appState.mapInstance.getZoom(), 13) });
      });
    }

    renderReferenceOverlayOnMap();
    renderViewportMarkersAndSidebar(allFiltered);
  } else {
    if (leafletDiv) leafletDiv.style.display = 'none';
    if (canvasEl) {
      canvasEl.style.display = 'block';
      renderOfflineVectorCanvasMap(canvasEl, allFiltered);
      renderStationsSidebar(allFiltered.slice(0, 80), allFiltered.length, allFiltered);
    }
  }
}

function renderViewportMarkersAndSidebar(stations) {
  if (!appState.mapInstance) return;

  appState.mapMarkers.forEach((m) => m.remove());
  appState.mapMarkers = [];

  const bounds = appState.mapInstance.getBounds();
  const zoom = appState.mapInstance.getZoom();
  const densityMode = document.getElementById('mapIconDensityMode')?.value || 'auto';
  const inView = stations.filter((st) => bounds.contains([st.lat, st.lng]));
  const isHighDensity = densityMode === 'compact' || (densityMode === 'auto' && (inView.length > 40 || zoom <= 11));

  renderStationsSidebar(inView.slice(0, 80), inView.length, stations, inView);

  // Cluster stations smoothly when zoomed out and > 160 stations are in viewport
  if (zoom <= 9 && inView.length > 160) {
    const cellDeg = zoom <= 6 ? 1.1 : (zoom === 7 ? 0.55 : (zoom === 8 ? 0.28 : 0.14));
    const clusters = new Map();

    for (const st of inView) {
      const gx = Math.floor(st.lng / cellDeg);
      const gy = Math.floor(st.lat / cellDeg);
      const key = `${gx}_${gy}`;
      let cl = clusters.get(key);
      if (!cl) {
        cl = {
          count: 0,
          latSum: 0,
          lngSum: 0,
          freePorts: 0,
          totalPorts: 0,
          minPrice: Infinity,
          currency: appState.targetCurrency
        };
        clusters.set(key, cl);
      }
      cl.count += 1;
      cl.latSum += st.lat;
      cl.lngSum += st.lng;
      cl.freePorts += Number(st.freePorts) || 0;
      cl.totalPorts += Number(st.totalPorts) || 2;
      if (st.computedBest) {
        const eff = st.computedBest.calculation.effectivePerKwhConverted;
        if (eff < cl.minPrice) {
          cl.minPrice = eff;
          cl.minTier = st.computedTier || 'green';
        }
      }
    }

    clusters.forEach((cl) => {
      const cLat = cl.latSum / cl.count;
      const cLng = cl.lngSum / cl.count;
      const tierTag = cl.minTier === 'green' ? ' [🟢 Lacné]' : (cl.minTier === 'yellow' ? ' [🟡 Stredné]' : (cl.minTier === 'red' ? ' [🔴 Drahé]' : ''));
      const priceTxt = Number.isFinite(cl.minPrice) ? ` • od ${cl.minPrice.toFixed(2)} ${cl.currency}/kWh${tierTag}` : '';
      const html = `<div class="map-cluster-pin">⚡ ${cl.count} staníc (🟢 ${cl.freePorts}/${cl.totalPorts})${escapeHtml(priceTxt)}</div>`;
      const icon = window.L.divIcon({
        className: 'custom-cluster-marker',
        html,
        iconSize: [210, 28],
        iconAnchor: [105, 14]
      });
      const marker = window.L.marker([cLat, cLng], { icon }).addTo(appState.mapInstance);
      marker.on('click', () => {
        appState.mapInstance.setView([cLat, cLng], Math.min(zoom + 2, 13));
      });
      appState.mapMarkers.push(marker);
    });
    return;
  }

  // Render individual station pins with live free ports + best price
  inView.slice(0, 260).forEach((st) => {
    const b = st.computedBest;
    const tier = st.computedTier || 'green';
    const tierLabel = tier === 'green' ? 'Lacná' : (tier === 'yellow' ? 'Stredná' : 'Drahá');
    const tierEmoji = tier === 'green' ? '🟢' : (tier === 'yellow' ? '🟡' : '🔴');
    const free = Number(st.freePorts) ?? 2;
    const total = Number(st.totalPorts) || st.stalls || 2;
    const isBusy = free === 0;
    const dot = isBusy ? '🔴' : '🟢';
    const targetCurr = b?.calculation?.targetCurrency || appState.targetCurrency || 'CZK';
    const effPrice = b ? b.calculation.effectivePerKwhConverted.toFixed(2) : '';
    const priceUnitLabel = b
      ? `${effPrice} ${targetCurr}/kWh`
      : `${st.maxPowerKw}kW`;

    let icon;
    if (isHighDensity) {
      const bestOp = st.computedBestOperator || '';
      const tooltip = `${st.name} • ${bestOp ? bestOp + ': ' : ''}${priceUnitLabel} [${tierEmoji} ${tierLabel}] (${dot} ${free}/${total} voľných)`;
      const pillContent = b
        ? `<span>${tierEmoji}</span> <span>${effPrice}</span>`
        : `<span>⚡</span> <span>${st.maxPowerKw}k</span>`;
      icon = window.L.divIcon({
        className: 'custom-compact-ev-marker',
        html: `<div class="map-compact-pin tier-${tier} ${isBusy ? 'busy' : ''}" title="${escapeHtml(tooltip)}">${pillContent}</div>`,
        iconSize: [64, 22],
        iconAnchor: [32, 11]
      });
    } else {
      const bestOpTxt = st.computedBestOperator ? ` • ${st.computedBestOperator}` : '';
      const badgeClass = `tier-badge-${tier}`;
      icon = window.L.divIcon({
        className: 'custom-ev-marker',
        html: `<div class="map-price-pin tier-${tier} ${isBusy ? 'busy' : ''}">${dot} ${free}/${total} • <strong>${escapeHtml(priceUnitLabel)}</strong> <span class="pin-tier-tag ${badgeClass}">[${tierEmoji} ${tierLabel}]</span>${escapeHtml(bestOpTxt)}</div>`,
        iconSize: [180, 26],
        iconAnchor: [90, 13]
      });
    }

    const portsListHtml = (st.ports || []).map((p) => {
      const stIcon = p.status === 'FREE' ? '🟢 Voľný' : (p.status === 'OCCUPIED' ? `🔴 Obsadený (${p.currentSoc || 60}% SoC, ~${p.estRemainingMin || 15} min)` : '⚪ Mimo prevádzky');
      return `<div style="font-size:11px; display:flex; justify-content:space-between; gap:8px; padding:2px 0; border-bottom:1px dashed #e2e8f0;">
        <span><strong>Port #${p.portNumber} ${escapeHtml(p.connectorType)}</strong> (${p.powerKw} kW)</span>
        <span>${stIcon}</span>
      </div>`;
    }).join('');

    const topListHtml = st.computedTop3.map((opt, idx) =>
      `<div style="font-size:12px; margin-top:3px; display:flex; justify-content:space-between; align-items:center;">
        <span><strong>#${idx + 1} ${escapeHtml(opt.cardOwner)} (${escapeHtml(opt.tariff)})</strong></span>
        <span style="text-align:right;">
          <strong style="color:#15803d; font-size:12px;">${opt.calculation.effectivePerKwhConverted.toFixed(2)} ${escapeHtml(opt.calculation.targetCurrency)}/kWh</strong>
          <span style="font-size:10px; color:#64748b;"> (relácia: ${opt.calculation.totalConverted.toFixed(2)} ${escapeHtml(opt.calculation.targetCurrency)})</span>
        </span>
      </div>`
    ).join('');

    const distLine = typeof st.distanceKm === 'number'
      ? `<div style="font-size:11px; color:#0284c7; font-weight:700; margin-bottom:4px;">📍 Vzdialenosť: ${st.distanceKm.toFixed(2)} km • <a href="https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}" target="_blank" rel="noopener" style="color:#0284c7;">🧭 Navigovať</a></div>`
      : `<div style="font-size:11px; margin-bottom:4px;"><a href="https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}" target="_blank" rel="noopener" style="color:#0284c7; font-weight:700;">🧭 Navigovať v Google Maps</a></div>`;

    const isAbrp = st.source === 'ABRP' || String(st.id || '').startsWith('ABRP_');
    const abrpBadgeHtml = isAbrp ? `<span class="abrp-source-badge" style="margin-left:4px;">⚡ ABRP Live</span>` : '';

    const popupHtml = `
      <div style="color:#0f172a; min-width:275px;">
        <div style="font-weight:800; font-size:14px;">${escapeHtml(st.name)}</div>
        <div style="font-size:12px; color:#0284c7; font-weight:700; margin:2px 0;">
          Sieť: ${escapeHtml(st.network)} (${escapeHtml(st.country)}) • Max ${st.maxPowerKw} kW ${abrpBadgeHtml}
        </div>
        <div style="font-size:11px; color:#64748b; margin-bottom:3px;">${escapeHtml(st.address || '')} • ${escapeHtml(st.source || '')}</div>
        ${distLine}
        <div style="background:#f1f5f9; padding:6px; border-radius:6px; margin-bottom:6px;">
          <div style="font-size:11px; font-weight:800; margin-bottom:3px;">
            Obsadenosť portov práve teraz: ${free}/${total} voľných ${isAbrp ? '• ABRP reálny stav' : ''}
          </div>
          ${portsListHtml}
        </div>
        <div style="margin-bottom:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div style="font-size:11px; font-weight:800; color:#15803d;">Najlepšia ponuka zo všetkých operátorov:</div>
            <span style="font-size:10px; font-weight:800; padding:2px 6px; border-radius:4px; color:#fff; background:${tier === 'green' ? '#16a34a' : (tier === 'yellow' ? '#ca8a04' : '#dc2626')};">
              ${tier === 'green' ? '🟢 Lacná stanica (do 10.50 Kč / 0.42 €/kWh)' : (tier === 'yellow' ? '🟡 Stredná cena (10.50–15 Kč / 0.42–0.60 €/kWh)' : '🔴 Drahá stanica (nad 15 Kč / 0.60 €/kWh)')}
            </span>
          </div>
          <div style="font-size:10px; color:#64748b; margin-bottom:4px;">
            ${st.computedFromCache ? `⏱️ Overené z cache (staré ${st.computedAgeDays} d. • limit: ${st.computedCacheDays} dní)` : `⏱️ Čerstvo prepočítané zo všetkých operátorov`}
          </div>
          ${topListHtml || '<div style="font-size:11px;">Žiadna zhodná tarifa</div>'}
        </div>
        <div style="display:flex; gap:4px; margin-top:6px;">
          <button type="button" class="btn btn-sm btn-popup-abrp-hud" data-station-id="${escapeHtml(st.id)}" style="flex:1; font-size:11px; padding:4px 8px; background:#0284c7; color:#fff; border:none; border-radius:6px; cursor:pointer; font-weight:700;">
            🚗 ABRP HUD
          </button>
          <button type="button" class="btn btn-sm btn-popup-compare" data-station-id="${escapeHtml(st.id)}" style="flex:1; font-size:11px; padding:4px 8px; background:#10b981; color:#fff; border:none; border-radius:6px; cursor:pointer; font-weight:700;">
            💳 Porovnať karty
          </button>
        </div>
      </div>
    `;

    const marker = window.L.marker([st.lat, st.lng], { icon })
      .addTo(appState.mapInstance)
      .bindPopup(popupHtml);

    appState.mapMarkers.push(marker);
  });
}

function renderOfflineVectorCanvasMap(canvas, stations) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  for (let x = 0; x < w; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Offline Vector Map (${stations.length} staníc v EÚ / CZ / SK)`, 18, 28);

  const project = (lat, lng) => ({
    x: ((lng - 8.0) / (23.0 - 8.0)) * (w - 60) + 30,
    y: ((56.0 - lat) / (56.0 - 44.0)) * (h - 60) + 30
  });

  stations.slice(0, 1500).forEach((st) => {
    const { x, y } = project(st.lat, st.lng);
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = Number(st.freePorts) > 0 ? '#22c55e' : '#ef4444';
    ctx.fill();
  });
}

function renderStationsSidebar(stationsSubset, totalInView, allFiltered = [], inViewAll = stationsSubset) {
  const container = document.getElementById('stationsListContainer');
  const countEl = document.getElementById('mapSidebarCount');
  if (countEl) {
    const viewPts = (inViewAll || stationsSubset).reduce(
      (sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2),
      0
    );
    const allPts = (allFiltered || []).reduce(
      (sum, s) => sum + (Number(s.totalPorts) || Number(s.stalls) || 2),
      0
    );
    if (appState.referencePoint) {
      countEl.textContent = `Najbližšie: ${totalInView.toLocaleString('sk-SK')} staníc (${viewPts.toLocaleString('sk-SK')} bodov)`;
    } else if (allFiltered.length > totalInView) {
      countEl.textContent = `Výrez: ${totalInView.toLocaleString('sk-SK')} staníc (${viewPts.toLocaleString('sk-SK')} bodov) z ${allFiltered.length.toLocaleString('sk-SK')} (${allPts.toLocaleString('sk-SK')} bodov)`;
    } else {
      countEl.textContent = `Celkom: ${totalInView.toLocaleString('sk-SK')} staníc (${viewPts.toLocaleString('sk-SK')} bodov)`;
    }
  }
  if (!container) return;

  if (stationsSubset.length === 0) {
    container.innerHTML = `<div style="color: var(--text-secondary); padding: 1rem;">V aktuálnom výreze mapy (alebo zvolenom okruhu km) nie sú žiadne stanice pre zvolený filter. Zväčšite okruh km, oddiaľte mapu alebo zmeňte filter.</div>`;
    return;
  }

  container.innerHTML = stationsSubset.map((st, idx) => {
    const b = st.computedBest;
    const tier = st.computedTier || 'green';
    const tierLabel = tier === 'green' ? '🟢 Lacná' : (tier === 'yellow' ? '🟡 Stredná' : '🔴 Drahá');
    const free = Number(st.freePorts) ?? 2;
    const total = Number(st.totalPorts) || st.stalls || 2;
    const distBadge = typeof st.distanceKm === 'number'
      ? `<span class="distance-badge">📍 ${st.distanceKm.toFixed(2)} km</span>`
      : '';
    return `
      <div class="station-item" data-idx="${idx}" data-id="${escapeHtml(st.id)}" data-lat="${st.lat}" data-lng="${st.lng}">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.4rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">${escapeHtml(st.name)}</div>
          <div style="display:flex; align-items:center; gap:0.35rem; flex-shrink:0;">
            ${distBadge}
            <span class="port-badge ${free > 0 ? 'available' : 'busy'}">
              ${free > 0 ? '🟢' : '🔴'} ${free}/${total} voľné
            </span>
          </div>
        </div>
        <div style="font-size: 0.78rem; color: var(--accent-blue); margin-top: 0.2rem; display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap;">
          <span>Sieť: <strong>${escapeHtml(st.network)}</strong> • ${escapeHtml(st.country)} • Max <strong>${st.maxPowerKw} kW</strong></span>
          ${(st.source === 'ABRP' || String(st.id || '').startsWith('ABRP_')) ? '<span class="abrp-source-badge">⚡ ABRP Live</span>' : ''}
        </div>
        <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 0.1rem;">
          ${escapeHtml(st.address || '')} • ${escapeHtml(st.source || '')}
        </div>
        ${formatPortsHtml(st)}
        ${
          b
            ? `<div style="margin-top: 0.45rem; padding-top: 0.4rem; border-top: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 0.77rem; color: var(--text-secondary);">
                  Najlacnejšia karta: <strong style="color: var(--text-primary);">${escapeHtml(b.cardOwner)} (${escapeHtml(b.tariff)})</strong>
                  <span class="tier-tag ${tier}" style="margin-left:5px; font-size:0.7rem; padding:1px 5px; border-radius:4px;">${tierLabel}</span>
                </span>
                <div style="text-align: right;">
                  <div style="color: var(--accent-green); font-size: 0.96rem; font-weight: 800;">
                    ${b.calculation.effectivePerKwhConverted.toFixed(2)} ${escapeHtml(b.calculation.targetCurrency)}/kWh
                  </div>
                  <div style="font-size: 0.71rem; color: var(--text-muted);">
                    Odhad relácie: ${b.calculation.totalConverted.toFixed(2)} ${escapeHtml(b.calculation.targetCurrency)}
                  </div>
                </div>
              </div>`
            : ''
        }
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-top:0.4rem; flex-wrap:wrap;">
          <a
            href="https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}"
            target="_blank"
            rel="noopener"
            class="btn btn-sm"
            style="text-decoration:none; font-size:0.73rem; padding:0.2rem 0.5rem;"
            onclick="event.stopPropagation();"
          >🧭 Navigovať</a>
          <button
            type="button"
            class="btn btn-sm btn-station-abrp-hud"
            data-idx="${idx}"
            style="font-size:0.73rem; padding:0.2rem 0.55rem; background:rgba(2, 132, 199, 0.2); border-color:rgba(2, 132, 199, 0.6); color:#38bdf8;"
            title="Otvoriť túto stanicu v ABRP s palubným cenovým HUD doplnkom"
          >🚗 ABRP HUD</button>
          <button
            type="button"
            class="btn btn-sm btn-station-compare-cards"
            data-idx="${idx}"
            style="font-size:0.73rem; padding:0.2rem 0.55rem; background:rgba(34, 197, 94, 0.18); border-color:rgba(34, 197, 94, 0.5); color:#4ade80;"
            title="Porovnať karty ČEZ FutureGo, PRE POINT, Electroverse a vlastné karty"
          >💳 Porovnať karty</button>
          <button
            type="button"
            class="btn btn-primary btn-sm btn-station-to-calc"
            data-idx="${idx}"
            style="font-size:0.73rem; padding:0.2rem 0.55rem;"
          >⚡ Vypočítať cenu</button>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.station-item').forEach((el) => {
    el.addEventListener('click', () => {
      const lat = Number(el.getAttribute('data-lat'));
      const lng = Number(el.getAttribute('data-lng'));
      if (appState.mapInstance && Number.isFinite(lat) && Number.isFinite(lng)) {
        appState.mapInstance.setView([lat, lng], 15);
      }
    });
  });

  container.querySelectorAll('.btn-station-to-calc').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const picked = stationsSubset[Number(btn.getAttribute('data-idx'))];
      if (picked) applyStationToCalculator(picked);
    });
  });

  container.querySelectorAll('.btn-station-abrp-hud').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const picked = stationsSubset[Number(btn.getAttribute('data-idx'))];
      if (picked && typeof window.openTeslaAbrpWithStation === 'function') {
        window.openTeslaAbrpWithStation(picked.id);
      }
    });
  });

  container.querySelectorAll('.btn-station-compare-cards').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const picked = stationsSubset[Number(btn.getAttribute('data-idx'))];
      if (picked) openCardCompareModal(picked);
    });
  });
}

// ============================================================================
// Tab 3: Full 14-Column Final Table (Tabulka.xlsx) + Official ČNB Conversion
// ============================================================================
function getFilteredTableRows() {
  const q = stripDiacriticsClient((document.getElementById('tblSearch')?.value || '').trim());
  const country = document.getElementById('tblFilterCountry')?.value || '';
  const category = document.getElementById('tblFilterCategory')?.value || '';
  const cardOwner = document.getElementById('tblFilterCardOwner')?.value || '';
  const network = document.getElementById('tblFilterNetwork')?.value || '';
  const tariff = document.getElementById('tblFilterTariff')?.value || '';
  const tech = document.getElementById('tblFilterTech')?.value || '';
  const currency = document.getElementById('tblFilterCurrency')?.value || '';
  const wallet = appState.tableFilterByWallet ? (appState.userProfile.wallet || []) : [];

  const filtered = appState.prices.filter((r) => {
    if (country && r.country !== country) return false;
    if (category && r.category !== category) return false;
    if (cardOwner && r.cardOwner !== cardOwner) return false;
    if (network && r.network !== network) return false;
    if (tariff && r.tariff !== tariff) return false;
    if (tech && r.technology !== tech) return false;
    if (currency && r.currency !== currency) return false;

    if (wallet.length > 0 && !cardOwner && !tariff) {
      const isRoaming = !String(r.category || '').toLowerCase().includes('domaca');
      const matchW = wallet.some(
        (sub) =>
          String(r.cardOwner).toLowerCase() === String(sub.cardOwner).toLowerCase() &&
          matchesTariffSmartClient(r.tariff, sub.tariff, isRoaming)
      );
      if (!matchW) return false;
    }

    if (q) {
      const matchAny = Object.values(r).some((v) => stripDiacriticsClient(String(v ?? '')).includes(q));
      if (!matchAny) return false;
    }
    return true;
  });

  const col = appState.sortCol;
  const dir = appState.sortAsc ? 1 : -1;
  filtered.sort((a, b) => {
    if (col === 'convertedCnb') {
      const ca = convertClientCurrency(Number(a.priceVat) || 0, a.currency, appState.targetCurrency);
      const cb = convertClientCurrency(Number(b.priceVat) || 0, b.currency, appState.targetCurrency);
      return (ca - cb) * dir;
    }
    const va = a[col];
    const vb = b[col];
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
    return String(va ?? '').localeCompare(String(vb ?? ''), 'sk') * dir;
  });

  return filtered;
}

function renderFinalTable() {
  const tbody = document.getElementById('finalPricesTbody');
  if (!tbody) return;
  const rows = getFilteredTableRows();
  const isAdmin = appState.currentUser?.role === 'admin';
  const targetCur = appState.targetCurrency || 'CZK';

  tbody.innerHTML = rows.map((r) => {
    const convertedVal = typeof r.priceVat === 'number'
      ? convertClientCurrency(r.priceVat, r.currency, targetCur)
      : null;
    const isDiffCur = String(r.currency || '').toUpperCase() !== targetCur.toUpperCase();
    const cnbTip = getCnbRateTooltip(r.currency, targetCur);
    return `
    <tr>
      <td><strong>${escapeHtml(r.country)}</strong></td>
      <td>${escapeHtml(r.category)}</td>
      <td><strong>${escapeHtml(r.cardOwner)}</strong></td>
      <td style="color: var(--accent-blue); font-weight: 600;">${escapeHtml(r.network)}</td>
      <td>${escapeHtml(r.tariff)}</td>
      <td><span class="tech-pill">${escapeHtml(r.technology)}</span></td>
      <td class="num-cell" style="color: var(--accent-green);">${typeof r.priceVat === 'number' ? r.priceVat.toFixed(2) : escapeHtml(r.priceVat)}</td>
      <td class="num-cell">${typeof r.priceNoVat === 'number' ? r.priceNoVat.toFixed(2) : escapeHtml(r.priceNoVat)}</td>
      <td>${escapeHtml(r.currency)}</td>
      <td class="num-cell" title="${escapeHtml(cnbTip)}" style="font-weight: 700; color: ${isDiffCur ? 'var(--accent-blue)' : 'var(--text-secondary)'};">
        ${convertedVal !== null ? `${convertedVal.toFixed(2)} ${escapeHtml(targetCur)}` : '-'}
      </td>
      <td>${escapeHtml(r.freeMinutes)}</td>
      <td class="num-cell">${escapeHtml(r.overtimeVat)}</td>
      <td class="num-cell">${escapeHtml(r.overtimeNoVat)}</td>
      <td class="num-cell">${escapeHtml(r.monthlyFeeVat)}</td>
      <td style="font-size: 0.76rem; color: var(--text-secondary); max-width: 280px;">${escapeHtml(r.note)}</td>
      <td style="white-space: nowrap;">
        ${
          isAdmin
            ? `<button class="btn btn-sm btn-edit-row" data-id="${escapeHtml(r.id)}" title="Upraviť v Admin sekcii">✏️</button>
               <button class="btn btn-danger btn-sm btn-delete-row" data-id="${escapeHtml(r.id)}" title="Odstrániť riadok">🗑️</button>`
            : `<span style="font-size: 0.72rem; color: var(--text-muted);" title="Vyžaduje prihlásenie Admina">🔒 Read-Only</span>`
        }
      </td>
    </tr>
  `;
  }).join('');

  if (isAdmin) {
    tbody.querySelectorAll('.btn-edit-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const row = appState.prices.find((p) => String(p.id) === String(id));
        if (row) loadRowIntoAdminForm(row);
      });
    });

    tbody.querySelectorAll('.btn-delete-row').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await deletePriceRow(id);
      });
    });
  }
}

// ============================================================================
// Tab 4 & 5: Octopus Electroverse .HAR Extractor, AI PDF Import & Admin CRUD
// ============================================================================
function renderExtractedHarPreview(extraction) {
  const diagBox = document.getElementById('harDiagnosticBox');
  const resBox = document.getElementById('harExtractionResult');
  const sumEl = document.getElementById('harDetectedSummary');
  const tbody = document.getElementById('harPreviewTbody');

  appState.extractedHarRows = Array.isArray(extraction.rows) ? extraction.rows : [];
  appState.extractedHarStations = Array.isArray(extraction.stations) ? extraction.stations : [];

  if (diagBox) {
    diagBox.style.display = 'block';
    const isWarn = extraction.emptyHar || extraction.requiresEmailAuthCode || (appState.extractedHarRows.length === 0 && appState.extractedHarStations.length === 0);
    diagBox.className = isWarn ? 'har-alert-box' : 'har-alert-box success';
    diagBox.innerHTML = `
      <div style="font-weight:700; margin-bottom:0.25rem;">
        ${extraction.requiresEmailAuthCode ? '📧 Octopus Electroverse žiada overovací kód z e-mailu (OTP / MFA)' : (extraction.emptyHar ? '⚠️ Súbor .HAR je prázdny (0 HTTP záznamov)' : '🐙 Výsledok analýzy .HAR súboru')}
      </div>
      <div>${escapeHtml(extraction.diagnosticMessage || '')}</div>
    `;
  }

  if (!resBox || !tbody) return;
  if (appState.extractedHarRows.length === 0 && appState.extractedHarStations.length === 0) {
    resBox.style.display = 'none';
    return;
  }

  resBox.style.display = 'block';
  if (sumEl) {
    sumEl.textContent = `Extrahovaných ${appState.extractedHarRows.length} cenníkových taríf a ${appState.extractedHarStations.length} nabíjacích staníc zo súboru ${extraction.filename || '.har'}`;
  }

  tbody.innerHTML = appState.extractedHarRows.slice(0, 80).map((r) => `
    <tr>
      <td>${escapeHtml(r.country)}</td>
      <td><strong>${escapeHtml(r.cardOwner)}</strong></td>
      <td>${escapeHtml(r.network)}</td>
      <td>${escapeHtml(r.tariff)}</td>
      <td>${escapeHtml(r.technology)}</td>
      <td class="num-cell" style="color: var(--accent-green);">${r.priceVat}</td>
      <td>${escapeHtml(r.currency)}</td>
      <td style="font-size: 0.74rem; color: var(--text-secondary);">${escapeHtml(r.note)}</td>
    </tr>
  `).join('');
}

async function importExtractedHarAll() {
  if (appState.extractedHarRows.length === 0 && appState.extractedHarStations.length === 0) {
    showToast('Najprv analyzujte súbor .har s dátami staníc/cien');
    return;
  }
  if (appState.currentUser?.role !== 'admin') {
    showToast('🔒 Pre uloženie dát z .HAR do databázy sa prihláste ako Admin');
    document.getElementById('authModalBackdrop')?.classList.add('open');
    return;
  }
  try {
    let impPrices = 0;
    let impStations = 0;
    if (appState.extractedHarRows.length > 0) {
      const r1 = await fetch('/api/prices', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ mode: 'upsert', rows: appState.extractedHarRows })
      });
      const d1 = await r1.json();
      if (!r1.ok) throw new Error(d1.error || `HTTP ${r1.status}`);
      impPrices = d1.importedCount || appState.extractedHarRows.length;
    }
    if (appState.extractedHarStations.length > 0) {
      const r2 = await fetch('/api/stations/bulk', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ stations: appState.extractedHarStations })
      });
      const d2 = await r2.json();
      if (!r2.ok) throw new Error(d2.error || `HTTP ${r2.status}`);
      impStations = d2.addedCount || 0;
    }
    await syncWithServer(true);
    showToast(`✅ Importované z HAR: ${impPrices} cenníkov a ${impStations} nových staníc`);
  } catch (err) {
    showToast(`❌ Chyba pri importe HAR: ${err.message}`);
  }
}
function renderExtractedPdfPreview(extraction) {
  const container = document.getElementById('pdfExtractionResult');
  const opEl = document.getElementById('pdfDetectedOperator');
  const countEl = document.getElementById('pdfDetectedCount');
  const tbody = document.getElementById('pdfPreviewTbody');

  appState.extractedPreviewRows = extraction.rows || [];
  if (!container || !tbody) return;

  container.style.display = 'block';
  if (opEl) opEl.textContent = `Operátor: ${extraction.operatorDetected || extraction.filename}`;
  if (countEl) {
    countEl.textContent = `(${appState.extractedPreviewRows.length} extrahovaných riadkov • ${extraction.ollamaUsed ? 'Ollama LLM' : 'Deterministický PDF Parser'})`;
  }

  tbody.innerHTML = appState.extractedPreviewRows.slice(0, 60).map((r) => `
    <tr>
      <td>${escapeHtml(r.country)}</td>
      <td><strong>${escapeHtml(r.cardOwner)}</strong></td>
      <td>${escapeHtml(r.network)}</td>
      <td>${escapeHtml(r.tariff)}</td>
      <td>${escapeHtml(r.technology)}</td>
      <td class="num-cell" style="color: var(--accent-green);">${r.priceVat}</td>
      <td>${escapeHtml(r.currency)}</td>
      <td>${escapeHtml(r.freeMinutes)}</td>
      <td style="font-size: 0.74rem; color: var(--text-secondary);">${escapeHtml(r.note)}</td>
    </tr>
  `).join('');
}

async function importExtractedRows(mode = 'upsert') {
  if (!appState.extractedPreviewRows || appState.extractedPreviewRows.length === 0) {
    showToast('Najprv extrahujte PDF cenník');
    return;
  }
  if (appState.currentUser?.role !== 'admin') {
    showToast('🔒 Pre uloženie cenníka do databázy sa prihláste ako Admin');
    document.getElementById('authModalBackdrop')?.classList.add('open');
    return;
  }

  try {
    const res = await fetch('/api/prices', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ mode, rows: appState.extractedPreviewRows })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    await syncWithServer(true);
    showToast(`Úspešne importovaných ${appState.extractedPreviewRows.length} položiek (${mode})`);
  } catch (err) {
    showToast(`Chyba: ${err.message}`);
  }
}

function loadRowIntoAdminForm(row) {
  switchTab('tab-admin');
  document.getElementById('admRowId').value = row.id || '';
  document.getElementById('admCountry').value = row.country || 'Slovensko';
  document.getElementById('admCategory').value = row.category || 'Domaca siet';
  document.getElementById('admCardOwner').value = row.cardOwner || '';
  document.getElementById('admNetwork').value = row.network || '';
  document.getElementById('admTariff').value = row.tariff || '';
  document.getElementById('admTechnology').value = row.technology || '';
  document.getElementById('admPriceVat').value = typeof row.priceVat === 'number' ? row.priceVat : 0;
  document.getElementById('admPriceNoVat').value = typeof row.priceNoVat === 'number' ? row.priceNoVat : '';
  document.getElementById('admCurrency').value = row.currency || 'EUR';
  document.getElementById('admFreeMin').value = row.freeMinutes || 'Bez limitu';
  document.getElementById('admOvertimeVat').value = row.overtimeVat ?? '-';
  document.getElementById('admMonthlyVat').value = typeof row.monthlyFeeVat === 'number' ? row.monthlyFeeVat : 0;
  document.getElementById('admNote').value = row.note || '';
  document.getElementById('adminFormHeading').textContent = `✏️ Upraviť položku #${row.id} (${row.cardOwner} - ${row.tariff})`;
}

function clearAdminForm() {
  document.getElementById('admRowId').value = '';
  document.getElementById('adminPriceForm')?.reset();
  document.getElementById('adminFormHeading').textContent = '➕ Pridať / Upraviť cenníkovú položku operátora (Admin)';
}

async function deletePriceRow(id) {
  if (appState.currentUser?.role !== 'admin') {
    showToast('🔒 Vyžaduje sa Admin prihlásenie');
    return;
  }
  try {
    const res = await fetch(`/api/prices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    await syncWithServer(true);
    showToast(`Riadok #${id} bol odstránený`);
  } catch (err) {
    showToast(`Chyba: ${err.message}`);
  }
}

function applyLocalization(lang) {
  appState.lang = I18N[lang] ? lang : 'sk';
  localStorage.setItem('ev_lang', appState.lang);
  const dict = I18N[appState.lang];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.getAttribute('data-tab') === tabId;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === tabId);
  });

  if (tabId === 'tab-map') {
    setTimeout(() => {
      initOrUpdateMap();
      if (appState.mapInstance) appState.mapInstance.invalidateSize();
    }, 60);
  }
  if (tabId === 'tab-admin') {
    renderAuthHeaderAndAdminState();
  }
}

function refreshAllViews() {
  populateAllFilterOptions();
  renderBestPriceCalculation();
  renderFinalTable();
  renderAuthHeaderAndAdminState();
  const mapPanel = document.getElementById('tab-map');
  if (mapPanel && mapPanel.classList.contains('active')) {
    initOrUpdateMap();
  }
}

// ============================================================================
// Multi-Card Price Comparison & Wallet (ČEZ FutureGo, PRE, Electroverse, Custom)
// ============================================================================
let activeCompareStation = null;

async function openCardCompareModal(station = null) {
  activeCompareStation = station;
  const modal = document.getElementById('cardCompareModalBackdrop');
  if (!modal) return;

  const stNameEl = document.getElementById('cardModalStationName');
  const stMetaEl = document.getElementById('cardModalStationMeta');
  const abrpBadge = document.getElementById('cardModalAbrpStatusBadge');
  const cmpTech = document.getElementById('cmpTech');

  if (station) {
    if (stNameEl) stNameEl.textContent = station.name || 'Neznáma nabíjacia stanica';
    const isAbrp = station.source === 'ABRP' || String(station.id || '').startsWith('ABRP_');
    const free = Number(station.freePorts) ?? 2;
    const total = Number(station.totalPorts) || station.stalls || 2;
    if (stMetaEl) {
      stMetaEl.textContent = `Sieť: ${station.network || 'Neznáma'} • ${station.country || 'CZ'} • Max ${station.maxPowerKw || 50} kW • ${station.address || station.city || ''}`;
    }
    if (abrpBadge) {
      abrpBadge.style.display = isAbrp ? 'inline-flex' : 'none';
      abrpBadge.textContent = isAbrp ? `⚡ ABRP Live: ${free}/${total} voľných portov` : '';
    }
    if (cmpTech && Array.isArray(station.technologies)) {
      if (station.technologies.includes('UFC')) cmpTech.value = 'UFC';
      else if (station.technologies.includes('DC')) cmpTech.value = 'DC';
      else cmpTech.value = 'AC';
    }
  } else {
    if (stNameEl) stNameEl.textContent = 'Všeobecná nabíjacia stanica (ČEZ / PRE / E.ON)';
    if (stMetaEl) stMetaEl.textContent = 'Porovnanie sadzieb pre virtuálnu nabíjaciu stanicu v ČR / EÚ';
    if (abrpBadge) abrpBadge.style.display = 'none';
  }

  modal.classList.add('open');
  await loadAndRenderCardsList();
  await runCardComparisonForStation();
}

async function runCardComparisonForStation() {
  const tableBody = document.getElementById('cardCompareTableBody');
  const winnerBox = document.getElementById('cardModalWinnerBox');
  if (!tableBody) return;

  tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:1.2rem; color:var(--text-secondary);">⚡ Počítam porovnanie cenníkov ČEZ FutureGo, PRE POINT, Electroverse a vlastných kariet...</td></tr>`;

  const kwh = Number(document.getElementById('cmpKwh')?.value) || 35;
  const minutes = Number(document.getElementById('cmpMinutes')?.value) || 40;
  const tech = document.getElementById('cmpTech')?.value || 'DC';

  const stationPayload = activeCompareStation || {
    id: 'SIMULATED_STATION',
    name: 'ČEZ / PRE Rýchlonabíjacia stanica',
    network: 'ČEZ',
    country: 'CZ',
    technologies: [tech],
    maxPowerKw: tech === 'UFC' ? 150 : (tech === 'DC' ? 50 : 22)
  };

  try {
    const res = await fetch('/api/cards/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: stationPayload,
        sessionParams: {
          kwh,
          minutes,
          tech,
          targetCurrency: appState.targetCurrency || 'CZK'
        }
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Comparison failed');
    renderCardComparisonTable(data);
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--accent-red); padding:1rem;">❌ Chyba pri výpočte: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderCardComparisonTable(data) {
  const tableBody = document.getElementById('cardCompareTableBody');
  const winnerBox = document.getElementById('cardModalWinnerBox');
  if (!tableBody) return;

  const comparison = data.comparison || [];
  const targetCurr = data.targetCurrency || 'CZK';

  if (comparison.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:1rem; color:var(--text-secondary);">Žiadne aktívne karty nie sú k dispozícii. Zapnite karty v peňaženke nižšie.</td></tr>`;
    if (winnerBox) winnerBox.innerHTML = '';
    return;
  }

  const cheapest = data.cheapest;
  if (winnerBox && cheapest && cheapest.isSupported !== false && isFinite(cheapest.totalCostConverted)) {
    const savingsTxt = data.maxSavings && data.maxSavings.amountConverted > 0
      ? `• Ušetríte až <strong>${data.maxSavings.amountConverted.toFixed(2)} ${escapeHtml(targetCurr)}</strong> oproti najdrahšej karte!`
      : '';
    winnerBox.innerHTML = `
      <div style="padding:0.75rem 0.95rem; border-radius:var(--radius-sm); background:rgba(34, 197, 94, 0.16); border:1px solid rgba(34, 197, 94, 0.5); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <div>
          <span style="font-size:0.75rem; text-transform:uppercase; letter-spacing:0.04em; color:#4ade80; font-weight:800;">🏆 Najvýhodnejšia karta pre túto reláciu</span>
          <div style="font-size:1.05rem; font-weight:800; color:#f8fafc;">
            ${escapeHtml(cheapest.cardName)} <span style="font-size:0.85rem; color:#94a3b8;">(${escapeHtml(cheapest.tariffName)})</span>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:1.18rem; font-weight:800; color:#4ade80;">
            ${cheapest.rateKwhConverted.toFixed(2)} ${escapeHtml(targetCurr)}/kWh
          </div>
          <div style="font-size:0.75rem; color:#94a3b8;">
            Odhad relácie: <strong>${cheapest.totalCostConverted.toFixed(2)} ${escapeHtml(targetCurr)}</strong> ${savingsTxt}
          </div>
        </div>
      </div>
    `;
  } else if (winnerBox) {
    winnerBox.innerHTML = `
      <div style="padding:0.75rem 0.95rem; border-radius:var(--radius-sm); background:rgba(239, 68, 68, 0.12); border:1px solid rgba(239, 68, 68, 0.35); color:#fca5a5; font-size:0.88rem;">
        ⚠️ Pre túto stanicu nie je k dispozícii žiadna podporovaná karta z vašej peňaženky.
      </div>
    `;
  }

  tableBody.innerHTML = comparison.map((item) => {
    if (item.isSupported === false) {
      return `
        <tr class="card-unsupported-row" style="opacity:0.6; background:rgba(239,68,68,0.03);">
          <td>
            <div style="font-weight:700; color:var(--text-secondary);">
              ${escapeHtml(item.cardName)}
              <span class="badge-unsupported" style="font-size:0.68rem; background:rgba(239,68,68,0.2); color:#f87171; border:1px solid rgba(239,68,68,0.4); border-radius:3px; padding:1px 5px; margin-left:4px; font-weight:normal;">🚫 Neakceptovaná</span>
            </div>
            <div style="font-size:0.72rem; color:#f87171; margin-top:2px;">
              ${escapeHtml(item.unsupportedReason || 'Karta nepodporuje roaming na tejto sieti')}
            </div>
          </td>
          <td>
            <span style="font-weight:500; color:var(--text-muted); font-size:0.8rem;">${escapeHtml(item.tariffName || '-')}</span>
          </td>
          <td colspan="3" style="text-align:center; color:#f87171; font-size:0.78rem; font-style:italic;">
            🚫 Nie je možné platiť touto kartou na tejto stanici
          </td>
          <td style="text-align:center; font-size:0.75rem; color:var(--text-muted);">--</td>
        </tr>
      `;
    }

    const isBest = item.isCheapest;
    const idleDetail = item.billableMinutes > 0
      ? `<span style="color:var(--accent-amber); font-weight:600;">+${item.idleCostConverted.toFixed(2)} ${escapeHtml(targetCurr)} (${item.billableMinutes}m státie)</span>`
      : `<span style="color:var(--text-muted); font-size:0.76rem;">Voľné (${item.freeMinutes} min)</span>`;

    const savingsBadge = isBest
      ? `<span class="cheapest-badge">🏆 NAJLEPŠIE</span>`
      : (data.cheapest && isFinite(data.cheapest.totalCostConverted)
          ? `<span style="color:var(--text-secondary); font-size:0.76rem;">+${(item.totalCostConverted - data.cheapest.totalCostConverted).toFixed(2)} ${escapeHtml(targetCurr)}</span>`
          : '');

    return `
      <tr class="${isBest ? 'card-compare-highlight' : ''}">
        <td>
          <div style="font-weight:700;">
            ${escapeHtml(item.cardName)}
            ${item.isPersonalPrice ? `<span class="badge-personal-price" title="Osobná zmluvná sadzba pre účet: ${escapeHtml(item.userEmail || '')}">👤 Osobná cena</span>` : ''}
          </div>
          <div style="font-size:0.72rem; color:var(--text-secondary);">${escapeHtml(item.cardId)}</div>
        </td>
        <td>
          <span style="font-weight:600; color:var(--accent-blue);">${escapeHtml(item.tariffName)}</span>
        </td>
        <td>
          <strong>${item.rateKwhConverted.toFixed(2)} ${escapeHtml(targetCurr)}</strong>
          <span style="font-size:0.72rem; color:var(--text-muted); display:block;">(${item.rateKwh.toFixed(2)} ${escapeHtml(item.originalCurrency)})</span>
        </td>
        <td>${idleDetail}</td>
        <td style="text-align:right;">
          <strong style="font-size:0.95rem; color:${isBest ? 'var(--accent-green)' : 'var(--text-primary)'};">
            ${item.totalCostConverted.toFixed(2)} ${escapeHtml(targetCurr)}
          </strong>
        </td>
        <td style="text-align:center;">${savingsBadge}</td>
      </tr>
    `;
  }).join('');
}

async function loadAndRenderCardsList() {
  const container = document.getElementById('cardsListContainer');
  if (!container) return;

  try {
    const res = await fetch('/api/cards');
    const cards = await res.json();
    if (!Array.isArray(cards)) return;

    const visibleCards = cards.filter((c) => !(c.isCustom && (String(c.name || '').includes('Test Karta') || String(c.name || '').includes('Moja Firemn'))));

    container.innerHTML = visibleCards.map((c) => {
      const isCustom = c.isCustom === true;
      const isUnimplemented = c.onlineImplemented === false || c.unimplemented === true;
      const tariffs = Array.isArray(c.tariffs) ? c.tariffs : [];
      const tariffOptions = tariffs.map((t) =>
        `<option value="${escapeHtml(t.id)}" ${t.id === c.activeTariffId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`
      ).join('');

      return `
        <div class="card-wallet-item ${c.isActive ? '' : 'disabled'}" data-card-id="${escapeHtml(c.id)}" style="${isUnimplemented ? 'opacity:0.65;' : ''}">
          <div style="flex:1;">
            <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
              <strong style="font-size:0.88rem;">${escapeHtml(c.name)}</strong>
              ${isCustom ? '<span class="port-badge available" style="font-size:0.68rem; padding:0.1rem 0.4rem;">Vlastná</span>' : ''}
              ${c.hasUserLogin ? `<span class="badge-personal-price" style="font-size:0.68rem; padding:0.1rem 0.4rem;">👤 Prihlásený (${escapeHtml(c.userEmail || '')})</span>` : ''}
              ${isUnimplemented ? '<span class="port-badge" style="font-size:0.68rem; padding:0.1rem 0.4rem; background:rgba(239,68,68,0.15); color:#ef4444; border:1px solid rgba(239,68,68,0.3);">Vyžaduje prihlásenie účtu</span>' : ''}
            </div>
            <div style="font-size:0.74rem; color:var(--text-secondary); margin-top:0.15rem;">
              Operátor: ${escapeHtml(c.provider || c.id)} ${isUnimplemented ? '• <em>(Zadajte prihlasovacie údaje v sekcii Dodávateľské účty)</em>' : ''}
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            ${tariffs.length > 1 ? `
              <select class="card-tariff-switch" data-card-id="${escapeHtml(c.id)}" ${isUnimplemented ? 'disabled' : ''} style="font-size:0.75rem; padding:0.2rem 0.4rem; min-height:28px;">
                ${tariffOptions}
              </select>
            ` : `<span style="font-size:0.76rem; color:var(--accent-blue); font-weight:600;">${escapeHtml(c.activeTariffName || tariffs[0]?.name || '')}</span>`}

            <button
              type="button"
              class="btn btn-sm card-toggle-btn ${c.isActive ? 'btn-success' : ''}"
              data-card-id="${escapeHtml(c.id)}"
              data-active="${c.isActive ? 'true' : 'false'}"
              ${isUnimplemented ? 'disabled title="Poskytovateľ zatiaľ nie je implementovaný online"' : ''}
              style="font-size:0.74rem; padding:0.2rem 0.55rem; ${isUnimplemented ? 'cursor:not-allowed; opacity:0.6;' : ''}"
            >
              ${isUnimplemented ? '✕ Vypnutá' : (c.isActive ? '✓ Aktívna' : '✕ Vypnutá')}
            </button>

            ${isCustom ? `
              <button
                type="button"
                class="btn btn-sm btn-danger card-delete-btn"
                data-card-id="${escapeHtml(c.id)}"
                style="font-size:0.74rem; padding:0.2rem 0.45rem;"
                title="Zmazať vlastnú kartu"
              >🗑️</button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.card-tariff-switch').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const cardId = sel.getAttribute('data-card-id');
        const tariffId = sel.value;
        try {
          await fetch('/api/cards/tariff', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cardId, tariffId })
          });
          showToast(`Tarif karty aktualizovaný`);
          await runCardComparisonForStation();
        } catch (err) {
          showToast(`❌ ${err.message}`);
        }
      });
    });

    container.querySelectorAll('.card-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cardId = btn.getAttribute('data-card-id');
        const currentlyActive = btn.getAttribute('data-active') === 'true';
        const newActive = !currentlyActive;
        try {
          const res = await fetch('/api/cards/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cardId, enabled: newActive, isActive: newActive })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Operácia zlyhala');
          btn.setAttribute('data-active', newActive ? 'true' : 'false');
          btn.textContent = newActive ? '✓ Aktívna' : '✕ Vypnutá';
          btn.classList.toggle('btn-success', newActive);
          btn.closest('.card-wallet-item')?.classList.toggle('disabled', !newActive);
          showToast(`Karta ${newActive ? 'aktivovaná' : 'deaktivovaná'}`);
          await runCardComparisonForStation();
        } catch (err) {
          showToast(`❌ ${err.message}`);
        }
      });
    });

    container.querySelectorAll('.card-delete-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cardId = btn.getAttribute('data-card-id');
        if (!confirm('Naozaj chcete zmazať túto vlastnú kartu?')) return;
        try {
          const res = await fetch(`/api/cards/${encodeURIComponent(cardId)}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Chyba pri mazaní karty');
          showToast('Vlastná karta bola zmazaná');
          await loadAndRenderCardsList();
          await runCardComparisonForStation();
        } catch (err) {
          showToast(`❌ ${err.message}`);
        }
      });
    });

  } catch (err) {
    container.innerHTML = `<div style="font-size:0.78rem; color:var(--accent-red);">Chyba pri načítaní kariet: ${escapeHtml(err.message)}</div>`;
  }
}

async function handleAddCustomCardSubmit(ev) {
  ev.preventDefault();
  const name = document.getElementById('newCardName')?.value?.trim();
  const tariffName = document.getElementById('newTariffName')?.value?.trim() || 'Štandard';
  const currency = document.getElementById('newCardCurrency')?.value || 'CZK';
  const priceAc = Number(document.getElementById('newPriceAc')?.value);
  const priceDc = Number(document.getElementById('newPriceDc')?.value);
  const priceUfc = Number(document.getElementById('newPriceUfc')?.value);
  const freeMinutes = Number(document.getElementById('newFreeMinutes')?.value) || 60;
  const idleFeePerMin = Number(document.getElementById('newIdleFeePerMin')?.value) || 2.0;

  if (!name || isNaN(priceAc) || isNaN(priceDc) || isNaN(priceUfc)) {
    showToast('⚠️ Vyplňte prosím všetky povinné polia a sadzby.');
    return;
  }

  try {
    const res = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        tariffName,
        currency,
        priceAc,
        priceDc,
        priceUfc,
        freeMinutes,
        idleFeePerMin
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Uloženie karty zlyhalo');

    showToast(`✅ Vlastná karta „${name}“ bola pridaná do peňaženky!`);
    document.getElementById('addCustomCardForm')?.reset();
    await loadAndRenderCardsList();
    await runCardComparisonForStation();
  } catch (err) {
    showToast(`❌ ${err.message}`);
  }
}

// ============================================================================
// Provider Accounts & Personalized Pricing Setup (APK Re-engineering)
// ============================================================================
async function openProviderAccountsModal() {
  const modal = document.getElementById('providerAccountsModalBackdrop');
  if (!modal) return;
  modal.style.display = 'flex';
  modal.classList.add('open');
  await loadAndRenderProviderAccounts();
}

function closeProviderAccountsModal() {
  const modal = document.getElementById('providerAccountsModalBackdrop');
  if (!modal) return;
  modal.style.display = 'none';
  modal.classList.remove('open');
}

let globalProviderErrors = [];
let globalProviderBannerDismissed = false;

function renderGlobalProviderWarningBanner(errors = globalProviderErrors) {
  const banner = document.getElementById('globalProviderWarningBanner');
  if (!banner) return;

  if (globalProviderBannerDismissed || !Array.isArray(errors) || errors.length === 0) {
    banner.style.display = 'none';
    banner.innerHTML = '';
    return;
  }

  const isCritical = errors.some(e => e.source === 'auth' || (e.error && (e.error.includes('token') || e.error.includes('heslo') || e.error.includes('401'))));
  banner.className = 'provider-warning-banner' + (isCritical ? ' critical' : '');
  banner.style.display = 'flex';

  const itemsHtml = errors.map(err => {
    const pName = err.providerName || err.providerId;
    const desc = err.error || 'Chyba sťahovania cien z aplikácie';
    return `<div class="pwb-item">• <b>${escapeHtml(pName)}:</b> ${escapeHtml(desc)}</div>`;
  }).join('');

  banner.innerHTML = `
    <div class="pwb-header">
      <div class="pwb-title">
        <span>⚠️</span>
        <span>Upozornenie: Chyba sťahovania cien z aplikácie</span>
      </div>
      <button type="button" class="pwb-close" id="btnDismissGlobalProviderBanner" title="Skryť upozornenie">✕</button>
    </div>
    <div class="pwb-body">
      Ceny z nasledujúcich služieb sa nepodarilo overiť alebo stiahnuť online. Aplikácia automaticky používa štandardné / záložné cenníky kariet:
      <div class="pwb-list" style="margin-top:0.25rem;">
        ${itemsHtml}
      </div>
    </div>
    <div class="pwb-actions">
      <button type="button" class="pwb-btn" id="btnGlobalBannerOpenAccounts">🔐 Spravovať dodávateľské účty</button>
      <button type="button" class="pwb-btn btn-retry" id="btnGlobalBannerRetry">🔄 Overiť spojenie</button>
    </div>
  `;

  document.getElementById('btnDismissGlobalProviderBanner')?.addEventListener('click', (e) => {
    e.stopPropagation();
    globalProviderBannerDismissed = true;
    banner.style.display = 'none';
  });

  document.getElementById('btnGlobalBannerOpenAccounts')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openProviderAccountsModal();
  });

  document.getElementById('btnGlobalBannerRetry')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    globalProviderBannerDismissed = false;
    banner.innerHTML = `<div style="padding:0.4rem; font-size:0.8rem; color:var(--text-secondary);">🔄 Overujem spojenie s poskytovateľmi...</div>`;
    try {
      const res = await fetch('/api/provider-accounts');
      const data = await res.json();
      globalProviderErrors = data.providerErrors || [];
      renderGlobalProviderWarningBanner(globalProviderErrors);
      if (typeof loadAndRenderProviderAccounts === 'function') loadAndRenderProviderAccounts();
    } catch (_) {
      renderGlobalProviderWarningBanner(globalProviderErrors);
    }
  });
}

async function loadAndRenderProviderAccounts() {
  const container = document.getElementById('providerAccountsContainer');
  if (!container) return;

  try {
    const res = await fetch('/api/provider-accounts');
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.providers)) {
      container.innerHTML = `<div style="color:var(--accent-red); padding:1rem; text-align:center;">Nepodarilo sa načítať dodávateľské účty.</div>`;
      return;
    }

    if (Array.isArray(data.providerErrors)) {
      globalProviderErrors = data.providerErrors;
      renderGlobalProviderWarningBanner(globalProviderErrors);
    }

    const topNotice = Array.isArray(data.providerErrors) && data.providerErrors.length > 0 ? `
      <div style="background:rgba(239, 68, 68, 0.12); border:1px solid rgba(239, 68, 68, 0.35); border-radius:8px; padding:0.6rem 0.8rem; margin-bottom:0.8rem; font-size:0.78rem; color:#fca5a5;">
        ⚠️ <b>Upozornenie:</b> Ceny z niektorých aplikácií sa nepodarilo stiahnuť online (${data.providerErrors.map(e => escapeHtml(e.providerName || e.providerId)).join(', ')}). Pre tieto stanice sa používajú záložné tarify.
      </div>
    ` : '';

    container.innerHTML = topNotice + data.providers.map(p => {
      const isConn = Boolean(p.connected);
      const hasError = Boolean(p.syncFailed || p.lastError);
      const tariffs = Array.isArray(p.availableTariffs) ? p.availableTariffs : [];
      const tariffOptions = tariffs.map(t =>
        `<option value="${escapeHtml(t.id)}" ${t.id === p.tariffId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`
      ).join('');

      return `
        <div class="provider-account-card ${isConn ? 'connected' : ''} ${hasError ? 'has-error' : ''}" data-provider-id="${escapeHtml(p.id)}" style="${hasError ? 'border:1px solid rgba(239, 68, 68, 0.6);' : ''}">
          <div class="provider-header">
            <div class="provider-title-group">
              <span class="provider-icon">${escapeHtml(p.icon || '⚡')}</span>
              <div>
                <span class="provider-name">${escapeHtml(p.name)}</span>
                <div style="font-size:0.75rem; color:var(--text-secondary);">${escapeHtml(p.provider)}</div>
              </div>
            </div>
            <span class="provider-status-badge ${hasError ? 'disconnected' : (isConn ? 'connected' : 'disconnected')}" style="${hasError ? 'background:rgba(239, 68, 68, 0.15); color:#fca5a5; border-color:rgba(239, 68, 68, 0.4);' : ''}">
              ${hasError ? `⚠️ Chyba sťahovania (${escapeHtml(p.username || 'Účet')})` : (isConn ? `🟢 Prihlásený (${escapeHtml(p.username || 'Účet')})` : '⚪ Nepripojené')}
            </span>
          </div>

          <div class="provider-desc">${escapeHtml(p.description || '')}</div>

          ${hasError ? `
            <div style="background:rgba(239, 68, 68, 0.1); border:1px solid rgba(239, 68, 68, 0.3); border-radius:6px; padding:0.4rem 0.6rem; font-size:0.75rem; color:#fca5a5; margin:0.3rem 0;">
              ⚠️ <b>Chyba sťahovania cien:</b> ${escapeHtml(p.lastError || p.statusMessage || 'Nepodarilo sa stiahnuť live ceny')}
              ${p.lastErrorAt ? `<span style="opacity:0.7; font-size:0.7rem;">(${new Date(p.lastErrorAt).toLocaleTimeString()})</span>` : ''}
            </div>
          ` : ''}

          <form class="provider-login-form" data-provider-id="${escapeHtml(p.id)}" style="display:flex; flex-direction:column; gap:0.5rem; margin-top:0.2rem;">
            <div class="provider-form-grid">
              <div class="form-group" style="margin:0;">
                <label style="font-size:0.74rem; color:var(--text-secondary);">Zmluvná tarifa</label>
                <select class="prov-tariff-select" style="font-size:0.8rem; padding:0.25rem 0.5rem; width:100%; min-height:30px;">
                  ${tariffOptions}
                </select>
              </div>

              <div class="form-group" style="margin:0;">
                <label style="font-size:0.74rem; color:var(--text-secondary);">Email / Používateľské meno</label>
                <input type="text" class="prov-username-input" value="${escapeHtml(p.username || '')}" placeholder="napr. ucet@domena.cz" style="font-size:0.8rem; padding:0.25rem 0.5rem; width:100%;" />
              </div>

              <div class="form-group" style="margin:0;">
                <label style="font-size:0.74rem; color:var(--text-secondary);">Heslo (alebo token nižšie)</label>
                <input type="password" class="prov-password-input" placeholder="••••••••" autocomplete="new-password" style="font-size:0.8rem; padding:0.25rem 0.5rem; width:100%;" />
              </div>

              <div class="form-group" style="margin:0;">
                <label style="font-size:0.74rem; color:var(--text-secondary);">Dodatočná zľava / kupón (%)</label>
                <input type="number" class="prov-discount-input" min="0" max="100" step="1" value="${Number(p.discountPercent) || 0}" placeholder="0" style="font-size:0.8rem; padding:0.25rem 0.5rem; width:100%;" />
              </div>
            </div>

            <div class="form-group" style="margin:0;">
            ${p.id === 'tesla_supercharger' ? `
              <div style="background:rgba(56, 189, 248, 0.08); border:1px solid rgba(56, 189, 248, 0.25); border-radius:6px; padding:0.6rem; margin-top:0.4rem;">
                <div style="font-weight:600; font-size:0.78rem; color:#38bdf8; margin-bottom:0.25rem;">⚡ Priamy vstup Tesla API Access & Refresh Token:</div>
                <div style="display:flex; flex-direction:column; gap:0.4rem; margin-bottom:0.35rem;">
                  <div>
                    <label style="font-size:0.7rem; color:var(--text-muted); display:block; margin-bottom:0.15rem;">🔑 <b>Access Token</b> (Bearer ey...):</label>
                    <input type="password" class="prov-token-input" placeholder="${p.hasToken ? 'Uložený Access Token (' + escapeHtml(p.maskedToken) + ')' : 'Vložte Access Token'}" style="font-size:0.78rem; padding:0.25rem 0.5rem; width:100%;" />
                  </div>
                  <div>
                    <label style="font-size:0.7rem; color:var(--text-muted); display:block; margin-bottom:0.15rem;">🔄 <b>Refresh Token</b> (pre automatickú trvalú obnovu):</label>
                    <input type="password" class="prov-refresh-token-input" placeholder="${p.hasRefreshToken ? 'Uložený Refresh Token (' + escapeHtml(p.maskedRefreshToken) + ')' : 'Vložte Refresh Token'}" style="font-size:0.78rem; padding:0.25rem 0.5rem; width:100%;" />
                  </div>
                </div>
                <div style="font-size:0.68rem; color:var(--text-muted); line-height:1.35;">
                  <b>Tip:</b> Aplikácie ako <b>Auth app for Tesla</b> alebo <b>TeslaMate Auth</b> vygenerujú naraz <b>Access Token</b> aj <b>Refresh Token</b>. Ak vyplníte oba, systém použije Access Token a po jeho expirácii ho automaticky obnoví cez Refresh Token!
                </div>
              </div>

              <details style="font-size:0.74rem; color:var(--text-secondary); cursor:pointer; margin-top:0.4rem;">
                <summary style="font-weight:600; color:#e82127;">🛠️ Oficiálne Tesla Developer Fleet API (OAuth 2.0 PKCE)</summary>
                <div style="background:rgba(232, 33, 39, 0.06); border:1px solid rgba(232, 33, 39, 0.2); border-radius:6px; padding:0.5rem; margin-top:0.3rem;">
                  <div style="font-size:0.68rem; color:var(--text-muted); margin-bottom:0.3rem; line-height:1.35;">
                    ℹ️ <b>Upozornenie:</b> Tesla od roku 2024 zakázala generický prístup cez <code>ownerapi</code> (hlási <i>redirect_uri not registered</i>). Ak máte vlastnú aplikáciu na <a href="https://developer.tesla.com" target="_blank" style="color:#38bdf8;">developer.tesla.com</a>, zadajte vaše Client ID:
                  </div>
                  <div style="display:flex; gap:0.4rem; margin-bottom:0.35rem;">
                    <input type="text" class="tesla-custom-client-id" placeholder="Vaše vlastné Client ID z developer.tesla.com (voliteľné)" style="flex:1; font-size:0.75rem; padding:0.25rem 0.5rem;" />
                  </div>
                  <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm btn-tesla-start-oauth" style="font-size:0.75rem; background:#e82127; color:#fff; border:none; padding:0.25rem 0.6rem; border-radius:4px; cursor:pointer;">
                      1. Otvoriť prihlásenie Tesla
                    </button>
                    <input type="text" class="tesla-auth-code-input" placeholder="2. Vložte návratovú URL alebo kód..." style="flex:1; min-width:160px; font-size:0.75rem; padding:0.25rem 0.5rem;" />
                    <button type="button" class="btn btn-sm btn-tesla-exchange-code" style="font-size:0.75rem; background:#333; color:#fff; border:none; padding:0.25rem 0.6rem; border-radius:4px; cursor:pointer;">
                      Overiť kód
                    </button>
                  </div>
                </div>
              </details>
            ` : `
              <details style="font-size:0.74rem; color:var(--text-secondary); cursor:pointer;">
                <summary>Pokročilé: Priamy API Session Token / Bearer Token</summary>
                <div style="margin-top:0.35rem;">
                  <input type="password" class="prov-token-input" placeholder="${p.hasToken ? 'Uložený token (' + escapeHtml(p.maskedToken) + ')' : 'Vložte Bearer token / Session ID z mobilnej aplikácie'}" style="font-size:0.78rem; padding:0.25rem 0.5rem; width:100%;" />
                  <div style="font-size:0.7rem; color:var(--text-muted); margin-top:0.2rem;">Ak nechcete zadávať heslo, môžete zadať priamy Bearer token extrahovaný z mobilnej aplikácie.</div>
                </div>
              </details>
            `}

            ${p.statusMessage ? `<div class="provider-status-msg">ℹ️ ${escapeHtml(p.statusMessage)}</div>` : ''}

            <div class="provider-actions">
              <button type="button" class="btn btn-sm btn-outline btn-provider-reset-cache" data-provider-id="${escapeHtml(p.id)}" title="Vymaže všetky uložené ceny z vyrovnávacej pamäte, napr. pri zmene cien dodávateľa" style="font-size:0.76rem; padding:0.25rem 0.6rem;">
                🧹 Resetovať ceny
              </button>
              ${isConn ? `
                <button type="button" class="btn btn-sm btn-danger btn-provider-logout" data-provider-id="${escapeHtml(p.id)}" style="font-size:0.76rem; padding:0.25rem 0.6rem;">
                  🚪 Odhlásiť
                </button>
              ` : ''}
              <button type="submit" class="btn btn-sm btn-primary btn-provider-save" style="font-size:0.76rem; padding:0.25rem 0.8rem;">
                💾 ${isConn ? 'Uložiť a synchronizovať' : 'Prihlásiť sa / Aktivovať'}
              </button>
            </div>
          </form>
        </div>
      `;
    }).join('');

    // Attach form submit handlers
    container.querySelectorAll('.provider-login-form').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const provId = form.getAttribute('data-provider-id');
        const tariffId = form.querySelector('.prov-tariff-select')?.value;
        const username = form.querySelector('.prov-username-input')?.value;
        const password = form.querySelector('.prov-password-input')?.value;
        const discountPercent = Number(form.querySelector('.prov-discount-input')?.value) || 0;
        const token = form.querySelector('.prov-token-input')?.value;
        const refreshToken = form.querySelector('.prov-refresh-token-input')?.value;

        showToast(`⏳ Overujem a pripájam účet ${provId}...`);
        try {
          const res = await fetch('/api/provider-accounts/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              providerId: provId,
              tariffId,
              username,
              password,
              token,
              refreshToken,
              discountPercent
            })
          });
          const resData = await res.json();
          if (!res.ok) throw new Error(resData.error || 'Prihlásenie zlyhalo');

          showToast(`✅ ${resData.account?.name || provId}: ${resData.account?.statusMessage || 'Úspešne prihlásený a aktivovaný!'}`);
          await loadAndRenderProviderAccounts();
          await loadAndRenderCardsList();
          if (typeof runCardComparisonForStation === 'function') {
            await runCardComparisonForStation();
          }
          if (typeof renderFinalTable === 'function') {
            renderFinalTable();
          }
        } catch (err) {
          showToast(`❌ Chyba: ${err.message}`);
        }
      });
    });

    // Attach Tesla OAuth helpers
    container.querySelectorAll('.btn-tesla-start-oauth').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          showToast('⏳ Pripravujem zabezpečené Tesla PKCE prihlásenie...');
          const card = btn.closest('.provider-account-card');
          const customClientId = card?.querySelector('.tesla-custom-client-id')?.value?.trim();
          const url = customClientId ? `/api/tesla/oauth-helper?clientId=${encodeURIComponent(customClientId)}` : '/api/tesla/oauth-helper';
          const res = await fetch(url);
          const data = await res.json();
          if (!res.ok || !data.authUrl) throw new Error(data.error || 'Nepodarilo sa vygenerovať Tesla OAuth URL');
          sessionStorage.setItem('tesla_pkce_verifier', data.codeVerifier);
          sessionStorage.setItem('tesla_pkce_client_id', customClientId || '');
          window.open(data.authUrl, '_blank');
          showToast('🌐 Otvorené prihlasovacie okno Tesla. Prihláste sa a skopírujte návratovú URL.');
        } catch (err) {
          showToast('❌ ' + err.message);
        }
      });
    });

    container.querySelectorAll('.btn-tesla-exchange-code').forEach(btn => {
      btn.addEventListener('click', async () => {
        const card = btn.closest('.provider-account-card');
        const input = card?.querySelector('.tesla-auth-code-input');
        const code = input?.value?.trim();
        if (!code) {
          showToast('⚠️ Vložte najprv skopírovanú URL adresu alebo autorizačný kód.');
          return;
        }
        const codeVerifier = sessionStorage.getItem('tesla_pkce_verifier') || '';
        const clientId = sessionStorage.getItem('tesla_pkce_client_id') || undefined;
        showToast('⏳ Overujem kód u Tesla a vymieňam token...');
        try {
          const res = await fetch('/api/tesla/exchange-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, codeVerifier, clientId })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.error || 'Overenie kódu Tesla zlyhalo');
          showToast('✅ Tesla účet bol úspešne pripojený a overený!');
          await loadAndRenderProviderAccounts();
          await loadAndRenderCardsList();
          if (typeof runCardComparisonForStation === 'function') {
            await runCardComparisonForStation();
          }
          if (typeof renderFinalTable === 'function') {
            renderFinalTable();
          }
        } catch (err) {
          showToast('❌ ' + err.message);
        }
      });
    });

    // Attach reset cache handlers
    container.querySelectorAll('.btn-provider-reset-cache').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const provId = btn.getAttribute('data-provider-id');
        const oldHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '⏳ Mažem...';
        try {
          const res = await fetch('/api/provider-accounts/reset-cache', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ providerId: provId })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Chyba pri mazaní');

          localPriceCache = {};
          try {
            localStorage.removeItem(STATION_PRICE_CACHE_KEY);
          } catch (_) {}
          stationPriceMemo.clear();

          btn.innerHTML = '✅ Vymazané!';
          setTimeout(() => { btn.innerHTML = oldHtml; btn.disabled = false; }, 1800);

          showToast(`🧹 Všetky uložené ceny boli vymazané (${provId}). Prepočítavam stanice s aktuálnymi cenníkmi...`);
          refreshAdminCacheStatus();
          initOrUpdateMap();

          if (Array.isArray(data.providerErrors)) {
            globalProviderErrors = data.providerErrors;
            renderGlobalProviderWarningBanner(globalProviderErrors);
          }
        } catch (err) {
          btn.innerHTML = '❌ Chyba';
          setTimeout(() => { btn.innerHTML = oldHtml; btn.disabled = false; }, 2000);
          showToast(`❌ Chyba pri mazaní cien: ${err.message}`);
        }
      });
    });

    // Attach logout handlers
    container.querySelectorAll('.btn-provider-logout').forEach(btn => {
      btn.addEventListener('click', async () => {
        const provId = btn.getAttribute('data-provider-id');
        if (!confirm(`Naozaj chcete odhlásiť účet ${provId}?`)) return;

        showToast(`Odhlasujem účet ${provId}...`);
        try {
          const res = await fetch('/api/provider-accounts/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ providerId: provId })
          });
          const resData = await res.json();
          if (!res.ok) throw new Error(resData.error || 'Odhlásenie zlyhalo');

          showToast(`🚪 Účet ${provId} bol odhlásený`);
          await loadAndRenderProviderAccounts();
          await loadAndRenderCardsList();
          if (typeof runCardComparisonForStation === 'function') {
            await runCardComparisonForStation();
          }
          if (typeof renderFinalTable === 'function') {
            renderFinalTable();
          }
        } catch (err) {
          showToast(`❌ Chyba: ${err.message}`);
        }
      });
    });

  } catch (err) {
    container.innerHTML = `<div style="color:var(--accent-red); padding:1rem; text-align:center;">Chyba spojenia so serverom: ${escapeHtml(err.message)}</div>`;
  }
}

// ============================================================================
// Event Listeners & Initialization
// ============================================================================
document.addEventListener('DOMContentLoaded', async () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
  }

  // Check auth status & public IP wall
  try {
    const authCheckRes = await fetch('/api/auth/me', { headers: authHeaders() });
    if (authCheckRes.ok) {
      const authInfo = await authCheckRes.json();
      if (authInfo.authenticated && authInfo.user) {
        saveAuthSession(appState.authToken, authInfo.user);
      } else if (authInfo.requireAuth) {
        document.getElementById('authModalBackdrop')?.classList.add('open');
        showToast('🛡️ Táto inštalácia vyžaduje prihlásenie (heslo alebo Face ID / Odtlačok prsta).');
      }
    }
  } catch (_) {}

  if (appState.teslaMode) document.body.classList.add('tesla-mode');

  const langSelect = document.getElementById('langSelect');
  if (langSelect) {
    langSelect.value = appState.lang;
    langSelect.addEventListener('change', (e) => applyLocalization(e.target.value));
  }
  applyLocalization(appState.lang);

  const curSelect = document.getElementById('globalCurrency');
  if (curSelect) {
    curSelect.value = appState.targetCurrency;
    curSelect.addEventListener('change', (e) => {
      appState.targetCurrency = e.target.value;
      localStorage.setItem('ev_currency', appState.targetCurrency);
      renderCnbStatusUI();
      renderBestPriceCalculation();
      renderFinalTable();
      initOrUpdateMap();
      if (document.getElementById('cardCompareModalBackdrop')?.classList.contains('open')) {
        runCardComparisonForStation();
      }
    });
  }

  const triggerCnbRefresh = async () => {
    showToast('🏦 Sťahujem aktuálny kurzový lístok ČNB (api.cnb.cz)...');
    try {
      const res = await fetch('/api/cnb-rates/refresh', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      appState.cnbRates = data;
      if (data.unitsPerEur) {
        appState.currencyRates = { ...appState.currencyRates, ...data.unitsPerEur };
      }
      renderCnbStatusUI();
      refreshAllViews();
      showToast(`🏦 Kurzy ČNB aktualizované (${data.validFor || 'dnes'}): 1 € = ${(data.czkPerUnit?.EUR || 24.425).toFixed(3)} Kč`);
    } catch (_) {
      showToast('Offline režim – používam uložené kurzy ČNB');
    }
  };
  document.getElementById('btnCnbRefreshHeader')?.addEventListener('click', triggerCnbRefresh);
  document.getElementById('btnRefreshCnbNow')?.addEventListener('click', triggerCnbRefresh);

  document.getElementById('btnTeslaMode')?.addEventListener('click', () => {
    appState.teslaMode = !appState.teslaMode;
    localStorage.setItem('ev_tesla_mode', String(appState.teslaMode));
    document.body.classList.toggle('tesla-mode', appState.teslaMode);
    showToast(appState.teslaMode ? '🚗 Tesla Car Mode aktivovaný' : 'Štandardný režim zobrazenia');
  });

  // Card Compare & Wallet Modal Handlers
  const cardModal = document.getElementById('cardCompareModalBackdrop');
  document.getElementById('btnOpenCardWallet')?.addEventListener('click', () => {
    openCardCompareModal(null);
  });
  document.getElementById('btnCloseCardCompareModal')?.addEventListener('click', () => {
    cardModal?.classList.remove('open');
  });
  document.getElementById('btnRecalculateCompare')?.addEventListener('click', () => {
    runCardComparisonForStation();
  });
  document.getElementById('cmpTech')?.addEventListener('change', () => {
    runCardComparisonForStation();
  });
  document.getElementById('cmpKwh')?.addEventListener('change', () => {
    runCardComparisonForStation();
  });
  document.getElementById('cmpMinutes')?.addEventListener('change', () => {
    runCardComparisonForStation();
  });
  document.getElementById('addCustomCardForm')?.addEventListener('submit', handleAddCustomCardSubmit);

  // Provider Accounts Setup Modal Handlers
  document.getElementById('btnOpenProviderAccounts')?.addEventListener('click', openProviderAccountsModal);
  document.getElementById('btnProfileOpenProviderAccounts')?.addEventListener('click', openProviderAccountsModal);
  document.getElementById('btnShortcutOpenProviderAccounts')?.addEventListener('click', () => {
    cardModal?.classList.remove('open');
    openProviderAccountsModal();
  });
  document.getElementById('btnCloseProviderAccountsModal')?.addEventListener('click', closeProviderAccountsModal);
  document.getElementById('btnCloseProviderAccountsModalFooter')?.addEventListener('click', closeProviderAccountsModal);
  document.getElementById('btnRefreshProviderAccounts')?.addEventListener('click', loadAndRenderProviderAccounts);

  // Global popup click delegation for Leaflet map markers
  document.addEventListener('click', (ev) => {
    const abrpBtn = ev.target.closest('.btn-popup-abrp-hud');
    if (abrpBtn) {
      const stId = abrpBtn.getAttribute('data-station-id');
      if (typeof window.openTeslaAbrpWithStation === 'function') {
        window.openTeslaAbrpWithStation(stId);
      }
      return;
    }
    const popupBtn = ev.target.closest('.btn-popup-compare');
    if (popupBtn) {
      const stId = popupBtn.getAttribute('data-station-id');
      const st = appState.stations.find((s) => String(s.id) === String(stId));
      if (st) openCardCompareModal(st);
    }
  });

  // Auth Modal Handlers
  const authModal = document.getElementById('authModalBackdrop');
  document.getElementById('btnOpenAuthModal')?.addEventListener('click', async () => {
    await syncAbrpSessionToCurrentUser();
    renderAuthHeaderAndAdminState();
    authModal?.classList.add('open');
  });
  document.getElementById('btnCloseAuthModal')?.addEventListener('click', () => {
    authModal?.classList.remove('open');
  });

  document.getElementById('btnModalOpenTeslaMode')?.addEventListener('click', () => {
    authModal?.classList.remove('open');
    if (typeof window.openTeslaAbrpWithStation === 'function') {
      window.openTeslaAbrpWithStation();
    }
  });

  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Prihlásenie zlyhalo');
      saveAuthSession(data.token, data.user);
      authModal?.classList.remove('open');
      refreshAllViews();
      showToast(`🔓 Prihlásený používateľ: ${data.user.username} (${data.user.role})`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registrácia zlyhala');
      saveAuthSession(data.token, data.user);
      await persistUserProfile(appState.userProfile);
      authModal?.classList.remove('open');
      refreshAllViews();
      showToast(`🎉 Účet @${data.user.username} bol vytvorený a prihlásený`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  document.getElementById('changePasswordForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('chgCurPass').value;
    const newPassword = document.getElementById('chgNewPass').value;
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Zmena hesla zlyhala');
      document.getElementById('changePasswordForm').reset();
      showToast('✅ Heslo bolo bezpečne zmenené');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  document.getElementById('btnLogout')?.addEventListener('click', async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', headers: authHeaders() });
    } catch (_) {}
    saveAuthSession('', null);
    authModal?.classList.remove('open');
    refreshAllViews();
    showToast('Boli ste odhlásený');
  });

  // WebAuthn Passkey Registration Handler
  document.getElementById('btnRegisterPasskey')?.addEventListener('click', async () => {
    if (!window.PublicKeyCredential) {
      showToast('❌ Váš prehliadač nepodporuje WebAuthn / Passkeys.');
      return;
    }
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      showToast('❌ WebAuthn vyžaduje zabezpečené HTTPS spojenie.');
      return;
    }

    try {
      showToast('⏳ Inicializujem biometrickú registráciu...');
      const optRes = await fetch('/api/auth/webauthn/register/options', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' })
      });
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options.error || 'Nepodarilo sa získať registračnú výzvu');

      options.challenge = base64UrlToBuffer(options.challenge);
      options.user.id = base64UrlToBuffer(options.user.id);
      if (Array.isArray(options.excludeCredentials)) {
        options.excludeCredentials.forEach((c) => {
          c.id = base64UrlToBuffer(c.id);
        });
      }

      const cred = await navigator.credentials.create({ publicKey: options });
      if (!cred) throw new Error('Registrácia bola zrušená používateľom');

      const clientDeviceName = /iPhone|iPad/i.test(navigator.userAgent)
        ? 'Apple iPhone / iPad (Face ID)'
        : (/Macintosh/i.test(navigator.userAgent)
          ? 'Apple Mac (Touch ID)'
          : (/Android/i.test(navigator.userAgent)
            ? 'Android smartfón (Odtlačok prsta)'
            : 'Počítač (Windows Hello / Bezpečnostný kľúč)'));

      const payload = {
        deviceName: clientDeviceName,
        response: {
          id: cred.id,
          rawId: bufferToBase64Url(cred.rawId),
          type: cred.type,
          clientDataJSON: bufferToBase64Url(cred.response.clientDataJSON),
          attestationObject: bufferToBase64Url(cred.response.attestationObject)
        }
      };

      const verifyRes = await fetch('/api/auth/webauthn/register/verify', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error || 'Overenie registrácie zlyhalo');

      showToast('🎉 Biometrické prihlásenie (Face ID / Odtlačok) bolo úspešne aktivované!');
      loadWebAuthnCredentials();
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        showToast('⚠️ Biometrické overenie bolo zrušené alebo vypršal časový limit.');
      } else {
        showToast(`❌ ${err.message}`);
      }
    }
  });

  // WebAuthn Passkey Login Handler
  document.getElementById('btnWebAuthnLogin')?.addEventListener('click', async () => {
    if (!window.PublicKeyCredential) {
      showToast('❌ Váš prehliadač nepodporuje WebAuthn / Passkeys.');
      return;
    }
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      showToast('❌ WebAuthn vyžaduje zabezpečené HTTPS spojenie.');
      return;
    }

    try {
      showToast('🛡️ Priložte prst alebo sa pozrite na kameru (Face ID)...');
      const optRes = await fetch('/api/auth/webauthn/login/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options.error || 'Nepodarilo sa získať prihlasovaciu výzvu');

      options.challenge = base64UrlToBuffer(options.challenge);
      if (Array.isArray(options.allowCredentials) && options.allowCredentials.length > 0) {
        options.allowCredentials.forEach((c) => {
          c.id = base64UrlToBuffer(c.id);
        });
      } else {
        delete options.allowCredentials;
      }

      const assertion = await navigator.credentials.get({ publicKey: options });
      if (!assertion) throw new Error('Prihlásenie bolo zrušené používateľom');

      const payload = {
        response: {
          id: assertion.id,
          rawId: bufferToBase64Url(assertion.rawId),
          type: assertion.type,
          clientDataJSON: bufferToBase64Url(assertion.response.clientDataJSON),
          authenticatorData: bufferToBase64Url(assertion.response.authenticatorData),
          signature: bufferToBase64Url(assertion.response.signature),
          userHandle: assertion.response.userHandle ? bufferToBase64Url(assertion.response.userHandle) : null
        }
      };

      const verifyRes = await fetch('/api/auth/webauthn/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error || 'Biometrické overenie zlyhalo');

      saveAuthSession(verifyData.token, verifyData.user);
      authModal?.classList.remove('open');
      refreshAllViews();
      showToast(`🎉 Úspešne overené cez Face ID / Odtlačok! Vitajte, @${verifyData.user.username}`);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        showToast('⚠️ Biometrické overenie bolo zrušené.');
      } else {
        showToast(`❌ ${err.message}`);
      }
    }
  });

  // Admin Create User Form
  document.getElementById('adminCreateUserForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (appState.currentUser?.role !== 'admin') {
      showToast('🔒 Vyžaduje sa Admin prihlásenie');
      return;
    }
    const username = document.getElementById('newUsrName').value;
    const password = document.getElementById('newUsrPass').value;
    const role = document.getElementById('newUsrRole').value;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ username, password, role })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba pri vytváraní účtu');
      document.getElementById('adminCreateUserForm').reset();
      renderAdminUsersTable(data.users || []);
      showToast(`Účet @${data.user.username} (${data.user.role}) bol vytvorený`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Sync Now
  document.getElementById('btnSyncNow')?.addEventListener('click', () => syncWithServer(false));
  document.getElementById('btnAdminForceSync')?.addEventListener('click', () => syncWithServer(false));

  // Tab navigation
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  // Multi-Card Wallet Builders
  document.getElementById('profCardOwner')?.addEventListener('change', updateProfileTariffDropdown);

  document.getElementById('btnAddCardToWallet')?.addEventListener('click', () => {
    const cardOwner = document.getElementById('profCardOwner')?.value || '';
    const tariff = document.getElementById('profTariff')?.value || '*';
    if (!cardOwner) {
      showToast('Vyberte najprv vlastníka karty / službu (napr. ZSE Drive, CEZ FutureGo, PRE POINT)');
      return;
    }
    const wallet = appState.userProfile.wallet || [];
    const exists = wallet.some((w) => w.cardOwner === cardOwner && w.tariff === tariff);
    if (!exists) {
      wallet.push({ cardOwner, tariff });
      appState.userProfile.wallet = wallet;
      persistUserProfile(appState.userProfile);
      renderWalletChips();
      refreshAllViews();
      showToast(`➕ Karta ${cardOwner} (${tariff === '*' ? 'Všetky tarify' : tariff}) pridaná do profilu`);
    } else {
      showToast('Táto karta a tarif už vo vašom profile je');
    }
  });

  document.getElementById('btnPresetMultiCards')?.addEventListener('click', () => {
    appState.userProfile.wallet = [
      { cardOwner: 'ZSE Drive', tariff: 'START - Den (6-22h)' },
      { cardOwner: 'CEZ FutureGo', tariff: 'Standard' },
      { cardOwner: 'PRE POINT', tariff: 'SILVER (s odberom)' },
      { cardOwner: 'E.ON Drive CZ', tariff: 'Registrovaný - Den (8-20h)' },
      { cardOwner: 'Octopus Electroverse', tariff: '*' },
      { cardOwner: 'Lidl', tariff: 'Lidl Plus' }
    ];
    persistUserProfile(appState.userProfile);
    renderWalletChips();
    refreshAllViews();
    showToast('⚡ Nastavených 6 kariet: ZSE Drive + ČEZ + PRE + E.ON + Octopus Electroverse + Lidl Plus');
  });

  document.getElementById('btnSaveProfile')?.addEventListener('click', async () => {
    appState.userProfile.network = document.getElementById('profNetwork')?.value || '';
    await persistUserProfile(appState.userProfile);
    refreshAllViews();
    showToast(appState.currentUser ? '💾 Profil a karty uložené na server aj offline' : '💾 Profil kariet uložený lokálne');
  });

  document.getElementById('btnResetProfile')?.addEventListener('click', async () => {
    await persistUserProfile({ wallet: [], network: '' });
    ['profCardOwner', 'profNetwork', 'calcCardOwner', 'calcNetwork', 'calcTariff', 'tblFilterCardOwner', 'tblFilterNetwork', 'tblFilterTariff'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    appState.tableFilterByWallet = false;
    refreshAllViews();
    showToast('Profil vymazaný – porovnávajú sa všetky karty a tarify');
  });

  document.getElementById('btnApplyProfileToCalc')?.addEventListener('click', () => {
    const chk = document.getElementById('calcUseWallet');
    if (chk) chk.checked = true;
    document.getElementById('calcCardOwner').value = '';
    document.getElementById('calcTariff').value = '';
    document.getElementById('calcNetwork').value = appState.userProfile.network || '';
    renderBestPriceCalculation();
  });

  // Calculator reactivity & Quick GPS / Address Locator
  ['calcKwh', 'calcMinutes', 'calcTech', 'calcCountry', 'calcUseWallet', 'calcCardOwner', 'calcNetwork', 'calcTariff', 'calcIncludeVat', 'calcIncludeMonthly'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderBestPriceCalculation);
    document.getElementById(id)?.addEventListener('change', renderBestPriceCalculation);
  });
  document.getElementById('btnCalculateBest')?.addEventListener('click', renderBestPriceCalculation);

  document.getElementById('btnCalcSearchGeo')?.addEventListener('click', () => {
    const q = document.getElementById('calcGeoInput')?.value?.trim() || '';
    if (!q) {
      showToast('Zadajte adresu, ulicu, mesto alebo názov stanice (napr. Lidl Tupolevova, Bechyňská Praha)');
      return;
    }
    searchStationsForCalculator({ query: q });
  });
  document.getElementById('calcGeoInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('btnCalcSearchGeo')?.click();
    }
  });
  document.getElementById('btnCalcUseGps')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Prehliadač nepodporuje GPS geolokáciu');
      return;
    }
    showToast('📍 Zisťujem vašu GPS polohu pre výber najbližšej nabíjačky...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        searchStationsForCalculator({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => showToast('Nepodarilo sa získať GPS polohu – povoľte prístup k polohe v prehliadači'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // Map Address / Town / Street Search + Autocomplete + GPS + Live Tracking + Pick on Map
  let geoDebounceTimer = null;
  const mapAddrInput = document.getElementById('mapAddressInput');
  const mapAddrDropdown = document.getElementById('mapAddressDropdown');

  async function runAddressGeocodeSearch(q, selectFirst = false) {
    const cleanQ = String(q || '').trim();
    if (!cleanQ) {
      if (mapAddrDropdown) mapAddrDropdown.classList.remove('open');
      return;
    }

    let items = [];
    try {
      const url = `/api/geocode?q=${encodeURIComponent(cleanQ)}${selectFirst ? '&autoSyncStations=true' : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.newlyAddedStations > 0) await syncWithServer(true);
        items = Array.isArray(data.results) ? data.results : [];
      }
    } catch (_) {
      // Offline fallback: search local stations by name/street/city
      const qNorm = stripDiacriticsClient(cleanQ);
      items = appState.stations
        .filter((s) => stripDiacriticsClient(`${s.name} ${s.address} ${s.city}`).includes(qNorm))
        .slice(0, 8)
        .map((s) => ({
          lat: s.lat,
          lng: s.lng,
          label: `${s.name} — ${s.address || s.city}`,
          type: 'Offline stanica',
          country: s.country
        }));
    }

    if (selectFirst && items.length > 0) {
      if (mapAddrDropdown) mapAddrDropdown.classList.remove('open');
      const top = items[0];
      setReferenceLocation({ lat: top.lat, lng: top.lng, label: top.label, source: top.type || 'Adresa', zoom: 14 });
      showToast(`📍 Nájdené: ${top.label}`);
      return;
    }

    if (!mapAddrDropdown) return;
    if (items.length === 0) {
      mapAddrDropdown.innerHTML = `<div class="geo-dropdown-item">Žiadny výsledok pre „${escapeHtml(cleanQ)}“</div>`;
      mapAddrDropdown.classList.add('open');
      return;
    }

    mapAddrDropdown.innerHTML = items.slice(0, 10).map((it, idx) => `
      <div class="geo-dropdown-item" data-idx="${idx}">
        <div style="font-weight:700;">📍 ${escapeHtml(it.label)}</div>
        <div class="geo-sub">${escapeHtml(it.type || 'Lokalita')} • ${it.lat.toFixed(4)}, ${it.lng.toFixed(4)} ${it.country ? `• ${escapeHtml(it.country)}` : ''}</div>
      </div>
    `).join('');
    mapAddrDropdown.classList.add('open');

    mapAddrDropdown.querySelectorAll('.geo-dropdown-item[data-idx]').forEach((el) => {
      el.addEventListener('click', async () => {
        const chosen = items[Number(el.getAttribute('data-idx'))];
        mapAddrDropdown.classList.remove('open');
        if (!chosen) return;
        if (mapAddrInput) mapAddrInput.value = chosen.label;
        setReferenceLocation({ lat: chosen.lat, lng: chosen.lng, label: chosen.label, source: chosen.type || 'Vyhľadávanie', zoom: 14 });
        try {
          const rSync = await fetch(`/api/reverse-geocode?lat=${chosen.lat}&lng=${chosen.lng}&autoSyncStations=true`);
          if (rSync.ok) {
            const dSync = await rSync.json();
            if (dSync.newlyAddedStations > 0) {
              await syncWithServer(true);
              initOrUpdateMap();
            }
          }
        } catch (_) {}
      });
    });
  }

  mapAddrInput?.addEventListener('input', (e) => {
    clearTimeout(geoDebounceTimer);
    const val = e.target.value.trim();
    if (val.length < 2) {
      mapAddrDropdown?.classList.remove('open');
      return;
    }
    geoDebounceTimer = setTimeout(() => runAddressGeocodeSearch(val, false), 260);
  });

  mapAddrInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(geoDebounceTimer);
      runAddressGeocodeSearch(mapAddrInput.value, true);
    }
  });

  document.getElementById('btnMapAddressSearch')?.addEventListener('click', () => {
    runAddressGeocodeSearch(mapAddrInput?.value || '', true);
  });

  // Global Top Address / Street / Town / Station Search Bar (Visible Across All Tabs)
  let globalGeoDebounceTimer = null;
  const globalAddrInput = document.getElementById('globalAddressInput');
  const globalAddrDropdown = document.getElementById('globalAddressDropdown');
  const globalRadiusSelect = document.getElementById('globalRadiusKm');

  async function applyGlobalSelectedAddress(chosen) {
    if (!chosen) return;
    if (globalAddrInput) globalAddrInput.value = chosen.label;
    if (mapAddrInput) mapAddrInput.value = chosen.label;
    const calcInput = document.getElementById('calcGeoInput');
    if (calcInput) calcInput.value = chosen.label;

    const radVal = globalRadiusSelect?.value || '15';
    const mapRadEl = document.getElementById('mapRadiusKm');
    if (mapRadEl) mapRadEl.value = radVal;

    switchTab('tab-map');
    setReferenceLocation({
      lat: chosen.lat,
      lng: chosen.lng,
      label: chosen.label,
      source: chosen.type || 'Adresa',
      zoom: 14
    });
    searchStationsForCalculator({ lat: chosen.lat, lng: chosen.lng }).catch(() => {});
    showToast(`📍 Adresa nastavená: ${chosen.label}`);

    try {
      const rSync = await fetch(`/api/reverse-geocode?lat=${chosen.lat}&lng=${chosen.lng}&autoSyncStations=true`);
      if (rSync.ok) {
        const dSync = await rSync.json();
        if (dSync.newlyAddedStations > 0) {
          await syncWithServer(true);
          initOrUpdateMap();
        }
      }
    } catch (_) {}
  }

  async function runGlobalAddressSearch(q, selectFirst = false) {
    const cleanQ = String(q || '').trim();
    if (!cleanQ) {
      globalAddrDropdown?.classList.remove('open');
      return;
    }

    let items = [];
    try {
      const url = `/api/geocode?q=${encodeURIComponent(cleanQ)}${selectFirst ? '&autoSyncStations=true' : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.newlyAddedStations > 0) await syncWithServer(true);
        items = Array.isArray(data.results) ? data.results : [];
      }
    } catch (_) {
      const qNorm = stripDiacriticsClient(cleanQ);
      items = appState.stations
        .filter((s) => stripDiacriticsClient(`${s.name} ${s.address} ${s.city}`).includes(qNorm))
        .slice(0, 8)
        .map((s) => ({
          lat: s.lat,
          lng: s.lng,
          label: `${s.name} — ${s.address || s.city}`,
          type: 'Offline stanica',
          country: s.country
        }));
    }

    if (selectFirst && items.length > 0) {
      globalAddrDropdown?.classList.remove('open');
      await applyGlobalSelectedAddress(items[0]);
      return;
    }

    if (!globalAddrDropdown) return;
    if (items.length === 0) {
      globalAddrDropdown.innerHTML = `<div class="geo-dropdown-item">Žiadny výsledok pre „${escapeHtml(cleanQ)}“</div>`;
      globalAddrDropdown.classList.add('open');
      return;
    }

    globalAddrDropdown.innerHTML = items
      .slice(0, 10)
      .map(
        (it, idx) => `
      <div class="geo-dropdown-item" data-gidx="${idx}">
        <div style="font-weight:700;">📍 ${escapeHtml(it.label)}</div>
        <div class="geo-sub">${escapeHtml(it.type || 'Lokalita')} • ${it.lat.toFixed(4)}, ${it.lng.toFixed(4)} ${it.country ? `• ${escapeHtml(it.country)}` : ''}</div>
      </div>
    `
      )
      .join('');
    globalAddrDropdown.classList.add('open');

    globalAddrDropdown.querySelectorAll('.geo-dropdown-item[data-gidx]').forEach((el) => {
      el.addEventListener('click', async () => {
        const chosen = items[Number(el.getAttribute('data-gidx'))];
        globalAddrDropdown.classList.remove('open');
        await applyGlobalSelectedAddress(chosen);
      });
    });
  }

  globalAddrInput?.addEventListener('input', (e) => {
    clearTimeout(globalGeoDebounceTimer);
    const val = e.target.value.trim();
    if (val.length < 2) {
      globalAddrDropdown?.classList.remove('open');
      return;
    }
    globalGeoDebounceTimer = setTimeout(() => runGlobalAddressSearch(val, false), 250);
  });

  globalAddrInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(globalGeoDebounceTimer);
      runGlobalAddressSearch(globalAddrInput.value, true);
    }
  });

  document.getElementById('btnGlobalAddressSearch')?.addEventListener('click', () => {
    const val = globalAddrInput?.value?.trim() || '';
    if (!val) {
      showToast('Zadajte adresu, ulicu, mesto alebo názov stanice (napr. Tupolevova Praha, Brno)');
      globalAddrInput?.focus();
      return;
    }
    runGlobalAddressSearch(val, true);
  });

  globalRadiusSelect?.addEventListener('change', () => {
    const mapRadEl = document.getElementById('mapRadiusKm');
    if (mapRadEl) {
      mapRadEl.value = globalRadiusSelect.value;
      if (appState.referencePoint) {
        setReferenceLocation({ ...appState.referencePoint, zoom: null });
      } else {
        initOrUpdateMap();
      }
    }
  });

  document.getElementById('btnGlobalLocateGps')?.addEventListener('click', () => {
    switchTab('tab-map');
    document.getElementById('btnLocateMe')?.click();
  });

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.geo-search-wrap')) {
      mapAddrDropdown?.classList.remove('open');
      globalAddrDropdown?.classList.remove('open');
    }
  });

  document.getElementById('mapRadiusKm')?.addEventListener('change', () => {
    if (appState.referencePoint) {
      setReferenceLocation({ ...appState.referencePoint, zoom: null });
    } else {
      initOrUpdateMap();
    }
  });

  document.getElementById('btnClearLocation')?.addEventListener('click', () => {
    clearReferenceLocation();
    showToast('Referenčný bod zrušený – zobrazuje sa celý výrez mapy');
  });

  // Map filters & Live Port Availability check
  ['mapFilterCountry', 'mapFilterNetwork', 'mapFilterTech', 'mapFilterPriceTier', 'mapFilterTimeLimit', 'mapFilterOnlyFree'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => {
      if (id === 'mapFilterCountry' && appState.mapInstance) {
        const c = document.getElementById('mapFilterCountry').value;
        const centers = {
          CZ: [49.8, 15.5, 8],
          SK: [48.7, 19.4, 8],
          AT: [47.7, 14.5, 7],
          DE: [50.3, 10.8, 6],
          CH: [46.8, 8.2, 8],
          PL: [51.5, 19.4, 6],
          HU: [47.2, 19.1, 7],
          HR: [45.1, 15.8, 7],
          SI: [46.1, 14.8, 8],
          FR: [46.6, 2.4, 6],
          GB: [52.5, -1.5, 6],
          IT: [45.4, 11.2, 7],
          DK: [55.7, 11.4, 7]
        };
        if (centers[c]) appState.mapInstance.setView([centers[c][0], centers[c][1]], centers[c][2]);
      }
      initOrUpdateMap();
    });
  });

  // Interactive Legend Filtering (Clicking on Lacné / Stred / Drahé)
  document.getElementById('legendFilterGreen')?.addEventListener('click', () => {
    const sel = document.getElementById('mapFilterPriceTier');
    if (sel) {
      sel.value = sel.value === 'green' ? 'ALL' : 'green';
      initOrUpdateMap();
    }
  });
  document.getElementById('legendFilterYellow')?.addEventListener('click', () => {
    const sel = document.getElementById('mapFilterPriceTier');
    if (sel) {
      sel.value = sel.value === 'yellow' ? 'ALL' : 'yellow';
      initOrUpdateMap();
    }
  });
  document.getElementById('legendFilterRed')?.addEventListener('click', () => {
    const sel = document.getElementById('mapFilterPriceTier');
    if (sel) {
      sel.value = sel.value === 'red' ? 'ALL' : 'red';
      initOrUpdateMap();
    }
  });

  document.getElementById('mapSearchCity')?.addEventListener('input', initOrUpdateMap);

  // Density & Price Cache settings
  const densitySelect = document.getElementById('mapIconDensityMode');
  if (densitySelect) {
    const savedDensity = localStorage.getItem('ev_density_mode');
    if (savedDensity) densitySelect.value = savedDensity;
    densitySelect.addEventListener('change', (e) => {
      localStorage.setItem('ev_density_mode', e.target.value);
      initOrUpdateMap();
    });
  }

  const cacheDaysInput = document.getElementById('mapPriceCacheDays');
  if (cacheDaysInput) {
    const savedDays = localStorage.getItem(STATION_PRICE_DAYS_KEY);
    if (savedDays) cacheDaysInput.value = savedDays;
    const onCacheDaysChange = (e) => {
      const val = Math.max(1, Math.min(365, Math.round(Number(e.target.value) || 30)));
      localStorage.setItem(STATION_PRICE_DAYS_KEY, String(val));
      stationPriceMemo.clear();
      initOrUpdateMap();
    };
    cacheDaysInput.addEventListener('change', onCacheDaysChange);
  }

  document.getElementById('btnClearPriceCache')?.addEventListener('click', () => {
    clearLocalStationPriceCache();
    initOrUpdateMap();
  });

  document.getElementById('btnCheckLivePorts')?.addEventListener('click', async () => {
    // Part 3 ("Get Status for Charging Points" — Lightweight Dynamic Status Refresh scoped to viewport/country)
    const country = document.getElementById('mapFilterCountry')?.value || '';
    let bbox = '';
    if (appState.mapInstance) {
      const b = appState.mapInstance.getBounds();
      bbox = `${b.getSouth().toFixed(4)},${b.getWest().toFixed(4)},${b.getNorth().toFixed(4)},${b.getEast().toFixed(4)}`;
    }
    showToast('🔄 Sťahujem živý stav nabíjacích konektorov (OICP / Open Charge Map / TomTom / Telemetry)...');
    try {
      const res = await fetch('/api/charging-points/status/refresh', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ country, bbox, limit: 3500 })
      });
      if (!res.ok) throw new Error('Offline');
      const data = await res.json();
      const statusById = new Map((data.statuses || []).map((s) => [String(s.id), s]));
      for (const st of appState.stations) {
        const patch = statusById.get(String(st.id));
        if (patch) {
          st.availabilityStatus = patch.availabilityStatus;
          st.freePorts = patch.freePorts;
          st.occupiedPorts = patch.occupiedPorts;
          st.outOfServicePorts = patch.outOfServicePorts;
          st.statusMode = patch.statusMode;
          st.statusSource = patch.statusSource;
          st.statusUpdatedAt = patch.statusUpdatedAt;
          if (Array.isArray(st.ports) && st.ports.length > 0) {
            let fRem = patch.freePorts;
            let oRem = patch.occupiedPorts;
            st.ports.forEach((p) => {
              if (fRem > 0) {
                p.status = 'FREE';
                p.currentSoc = null;
                p.estRemainingMin = null;
                fRem--;
              } else if (oRem > 0) {
                p.status = 'OCCUPIED';
                p.currentSoc = p.currentSoc || 62;
                p.estRemainingMin = p.estRemainingMin || 18;
                oRem--;
              } else {
                p.status = 'OUT_OF_SERVICE';
              }
            });
          }
        }
      }
      initOrUpdateMap();
      const liveNote = data.liveApiUpdatedCount > 0 ? ` (${data.liveApiUpdatedCount} priamo z Live OICP/API)` : '';
      showToast(`🟢 Stav portov obnovený pre ${(data.updatedCount || 0).toLocaleString('sk-SK')} staníc${liveNote}`);
    } catch (_) {
      // Offline local status refresh
      appState.stations.forEach((st) => {
        if (Array.isArray(st.ports)) {
          st.ports.forEach((p) => {
            p.status = Math.random() > 0.32 ? 'FREE' : 'OCCUPIED';
          });
          st.freePorts = st.ports.filter((p) => p.status === 'FREE').length;
          st.occupiedPorts = st.ports.filter((p) => p.status === 'OCCUPIED').length;
        }
      });
      initOrUpdateMap();
      showToast('Stav portov aktualizovaný v offline režime');
    }
  });

  document.getElementById('btnLocateMe')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Prehliadač nepodporuje geolokáciu');
      return;
    }
    showToast('📍 Zameriavam aktuálnu GPS polohu...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let label = `Moja GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
        try {
          const r = await fetch(`/api/reverse-geocode?lat=${latitude}&lng=${longitude}&autoSyncStations=true`);
          if (r.ok) {
            const d = await r.json();
            if (d.label) label = d.label;
            if (d.newlyAddedStations > 0) await syncWithServer(true);
          }
        } catch (_) {}
        setReferenceLocation({ lat: latitude, lng: longitude, label, source: 'GPS', zoom: 13 });
        showToast(`📍 GPS poloha: ${label}`);
      },
      () => showToast('Nepodarilo sa získať GPS polohu – povoľte prístup k polohe v prehliadači'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  document.getElementById('btnToggleLiveGps')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Prehliadač nepodporuje živé GPS sledovanie');
      return;
    }
    const btn = document.getElementById('btnToggleLiveGps');
    if (appState.gpsWatchId !== null) {
      navigator.geolocation.clearWatch(appState.gpsWatchId);
      appState.gpsWatchId = null;
      btn?.classList.remove('btn-success');
      showToast('🛰️ Živé GPS sledovanie zastavené');
      return;
    }
    btn?.classList.add('btn-success');
    showToast('🛰️ Živé GPS sledovanie jazdy aktivované');
    appState.gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setReferenceLocation({
          lat: latitude,
          lng: longitude,
          label: `Živé GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
          source: 'Live GPS',
          zoom: appState.referencePoint ? null : 13
        });
      },
      () => {
        showToast('Stratený signál GPS');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  });

  document.getElementById('btnPickOnMap')?.addEventListener('click', () => {
    appState.pickOnMapMode = !appState.pickOnMapMode;
    document.getElementById('btnPickOnMap')?.classList.toggle('btn-primary', appState.pickOnMapMode);
    if (appState.pickOnMapMode) {
      showToast('📌 Kliknite na ľubovoľné miesto na mape pre výber bodu a zoradenie staníc v okolí');
    }
  });

  document.getElementById('btnDownloadOfficialStations')?.addEventListener('click', async () => {
    let center = { lat: 49.8, lng: 15.5 };
    if (appState.mapInstance) {
      const c = appState.mapInstance.getCenter();
      center = { lat: c.lat, lng: c.lng };
    }
    showToast('☁️ Synchronizujem stanice z EU NAP/NAPCORE + OpenChargeMap + OSM + TomTom/HERE...');
    try {
      const res = await fetch('/api/stations/refresh', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ lat: center.lat, lng: center.lng, radiusKm: 80 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.fromCache) {
        showToast(`⚡ Oblasť je už čerstvo v lokálnej cache (šetrenie API limitov). Spolu ${data.totalStations} staníc.`);
      } else {
        await syncWithServer(true);
        initOrUpdateMap();
        showToast(`Stiahnutých ${data.downloadedCount} staníc (pridaných ${data.addedCount} nových, spolu ${data.totalStations})`);
      }
    } catch (_) {
      showToast(`Offline režim – používam lokálnu databázu (${appState.stations.length} staníc)`);
    }
  });

  // Table Filters
  ['tblSearch', 'tblFilterCountry', 'tblFilterCategory', 'tblFilterCardOwner', 'tblFilterNetwork', 'tblFilterTariff', 'tblFilterTech', 'tblFilterCurrency'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderFinalTable);
    document.getElementById(id)?.addEventListener('change', renderFinalTable);
  });

  document.getElementById('btnTableApplyProfile')?.addEventListener('click', () => {
    appState.tableFilterByWallet = true;
    document.getElementById('tblFilterCardOwner').value = '';
    document.getElementById('tblFilterTariff').value = '';
    document.getElementById('tblFilterNetwork').value = appState.userProfile.network || '';
    renderFinalTable();
    showToast(`Zobrazené cenníky pre vaše karty z profilu (${appState.userProfile.wallet?.length || 'všetky'})`);
  });

  document.getElementById('btnTableClearFilters')?.addEventListener('click', () => {
    appState.tableFilterByWallet = false;
    ['tblSearch', 'tblFilterCountry', 'tblFilterCategory', 'tblFilterCardOwner', 'tblFilterNetwork', 'tblFilterTariff', 'tblFilterTech', 'tblFilterCurrency'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    renderFinalTable();
  });

  document.querySelectorAll('#finalPricesTable th[data-sort]').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.getAttribute('data-sort');
      if (appState.sortCol === col) appState.sortAsc = !appState.sortAsc;
      else {
        appState.sortCol = col;
        appState.sortAsc = true;
      }
      renderFinalTable();
    });
  });

  document.getElementById('btnExportCsvLocal')?.addEventListener('click', () => {
    const rows = getFilteredTableRows();
    const targetCur = appState.targetCurrency || 'CZK';
    const headers = [
      'Krajina / Region', 'Kategoria', 'Vlastnik karty / Sluzba', 'Nabijacia siet / Partner',
      'Tarif / Program', 'Technologia / Vykon', 'Cena s DPH', 'Cena bez DPH', 'Mena',
      `Prepocet CNB (${targetCur})`, 'Volne minuty', 'Sadzba po limite s DPH', 'Sadzba bez DPH',
      'Mesacny pausal s DPH', 'Poznamka'
    ];
    const lines = [headers.join(';')];
    rows.forEach((r) => {
      const conv = typeof r.priceVat === 'number'
        ? convertClientCurrency(r.priceVat, r.currency, targetCur).toFixed(2)
        : '';
      const vals = [
        r.country, r.category, r.cardOwner, r.network, r.tariff, r.technology,
        r.priceVat, r.priceNoVat, r.currency, conv, r.freeMinutes, r.overtimeVat,
        r.overtimeNoVat, r.monthlyFeeVat, r.note
      ];
      lines.push(vals.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Tabulka.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Octopus Electroverse Live Status Check & .HAR / JSON Parsing
  async function runOctopusStatusCheck(live = true) {
    const box = document.getElementById('octopusLiveStatusBox');
    const pill = document.getElementById('octopusHeaderPill');
    if (box && live) {
      box.innerHTML = '⏳ Kontrolujem online spojenie s <code>https://electroverse.com/map</code>, API endpointy a lokálny súbor <code>tmp/electroverse.com.har</code>...';
    }
    try {
      const res = await fetch(`/api/octopus/status?live=${live ? 'true' : 'false'}`, {
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      if (pill) {
        pill.textContent = `Octopus: ${data.activeTariffsCount || 29} aktívnych taríf`;
      }

      if (box) {
        const probe = data.liveProbe || {};
        const har = data.primaryHarReport;
        const countrySummary = Object.entries(data.activeTariffsByCountry || {})
          .map(([c, n]) => `${escapeHtml(c)}: <strong>${n}</strong>`)
          .join(' • ');

        const webBadge = live
          ? probe.webPageReachable
            ? `<span style="color:#4ade80;font-weight:700;">🟢 ONLINE (HTTP ${probe.webPageStatus})</span>`
            : `<span style="color:#fbbf24;font-weight:700;">⚠️ Offline / Nedostupné</span>`
          : `<span style="color:#7dd3fc;">Pripravené na online test</span>`;

        const apiBadge = live
          ? probe.apiStatus === 200
            ? `<span style="color:#4ade80;font-weight:700;">🟢 API Otvorené (HTTP 200)</span>`
            : `<span style="color:#fbbf24;font-weight:700;">🔒 HTTP ${probe.apiStatus || 403} (${escapeHtml(probe.apiErrorCode || 'UNAUTHORIZED')} – chránené reCAPTCHA + 6-miestnym e-mailovým OTP kódom)</span>`
          : `<span style="color:var(--text-secondary);">Kliknite na tlačidlo vyššie pre živý test</span>`;

        const harBadge = har
          ? har.emptyHar
            ? `<span style="color:#fbbf24;">⚠️ <code>tmp/${escapeHtml(har.filename)}</code> (${har.sizeBytes} B) má prázdne <code>"entries": []</code> (uložené pred načítaním staníc)</span>`
            : `<span style="color:#4ade80;">✅ <code>tmp/${escapeHtml(har.filename)}</code>: ${har.entryCount} záznamov (${har.rowCount} cien, ${har.stationCount} staníc)</span>`
          : `<span>Žiadny súbor v <code>tmp/*.har</code></span>`;

        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:0.28rem;">
            <div>• <strong>Web electroverse.com/map:</strong> ${webBadge}</div>
            <div>• <strong>Priame API sťahovanie:</strong> ${apiBadge}</div>
            <div>• <strong>Lokálny súbor .HAR:</strong> ${harBadge}</div>
            <div>• <strong>Aktívne cenníky Octopus v databáze (${data.activeTariffsCount} taríf):</strong> ${countrySummary || 'ČR, SR, EÚ'}</div>
          </div>
        `;
      }
      if (live) {
        showToast(`🐙 Octopus skontrolovaný: ${data.activeTariffsCount} aktívnych taríf v DB`);
      }
    } catch (err) {
      if (box && live) {
        box.innerHTML = `<span style="color:#f87171;">❌ Chyba pri kontrole Octopus Electroverse: ${escapeHtml(err.message)}</span>`;
      }
    }
  }

  document.getElementById('btnCheckOctopusLive')?.addEventListener('click', () => {
    runOctopusStatusCheck(true);
  });

  document.getElementById('btnParseOctopusJson')?.addEventListener('click', async () => {
    const rawJsonText = document.getElementById('octopusRawJsonInput')?.value?.trim() || '';
    if (!rawJsonText) {
      showToast('Vložte JSON odpoveď z DevTools (napr. chargingLocation) do textového poľa');
      return;
    }
    showToast('🐙 Spracúvam JSON dáta z Octopus Electroverse...');
    try {
      const res = await fetch('/api/octopus/sync', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ rawJsonText })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      renderExtractedHarPreview(data);
      showToast(data.diagnosticMessage || `Extrahovaných ${data.rowCount} taríf a ${data.stationCount} staníc`);
    } catch (err) {
      showToast(`❌ Chyba pri spracovaní Octopus JSON: ${err.message}`);
    }
  });

  runOctopusStatusCheck(false).catch(() => {});

  // Octopus Electroverse .HAR Parsing & Upload
  document.getElementById('btnParseSelectedHar')?.addEventListener('click', async () => {
    const filename = document.getElementById('selectTmpHar')?.value;
    if (!filename) {
      showToast('Vyberte súbor .har zo zoznamu tmp/*.har (napr. electroverse.com.har)');
      return;
    }
    showToast(`🐙 Analyzujem sieťový záznam ${filename}...`);
    try {
      const res = await fetch('/api/ai/parse-har', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ filename, autoImport: false })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      renderExtractedHarPreview(data);
      showToast(data.diagnosticMessage || `Spracovaný súbor ${filename}`);
    } catch (err) {
      showToast(`❌ Chyba pri spracovaní .HAR: ${err.message}`);
    }
  });

  const harDropzone = document.getElementById('harDropzone');
  const harFileInput = document.getElementById('harFileInput');
  if (harDropzone && harFileInput) {
    harDropzone.addEventListener('click', () => harFileInput.click());
    harDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      harDropzone.classList.add('dragover');
    });
    harDropzone.addEventListener('dragleave', () => harDropzone.classList.remove('dragover'));
    harDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      harDropzone.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleUploadedHarFile(file);
    });
    harFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleUploadedHarFile(file);
    });
  }

  async function handleUploadedHarFile(file) {
    showToast(`🐙 Nahrávam a analyzujem ${file.name}...`);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/ai/parse-har', {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ filename: file.name, rawHarText: String(reader.result || ''), autoImport: false })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        renderExtractedHarPreview(data);
        showToast(data.diagnosticMessage || `Spracovaný súbor ${file.name}`);
      } catch (err) {
        showToast(`❌ Chyba pri čítaní .HAR: ${err.message}`);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  document.getElementById('btnImportHarAll')?.addEventListener('click', importExtractedHarAll);

  // PDF Parsing & Upload
  document.getElementById('btnParseSelectedPdf')?.addEventListener('click', async () => {
    const filename = document.getElementById('selectTmpPdf')?.value;
    if (!filename) {
      showToast('Vyberte PDF súbor zo zoznamu tmp/*.pdf');
      return;
    }
    showToast(`AI Agent analyzuje ${filename}...`);
    try {
      const res = await fetch('/api/ai/parse-pdf', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ filename, autoImport: false })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      renderExtractedPdfPreview(data);
      showToast(`Extrahovaných ${data.rowCount} riadkov z ${filename}`);
    } catch (err) {
      showToast(`Chyba pri spracovaní PDF: ${err.message}`);
    }
  });

  const dropzone = document.getElementById('pdfDropzone');
  const fileInput = document.getElementById('pdfFileInput');
  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleUploadedPdfFile(file);
    });
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleUploadedPdfFile(file);
    });
  }

  async function handleUploadedPdfFile(file) {
    showToast(`Nahrávam a analyzujem ${file.name}...`);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/ai/parse-pdf', {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ filename: file.name, base64Data: reader.result, autoImport: false })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        renderExtractedPdfPreview(data);
        showToast(`AI Agent extrahoval ${data.rowCount} riadkov z ${file.name}`);
      } catch (err) {
        showToast(`Chyba pri čítaní PDF: ${err.message}`);
      }
    };
    reader.readAsDataURL(file);
  }

  document.getElementById('btnImportExtractedUpsert')?.addEventListener('click', () => importExtractedRows('upsert'));
  document.getElementById('btnImportExtractedAppend')?.addEventListener('click', () => importExtractedRows('append'));

  // AI Chat
  document.getElementById('aiChatForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('aiChatInput');
    const box = document.getElementById('aiChatBox');
    const msg = input?.value?.trim();
    if (!msg || !box) return;

    input.value = '';
    const userDiv = document.createElement('div');
    userDiv.className = 'chat-msg user';
    userDiv.textContent = msg;
    box.appendChild(userDiv);
    box.scrollTop = box.scrollHeight;

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ message: msg })
      });
      if (!res.ok) throw new Error('Offline');
      const data = await res.json();
      const agentDiv = document.createElement('div');
      agentDiv.className = 'chat-msg agent';
      agentDiv.textContent = `[${data.provider}]\n${data.reply}`;
      box.appendChild(agentDiv);
      box.scrollTop = box.scrollHeight;
    } catch (_) {
      const best = calculateBestPricesLocal({ wallet: appState.userProfile.wallet, kwh: 40, minutes: 45 });
      const top = best.bestOption;
      const agentDiv = document.createElement('div');
      agentDiv.className = 'chat-msg agent';
      agentDiv.textContent = top
        ? `[Offline Local Agent]\nNajvýhodnejšia tarifa je ${top.cardOwner} v sieti ${top.network} (${top.tariff}, ${top.technology}) za ${top.priceVat} ${top.currency}/kWh.`
        : 'Offline režim aktívny.';
      box.appendChild(agentDiv);
      box.scrollTop = box.scrollHeight;
    }
  });

  // Admin Price Form submit
  document.getElementById('btnAdminClearForm')?.addEventListener('click', clearAdminForm);
  document.getElementById('adminPriceForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (appState.currentUser?.role !== 'admin') {
      showToast('🔒 Pre úpravu cenníkov sa musíte prihlásiť ako Admin');
      authModal?.classList.add('open');
      return;
    }

    const rowId = document.getElementById('admRowId').value;
    const payload = {
      country: document.getElementById('admCountry').value,
      category: document.getElementById('admCategory').value,
      cardOwner: document.getElementById('admCardOwner').value,
      network: document.getElementById('admNetwork').value,
      tariff: document.getElementById('admTariff').value,
      technology: document.getElementById('admTechnology').value,
      priceVat: Number(document.getElementById('admPriceVat').value),
      priceNoVat: document.getElementById('admPriceNoVat').value ? Number(document.getElementById('admPriceNoVat').value) : null,
      currency: document.getElementById('admCurrency').value,
      freeMinutes: document.getElementById('admFreeMin').value,
      overtimeVat: document.getElementById('admOvertimeVat').value,
      monthlyFeeVat: Number(document.getElementById('admMonthlyVat').value || 0),
      note: document.getElementById('admNote').value
    };

    try {
      const url = rowId ? `/api/prices/${encodeURIComponent(rowId)}` : '/api/prices';
      const method = rowId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      clearAdminForm();
      await syncWithServer(true);
      showToast(rowId ? 'Položka bola aktualizovaná' : 'Nová cenníková položka bola pridaná');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Admin Multi-API Providers Config
  document.getElementById('adminProvidersConfigForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (appState.currentUser?.role !== 'admin') {
      showToast('🔒 Vyžaduje sa Admin prihlásenie');
      authModal?.classList.add('open');
      return;
    }
    const ocmApiKey = document.getElementById('cfgOcmKey').value;
    const tomtomApiKey = document.getElementById('cfgTomtomKey').value;
    const hereApiKey = document.getElementById('cfgHereKey').value;
    try {
      const res = await fetch('/api/stations/providers', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ocmApiKey, tomtomApiKey, hereApiKey })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba pri ukladaní');
      renderProvidersStatus(data);
      showToast('✅ API kľúče poskytovateľov (OpenChargeMap / TomTom / HERE) uložené');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Weekly Online Station Registry Sync & Schedule (MPO ČR + BNetzA DE + SFOE CH + OSM)
  document.getElementById('btnSaveSyncSchedule')?.addEventListener('click', async () => {
    if (appState.currentUser?.role !== 'admin') {
      showToast('🔒 Zmena intervalu synchronizácie vyžaduje prihlásenie Admina');
      authModal?.classList.add('open');
      return;
    }
    const intervalDays = Number(document.getElementById('cfgSyncIntervalDays')?.value) || 7;
    try {
      const res = await fetch('/api/stations/sync-online', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ updateScheduleOnly: true, autoSyncEnabled: true, intervalDays })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      appState.registrySync = data.meta || appState.registrySync;
      renderRegistrySyncUI();
      showToast(`✅ Automatické online sťahovanie staníc nastavené na každých ${intervalDays} dní`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  document.getElementById('btnModularSyncCountry')?.addEventListener('click', async () => {
    const countries = document.getElementById('cfgModularSyncCountry')?.value || 'CZ';
    showToast(`⚡ Modulárny sync nabíjacích bodov pre ${countries} (data.europa.eu + Open Charge Map)...`);
    try {
      const res = await fetch('/api/charging-points/sync', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          countries: countries.split(','),
          sources: ['data.europa.eu', 'openchargemap'],
          maxPerCountry: 450
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      await syncWithServer(true);
      initOrUpdateMap();
      showToast(
        `✅ Modulárny sync hotový (${(data.sourcesUsed || []).join(', ') || countries}): +${data.addedCount || 0} nových, ${data.updatedCount || 0} aktualizovaných`
      );
    } catch (err) {
      showToast(`Offline / Chyba pri modulárnom syncu: ${err.message}`);
    }
  });

  document.getElementById('btnCheckEuPortalCatalog')?.addEventListener('click', async () => {
    const rawCountries = document.getElementById('cfgModularSyncCountry')?.value || 'CZ';
    const firstIso = rawCountries.split(',')[0].trim() || 'CZ';
    const previewBox = document.getElementById('euCatalogPreviewBox');
    if (previewBox) {
      previewBox.style.display = 'block';
      previewBox.textContent = `🇪🇺 Dopytujem katalóg data.europa.eu pre krajinu ${firstIso}...`;
    }
    try {
      const res = await fetch(`/api/eu-data/catalog?country=${encodeURIComponent(firstIso)}&limit=5`, {
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (previewBox) {
        const dsHtml = (data.discoveredDatasets || [])
          .slice(0, 4)
          .map(
            (d) =>
              `<div style="margin-top:3px;">• <a href="${escapeHtml(d.portalUrl)}" target="_blank" rel="noopener" style="color:var(--accent-blue);">${escapeHtml(d.title)}</a> (${(d.distributions || []).length} distribúcií)</div>`
          )
          .join('');
        previewBox.innerHTML = `
          <div><strong>🇪🇺 data.europa.eu (${escapeHtml(data.country)})</strong>: ${data.livePortalReachable ? `<span style="color:#4ade80;">LIVE (${data.totalPortalHits} datasetov)</span>` : 'Overené lokálne endpointy'}</div>
          ${dsHtml || '<div>Použité priame overené národné feedy (MPO ČR / SFOE OICP / BNetzA / E-Control).</div>'}
        `;
      }
    } catch (err) {
      if (previewBox) previewBox.textContent = `Chyba pri dopyte na data.europa.eu: ${err.message}`;
    }
  });

  document.getElementById('btnTriggerOnlineRegistrySync')?.addEventListener('click', async () => {
    showToast('☁️ Sťahujem čerstvý online zoznam nabíjacích staníc z oficiálnych národných registrov (MPO ČR + BNetzA DE)...');
    try {
      const res = await fetch('/api/stations/sync-online', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      appState.registrySync = data.meta || appState.registrySync;
      await syncWithServer(true);
      initOrUpdateMap();
      showToast(`✅ Online register aktualizovaný: stiahnutých ${data.downloadedCount || 0} záznamov (+${data.addedCount || 0} nových, spolu ${data.totalStations || appState.stations.length} staníc)`);
    } catch (err) {
      showToast(`Offline režim – používam lokálne uložené reálne stanice (${appState.stations.length})`);
    }
  });

  // Admin AI & Currency Config
  document.getElementById('adminAiConfigForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (appState.currentUser?.role !== 'admin') {
      showToast('🔒 Vyžaduje sa Admin prihlásenie');
      authModal?.classList.add('open');
      return;
    }
    const baseUrl = document.getElementById('cfgOllamaUrl').value;
    const model = document.getElementById('cfgOllamaModel').value;
    const czk = Number(document.getElementById('cfgRateCzk').value) || 24.425;
    const pln = Number(document.getElementById('cfgRatePln').value) || 4.41;
    const gbp = Number(document.getElementById('cfgRateGbp')?.value) || 0.835;
    const chf = Number(document.getElementById('cfgRateChf')?.value) || 0.926;

    appState.currencyRates = { ...appState.currencyRates, EUR: 1.0, CZK: czk, PLN: pln, GBP: gbp, CHF: chf };
    try {
      const res = await fetch('/api/ai/config', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ollama: { baseUrl, model }, currencyRates: appState.currencyRates })
      });
      const info = await res.json();
      if (!res.ok) throw new Error(info.error || 'Chyba');
      updateOllamaBadge(info);
      refreshAllViews();
      showToast('✅ Konfigurácia Ollama AI a kurzov uložená');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  document.getElementById('btnClearSwCache')?.addEventListener('click', async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if (window.caches) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      showToast('🧹 PWA Offline Cache vyčistená – obnovujem stránku...');
      setTimeout(() => window.location.reload(), 500);
    } catch (_) {
      window.location.reload();
    }
  });

  document.getElementById('btnAdminResetDefault')?.addEventListener('click', async () => {
    if (appState.currentUser?.role !== 'admin') {
      showToast('🔒 Reset vyžaduje Admin prihlásenie');
      authModal?.classList.add('open');
      return;
    }
    try {
      const res = await fetch('/api/prices/reset', { method: 'POST', headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      await syncWithServer(true);
      showToast(`Databáza bola obnovená na predvolených ${data.totalPrices || 345} riadkov (Tabulka.xlsx + Electroverse + Lidl)`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  window.addEventListener('online', () => syncWithServer(false));
  window.addEventListener('offline', () => updateSyncStatusBadge(false, `Offline režim (${appState.stations.length} staníc)`));

  await syncAbrpSessionToCurrentUser();
  renderAuthHeaderAndAdminState();

  const cached = await loadSnapshotFromOfflineCache();
  if (cached && Array.isArray(cached.prices) && cached.prices.length > 0) {
    appState.prices = cached.prices;
    appState.stations = cached.stations || [];
    appState.currencyRates = cached.currencyRates || appState.currencyRates;
    appState.cnbRates = cached.cnbRates || appState.cnbRates;
    appState.registrySync = cached.registrySync || appState.registrySync;
    appState.tariffsByOperator = cached.tariffsByOperator || {};
    appState.pdfFiles = cached.pdfFiles || [];
    appState.harFiles = cached.harFiles || [];
    appState.version = cached.version || 4;
    appState.lastSyncAt = cached.savedAt || cached.updatedAt;
    refreshAllViews();
  }

  await syncWithServer(true);

  // Initial check for provider pricing errors (Warning Banner)
  fetch('/api/provider-accounts')
    .then(r => r.json())
    .then(d => {
      if (d && Array.isArray(d.providerErrors)) {
        globalProviderErrors = d.providerErrors;
        renderGlobalProviderWarningBanner(globalProviderErrors);
      }
    })
    .catch(() => {});

  // Initialize Pattern 2: ABRP In-Car Base with Card Pricing Companion HUD
  initTeslaAbrpMode();
  await syncAbrpSessionToCurrentUser();
});

// ============================================================================
// Pattern 2: ABRP Base Map & Route Planner with Card Pricing Companion HUD
// ============================================================================
function initTeslaAbrpMode() {
  const container = document.getElementById('abrpTeslaOverlayContainer');
  const iframe = document.getElementById('abrpTeslaIframe');
  const hud = document.getElementById('teslaCompanionHud');
  const miniPill = document.getElementById('teslaMiniPill');
  const miniPillText = document.getElementById('teslaMiniPillText');
  const btnToggle = document.getElementById('btnTeslaMode');
  const btnClose = document.getElementById('btnTeslaHudClose');
  const btnLayout = document.getElementById('btnTeslaHudLayout');
  const btnMinimize = document.getElementById('btnTeslaHudMinimize');
  const btnNavCar = document.getElementById('btnTeslaNavigateCar');
  const btnOpenInAbrp = document.getElementById('btnTeslaOpenInAbrp');
  const btnNext = document.getElementById('btnTeslaNextStation');
  const btnWallet = document.getElementById('btnTeslaOpenWallet');
  const btnCopyFullscreen = document.getElementById('btnTeslaCopyFullscreenLink');
  const stationNameEl = document.getElementById('teslaHudStationName');
  const stationMetaEl = document.getElementById('teslaHudStationMeta');
  const liveBadgeEl = document.getElementById('teslaHudLiveStatusBadge');
  const winnerNameEl = document.getElementById('teslaHudWinnerName');
  const winnerPriceEl = document.getElementById('teslaHudWinnerPrice');
  const winnerMetaEl = document.getElementById('teslaHudWinnerMeta');
  const cardsTbody = document.getElementById('teslaHudCardsTbody');
  const currencySelect = document.getElementById('teslaHudCurrency');
  const hudUserNameEl = document.getElementById('teslaHudUserName');
  const btnBookmarkletHelp = document.getElementById('btnTeslaBookmarkletHelp') || document.getElementById('btnTeslaAbrpAuth');
  const hudAddressInput = document.getElementById('teslaHudAddressInput');
  const btnHudAddressSearch = document.getElementById('btnTeslaHudAddressSearch');
  const hudAddressDropdown = document.getElementById('teslaHudAddressDropdown');

  let currentStationIndex = 0;
  let activeHudStation = null;
  let hudSimKwh = 40;
  let hudSimTech = 'DC';
  let hudSimMinutes = 40;
  let isSplitMode = false;
  let abrpAuthInfo = null;
  let hudSearchDebounceTimer = null;

  function buildAbrpUrl(station = null) {
    const vehicleParam = 'vehicle=tesla:m3:26:60lfp:ccs';
    if (station && Number.isFinite(Number(station.lat)) && Number.isFinite(Number(station.lng))) {
      const lat = Number(station.lat).toFixed(5);
      const lng = Number(station.lng).toFixed(5);
      return `/abrp-mapped?${vehicleParam}&center=${lat},${lng}&plan=coords:${lat},${lng}`;
    }
    return `/abrp-mapped?${vehicleParam}&center=50.0755,14.4378&plan=coords:50.0755,14.4378`;
  }

  function buildUnifiedTeslaScreenUrl(station = null) {
    const basePath = window.location.pathname.startsWith('/ChargePrices')
      ? '/ChargePrices'
      : (window.location.pathname.startsWith('/ChargingPrices')
          ? '/ChargingPrices'
          : (window.location.pathname.startsWith('/abrp') ? '/abrp' : '/tesla'));
    if (station && Number.isFinite(Number(station.lat)) && Number.isFinite(Number(station.lng))) {
      const lat = Number(station.lat).toFixed(5);
      const lng = Number(station.lng).toFixed(5);
      return `${basePath}?lat=${lat}&lng=${lng}&station=${encodeURIComponent(station.id || '')}&center=${lat},${lng}&plan=coords:${lat},${lng}`;
    }
    if (appState.referencePoint && Number.isFinite(Number(appState.referencePoint.lat))) {
      const lat = Number(appState.referencePoint.lat).toFixed(5);
      const lng = Number(appState.referencePoint.lng).toFixed(5);
      return `${basePath}?lat=${lat}&lng=${lng}&center=${lat},${lng}`;
    }
    return basePath;
  }

  async function syncAbrpAuth() {
    try {
      const res = await fetch('/api/abrp/auth');
      if (!res.ok) return;
      abrpAuthInfo = await res.json();
      if (abrpAuthInfo && abrpAuthInfo.user && hudUserNameEl) {
        const carName = abrpAuthInfo.vehicle?.name || 'Tesla Model 3 LFP';
        hudUserNameEl.textContent = `${abrpAuthInfo.user.name} • ${carName}`;
      }
    } catch (_) {}
  }
  syncAbrpAuth();

  async function searchHudAddress(query) {
    if (!query || query.trim().length < 2) {
      if (hudAddressDropdown) {
        hudAddressDropdown.innerHTML = '';
        hudAddressDropdown.classList.add('hidden');
      }
      return;
    }
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
      if (!res.ok) return;
      const results = await res.json();
      if (!Array.isArray(results) || results.length === 0) {
        if (hudAddressDropdown) {
          hudAddressDropdown.innerHTML = '<div class="hud-address-item" style="opacity:0.7;">Žiadne výsledky pre zadanú adresu</div>';
          hudAddressDropdown.classList.remove('hidden');
        }
        return;
      }

      if (hudAddressDropdown) {
        hudAddressDropdown.innerHTML = results.slice(0, 5).map((r) => `
          <div class="hud-address-item" data-lat="${r.lat}" data-lng="${r.lon}" data-name="${escapeHtml(r.display_name)}">
            📍 ${escapeHtml(r.display_name)}
          </div>
        `).join('');
        hudAddressDropdown.classList.remove('hidden');

        hudAddressDropdown.querySelectorAll('.hud-address-item').forEach((item) => {
          item.addEventListener('click', () => {
            const lat = Number(item.getAttribute('data-lat'));
            const lng = Number(item.getAttribute('data-lng'));
            const name = item.getAttribute('data-name');
            if (hudAddressInput) hudAddressInput.value = name;
            hudAddressDropdown.classList.add('hidden');
            navigateHudToCoords(lat, lng, name);
          });
        });
      }
    } catch (_) {}
  }

  async function navigateHudToCoords(lat, lng, label) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    appState.referencePoint = { lat, lng, address: label };

    const sorted = getNearbyStationsSorted();
    if (sorted.length > 0) {
      activeHudStation = sorted[0];
      currentStationIndex = 0;
    } else {
      activeHudStation = {
        id: `LOC_${Date.now()}`,
        name: label || 'Zvolená adresa',
        operator: 'Zvolená lokalita',
        address: label,
        city: label.split(',')[0],
        lat,
        lng,
        totalPorts: 2,
        freePorts: 2,
        source: 'Geocode'
      };
    }

    if (iframe) {
      iframe.src = buildAbrpUrl(activeHudStation);
    }
    const extLink = document.getElementById('btnTeslaAbrpExternal');
    if (extLink) {
      extLink.href = buildAbrpUrl(activeHudStation);
    }
    await updateHudStationUI();
    showToast(`📍 Cieľ nastavený: ${label} • Najbližšia nabíjačka: ${activeHudStation?.name || ''}`);
  }

  function getNearbyStationsSorted() {
    if (!Array.isArray(appState.stations) || appState.stations.length === 0) return [];
    if (appState.referencePoint) {
      const refLat = appState.referencePoint.lat;
      const refLng = appState.referencePoint.lng;
      return [...appState.stations]
        .map((s) => ({
          ...s,
          distanceKm: calculateDistanceKmClient(refLat, refLng, s.lat, s.lng)
        }))
        .sort((a, b) => (a.distanceKm || 9999) - (b.distanceKm || 9999));
    }
    return appState.stations;
  }

  async function openAbrpOverlay(targetStation = null) {
    if (!container) return;
    container.classList.remove('hidden');
    miniPill?.classList.add('hidden');
    hud?.classList.remove('hidden');

    const sorted = getNearbyStationsSorted();
    if (targetStation) {
      activeHudStation = targetStation;
      const idx = sorted.findIndex((s) => String(s.id) === String(targetStation.id));
      currentStationIndex = idx >= 0 ? idx : 0;
    } else if (sorted.length > 0) {
      currentStationIndex = 0;
      activeHudStation = sorted[0];
    } else {
      activeHudStation = null;
    }

    if (iframe && (!iframe.src || iframe.src === 'about:blank' || targetStation)) {
      iframe.src = buildAbrpUrl(activeHudStation);
    }
    const extLink = document.getElementById('btnTeslaAbrpExternal');
    if (extLink) {
      extLink.href = buildAbrpUrl(activeHudStation);
    }

    await updateHudStationUI();
    showToast('🚗 ABRP Režim aktivovaný: ABRP tvorí mapový podklad, karty a ceny sú v HUD doplnku');
  }

  function closeAbrpOverlay() {
    if (!container) return;
    container.classList.add('hidden');
    miniPill?.classList.add('hidden');
    hud?.classList.remove('hidden');
  }

  function minimizeHud() {
    hud?.classList.add('hidden');
    miniPill?.classList.remove('hidden');
    if (activeHudStation && miniPillText) {
      const winnerTxt = winnerPriceEl?.textContent || '';
      miniPillText.textContent = `🚗 ${activeHudStation.name || 'Stanica'} ${winnerTxt ? '• ' + winnerTxt : ''}`;
    }
  }

  function restoreHud() {
    hud?.classList.remove('hidden');
    miniPill?.classList.add('hidden');
  }

  function toggleSplitMode() {
    isSplitMode = !isSplitMode;
    container?.classList.toggle('split-mode', isSplitMode);
    if (btnLayout) {
      btnLayout.textContent = isSplitMode ? '◫ Plávajúci' : '◫ Rozdelená';
    }
    showToast(isSplitMode ? 'Rozdelené zobrazenie: ABRP vľavo, cenník vpravo' : 'Plávajúci HUD panel nad mapou ABRP');
  }

  async function updateHudStationUI() {
    const st = activeHudStation;
    if (!st) {
      if (stationNameEl) stationNameEl.textContent = 'Žiadna stanica v databáze';
      if (stationMetaEl) stationMetaEl.textContent = 'Použite vyhľadávanie alebo synchronizáciu staníc';
      if (liveBadgeEl) liveBadgeEl.style.display = 'none';
      if (winnerNameEl) winnerNameEl.textContent = '--';
      if (winnerPriceEl) winnerPriceEl.textContent = '--';
      if (cardsTbody) {
        cardsTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1rem; opacity:0.7;">Žiadne dáta</td></tr>`;
      }
      return;
    }

    const free = Number(st.freePorts) ?? 2;
    const total = Number(st.totalPorts) || st.stalls || 2;
    const isAbrp = st.source === 'ABRP' || String(st.id || '').startsWith('ABRP_');
    const distText = typeof st.distanceKm === 'number' ? ` • 📍 ${st.distanceKm.toFixed(2)} km` : '';

    if (stationNameEl) stationNameEl.textContent = st.name || 'Nabíjacia stanica';
    if (stationMetaEl) {
      stationMetaEl.textContent = `Sieť: ${st.network || 'EÚ'} • Max ${st.maxPowerKw || 50} kW${distText} • ${st.address || st.city || ''}`;
    }
    if (liveBadgeEl) {
      liveBadgeEl.style.display = 'inline-flex';
      liveBadgeEl.className = `hud-live-badge ${free > 0 ? '' : 'busy'}`;
      liveBadgeEl.textContent = isAbrp ? `⚡ ABRP Live: ${free}/${total} voľných` : `Porty: ${free}/${total} voľných`;
    }

    if (btnNavCar) {
      btnNavCar.href = `https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}`;
    }

    if (cardsTbody) {
      cardsTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1rem; opacity:0.8;">⚡ Počítam sadzby ČEZ FutureGo, PRE POINT, Electroverse...</td></tr>`;
    }

    const targetCurr = currencySelect ? currencySelect.value : (appState.targetCurrency || 'CZK');

    try {
      const res = await fetch('/api/cards/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          station: st,
          sessionParams: {
            kwh: hudSimKwh,
            minutes: hudSimMinutes,
            tech: hudSimTech,
            targetCurrency: targetCurr
          }
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Výpočet zlyhal');

      const comparison = data.comparison || data.comparisons || [];
      const cheapest = data.cheapest && data.cheapest.isSupported !== false && isFinite(data.cheapest.totalPrice || data.cheapest.totalCostConverted)
        ? data.cheapest
        : (comparison.find((c) => c.isSupported !== false && isFinite(c.totalPrice || c.totalCostConverted)) || null);

      if (cheapest) {
        const totalVal = Number(cheapest.totalPrice ?? cheapest.totalCostConverted ?? cheapest.totalCzk ?? cheapest.calculation?.totalConverted ?? 0);
        const perKwhVal = Number(cheapest.rateKwhTarget ?? cheapest.priceKwhTarget ?? cheapest.rateKwh ?? cheapest.calculation?.effectivePerKwhConverted ?? (hudSimKwh > 0 ? totalVal / hudSimKwh : 0));

        if (winnerNameEl) {
          winnerNameEl.textContent = `${cheapest.cardName || cheapest.provider} (${cheapest.tariffName || 'Základný'})`;
        }
        if (winnerPriceEl) {
          winnerPriceEl.textContent = `${perKwhVal.toFixed(2)} ${targetCurr}/kWh`;
        }
        if (winnerMetaEl) {
          const savings = Number(data.maxSavings?.amountConverted ?? data.maxSavings ?? cheapest.savingsVsMax ?? 0);
          const savingsTxt = savings > 0
            ? ` • Úspora ${savings.toFixed(2)} ${targetCurr}`
            : '';
          winnerMetaEl.textContent = `Odhad relácie: ${totalVal.toFixed(2)} ${targetCurr} (${hudSimKwh} kWh ${hudSimTech})${savingsTxt}`;
        }
      } else {
        if (winnerNameEl) winnerNameEl.textContent = 'Žiadna karta';
        if (winnerPriceEl) winnerPriceEl.textContent = '--';
        if (winnerMetaEl) winnerMetaEl.textContent = 'Zapnite karty v peňaženke';
      }

      if (cardsTbody) {
        if (comparison.length === 0) {
          cardsTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1rem; opacity:0.7;">Žiadne aktívne karty v peňaženke.</td></tr>`;
        } else {
          cardsTbody.innerHTML = comparison.map((item, idx) => {
            if (item.isSupported === false) {
              return `
                <tr style="opacity:0.55; background:rgba(239,68,68,0.04);">
                  <td>
                    <span style="display:flex; align-items:center; gap:0.25rem;">
                      <span>🚫</span>
                      <span style="text-decoration:line-through;">${escapeHtml(item.cardName || item.provider)}</span>
                    </span>
                    <small style="opacity:0.85; display:block; font-size:0.65rem; color:#f87171;">${escapeHtml(item.unsupportedReason || 'Neakceptovaná karta')}</small>
                  </td>
                  <td colspan="3" style="text-align:center; font-size:0.72rem; color:#f87171; font-style:italic;">
                    Neakceptovaná
                  </td>
                </tr>
              `;
            }
            const isWinner = item.isCheapest;
            const tot = Number(item.totalPrice ?? item.totalCostConverted ?? item.totalCzk ?? item.calculation?.totalConverted ?? 0);
            const pk = Number(item.rateKwhTarget ?? item.priceKwhTarget ?? item.rateKwh ?? item.calculation?.effectivePerKwhConverted ?? (hudSimKwh > 0 ? tot / hudSimKwh : 0));
            const freeMin = Number(item.freeMin ?? item.freeMinutes ?? item.calculation?.freeMinutes ?? 0);
            const freeMinTxt = freeMin > 0 ? `${freeMin} min` : '0 min';
            return `
              <tr style="${isWinner ? 'background:rgba(34,197,94,0.18); font-weight:700;' : ''}">
                <td>
                  <span style="display:flex; align-items:center; gap:0.25rem;">
                    ${isWinner ? '🥇' : '💳'}
                    <span>${escapeHtml(item.cardName || item.provider)}</span>
                  </span>
                  <small style="opacity:0.7; display:block; font-size:0.68rem;">${escapeHtml(item.tariffName || '')}</small>
                </td>
                <td>${pk.toFixed(2)}<br><small style="opacity:0.7;">/kWh</small></td>
                <td>${freeMinTxt}</td>
                <td style="color:${isWinner ? '#4ade80' : 'inherit'}; font-weight:700;">
                  ${tot.toFixed(2)} ${targetCurr}
                </td>
              </tr>
            `;
          }).join('');
        }
      }
    } catch (err) {
      if (cardsTbody) {
        cardsTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#f87171; padding:0.8rem;">Chyba porovnania: ${escapeHtml(err.message)}</td></tr>`;
      }
    }
  }

  // Event Listeners — Direct Zero-Iframe Server-Mapped Navigation in the Same Window
  btnToggle?.addEventListener('click', () => {
    window.location.href = buildUnifiedTeslaScreenUrl();
  });

  btnClose?.addEventListener('click', closeAbrpOverlay);
  btnLayout?.addEventListener('click', toggleSplitMode);
  btnMinimize?.addEventListener('click', minimizeHud);
  miniPill?.addEventListener('click', restoreHud);

  btnNext?.addEventListener('click', async () => {
    const sorted = getNearbyStationsSorted();
    if (sorted.length === 0) {
      showToast('Žiadne stanice na prepnutie');
      return;
    }
    currentStationIndex = (currentStationIndex + 1) % sorted.length;
    activeHudStation = sorted[currentStationIndex];
    if (iframe && activeHudStation) {
      iframe.src = buildAbrpUrl(activeHudStation);
    }
    await updateHudStationUI();
  });

  btnOpenInAbrp?.addEventListener('click', () => {
    if (iframe && activeHudStation) {
      iframe.src = buildAbrpUrl(activeHudStation);
      showToast(`🗺️ Stanica ${activeHudStation.name || ''} nastavená ako cieľ v ABRP`);
    }
  });

  btnWallet?.addEventListener('click', () => {
    if (typeof openCardCompareModal === 'function') {
      openCardCompareModal(activeHudStation);
    }
  });

  document.querySelectorAll('#teslaHudKwhGroup .hud-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#teslaHudKwhGroup .hud-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      hudSimKwh = Number(btn.getAttribute('data-kwh')) || 40;
      hudSimMinutes = hudSimTech === 'AC' ? Math.round(hudSimKwh * 6) : Math.round(hudSimKwh * 1.2);
      updateHudStationUI();
    });
  });

  document.querySelectorAll('#teslaHudTechGroup .hud-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#teslaHudTechGroup .hud-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      hudSimTech = btn.getAttribute('data-tech') || 'DC';
      hudSimMinutes = hudSimTech === 'AC' ? Math.round(hudSimKwh * 6) : Math.round(hudSimKwh * 1.2);
      updateHudStationUI();
    });
  });

  currencySelect?.addEventListener('change', () => {
    updateHudStationUI();
  });

  btnCopyFullscreen?.addEventListener('click', () => {
    const currentUrl = window.location.origin + window.location.pathname + '#tesla';
    const teslaFullscreenUrl = `https://www.youtube.com/redirect?q=${encodeURIComponent(currentUrl)}`;
    navigator.clipboard?.writeText(teslaFullscreenUrl).then(() => {
      showToast('📋 Tesla Fullscreen link skopírovaný! Otvorte ho v aute pre zobrazenie bez hornej lišty.');
    }).catch(() => {
      prompt('Skopírujte tento odkaz pre spustenie na celú obrazovku v aute:', teslaFullscreenUrl);
    });
  });

  // Address search event listeners
  hudAddressInput?.addEventListener('input', (e) => {
    clearTimeout(hudSearchDebounceTimer);
    const q = e.target.value;
    hudSearchDebounceTimer = setTimeout(() => {
      searchHudAddress(q);
    }, 300);
  });

  hudAddressInput?.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = hudAddressInput.value?.trim();
      if (!q) return;
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        const results = await res.json();
        if (Array.isArray(results) && results.length > 0) {
          hudAddressDropdown?.classList.add('hidden');
          navigateHudToCoords(Number(results[0].lat), Number(results[0].lon), results[0].display_name);
        }
      } catch (_) {}
    }
  });

  btnHudAddressSearch?.addEventListener('click', async () => {
    const q = hudAddressInput?.value?.trim();
    if (!q) return;
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        hudAddressDropdown?.classList.add('hidden');
        navigateHudToCoords(Number(results[0].lat), Number(results[0].lon), results[0].display_name);
      }
    } catch (_) {}
  });

  // Quick destination chips
  document.querySelectorAll('.hud-quick-chips .hud-chip').forEach((chip) => {
    chip.addEventListener('click', async () => {
      const query = chip.getAttribute('data-dest');
      if (hudAddressInput) hudAddressInput.value = query;
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
        const results = await res.json();
        if (Array.isArray(results) && results.length > 0) {
          hudAddressDropdown?.classList.add('hidden');
          navigateHudToCoords(Number(results[0].lat), Number(results[0].lon), results[0].display_name);
        }
      } catch (_) {}
    });
  });

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (hudAddressDropdown && !hudAddressDropdown.contains(e.target) && e.target !== hudAddressInput) {
      hudAddressDropdown.classList.add('hidden');
    }
  });

  // Open & Close ABRP Bookmarklet Modal
  function openBookmarkletModal() {
    const modal = document.getElementById('abrpBookmarkletModal');
    if (!modal) return;
    const origin = window.location.origin || 'http://127.0.0.1:3000';
    const codeInput = document.getElementById('abrpBookmarkletCode');
    if (codeInput) {
      codeInput.value = `javascript:(function(){const s=document.createElement('script');s.src='${origin}/bookmarklet.js?t='+Date.now();document.head.appendChild(s);})();`;
    }
    modal.classList.add('open');
    modal.style.display = 'flex';
  }

  function closeBookmarkletModal() {
    const modal = document.getElementById('abrpBookmarkletModal');
    if (modal) {
      modal.classList.remove('open');
      modal.style.display = 'none';
    }
  }

  window.openBookmarkletModal = openBookmarkletModal;
  window.closeBookmarkletModal = closeBookmarkletModal;

  btnBookmarkletHelp?.addEventListener('click', (e) => {
    e.preventDefault();
    openBookmarkletModal();
  });
  document.getElementById('btnModalOpenBookmarkletHelp')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('authModalBackdrop')?.classList.remove('open');
    openBookmarkletModal();
  });
  document.getElementById('btnCloseAbrpBookmarkletModal')?.addEventListener('click', closeBookmarkletModal);
  document.getElementById('btnCloseAbrpBookmarkletModalFooter')?.addEventListener('click', closeBookmarkletModal);
  document.getElementById('abrpBookmarkletModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'abrpBookmarkletModal') closeBookmarkletModal();
  });

  document.getElementById('btnCopyBookmarkletCode')?.addEventListener('click', () => {
    const codeInput = document.getElementById('abrpBookmarkletCode');
    if (codeInput) {
      navigator.clipboard?.writeText(codeInput.value).then(() => {
        showToast('📋 Kód doplnku bol skopírovaný do schránky!');
      }).catch(() => {
        prompt('Skopírujte tento kód záložky:', codeInput.value);
      });
    }
  });

  document.getElementById('btnTeslaReloadAbrp')?.addEventListener('click', () => {
    if (iframe) {
      iframe.src = buildAbrpUrl(activeHudStation);
      showToast('🔄 Mapa ABRP bola obnovená');
    }
  });

  // Global helper to open a specific station directly in the Unified Zero-Iframe ABRP Screen
  window.openTeslaAbrpWithStation = (stationId) => {
    const st = appState.stations.find((s) => String(s.id) === String(stationId));
    window.location.href = buildUnifiedTeslaScreenUrl(st || null);
  };

  // Auto-redirect if URL contains #tesla
  if (window.location.hash === '#tesla') {
    window.location.href = buildUnifiedTeslaScreenUrl();
  }
}

