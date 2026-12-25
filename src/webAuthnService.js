'use strict';

const crypto = require('crypto');

/**
 * Native Node.js WebAuthn / Passkeys Implementation (FIDO2 Level 2/3)
 * Supports Apple Face ID / Touch ID, Android Biometrics, and Windows Hello.
 */

// Simple in-memory challenge store with 5-minute TTL
const activeChallenges = new Map();
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

function cleanExpiredChallenges() {
  const now = Date.now();
  for (const [key, item] of activeChallenges.entries()) {
    if (now - item.createdAt > CHALLENGE_TTL_MS) {
      activeChallenges.delete(key);
    }
  }
}

function base64UrlEncode(bufOrStr) {
  const buf = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecodeToBuffer(str) {
  if (!str) return Buffer.alloc(0);
  let base64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  return Buffer.from(base64, 'base64');
}

/**
 * Minimalist RFC 8949 CBOR decoder for WebAuthn attestation objects & COSE public keys
 */
function decodeCbor(buffer) {
  let offset = 0;

  function read() {
    if (offset >= buffer.length) throw new Error('Neočekávaný koniec CBOR dát');
    const initialByte = buffer[offset++];
    const majorType = initialByte >> 5;
    const additionalInfo = initialByte & 0x1f;

    let length;
    if (additionalInfo < 24) {
      length = additionalInfo;
    } else if (additionalInfo === 24) {
      length = buffer.readUInt8(offset);
      offset += 1;
    } else if (additionalInfo === 25) {
      length = buffer.readUInt16BE(offset);
      offset += 2;
    } else if (additionalInfo === 26) {
      length = buffer.readUInt32BE(offset);
      offset += 4;
    } else if (additionalInfo === 27) {
      // 64-bit int (read lower 32 bits if upper is 0)
      const hi = buffer.readUInt32BE(offset);
      const lo = buffer.readUInt32BE(offset + 4);
      offset += 8;
      length = hi * 2 ** 32 + lo;
    } else {
      throw new Error(`Nepodporované CBOR dodatočné info: ${additionalInfo}`);
    }

    switch (majorType) {
      case 0: // Unsigned integer
        return length;
      case 1: // Negative integer
        return -1 - length;
      case 2: { // Byte string
        const bytes = buffer.slice(offset, offset + length);
        offset += length;
        return bytes;
      }
      case 3: { // Text string
        const str = buffer.toString('utf8', offset, offset + length);
        offset += length;
        return str;
      }
      case 4: { // Array
        const arr = [];
        for (let i = 0; i < length; i++) arr.push(read());
        return arr;
      }
      case 5: { // Map
        const map = new Map();
        for (let i = 0; i < length; i++) {
          const k = read();
          const v = read();
          map.set(k, v);
        }
        return map;
      }
      case 7: { // Simple types
        if (additionalInfo === 20) return false;
        if (additionalInfo === 21) return true;
        if (additionalInfo === 22) return null;
        return undefined;
      }
      default:
        throw new Error(`Nepodporovaný CBOR major type: ${majorType}`);
    }
  }

  return { value: read(), remainingOffset: offset };
}

/**
 * Converts a COSE Elliptic Curve (P-256 / ES256) or RSA (RS256) public key map to SPKI PEM format
 */
function coseToPem(coseMap) {
  const kty = coseMap.get(1);

  if (kty === 2) {
    // EC2 (P-256 / ES256 - iOS Face ID, Touch ID, Android Biometrics)
    const x = coseMap.get(-2);
    const y = coseMap.get(-3);
    if (!x || !y || x.length !== 32 || y.length !== 32) {
      throw new Error('Neplatné EC P-256 súradnice x/y');
    }
    const jwk = {
      kty: 'EC',
      crv: 'P-256',
      x: base64UrlEncode(x),
      y: base64UrlEncode(y)
    };
    const pubKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    return pubKey.export({ type: 'spki', format: 'pem' });
  }

  if (kty === 3) {
    // RSA (RS256 - Windows Hello)
    const n = coseMap.get(-1);
    const e = coseMap.get(-2);
    if (!n || !e) {
      throw new Error('Neplatné RSA parametre n/e');
    }
    const jwk = {
      kty: 'RSA',
      n: base64UrlEncode(n),
      e: base64UrlEncode(e)
    };
    const pubKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    return pubKey.export({ type: 'spki', format: 'pem' });
  }

  throw new Error(`Nepodporovaný typ kľúča (kty=${kty}) pre biometriu`);
}

/**
 * Generates options for WebAuthn Registration (navigator.credentials.create)
 */
function generateRegistrationOptions({ user, rpName = 'EV Charging Hub', rpId = null }) {
  cleanExpiredChallenges();
  const challenge = crypto.randomBytes(32);
  const challengeStr = base64UrlEncode(challenge);

  activeChallenges.set(challengeStr, {
    type: 'registration',
    userId: user.id,
    rpId,
    createdAt: Date.now()
  });

  return {
    challenge: challengeStr,
    rp: {
      name: rpName,
      ...(rpId ? { id: rpId } : {})
    },
    user: {
      id: base64UrlEncode(user.id),
      name: user.username,
      displayName: user.displayName || user.username
    },
    pubKeyCredParams: [
      { alg: -7, type: 'public-key' }, // ES256 (Primary for iOS Face ID, Android Biometrics)
      { alg: -257, type: 'public-key' } // RS256 (Fallback for Windows Hello)
    ],
    timeout: 60000,
    attestation: 'none',
    authenticatorSelection: {
      authenticatorAttachment: 'platform', // Enforce on-device Face ID / Touch ID / Fingerprint
      userVerification: 'required', // Enforce biometric verification
      residentKey: 'preferred',
      requireResidentKey: false
    }
  };
}

/**
 * Verifies WebAuthn Registration response and returns credential record
 */
function verifyRegistration({ response, challenge, expectedOrigin = null, expectedRpId = null }) {
  cleanExpiredChallenges();
  if (!challenge && response && response.clientDataJSON) {
    try {
      const cd = JSON.parse(base64UrlDecodeToBuffer(response.clientDataJSON).toString('utf8'));
      challenge = cd.challenge;
    } catch (_) {}
  }
  const stored = activeChallenges.get(challenge);
  if (!stored || stored.type !== 'registration') {
    throw new Error('Neplatná alebo expirovaná registračná výzva (challenge)');
  }
  activeChallenges.delete(challenge);

  const clientDataJSONBuf = base64UrlDecodeToBuffer(response.clientDataJSON);
  const clientData = JSON.parse(clientDataJSONBuf.toString('utf8'));

  if (clientData.type !== 'webauthn.create') {
    throw new Error(`Neplatný typ operácie: ${clientData.type}`);
  }

  if (clientData.challenge !== challenge) {
    throw new Error('Výzva (challenge) v klientských dátach nesúhlasí');
  }

  if (expectedOrigin && clientData.origin) {
    const originUrl = new URL(clientData.origin);
    const expUrl = new URL(expectedOrigin);
    if (originUrl.host !== expUrl.host) {
      throw new Error(`Nesúhlasí pôvod požiadavky (origin): ${clientData.origin}`);
    }
  }

  const attestationBuf = base64UrlDecodeToBuffer(response.attestationObject);
  const decodedAttestation = decodeCbor(attestationBuf).value;
  const authData = decodedAttestation.get('authData');
  if (!authData || authData.length < 37) {
    throw new Error('Neplatné alebo chýbajúce authData v attestationObject');
  }

  // Parse authData:
  // 0-31: rpIdHash (32)
  // 32: flags (1)
  // 33-36: signCount (4)
  const flags = authData[32];
  const userPresent = Boolean(flags & 0x01);
  const userVerified = Boolean(flags & 0x04);
  const hasAttestedCredData = Boolean(flags & 0x40);

  if (!userPresent) {
    throw new Error('Používateľ nebol prítomný pri registrácii');
  }
  if (!userVerified) {
    throw new Error('Biometrické overenie (Face ID / odtlačok prsta) nebolo potvrdené');
  }
  if (!hasAttestedCredData) {
    throw new Error('Chýbajú dáta biometrického kľúča (Attested Credential Data)');
  }

  // 37-52: aaguid (16 bytes)
  // 53-54: credentialIdLength (2 bytes, big-endian)
  const credIdLen = authData.readUInt16BE(53);
  const credIdStart = 55;
  const credIdEnd = credIdStart + credIdLen;
  const credentialId = authData.slice(credIdStart, credIdEnd);
  const coseKeyBuffer = authData.slice(credIdEnd);

  // Decode COSE Public Key
  const decodedCose = decodeCbor(coseKeyBuffer).value;
  const publicKeyPem = coseToPem(decodedCose);

  const credentialIdStr = base64UrlEncode(credentialId);

  return {
    id: credentialIdStr,
    publicKey: publicKeyPem,
    counter: authData.readUInt32BE(33),
    transports: response.transports || ['internal'],
    createdAt: new Date().toISOString()
  };
}

/**
 * Generates options for WebAuthn Login (navigator.credentials.get)
 */
function generateAuthenticationOptions({ rpId = null, allowCredentials = [] }) {
  cleanExpiredChallenges();
  const challenge = crypto.randomBytes(32);
  const challengeStr = base64UrlEncode(challenge);

  activeChallenges.set(challengeStr, {
    type: 'authentication',
    rpId,
    createdAt: Date.now()
  });

  return {
    challenge: challengeStr,
    timeout: 60000,
    ...(rpId ? { rpId } : {}),
    userVerification: 'required',
    allowCredentials: allowCredentials.map((c) => ({
      type: 'public-key',
      id: c.id,
      transports: c.transports || ['internal']
    }))
  };
}

/**
 * Verifies WebAuthn Assertion (Face ID / Touch ID signature)
 */
function verifyAuthentication({ response, credential, challenge, expectedOrigin = null, expectedRpId = null }) {
  cleanExpiredChallenges();
  if (!challenge && response && response.clientDataJSON) {
    try {
      const cd = JSON.parse(base64UrlDecodeToBuffer(response.clientDataJSON).toString('utf8'));
      challenge = cd.challenge;
    } catch (_) {}
  }
  const stored = activeChallenges.get(challenge);
  if (!stored || stored.type !== 'authentication') {
    throw new Error('Neplatná alebo expirovaná autentifikačná výzva (challenge)');
  }
  activeChallenges.delete(challenge);

  const clientDataJSONBuf = base64UrlDecodeToBuffer(response.clientDataJSON);
  const clientData = JSON.parse(clientDataJSONBuf.toString('utf8'));

  if (clientData.type !== 'webauthn.get') {
    throw new Error(`Neplatný typ operácie: ${clientData.type}`);
  }

  if (clientData.challenge !== challenge) {
    throw new Error('Výzva (challenge) v klientských dátach nesúhlasí');
  }

  if (expectedOrigin && clientData.origin) {
    const originUrl = new URL(clientData.origin);
    const expUrl = new URL(expectedOrigin);
    if (originUrl.host !== expUrl.host) {
      throw new Error(`Nesúhlasí pôvod požiadavky (origin): ${clientData.origin}`);
    }
  }

  const authDataBuf = base64UrlDecodeToBuffer(response.authenticatorData);
  if (authDataBuf.length < 37) {
    throw new Error('Neplatné authenticatorData');
  }

  const flags = authDataBuf[32];
  const userPresent = Boolean(flags & 0x01);
  const userVerified = Boolean(flags & 0x04);

  if (!userPresent) {
    throw new Error('Používateľ nebol prítomný');
  }
  if (!userVerified) {
    throw new Error('Biometrické overenie (Face ID / odtlačok prsta) nebolo potvrdené');
  }

  // Verify RP ID hash if expectedRpId provided
  if (expectedRpId) {
    const expectedRpHash = crypto.createHash('sha256').update(expectedRpId).digest();
    const actualRpHash = authDataBuf.slice(0, 32);
    if (!crypto.timingSafeEqual(expectedRpHash, actualRpHash)) {
      throw new Error('RP ID hash v authenticatorData nesúhlasí s doménou');
    }
  }

  // Signature verification: signature is over (authenticatorData || sha256(clientDataJSON))
  const clientDataHash = crypto.createHash('sha256').update(clientDataJSONBuf).digest();
  const signatureBase = Buffer.concat([authDataBuf, clientDataHash]);
  const signatureBuf = base64UrlDecodeToBuffer(response.signature);

  const verifier = crypto.createVerify('sha256');
  verifier.update(signatureBase);
  const isValid = verifier.verify(credential.publicKey, signatureBuf);

  if (!isValid) {
    throw new Error('Biometrický kryptografický podpis je neplatný');
  }

  const newCounter = authDataBuf.readUInt32BE(33);
  return {
    verified: true,
    newCounter
  };
}

module.exports = {
  generateRegistrationOptions,
  verifyRegistration,
  generateAuthenticationOptions,
  verifyAuthentication,
  base64UrlEncode,
  base64UrlDecodeToBuffer
};
