'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROVIDER_ACCOUNTS_FILE = path.resolve(__dirname, '../data/provider_accounts.json');

const {
  getProvider,
  getAllProviders,
  getProviderDefinitions,
  teslaProvider
} = require('./providers');
const { readEncryptedFile, writeEncryptedFile } = require('./cryptoService');

/**
 * Definitions of all supported charging suppliers, their authentication methods,
 * and API configurations extracted from reverse engineering of official APKs.
 */
const PROVIDER_DEFINITIONS = getProviderDefinitions();

let accountsCache = null;
let lastAccountsFileMtime = 0;

function loadAccounts(force = false) {
  let fileMtime = 0;
  if (fs.existsSync(PROVIDER_ACCOUNTS_FILE)) {
    try {
      fileMtime = fs.statSync(PROVIDER_ACCOUNTS_FILE).mtimeMs;
    } catch (_) {}
  }

  if (!force && accountsCache && fileMtime === lastAccountsFileMtime) {
    return accountsCache;
  }

  if (fs.existsSync(PROVIDER_ACCOUNTS_FILE)) {
    try {
      const parsed = readEncryptedFile(PROVIDER_ACCOUNTS_FILE);
      if (parsed && typeof parsed === 'object') {
        accountsCache = parsed;
        lastAccountsFileMtime = fileMtime;
        return accountsCache;
      }
    } catch (_) {}
  }

  // Initialize empty state for all providers
  accountsCache = {};
  for (const p of PROVIDER_DEFINITIONS) {
    accountsCache[p.id] = {
      providerId: p.id,
      connected: false,
      username: '',
      token: '',
      refreshToken: '',
      tariffId: p.defaultTariff,
      tariffName: p.availableTariffs[0]?.name || '',
      lastSync: null,
      statusMessage: 'Nepripojené. Zadajte prihlasovacie údaje alebo token.',
      personalPricingActive: false,
      discountPercent: 0,
      syncFailed: false,
      lastError: null,
      lastErrorAt: null
    };
  }
  saveAccounts();
  return accountsCache;
}

