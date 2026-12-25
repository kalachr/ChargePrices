'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Top-Security Authentication, Password Hashing (scrypt), Signed Token & Brute-Force Protection Service
 * Designed for Public IP exposure on Raspberry Pi / Docker.
 */

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 };
const KEY_LEN = 64;
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Brute-force protection per IP address
const loginAttemptsByIp = new Map();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function hashPassword(password, saltHex = null) {
  const salt = saltHex || crypto.randomBytes(32).toString('hex');
  const derived = crypto.scryptSync(String(password), Buffer.from(salt, 'hex'), KEY_LEN, SCRYPT_PARAMS);
  return `${salt}:${derived.toString('hex')}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [saltHex, keyHex] = storedHash.split(':');
  if (!saltHex || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), Buffer.from(saltHex, 'hex'), KEY_LEN, SCRYPT_PARAMS);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch (_) {
    return false;
  }
}

function base64UrlEncode(bufOrStr) {
  const buf = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  let base64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  return Buffer.from(base64, 'base64').toString('utf8');
}

function createAuthManager(dataDir) {
  const usersFile = dataDir ? path.join(dataDir, 'users.json') : null;
  const secretFile = dataDir ? path.join(dataDir, 'auth-secret.key') : null;

  // Load or generate 256-bit HMAC secret
  let secretKey = process.env.JWT_SECRET || '';
  if (!secretKey && secretFile && fs.existsSync(secretFile)) {
    try {
      secretKey = fs.readFileSync(secretFile, 'utf8').trim();
    } catch (_) {}
  }
  if (!secretKey) {
    secretKey = crypto.randomBytes(48).toString('hex');
    if (secretFile) {
      try {
        fs.writeFileSync(secretFile, secretKey, { encoding: 'utf8', mode: 0o600 });
      } catch (_) {}
    }
  }

  let users = [];

  function saveUsers() {
    if (!usersFile) return;
    try {
      fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), { encoding: 'utf8', mode: 0o600 });
    } catch (_) {}
  }

  function loadUsers() {
    if (usersFile && fs.existsSync(usersFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          users = parsed;
          const chargingEvInitialPassword = process.env.CHARGINGEV_INITIAL_PASSWORD || 'ChargingEv2026!';
          if (!users.some((u) => u.username && u.username.toLowerCase() === 'chargingev')) {
            users.push({
              id: 'usr-chargingev-1',
              username: 'chargingev',
              displayName: 'Charging EV Administrator',
              role: 'admin',
              passwordHash: hashPassword(chargingEvInitialPassword),
              createdAt: new Date().toISOString(),
              profile: {
                wallet: [
                  { cardOwner: 'ZSE Drive', tariff: 'START - Den (6-22h)' },
                  { cardOwner: 'CEZ FutureGo', tariff: 'Standard' },
                  { cardOwner: 'PRE POINT', tariff: 'SILVER (s odberom)' },
                  { cardOwner: 'E.ON Drive CZ', tariff: 'Registrovaný - Den (8-20h)' },
                  { cardOwner: 'OMV eMotion', tariff: 'Základná sadzba' }
                ],
                cardOwners: ['ZSE Drive', 'CEZ FutureGo', 'PRE POINT', 'E.ON Drive CZ', 'OMV eMotion'],
                networks: [],
                tariffs: ['START - Den (6-22h)', 'Standard', 'SILVER (s odberom)', 'Registrovaný - Den (8-20h)', 'Základná sadzba'],
                targetCurrency: 'EUR',
                lang: 'sk'
              }
            });
            saveUsers();
          }
          return;
        }
      } catch (_) {}
    }

    const adminInitialPassword = process.env.ADMIN_INITIAL_PASSWORD || 'AdminEv2026!';
    const driverInitialPassword = process.env.DRIVER_INITIAL_PASSWORD || 'DriverEv2026!';
    const chargingEvInitialPassword = process.env.CHARGINGEV_INITIAL_PASSWORD || 'ChargingEv2026!';

    users = [
      {
        id: 'usr-chargingev-1',
        username: 'chargingev',
        displayName: 'Charging EV Administrator',
        role: 'admin',
        passwordHash: hashPassword(chargingEvInitialPassword),
        createdAt: new Date().toISOString(),
        profile: {
          wallet: [
            { cardOwner: 'ZSE Drive', tariff: 'START - Den (6-22h)' },
            { cardOwner: 'CEZ FutureGo', tariff: 'Standard' },
            { cardOwner: 'PRE POINT', tariff: 'SILVER (s odberom)' },
            { cardOwner: 'E.ON Drive CZ', tariff: 'Registrovaný - Den (8-20h)' },
            { cardOwner: 'OMV eMotion', tariff: 'Základná sadzba' }
          ],
          cardOwners: ['ZSE Drive', 'CEZ FutureGo', 'PRE POINT', 'E.ON Drive CZ', 'OMV eMotion'],
          networks: [],
          tariffs: ['START - Den (6-22h)', 'Standard', 'SILVER (s odberom)', 'Registrovaný - Den (8-20h)', 'Základná sadzba'],
          targetCurrency: 'EUR',
          lang: 'sk'
        }
      },
      {
        id: 'usr-admin-1',
        username: 'admin',
        displayName: 'System Administrator',
        role: 'admin',
        passwordHash: hashPassword(adminInitialPassword),
        createdAt: new Date().toISOString(),
        profile: {
          wallet: [
            { cardOwner: 'ZSE Drive', tariff: 'START - Den (6-22h)' },
            { cardOwner: 'CEZ FutureGo', tariff: 'Standard' },
            { cardOwner: 'PRE POINT', tariff: 'SILVER (s odberom)' },
            { cardOwner: 'E.ON Drive CZ', tariff: 'Registrovaný - Den (8-20h)' }
          ],
          cardOwners: ['ZSE Drive', 'CEZ FutureGo', 'PRE POINT', 'E.ON Drive CZ'],
          networks: [],
          tariffs: ['START - Den (6-22h)', 'Standard', 'SILVER (s odberom)', 'Registrovaný - Den (8-20h)'],
          targetCurrency: 'EUR',
          lang: 'sk'
        }
      },
      {
        id: 'usr-driver-1',
        username: 'driver',
        displayName: 'EV Driver (Multi-Card Profile)',
        role: 'user',
        passwordHash: hashPassword(driverInitialPassword),
        createdAt: new Date().toISOString(),
        profile: {
          wallet: [
            { cardOwner: 'ZSE Drive', tariff: 'START - Den (6-22h)' },
            { cardOwner: 'CEZ FutureGo', tariff: 'Standard' },
            { cardOwner: 'PRE POINT', tariff: 'START' }
          ],
          cardOwners: ['ZSE Drive', 'CEZ FutureGo', 'PRE POINT'],
          networks: [],
          tariffs: ['START - Den (6-22h)', 'Standard', 'START'],
          targetCurrency: 'EUR',
          lang: 'sk'
        }
      }
    ];
    saveUsers();
  }

  loadUsers();

  function signToken(user) {
    const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const now = Date.now();
    const payload = base64UrlEncode(
      JSON.stringify({
        sub: user.id,
        username: user.username,
        role: user.role,
        iat: now,
        exp: now + TOKEN_TTL_MS,
        jti: crypto.randomBytes(12).toString('hex')
      })
    );
    const signature = base64UrlEncode(
      crypto.createHmac('sha256', secretKey).update(`${header}.${payload}`).digest()
    );
    return `${header}.${payload}.${signature}`;
  }

  function verifyToken(tokenStr) {
    if (!tokenStr || typeof tokenStr !== 'string') return null;
    const parts = tokenStr.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', secretKey).update(`${header}.${payload}`).digest()
    );
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const decoded = JSON.parse(base64UrlDecode(payload));
      if (!decoded.exp || Date.now() > decoded.exp) return null;
      const liveUser = users.find((u) => u.id === decoded.sub);
      if (!liveUser) return null;
      return sanitizeUser(liveUser);
    } catch (_) {
      return null;
    }
  }

  function sanitizeUser(u) {
    if (!u) return null;
    return {
      id: u.id,
      username: u.username,
      displayName: u.displayName || u.username,
      role: u.role === 'admin' ? 'admin' : 'user',
      createdAt: u.createdAt,
      hasWebAuthn: Boolean(u.webAuthnCredentials && u.webAuthnCredentials.length > 0),
      webAuthnCount: u.webAuthnCredentials ? u.webAuthnCredentials.length : 0,
      profile: u.profile || {
        wallet: [],
        cardOwners: [],
        networks: [],
        tariffs: [],
        targetCurrency: 'EUR',
        lang: 'sk'
      }
    };
  }

  function checkIpRateLimit(ip) {
    const key = ip || 'unknown';
    const record = loginAttemptsByIp.get(key);
    if (!record) return { allowed: true };
    if (Date.now() - record.firstAttemptAt > LOCKOUT_WINDOW_MS) {
      loginAttemptsByIp.delete(key);
      return { allowed: true };
    }
    if (record.count >= MAX_FAILED_ATTEMPTS) {
      const retryAfterSec = Math.ceil((LOCKOUT_WINDOW_MS - (Date.now() - record.firstAttemptAt)) / 1000);
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true };
  }

  function recordFailedAttempt(ip) {
    const key = ip || 'unknown';
    const now = Date.now();
    const record = loginAttemptsByIp.get(key);
    if (!record || now - record.firstAttemptAt > LOCKOUT_WINDOW_MS) {
      loginAttemptsByIp.set(key, { count: 1, firstAttemptAt: now });
    } else {
      record.count += 1;
    }
  }

  function clearFailedAttempts(ip) {
    loginAttemptsByIp.delete(ip || 'unknown');
  }

  function authenticate(username, password, clientIp = '') {
    const rateCheck = checkIpRateLimit(clientIp);
    if (!rateCheck.allowed) {
      const err = new Error(`Too many failed login attempts. Locked for ${rateCheck.retryAfterSec}s.`);
      err.statusCode = 429;
      throw err;
    }

    const cleanUser = String(username || '').trim().toLowerCase();
    const user = users.find((u) => u.username.toLowerCase() === cleanUser);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      recordFailedAttempt(clientIp);
      const err = new Error('Neplatné prihlasovacie meno alebo heslo (Invalid credentials)');
      err.statusCode = 401;
      throw err;
    }

    clearFailedAttempts(clientIp);
    const token = signToken(user);
    return {
      token,
      user: sanitizeUser(user)
    };
  }

  function registerUser({ username, password, displayName, role = 'user', createdByAdmin = false }) {
    const cleanUsername = String(username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    if (cleanUsername.length < 3 || cleanUsername.length > 40) {
      const err = new Error('Prihlasovacie meno musí mať 3 až 40 znakov (a-z, 0-9, ., _, -)');
      err.statusCode = 400;
      throw err;
    }
    if (!password || String(password).length < 8) {
      const err = new Error('Heslo musí mať aspoň 8 znakov');
      err.statusCode = 400;
      throw err;
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      const err = new Error('Používateľ s týmto menom už existuje');
      err.statusCode = 409;
      throw err;
    }

    const assignedRole = createdByAdmin && role === 'admin' ? 'admin' : 'user';
    const newUser = {
      id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      username: cleanUsername,
      displayName: String(displayName || cleanUsername).trim(),
      role: assignedRole,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      profile: {
        wallet: [],
        cardOwners: [],
        networks: [],
        tariffs: [],
        targetCurrency: 'EUR',
        lang: 'sk'
      }
    };

    users.push(newUser);
    saveUsers();
    const token = signToken(newUser);
    return { token, user: sanitizeUser(newUser) };
  }

  function updateUserProfile(userId, profilePatch = {}) {
    const user = users.find((u) => u.id === userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }
    if (profilePatch.displayName) {
      user.displayName = String(profilePatch.displayName).trim();
    }
    user.profile = {
      ...(user.profile || {}),
      ...(profilePatch.profile || profilePatch)
    };
    saveUsers();
    return sanitizeUser(user);
  }

  function changePassword(userId, currentPassword, newPassword, isAdminOverride = false) {
    const user = users.find((u) => u.id === userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }
    if (!isAdminOverride && !verifyPassword(currentPassword, user.passwordHash)) {
      const err = new Error('Súčasné heslo nie je správne');
      err.statusCode = 401;
      throw err;
    }
    if (!newPassword || String(newPassword).length < 8) {
      const err = new Error('Nové heslo musí mať aspoň 8 znakov');
      err.statusCode = 400;
      throw err;
    }
    user.passwordHash = hashPassword(newPassword);
    saveUsers();
    return sanitizeUser(user);
  }

  function setUserRole(targetUserId, newRole, actingAdminId) {
    const user = users.find((u) => u.id === targetUserId);
    if (!user) {
      const err = new Error('Používateľ sa nenašiel');
      err.statusCode = 404;
      throw err;
    }
    if (user.id === actingAdminId && newRole !== 'admin') {
      const adminCount = users.filter((u) => u.role === 'admin').length;
      if (adminCount <= 1) {
        const err = new Error('Nemôžete odobrať rolu jedinému administrátorovi systému');
        err.statusCode = 400;
        throw err;
      }
    }
    user.role = newRole === 'admin' ? 'admin' : 'user';
    saveUsers();
    return sanitizeUser(user);
  }

  function deleteUser(targetUserId, actingAdminId) {
    if (targetUserId === actingAdminId) {
      const err = new Error('Nemôžete vymazať vlastný prihlásený účet');
      err.statusCode = 400;
      throw err;
    }
    const idx = users.findIndex((u) => u.id === targetUserId);
    if (idx === -1) {
      const err = new Error('Používateľ sa nenašiel');
      err.statusCode = 404;
      throw err;
    }
    const [removed] = users.splice(idx, 1);
    saveUsers();
    return sanitizeUser(removed);
  }

  function listAllUsers() {
    return users.map(sanitizeUser);
  }

  function getRequestUser(req) {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const user = verifyToken(token);
      if (user) return user;
    }
    // Also check Cookie header for browser downloads
    const cookieHeader = req.headers.cookie || '';
    const match = cookieHeader.match(/(?:^|;\s*)ev_auth_token=([^;]+)/);
    if (match && match[1]) {
      return verifyToken(decodeURIComponent(match[1]));
    }
    return null;
  }

  function addWebAuthnCredential(userId, credential, deviceName = 'Mobil / Počítač') {
    const user = users.find((u) => u.id === userId);
    if (!user) throw new Error('Používateľ sa nenašiel');
    user.webAuthnCredentials = user.webAuthnCredentials || [];
    const existingIdx = user.webAuthnCredentials.findIndex((c) => c.id === credential.id);
    const record = {
      id: credential.id,
      publicKey: credential.publicKey,
      counter: credential.counter || 0,
      deviceName: deviceName || 'Biometrické zariadenie (Face ID / Odtlačok)',
      createdAt: credential.createdAt || new Date().toISOString()
    };
    if (existingIdx >= 0) {
      user.webAuthnCredentials[existingIdx] = record;
    } else {
      user.webAuthnCredentials.push(record);
    }
    saveUsers();
    return record;
  }

  function getWebAuthnCredentials(userId) {
    const user = users.find((u) => u.id === userId);
    if (!user || !user.webAuthnCredentials) return [];
    return user.webAuthnCredentials.map((c) => ({
      id: c.id,
      deviceName: c.deviceName,
      createdAt: c.createdAt
    }));
  }

  function removeWebAuthnCredential(userId, credentialId) {
    const user = users.find((u) => u.id === userId);
    if (!user || !user.webAuthnCredentials) return false;
    const initialLen = user.webAuthnCredentials.length;
    user.webAuthnCredentials = user.webAuthnCredentials.filter((c) => c.id !== credentialId);
    if (user.webAuthnCredentials.length !== initialLen) {
      saveUsers();
      return true;
    }
    return false;
  }

  function findUserByCredentialId(credentialId) {
    for (const u of users) {
      if (u.webAuthnCredentials && u.webAuthnCredentials.length > 0) {
        const cred = u.webAuthnCredentials.find((c) => c.id === credentialId);
        if (cred) return { user: u, credential: cred };
      }
    }
    return null;
  }

  function updateCredentialCounter(userId, credentialId, newCounter) {
    const user = users.find((u) => u.id === userId);
    if (!user || !user.webAuthnCredentials) return;
    const cred = user.webAuthnCredentials.find((c) => c.id === credentialId);
    if (cred) {
      cred.counter = newCounter;
      saveUsers();
    }
  }

  return {
    authenticate,
    registerUser,
    updateUserProfile,
    changePassword,
    setUserRole,
    deleteUser,
    listAllUsers,
    getRequestUser,
    verifyToken,
    signToken,
    addWebAuthnCredential,
    getWebAuthnCredentials,
    removeWebAuthnCredential,
    findUserByCredentialId,
    updateCredentialCounter,
    sanitizeUser
  };
}

module.exports = {
  createAuthManager,
  hashPassword,
  verifyPassword
};
