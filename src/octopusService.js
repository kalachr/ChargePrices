'use strict';

const fs = require('fs');
const path = require('path');
const { listTmpHarFiles, parseHarPricelistAndStations } = require('./harAgent');

const ELECTROVERSE_MAP_URL = 'https://electroverse.com/map';
const ELECTROVERSE_PRAGUE_TILE_URL = 'https://electroverse.com/api/proxy/rest/locations/tiles/elastic/10/553/347';
const ELECTROVERSE_GRAPHQL_URL = 'https://electroverse.com/api/proxy/graphql';

/**
 * Checks Octopus Electroverse live download status, local tmp/*.har captures,
 * and built-in + imported Octopus Electroverse tariffs in state.prices.
 *
 * Security & Compliance Note:
 * Octopus Electroverse protects unauthenticated API endpoints with HTTP 403 UNAUTHORIZED
 * and gates automated login (`consumerMfaLogIn`) behind Google reCAPTCHA + 6-digit email OTP
 * (`triggerOneTimePasscode` -> `verifyOneTimePasscode`). We NEVER bypass reCAPTCHA or anti-bot
 * gates; instead we report exact live status and let the user authenticate in their own browser
 * (exporting `.har` with content or pasting DevTools JSON / session token).
 */
async function checkOctopusStatus({ workspaceDir, prices = [], liveProbe = true, sessionCookie = '', bearerToken = '' } = {}) {
  const electroversePrices = (Array.isArray(prices) ? prices : []).filter((p) =>
    String(p.cardOwner || '').toLowerCase().includes('electroverse') ||
    String(p.cardOwner || '').toLowerCase().includes('octopus')
  );

  const byCountry = {};
  for (const row of electroversePrices) {
    const c = row.country || 'Europa';
    byCountry[c] = (byCountry[c] || 0) + 1;
  }

  // Inspect local tmp/*.har files (especially electroverse.com.har)
  const harFiles = workspaceDir ? listTmpHarFiles(workspaceDir) : [];
  let primaryHarReport = null;
  const electroHar = harFiles.find((f) => f.filename.toLowerCase().includes('electroverse') || f.filename.toLowerCase().includes('octopus')) || harFiles[0];
  if (electroHar && workspaceDir) {
    try {
      const fullPath = path.join(workspaceDir, 'tmp', electroHar.filename);
      if (fs.existsSync(fullPath) && electroHar.sizeBytes < 25 * 1024 * 1024) {
        const buf = fs.readFileSync(fullPath);
        const parsed = parseHarPricelistAndStations({ harBuffer: buf, filename: electroHar.filename });
        primaryHarReport = {
          filename: electroHar.filename,
          sizeBytes: electroHar.sizeBytes,
          modifiedAt: electroHar.modifiedAt,
          emptyHar: Boolean(parsed.emptyHar),
          requiresEmailAuthCode: Boolean(parsed.requiresEmailAuthCode),
          entryCount: parsed.entryCount || 0,
          rowCount: parsed.rowCount || 0,
          stationCount: parsed.stationCount || 0,
          diagnosticMessage: parsed.diagnosticMessage
        };
      }
    } catch (err) {
      primaryHarReport = {
        filename: electroHar.filename,
        sizeBytes: electroHar.sizeBytes,
        error: err.message
      };
    }
  }

  const probe = {
    checkedAt: new Date().toISOString(),
    webPageReachable: false,
    webPageStatus: null,
    publicApiAllowedWithoutAuth: false,
    apiStatus: null,
    apiErrorCode: null,
    authMechanism: 'Google reCAPTCHA + 6-digit Email OTP (triggerOneTimePasscode / verifyOneTimePasscode)',
    networkError: null
  };

  if (liveProbe) {
    try {
      const webRes = await fetch(ELECTROVERSE_MAP_URL, {
        method: 'GET',
        headers: { Accept: 'text/html' },
        signal: AbortSignal.timeout(6500)
      });
      probe.webPageStatus = webRes.status;
      probe.webPageReachable = webRes.status >= 200 && webRes.status < 400;
    } catch (err) {
      probe.networkError = err.message;
    }

    try {
      const reqHeaders = { Accept: 'application/json' };
      if (sessionCookie) reqHeaders.Cookie = String(sessionCookie).trim();
      if (bearerToken) {
        const cleanTok = String(bearerToken).trim();
        reqHeaders.Authorization = cleanTok.startsWith('Bearer ') || cleanTok.startsWith('JWT ') ? cleanTok : `Bearer ${cleanTok}`;
      }
      const apiRes = await fetch(ELECTROVERSE_PRAGUE_TILE_URL, {
        method: 'GET',
        headers: reqHeaders,
        signal: AbortSignal.timeout(6500)
      });
      probe.apiStatus = apiRes.status;
      const bodyTxt = await apiRes.text();
      if (apiRes.status === 200) {
        probe.publicApiAllowedWithoutAuth = !sessionCookie && !bearerToken;
      } else {
        try {
          const parsedErr = JSON.parse(bodyTxt);
          probe.apiErrorCode = parsedErr?.errors?.[0]?.errorCode || `HTTP_${apiRes.status}`;
        } catch (_) {
          probe.apiErrorCode = `HTTP_${apiRes.status}`;
        }
      }
    } catch (err) {
      if (!probe.networkError) probe.networkError = err.message;
    }
  }

  let summaryMessage = '';
  if (probe.apiStatus === 403 || probe.apiErrorCode === 'UNAUTHORIZED') {
    summaryMessage =
      `Web Octopus Electroverse (${ELECTROVERSE_MAP_URL}) je online (HTTP ${probe.webPageStatus || 200}), ale priame anonymné API sťahovanie vracia HTTP 403 UNAUTHORIZED – ` +
      `Octopus chráni prihlásenie cez Google reCAPTCHA a 6-miestny e-mailový OTP kód (verifyOneTimePasscode). ` +
      `V databáze už máte aktívnych ${electroversePrices.length} cenníkových položiek Octopus Electroverse (ČR, SR, AT, DE, PL, HR, EÚ). ` +
      (primaryHarReport?.emptyHar
        ? `Lokálny súbor tmp/${primaryHarReport.filename} má iba ${primaryHarReport.sizeBytes} B ("entries": [] – bol uložený pred načítaním staníc). Pre import živých cien sa prihláste vo vlastnom prehliadači cez e-mailový kód, kliknite na stanice na mape a uložte "Save all as HAR with content" alebo vložte JSON odpoveď nižšie.`
        : `Pre aktualizáciu živých cien z vášho účtu sa prihláste vo vlastnom prehliadači (zadajte e-mailový kód) a nahrajte .HAR so zachyteným obsahom alebo vložte JSON odpoveď.`);
  } else if (probe.apiStatus === 200) {
    summaryMessage = `Pripojenie na Octopus Electroverse API je aktívne (HTTP 200). Aktívnych ${electroversePrices.length} taríf v databáze.`;
  } else {
    summaryMessage =
      `Lokálna kontrola Octopus Electroverse: v databáze je aktívnych ${electroversePrices.length} taríf Octopus Electroverse. ` +
      (probe.networkError ? `(Online test nedostupný: ${probe.networkError})` : '');
  }

  return {
    ok: true,
    cardOwner: 'Octopus Electroverse',
    activeTariffsCount: electroversePrices.length,
    activeTariffsByCountry: byCountry,
    harFilesCount: harFiles.length,
    primaryHarReport,
    liveProbe: probe,
    summaryMessage
  };
}