function saveAccounts() {
  if (!accountsCache) return;
  try {
    const dir = path.dirname(PROVIDER_ACCOUNTS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    writeEncryptedFile(PROVIDER_ACCOUNTS_FILE, accountsCache);
    try {
      lastAccountsFileMtime = fs.statSync(PROVIDER_ACCOUNTS_FILE).mtimeMs;
    } catch (_) {}
  } catch (_) {}
}

function reloadAccounts() {
  accountsCache = null;
  return loadAccounts(true);
}

/**
 * Mask token string for safe frontend display
 */
function maskSecret(str) {
  if (!str || typeof str !== 'string') return '';
  if (str.length <= 8) return '********';
  return str.slice(0, 4) + '...' + str.slice(-4);
}

/**
 * Get sanitized status of all provider accounts for frontend
 */
function getSanitizedAccounts() {
  const accounts = loadAccounts();
  return PROVIDER_DEFINITIONS.map(def => {
    const acc = accounts[def.id] || {
      providerId: def.id,
      connected: false,
      username: '',
      tariffId: def.defaultTariff,
      tariffName: def.availableTariffs[0]?.name || '',
      lastSync: null,
      statusMessage: 'Nepripojené.'
    };

    return {
      id: def.id,
      name: def.name,
      provider: def.provider,
      icon: def.icon,
      color: def.color,
      description: def.description,
      authMethods: def.authMethods,
      availableTariffs: def.availableTariffs,
      connected: Boolean(acc.connected),
      username: acc.username || '',
      hasToken: Boolean(acc.token),
      maskedToken: maskSecret(acc.token),
      hasRefreshToken: Boolean(acc.refreshToken),
      maskedRefreshToken: maskSecret(acc.refreshToken),
      tariffId: acc.tariffId || def.defaultTariff,
      tariffName: acc.tariffName || (def.availableTariffs.find(t => t.id === acc.tariffId)?.name || ''),
      lastSync: acc.lastSync || null,
      statusMessage: acc.statusMessage || '',
      personalPricingActive: Boolean(acc.connected && acc.personalPricingActive),
      discountPercent: acc.discountPercent || 0,
      syncFailed: Boolean(acc.syncFailed),
      lastError: acc.lastError || null,
      lastErrorAt: acc.lastErrorAt || null
    };
  });
}

const transientProviderErrors = new Map();

/**
 * Records a price fetch / sync failure for a provider.
 */
function recordProviderError(providerId, errorMsg, source = 'api') {
  const def = PROVIDER_DEFINITIONS.find(d => d.id === providerId);
  const providerName = def ? def.name : (providerId === 'abrp' ? 'ABRP / Iternio Live API' : providerId);
  const cleanError = String(errorMsg || 'Chyba spojenia s poskytovateľom cien').replace(/^Error:\s*/, '');
  const errorObj = {
    providerId,
    providerName,
    error: cleanError,
    source,
    failedAt: new Date().toISOString(),
    timestamp: Date.now()
  };
  transientProviderErrors.set(providerId, errorObj);

  try {
    const accounts = loadAccounts();
    if (accounts && accounts[providerId]) {
      accounts[providerId].syncFailed = true;
      accounts[providerId].lastError = cleanError;
      accounts[providerId].lastErrorAt = errorObj.failedAt;
      accounts[providerId].statusMessage = `Chyba sťahovania cien: ${cleanError}`;
      saveAccounts();
    }
  } catch (_) {}

  return errorObj;
}

/**
 * Clears recorded error for a provider upon successful fetch / auth.
 */
function clearProviderError(providerId) {
  transientProviderErrors.delete(providerId);
  try {
    const accounts = loadAccounts();
    if (accounts && accounts[providerId]) {
      accounts[providerId].syncFailed = false;
      accounts[providerId].lastError = null;
      accounts[providerId].lastErrorAt = null;
      saveAccounts();
    }
  } catch (_) {}
}

/**
 * Returns all active provider errors and pricing sync failures.
 */
function getActiveProviderErrors() {
  const accounts = loadAccounts();
  const result = [];
  const handledIds = new Set();
  const now = Date.now();
  const MAX_TRANSIENT_MS = 60 * 60 * 1000; // 1 hour

  // 1. In-memory transient errors (up to 1 hour fresh)
  for (const [id, errObj] of transientProviderErrors.entries()) {
    if ((now - errObj.timestamp) < MAX_TRANSIENT_MS) {
      result.push(errObj);
      handledIds.add(id);
    } else {
      transientProviderErrors.delete(id);
    }
  }

  // 2. Persistent account errors from saved provider accounts
  for (const def of PROVIDER_DEFINITIONS) {
    if (handledIds.has(def.id)) continue;
    const acc = accounts[def.id];
    if (acc && (acc.syncFailed || acc.lastError)) {
      result.push({
        providerId: def.id,
        providerName: def.name,
        error: acc.lastError || acc.statusMessage || 'Chyba sťahovania cien',
        source: 'account',
        failedAt: acc.lastErrorAt || acc.lastSync || new Date().toISOString(),
        timestamp: acc.lastErrorAt ? new Date(acc.lastErrorAt).getTime() : Date.now()
      });
      handledIds.add(def.id);
    }
  }

  return result;
}

/**
 * Live login / token validation against provider API via individual modular provider adapters
 */
async function authenticateProvider(providerId, { username, password, token, refreshToken, tariffId, discountPercent, clientId, clientSecret } = {}) {
  const provider = getProvider(providerId);
  if (!provider) {
    return { ok: false, error: `Neznámy poskytovateľ: ${providerId}` };
  }

  const def = provider.getDefinition();
  const accounts = loadAccounts();
  const acc = accounts[providerId] || { providerId };

  let activeToken = token ? String(token).trim() : (acc.token || '');
  let activeRefreshToken = refreshToken ? String(refreshToken).trim() : (acc.refreshToken || '');
  let activeUser = username ? String(username).trim() : (acc.username || '');
  let verifiedTariff = tariffId || acc.tariffId || def.defaultTariff;
  let discount = Number(discountPercent != null ? discountPercent : (acc.discountPercent || 0));

  try {
    const authResult = await provider.authenticate({
      username: activeUser,
      password,
      token: activeToken,
      refreshToken: activeRefreshToken,
      tariffId: verifiedTariff,
      discountPercent: discount,
      clientId,
      clientSecret
    });

    if (!authResult || !authResult.ok) {
      throw new Error(authResult?.error || 'Chyba overenia účtu');
    }

    if (authResult.activeToken !== undefined) activeToken = authResult.activeToken;
    if (authResult.activeRefreshToken !== undefined) activeRefreshToken = authResult.activeRefreshToken;
    if (authResult.activeUser) activeUser = authResult.activeUser;
    if (authResult.verifiedTariff) verifiedTariff = authResult.verifiedTariff;
    if (authResult.discountPercent !== undefined) discount = authResult.discountPercent;
    const statusMessage = authResult.statusMessage || '';

    const tObj = def.availableTariffs.find(t => t.id === verifiedTariff) || def.availableTariffs[0];

    acc.connected = true;
    acc.username = activeUser || (username || 'prihlásený používateľ');
    if (activeToken) acc.token = activeToken;
    if (activeRefreshToken) acc.refreshToken = activeRefreshToken;
    acc.tariffId = verifiedTariff;
    acc.tariffName = tObj?.name || verifiedTariff;
    acc.lastSync = new Date().toISOString();
    acc.statusMessage = statusMessage;
    acc.personalPricingActive = true;
    acc.discountPercent = discount;

    acc.syncFailed = false;
    acc.lastError = null;
    acc.lastErrorAt = null;

    accounts[providerId] = acc;
    saveAccounts();
    clearProviderError(providerId);

    // Synchronize into cardPriceService
    syncAccountWithCards(providerId, acc, def);

    return {
      ok: true,
      account: {
        id: def.id,
        name: def.name,
        connected: true,
        username: acc.username,
        tariffId: acc.tariffId,
        tariffName: acc.tariffName,
        statusMessage: acc.statusMessage,
        discountPercent: acc.discountPercent
      }
    };
  } catch (err) {
    const errorMsg = err.message || 'Chyba overenia účtu';
    recordProviderError(providerId, errorMsg, 'auth');
    return { ok: false, error: errorMsg };
  }
}

/**
 * Disconnect/logout a provider account
 */
function logoutProvider(providerId) {
  const accounts = loadAccounts();
  const def = PROVIDER_DEFINITIONS.find(d => d.id === providerId);
  if (!def) return { ok: false, error: `Neznámy poskytovateľ: ${providerId}` };

  accounts[providerId] = {
    providerId,
    connected: false,
    username: '',
    token: '',
    refreshToken: '',
    tariffId: def.defaultTariff,
    tariffName: def.availableTariffs[0]?.name || '',
    lastSync: null,
    statusMessage: 'Odhlásené.',
    personalPricingActive: false,
    discountPercent: 0,
    syncFailed: false,
    lastError: null,
    lastErrorAt: null
  };
  saveAccounts();
  clearProviderError(providerId);

  // Update card in cardPriceService
  try {
    const { listCards } = require('./cardPriceService');
    const cards = listCards();
    const card = cards.find(c => c.id === providerId);
    if (card) {
      card.hasUserLogin = false;
      card.userEmail = '';
      card.discountPercent = 0;
      // If it was only implemented via user login (like zse), disable if user logs out
      if (providerId === 'zse_drive' || providerId === 'oeamtc_epower') {
        card.onlineImplemented = false;
        card.unimplemented = true;
        card.isActive = false;
        card.enabled = false;
      } else {
        card.onlineImplemented = true;
        card.unimplemented = false;
        card.isActive = true;
        card.enabled = true;
      }
      const fsCards = require('fs');
      const cardsPath = path.resolve(__dirname, '../data/user_cards.json');
      fsCards.writeFileSync(cardsPath, JSON.stringify(cards, null, 2), 'utf8');
    }
  } catch (_) {}

  return { ok: true, message: `Účet ${def.name} bol úspešne odhlásený.` };
}

/**
 * Synchronizes an authenticated provider account into user_cards.json
 */
function syncAccountWithCards(providerId, acc, def) {
  try {
    const { listCards, BUILT_IN_CARDS } = require('./cardPriceService');
    const cards = listCards();
    let card = cards.find(c => c.id === providerId);

    if (!card) {
      // If card doesn't exist yet (e.g. lidl_plus or oeamtc_epower), create from definition
      card = {
        id: def.id,
        name: def.name,
        provider: def.provider,
        icon: def.icon,
        color: def.color,
        description: def.description,
        isDefaultActive: true,
        availableTariffs: def.availableTariffs,
        selectedTariff: acc.tariffId,
        rates: {},
        roamingRatesCz: {},
        roamingRatesEu: {}
      };
      cards.push(card);
    }

    card.onlineImplemented = true;
    card.unimplemented = false;
    card.isActive = true;
    card.enabled = true;
    card.isDefaultActive = true;
    card.hasUserLogin = true;
    card.userEmail = acc.username;
    card.selectedTariff = acc.tariffId;
    card.activeTariffId = acc.tariffId;
    card.discountPercent = acc.discountPercent || 0;
    card.statusNote = `Prihlásený účet: ${acc.username} (${acc.tariffName})`;

    const fsCards = require('fs');
    const cardsPath = path.resolve(__dirname, '../data/user_cards.json');
    fsCards.writeFileSync(cardsPath, JSON.stringify(cards, null, 2), 'utf8');
  } catch (_) {}
}

/**
 * Returns any personalized price override or discount for a station
 */
function getPersonalDiscount(providerId) {
  const accounts = loadAccounts();
  const acc = accounts[providerId];
  if (acc && acc.connected && acc.personalPricingActive) {
    return {
      connected: true,
      username: acc.username,
      tariffId: acc.tariffId,
      tariffName: acc.tariffName,
      discountPercent: acc.discountPercent || 0
    };
  }
  return { connected: false, discountPercent: 0 };
}

/**
 * Generates Tesla OAuth PKCE parameters and authorization URL
 */
function generateTeslaOAuthParams(options = {}) {
  return teslaProvider.generateOAuthParams(options);
}

/**
 * Exchanges authorization code from Tesla OAuth for Access and Refresh tokens
 */
async function exchangeTeslaCode(code, codeVerifier, options = {}) {
  const tokens = await teslaProvider.exchangeCode(code, codeVerifier, options);
  const clientId = (options && options.clientId) ? options.clientId.trim() : 'ownerapi';

  return authenticateProvider('tesla_supercharger', {
    token: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    tariffId: 'tesla_member',
    clientId,
    clientSecret: options && options.clientSecret
  });
}

/**
 * Refreshes Tesla Access Token using a Refresh Token
 */
async function refreshTeslaToken(refreshToken, options = {}) {
  return teslaProvider.refreshToken(refreshToken, options);
}

/**
 * Queries live dynamic pricing for a Tesla site via BFF GraphQL
 */
async function fetchTeslaLivePricing(siteId, vehicleMakeType = 'TESLA') {
  const accounts = loadAccounts();
  const teslaAcc = accounts.tesla_supercharger;
  let token = teslaAcc?.token;
  let refreshToken = teslaAcc?.refreshToken;

  if (!token && !refreshToken) {
    const errMsg = 'Tesla token nie je k dispozícii. Prihláste sa cez Tesla účet.';
    recordProviderError('tesla_supercharger', errMsg, 'tesla_auth');
    return { ok: false, error: errMsg };
  }

  try {
    const data = await teslaProvider.fetchLivePricing(siteId, {
      token,
      refreshToken,
      vehicleMakeType,
      onTokenRefreshed: ({ accessToken, refreshToken: newRt }) => {
        teslaAcc.token = accessToken;
        if (newRt) teslaAcc.refreshToken = newRt;
        accounts.tesla_supercharger = teslaAcc;
        saveAccounts();
      }
    });

    clearProviderError('tesla_supercharger');
    return { ok: true, data };
  } catch (err) {
    const errMsg = err.message || 'Chyba sieťového spojenia s Tesla API';
    recordProviderError('tesla_supercharger', errMsg, 'tesla_bff');
    return { ok: false, error: errMsg };
  }
}

module.exports = {
  PROVIDER_DEFINITIONS,
  getProvider,
  getAllProviders,
  loadAccounts,
  reloadAccounts,
  getSanitizedAccounts,
  authenticateProvider,
  logoutProvider,
  getPersonalDiscount,
  generateTeslaOAuthParams,
  exchangeTeslaCode,
  refreshTeslaToken,
  fetchTeslaLivePricing,
  recordProviderError,
  clearProviderError,
  getActiveProviderErrors
};
