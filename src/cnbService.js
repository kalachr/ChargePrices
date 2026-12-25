'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Official Czech National Bank (ČNB) Exchange Rate Service
 * Swagger Docs: https://api.cnb.cz/cnbapi/swagger-ui.html
 * Endpoint:     https://api.cnb.cz/cnbapi/exrates/daily?lang=EN
 *
 * Each rate entry in ČNB daily list specifies:
 *   { validFor: "YYYY-MM-DD", order: 219, country: "EMU", currency: "euro", amount: 1, currencyCode: "EUR", rate: 24.425 }
 * Meaning: `amount` units of `currencyCode` = `rate` CZK  =>  1 unit = (rate / amount) CZK.
 */

const CNB_DAILY_URL = 'https://api.cnb.cz/cnbapi/exrates/daily';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // Refresh every 6 hours (ČNB updates daily ~14:30 CET)

// Fallback ČNB rates (used only before first fetch or if offline with no disk cache)
const FALLBACK_CZK_PER_UNIT = {
  CZK: 1.0,
  EUR: 24.425,
  PLN: 5.539,
  GBP: 29.238,
  CHF: 26.363,
  HUF: 0.06686,
  DKK: 3.267,
  SEK: 2.215,
  NOK: 2.118,
  RON: 4.908,
  BGN: 12.488,
  USD: 22.101
};

let cnbState = {
  source: 'ČNB Fallback (Offline)',
  apiEndpoint: `${CNB_DAILY_URL}?lang=EN`,
  validFor: null,
  order: null,
  fetchedAt: null,
  lastAttemptAt: 0,
  live: false,
  czkPerUnit: { ...FALLBACK_CZK_PER_UNIT },
  unitsPerEur: buildUnitsPerEur(FALLBACK_CZK_PER_UNIT),
  ratesList: []
};

function buildUnitsPerEur(czkPerUnit) {
  const eurToCzk = Number(czkPerUnit.EUR) || 24.425;
  const out = { EUR: 1.0 };
  for (const [code, czkVal] of Object.entries(czkPerUnit)) {
    if (code === 'EUR') {
      out.EUR = 1.0;
    } else if (Number.isFinite(czkVal) && czkVal > 0) {
      out[code] = Number((eurToCzk / czkVal).toFixed(6));
    }
  }
  return out;
}

function loadCachedCnbFromDisk(dataDir) {
  if (!dataDir) return false;
  const filePath = path.join(dataDir, 'cnb-rates.json');
  if (!fs.existsSync(filePath)) return false;
  try {
    const saved = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (saved && saved.czkPerUnit && Number(saved.czkPerUnit.EUR) > 0) {
      cnbState = {
        ...cnbState,
        ...saved,
        czkPerUnit: { ...FALLBACK_CZK_PER_UNIT, ...saved.czkPerUnit, CZK: 1.0 },
        unitsPerEur: buildUnitsPerEur({ ...FALLBACK_CZK_PER_UNIT, ...saved.czkPerUnit, CZK: 1.0 })
      };
      return true;
    }
  } catch (_) {}
  return false;
}

function saveCachedCnbToDisk(dataDir) {
  if (!dataDir) return;
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    const filePath = path.join(dataDir, 'cnb-rates.json');
    fs.writeFileSync(
      filePath,
      JSON.stringify(
        {
          source: cnbState.source,
          apiEndpoint: cnbState.apiEndpoint,
          validFor: cnbState.validFor,
          order: cnbState.order,
          fetchedAt: cnbState.fetchedAt,
          live: cnbState.live,
          czkPerUnit: cnbState.czkPerUnit,
          unitsPerEur: cnbState.unitsPerEur,
          ratesList: cnbState.ratesList
        },
        null,
        2
      ),
      'utf8'
    );
  } catch (_) {}
}

/**
 * Fetches official daily exchange rates from Czech National Bank (api.cnb.cz)
 */
