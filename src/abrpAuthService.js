'use strict';

if (!process.env.NODE_TLS_REJECT_UNAUTHORIZED) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const fs = require('fs');
const path = require('path');

/**
 * ABRP (A Better Routeplanner) Authentication & User Profile Service
 * Manages user credentials, OAuth2 tokens, and vehicle profiles extracted from HAR.
 */

const TOKEN_CACHE_PATH = path.resolve(__dirname, '../tmp/abrp_token_extracted.json');
const PERSISTENT_SESSION_PATH = path.resolve(__dirname, '../data/abrp_session.json');

const OAUTH_ACCOUNTS_URL = 'https://accounts.abetterrouteplanner.com';
const CLIENT_ID = 'app';
const REDIRECT_URI = 'https://abetterrouteplanner.com/abrpAuthRedirect';
const AUTH_SCOPE = 'oidc profile email offline_access veh:read veh:write plans:read plans:write chargers:write';

const DEFAULT_USER = {
  name: 'Radoslav Kalach',
  email: 'radoslav.kalach+app@gmail.com',
  sub: '3329807',
  vehicle: {
    typecode: 'tesla:m3:26:60lfp:ccs',
    name: 'Tesla Model 3 LFP 60 kWh',
    heroImage: 'https://api.iternio.com/2/vehicle-model/by-typecode/tesla:m3:26:60lfp:ccs/image/HERO_LEFT?paint=pspc0295&licensePlate=EU&hidden=false'
  }
};

let inMemorySession = null;

function loadSession() {
  if (inMemorySession) return inMemorySession;

  // Try persistent session first, then fallback to extracted HAR tokens
  const paths = [PERSISTENT_SESSION_PATH, TOKEN_CACHE_PATH];
  for (const p of paths) {
    if (fs.existsSync(p)) {
      try {
        const raw = fs.readFileSync(p, 'utf8');
        const data = JSON.parse(raw);
        if (data.refresh_token || data.access_token) {
          inMemorySession = {
            ...DEFAULT_USER,
            ...data,
            lastLoadedFrom: p
          };
          return inMemorySession;
        }
      } catch (_) {}
    }
  }

  inMemorySession = {
    ...DEFAULT_USER,
    authenticated: false,
    access_token: null,
    refresh_token: null
  };
  return inMemorySession;
}

function saveSession(sessionData) {
  inMemorySession = {
    ...inMemorySession,
    ...sessionData
  };
  try {
    fs.writeFileSync(PERSISTENT_SESSION_PATH, JSON.stringify(inMemorySession, null, 2), 'utf8');
  } catch (_) {}
  return inMemorySession;
}