/**
 * Parses a pasted DevTools GraphQL/JSON payload from Octopus Electroverse OR fetches a specific
 * `chargingLocation` using a user-supplied session cookie / Bearer token obtained by the user
 * after logging in via their own browser.
 */
async function syncOctopusDataFromUserPayload({
  rawJsonText = '',
  locationPk = '',
  sessionCookie = '',
  bearerToken = ''
} = {}) {
  let payloadText = String(rawJsonText || '').trim();

  if (!payloadText && locationPk && (sessionCookie || bearerToken)) {
    const reqHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };
    if (sessionCookie) reqHeaders.Cookie = String(sessionCookie).trim();
    if (bearerToken) {
      const cleanTok = String(bearerToken).trim();
      reqHeaders.Authorization = cleanTok.startsWith('Bearer ') || cleanTok.startsWith('JWT ') ? cleanTok : `Bearer ${cleanTok}`;
    }

    const isNumericPk = /^\d+$/.test(String(locationPk).trim());
    const query = isNumericPk
      ? `query GetChargingLocation($pk: String!) {
          chargingLocation(pk: $pk) {
            chargingLocationPk
            externalId
            name
            operatorName
            coordinates { latitude longitude }
            address { streetAndNumber city country }
            indicativePrice { minIndicativePrice maxIndicativePrice currency { symbol minorUnitConversion } }
            evses {
              uid
              status
              connectors {
                id
                standard
                maxElectricPower
                priceComponents { __typename unitAmount currencyDetails { symbol minorUnitConversion } }
              }
            }
          }
        }`
      : `query GetChargingLocationByExt($externalId: String!) {
          chargingLocationByExternalId(externalId: $externalId) {
            chargingLocationPk
            externalId
            name
            operatorName
            coordinates { latitude longitude }
            address { streetAndNumber city country }
            indicativePrice { minIndicativePrice maxIndicativePrice currency { symbol minorUnitConversion } }
          }
        }`;

    const variables = isNumericPk ? { pk: String(locationPk).trim() } : { externalId: String(locationPk).trim() };
    const res = await fetch(ELECTROVERSE_GRAPHQL_URL, {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(8000)
    });
    payloadText = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        requiresBrowserLogin: res.status === 401 || res.status === 403,
        error:
          res.status === 401 || res.status === 403
            ? 'Octopus Electroverse vrátil HTTP 403 UNAUTHORIZED (relácia vypršala alebo chýba prihlásenie cez e-mailový kód v prehliadači). Exportujte prosím súbor .HAR z prihláseného prehliadača.'
            : `Octopus API vrátilo HTTP ${res.status}`
      };
    }
  }

  if (!payloadText) {
    throw new Error('Zadajte JSON odpoveď z Octopus Electroverse DevTools alebo nahrajte súbor .har');
  }

  // Wrap raw JSON response in a synthetic 1-entry HAR envelope if it is not already a HAR log
  let parsedJson;
  try {
    parsedJson = JSON.parse(payloadText);
  } catch (err) {
    throw new Error(`Neplatný JSON formát: ${err.message}`);
  }

  const syntheticHar = parsedJson?.log?.entries
    ? payloadText
    : JSON.stringify({
        log: {
          version: '1.2',
          entries: [
            {
              request: { method: 'POST', url: ELECTROVERSE_GRAPHQL_URL },
              response: {
                status: 200,
                content: {
                  mimeType: 'application/json',
                  text: payloadText
                }
              }
            }
          ]
        }
      });

  const extracted = parseHarPricelistAndStations({
    harBuffer: Buffer.from(syntheticHar, 'utf8'),
    filename: 'octopus-live-payload.json',
    defaultCardOwner: 'Octopus Electroverse'
  });

  return {
    ok: true,
    ...extracted
  };
}

module.exports = {
  checkOctopusStatus,
  syncOctopusDataFromUserPayload
};
