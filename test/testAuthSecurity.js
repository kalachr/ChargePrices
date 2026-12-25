'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const cryptoService = require('../src/cryptoService');
const webAuthnService = require('../src/webAuthnService');
const { createAuthManager } = require('../src/authService');
const providerAuthService = require('../src/providerAuthService');

async function runSecurityTests() {
  console.log('--- TEST 1: AES-256-GCM Encryption / Decryption ---');
  const sampleSecret = 'VerySecretPassword123!@#';
  const encrypted = cryptoService.encrypt(sampleSecret);
  assert.ok(cryptoService.isEncrypted(encrypted), 'Formát musí byť identifikovaný ako šifrovaný (enc:v1:...)');
  const parts = encrypted.split(':');
  assert.strictEqual(parts[0], 'enc');
  assert.strictEqual(parts[1], 'v1');
  assert.strictEqual(parts.length, 5, 'Musí obsahovať enc, v1, IV, auth tag a ciphertext');
  assert.notStrictEqual(parts[4], sampleSecret, 'Ciphertext sa nesmie rovnať plaintextu');

  const decrypted = cryptoService.decrypt(encrypted);
  assert.strictEqual(decrypted, sampleSecret, 'Dešifrovaný text sa musí rovnať pôvodnému heslu');
  console.log('  ✓ AES-256-GCM šifrovanie a dešifrovanie funguje bezchybne');

  console.log('--- TEST 2: Provider Accounts Encryption At Rest ---');
  const tmpDir = path.join(__dirname, '..', 'tmp', 'sec-test-' + Date.now());
  fs.mkdirSync(tmpDir, { recursive: true });
  const accountsFile = path.join(tmpDir, 'provider_accounts.json');

  // Save account with secret password
  const testAccounts = {
    test_provider: {
      username: 'testuser@example.com',
      password: 'TopSecretUserPassword2026!'
    }
  };

  cryptoService.writeEncryptedFile(accountsFile, testAccounts);

  // Check raw file content on disk
  const rawDiskContent = fs.readFileSync(accountsFile, 'utf8');
  assert.ok(!rawDiskContent.includes('TopSecretUserPassword2026!'), 'Heslo nesmie byť čitateľné na disku v čistom texte!');
  assert.ok(cryptoService.isEncrypted(rawDiskContent), 'Súbor na disku musí byť vo formáte enc:v1:...');

  // Read back via encrypted reader
  const restoredAccounts = cryptoService.readEncryptedFile(accountsFile);
  assert.strictEqual(restoredAccounts.test_provider.password, 'TopSecretUserPassword2026!', 'Po dešifrovaní je heslo k dispozícii');
  console.log('  ✓ Súbor provider_accounts.json je na disku bezpečne zašifrovaný a heslo nie je čitateľné');

  console.log('--- TEST 3: WebAuthn Challenge Lifecycle ---');
  const authMgr = createAuthManager(tmpDir);
  const testUser = authMgr.registerUser({
    username: 'test_biometric_driver',
    password: 'Password12345!',
    displayName: 'Biometric Driver',
    role: 'user'
  }).user;

  const regOptions = webAuthnService.generateRegistrationOptions({
    user: testUser,
    rpId: 'ev.example.com',
    rpName: 'Charging EV Cars'
  });

  assert.ok(regOptions.challenge, 'Registračná výzva (challenge) musí byť vygenerovaná');
  assert.strictEqual(regOptions.rp.id, 'ev.example.com');
  assert.strictEqual(regOptions.user.name, 'test_biometric_driver');
  assert.strictEqual(regOptions.authenticatorSelection.userVerification, 'required');

  const loginOptions = webAuthnService.generateAuthenticationOptions({
    rpId: 'ev.example.com'
  });
  assert.ok(loginOptions.challenge, 'Prihlasovacia výzva (challenge) musí byť vygenerovaná');
  assert.strictEqual(loginOptions.rpId, 'ev.example.com');
  assert.strictEqual(loginOptions.userVerification, 'required');
  console.log('  ✓ WebAuthn / FIDO2 generovanie výziev a parametrov prebehlo úspešne');

  console.log('--- TEST 4: WebAuthn Credential Store in authService ---');
  const dummyCred = {
    id: 'mock_cred_id_' + Date.now(),
    publicKey: '-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...\n-----END PUBLIC KEY-----',
    counter: 1
  };

  authMgr.addWebAuthnCredential(testUser.id, dummyCred, 'Apple iPhone (Face ID)');
  const creds = authMgr.getWebAuthnCredentials(testUser.id);
  assert.strictEqual(creds.length, 1);
  assert.strictEqual(creds[0].id, dummyCred.id);
  assert.strictEqual(creds[0].deviceName, 'Apple iPhone (Face ID)');

  const match = authMgr.findUserByCredentialId(dummyCred.id);
  assert.ok(match, 'Používateľ musí byť dohľadateľný podľa Credential ID');
  assert.strictEqual(match.user.id, testUser.id);

  authMgr.updateCredentialCounter(testUser.id, dummyCred.id, 2);
  const removed = authMgr.removeWebAuthnCredential(testUser.id, dummyCred.id);
  assert.strictEqual(removed, true);
  assert.strictEqual(authMgr.getWebAuthnCredentials(testUser.id).length, 0);
  console.log('  ✓ Ukladanie, vyhľadávanie a mazanie WebAuthn biometrických kľúčov funguje');

  // Clean up tmpDir
  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log('\n========================================');
  console.log('Všetky bezpečnostné testy úspešne prešli!');
  console.log('========================================');
}

runSecurityTests().catch((err) => {
  console.error('Testy zlyhali:', err);
  process.exit(1);
});