async function refreshAbrpToken() {
  const session = loadSession();
  const refreshToken = session.refresh_token;
  if (!refreshToken) {
    return { ok: false, error: 'No refresh token available' };
  }

  try {
    const params = new URLSearchParams();
    params.append('grant_type', 'refresh_token');
    params.append('refresh_token', refreshToken);
    params.append('client_id', CLIENT_ID);

    const res = await fetch(`${OAUTH_ACCOUNTS_URL}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: AbortSignal.timeout(10000)
    });

    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, status: res.status, error: errText };
    }

    const data = await res.json();
    if (data.access_token) {
      saveSession({
        access_token: data.access_token,
        id_token: data.id_token || session.id_token,
        refresh_token: data.refresh_token || refreshToken,
        expires_in: data.expires_in || 900,
        token_type: data.token_type || 'Bearer',
        lastRefreshedAt: new Date().toISOString()
      });
      return {
        ok: true,
        user: {
          name: session.name,
          email: session.email,
          sub: session.sub,
          vehicle: session.vehicle
        },
        expiresIn: data.expires_in,
        refreshedAt: new Date().toISOString()
      };
    }
    return { ok: false, error: 'Missing access_token in response' };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function getLoginUrl() {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: AUTH_SCOPE
  });
  return `${OAUTH_ACCOUNTS_URL}/authorize?${params.toString()}`;
}

function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
  } catch (_) {
    return null;
  }
}

function isAccessTokenFresh(token, minRemainingSeconds = 180) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  const nowSec = Math.floor(Date.now() / 1000);
  return payload.exp - nowSec > minRemainingSeconds;
}

async function ensureFreshAbrpSession() {
  let session = loadSession();
  if (!isAccessTokenFresh(session.access_token) && session.refresh_token) {
    const refreshed = await refreshAbrpToken();
    if (refreshed.ok) {
      session = loadSession();
    }
  }

  const jwt = decodeJwtPayload(session.access_token) || {};
  const nowSec = Math.floor(Date.now() / 1000);
  const issuedAt = typeof jwt.iat === 'number' ? jwt.iat : nowSec;
  const expiresIn =
    typeof jwt.exp === 'number' && jwt.exp > issuedAt
      ? jwt.exp - issuedAt
      : Number(session.expires_in) || 900;

  return {
    ok: Boolean(session.access_token || session.refresh_token),
    authenticated: Boolean(session.access_token || session.refresh_token),
    accessToken: session.access_token || null,
    refreshToken: session.refresh_token || null,
    idToken: session.id_token || null,
    scope: session.scope || AUTH_SCOPE,
    tokenType: 'bearer',
    issuedAt,
    expiresIn,
    user: {
      name: jwt.name || session.name || DEFAULT_USER.name,
      email: jwt.email || session.email || DEFAULT_USER.email,
      sub: jwt.sub || session.sub || DEFAULT_USER.sub,
      vehicle: session.vehicle || DEFAULT_USER.vehicle
    },
    vehicle: session.vehicle || DEFAULT_USER.vehicle
  };
}

function getAbrpAuthStatus() {
  const session = loadSession();
  const hasToken = Boolean(session.refresh_token || session.access_token);

  return {
    ok: true,
    authenticated: hasToken,
    user: {
      name: session.name || DEFAULT_USER.name,
      email: session.email || DEFAULT_USER.email,
      sub: session.sub || DEFAULT_USER.sub,
      vehicle: session.vehicle || DEFAULT_USER.vehicle
    },
    vehicle: session.vehicle || DEFAULT_USER.vehicle,
    hasRefreshToken: Boolean(session.refresh_token),
    hasAccessToken: Boolean(session.access_token),
    loginUrl: getLoginUrl(),
    directAbrpUrl: `https://abetterrouteplanner.com/?vehicle=${encodeURIComponent((session.vehicle && session.vehicle.typecode) || 'tesla:m3:26:60lfp:ccs')}`,
    source: 'tmp/abrp.har OAuth2 session'
  };
}

async function loginWithAbrpPassword(username, password) {
  try {
    const params = new URLSearchParams();
    params.append('grant_type', 'password');
    params.append('username', username);
    params.append('password', password);
    params.append('client_id', CLIENT_ID);
    params.append('scope', AUTH_SCOPE);

    const res = await fetch(`${OAUTH_ACCOUNTS_URL}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: AbortSignal.timeout(10000)
    });

    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, status: res.status, error: errText || 'Neplatné prihlasovacie údaje do ABRP' };
    }

    const data = await res.json();
    if (data.access_token) {
      const jwt = decodeJwtPayload(data.access_token) || {};
      const newSession = saveSession({
        access_token: data.access_token,
        id_token: data.id_token || null,
        refresh_token: data.refresh_token || null,
        expires_in: data.expires_in || 900,
        token_type: data.token_type || 'Bearer',
        name: jwt.name || username.split('@')[0],
        email: jwt.email || username,
        sub: jwt.sub || 'user',
        lastRefreshedAt: new Date().toISOString()
      });
      return {
        ok: true,
        user: {
          name: newSession.name,
          email: newSession.email,
          sub: newSession.sub,
          vehicle: newSession.vehicle
        },
        accessToken: data.access_token,
        refreshToken: data.refresh_token
      };
    }
    return { ok: false, error: 'Chýba access_token v odpovedi ABRP' };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function importAbrpToken(tokenInput) {
  if (!tokenInput) return { ok: false, error: 'Prázdny token' };
  let parsed = null;
  if (typeof tokenInput === 'object') {
    parsed = tokenInput;
  } else {
    const trimmed = String(tokenInput).trim();
    if (trimmed.startsWith('{')) {
      try { parsed = JSON.parse(trimmed); } catch (_) {}
    } else if (trimmed.includes('.')) {
      // Direct JWT access token
      parsed = { access_token: trimmed };
    }
  }

  if (!parsed || (!parsed.access_token && !parsed.refresh_token && !parsed.accessToken)) {
    return { ok: false, error: 'Nepodarilo sa rozpoznať platný ABRP token' };
  }

  const at = parsed.access_token || parsed.accessToken;
  const rt = parsed.refresh_token || parsed.refreshToken;
  const it = parsed.id_token || parsed.idToken;
  const jwt = decodeJwtPayload(at) || {};

  const updated = saveSession({
    access_token: at || inMemorySession?.access_token,
    refresh_token: rt || inMemorySession?.refresh_token,
    id_token: it || inMemorySession?.id_token,
    name: jwt.name || inMemorySession?.name || DEFAULT_USER.name,
    email: jwt.email || inMemorySession?.email || DEFAULT_USER.email,
    sub: jwt.sub || inMemorySession?.sub || DEFAULT_USER.sub,
    lastRefreshedAt: new Date().toISOString()
  });

  return {
    ok: true,
    user: {
      name: updated.name,
      email: updated.email,
      sub: updated.sub,
      vehicle: updated.vehicle
    },
    accessToken: updated.access_token,
    refreshToken: updated.refresh_token
  };
}

module.exports = {
  loadSession,
  saveSession,
  refreshAbrpToken,
  ensureFreshAbrpSession,
  decodeJwtPayload,
  isAccessTokenFresh,
  getLoginUrl,
  getAbrpAuthStatus,
  loginWithAbrpPassword,
  importAbrpToken,
  DEFAULT_USER
};