async function refreshCnbRates({ date = '', lang = 'EN', force = false, dataDir = '' } = {}) {
  const now = Date.now();
  if (!force && !date && cnbState.live && now - cnbState.lastAttemptAt < CACHE_TTL_MS) {
    return cnbState;
  }

  cnbState.lastAttemptAt = now;
  const qs = new URLSearchParams({ lang: lang || 'EN' });
  if (date) qs.set('date', date);
  const url = `${CNB_DAILY_URL}?${qs.toString()}`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EVChargingPriceOptimizer/2.0 (CNB Official FX Client)'
      },
      signal: AbortSignal.timeout(8000)
    });

    if (!res.ok) {
      throw new Error(`ČNB API HTTP ${res.status}`);
    }

    const payload = await res.json();
    const rawRates = Array.isArray(payload?.rates) ? payload.rates : [];
    if (rawRates.length === 0) {
      throw new Error('ČNB API returned empty rates list');
    }

    const nextCzkPerUnit = { ...FALLBACK_CZK_PER_UNIT, CZK: 1.0 };
    const normalizedList = [
      {
        currencyCode: 'CZK',
        country: 'Czechia',
        currency: 'koruna',
        amount: 1,
        rate: 1.0,
        czkPerUnit: 1.0
      }
    ];

    let validFor = null;
    let order = null;

    for (const r of rawRates) {
      const code = String(r.currencyCode || '').trim().toUpperCase();
      const amount = Number(r.amount) || 1;
      const rate = Number(r.rate);
      if (!code || !Number.isFinite(rate) || rate <= 0 || amount <= 0) continue;

      if (!validFor && r.validFor) validFor = r.validFor;
      if (!order && r.order) order = r.order;

      const perOneUnit = rate / amount;
      nextCzkPerUnit[code] = Number(perOneUnit.toFixed(6));
      normalizedList.push({
        currencyCode: code,
        country: r.country || '',
        currency: r.currency || '',
        amount,
        rate,
        czkPerUnit: Number(perOneUnit.toFixed(6))
      });
    }

    cnbState = {
      source: 'Česká národní banka (api.cnb.cz)',
      apiEndpoint: url,
      validFor,
      order,
      fetchedAt: new Date().toISOString(),
      lastAttemptAt: now,
      live: true,
      czkPerUnit: nextCzkPerUnit,
      unitsPerEur: buildUnitsPerEur(nextCzkPerUnit),
      ratesList: normalizedList
    };

    if (dataDir) saveCachedCnbToDisk(dataDir);
    return cnbState;
  } catch (err) {
    if (!cnbState.validFor && dataDir) {
      loadCachedCnbFromDisk(dataDir);
    }
    cnbState.lastError = err.message;
    return cnbState;
  }
}

/**
 * Exact currency conversion via official ČNB CZK rates
 */
function convertCurrencyViaCnb(amount, fromCurrency = 'EUR', toCurrency = 'EUR', customUnitsPerEur = null) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return 0;
  const from = String(fromCurrency || 'EUR').trim().toUpperCase();
  const to = String(toCurrency || 'EUR').trim().toUpperCase();
  if (from === to) return amount;

  const czkMap = cnbState.czkPerUnit || FALLBACK_CZK_PER_UNIT;
  if (czkMap[from] && czkMap[to]) {
    const inCzk = amount * czkMap[from];
    return inCzk / czkMap[to];
  }

  // Fallback to unitsPerEur map if custom currency
  const eurMap = customUnitsPerEur || cnbState.unitsPerEur;
  const fromRate = eurMap[from] || 1.0;
  const toRate = eurMap[to] || 1.0;
  return (amount / fromRate) * toRate;
}

function getCnbRatesSnapshot() {
  return {
    source: cnbState.source,
    apiEndpoint: cnbState.apiEndpoint,
    swaggerUrl: 'https://api.cnb.cz/cnbapi/swagger-ui.html',
    validFor: cnbState.validFor,
    order: cnbState.order,
    fetchedAt: cnbState.fetchedAt,
    live: cnbState.live,
    czkPerUnit: cnbState.czkPerUnit,
    unitsPerEur: cnbState.unitsPerEur,
    ratesList: cnbState.ratesList
  };
}

module.exports = {
  refreshCnbRates,
  loadCachedCnbFromDisk,
  convertCurrencyViaCnb,
  getCnbRatesSnapshot,
  FALLBACK_CZK_PER_UNIT
};
