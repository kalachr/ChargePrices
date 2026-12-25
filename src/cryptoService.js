'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * AES-256-GCM Encryption at Rest Service
 * Secures sensitive files, provider tokens, and secrets stored on disk.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV recommended for GCM
const TAG_LENGTH = 16; // 128-bit auth tag

let derivedKeyCache = null;

/**
 * Resolves or derives a 256-bit encryption key from environment or local secret
 */
function getMasterKey(dataDir = null) {
  if (derivedKeyCache) return derivedKeyCache;

  let secret = process.env.DATA_ENCRYPTION_KEY || process.env.JWT_SECRET || '';

  if (!secret && dataDir) {
    const keyFile = path.join(dataDir, 'data-encryption.key');
    if (fs.existsSync(keyFile)) {
      try {
        secret = fs.readFileSync(keyFile, 'utf8').trim();
      } catch (_) {}
    }
    if (!secret) {
      secret = crypto.randomBytes(32).toString('hex');
      try {
        fs.writeFileSync(keyFile, secret, { encoding: 'utf8', mode: 0o600 });
      } catch (_) {}
    }
  }

  if (!secret) {
    secret = 'ev-charging-fallback-secure-master-key-2026';
  }

  // Derive exact 32-byte (256-bit) key using SHA-256
  derivedKeyCache = crypto.createHash('sha256').update(String(secret)).digest();
  return derivedKeyCache;
}

/**
 * Encrypts an object or string into an authenticated ciphertext string
 * Format: "enc:v1:<iv_hex>:<tag_hex>:<ciphertext_hex>"
 */
function encrypt(data, key = null) {
  const encKey = key || getMasterKey();
  const plainText = typeof data === 'string' ? data : JSON.stringify(data);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, encKey, iv);

  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts an authenticated ciphertext string
 */
function decrypt(encryptedStr, key = null) {
  if (!encryptedStr || typeof encryptedStr !== 'string') return null;

  if (!isEncrypted(encryptedStr)) {
    // If not encrypted, return as is or parse JSON
    try {
      return JSON.parse(encryptedStr);
    } catch (_) {
      return encryptedStr;
    }
  }

  const parts = encryptedStr.split(':');
  if (parts.length !== 5 || parts[0] !== 'enc' || parts[1] !== 'v1') {
    throw new Error('Neznámy formát šifrovaných dát');
  }

  const iv = Buffer.from(parts[2], 'hex');
  const tag = Buffer.from(parts[3], 'hex');
  const ciphertext = Buffer.from(parts[4], 'hex');
  const encKey = key || getMasterKey();

  const decipher = crypto.createDecipheriv(ALGORITHM, encKey, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');

  try {
    return JSON.parse(decrypted);
  } catch (_) {
    return decrypted;
  }
}

/**
 * Checks if a string has the encrypted format prefix
 */
function isEncrypted(str) {
  return typeof str === 'string' && str.startsWith('enc:v1:');
}

/**
 * Reads a potentially encrypted file and returns parsed JSON/text
 */
function readEncryptedFile(filePath, key = null) {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  return decrypt(raw, key);
}

/**
 * Writes data to a file securely encrypted with AES-256-GCM
 */
function writeEncryptedFile(filePath, data, key = null) {
  const enc = encrypt(data, key);
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, enc, { encoding: 'utf8', mode: 0o600 });
}

module.exports = {
  getMasterKey,
  encrypt,
  decrypt,
  isEncrypted,
  readEncryptedFile,
  writeEncryptedFile
};
