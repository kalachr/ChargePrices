'use strict';

/**
 * Isolated Provider Test Runner
 *
 * Usage:
 *   node test/testProvider.js [providerId|all] [--live]
 *
 * Examples:
 *   npm run test:provider -- tesla_supercharger
 *   npm run test:provider -- eon_drive
 *   npm run test:provider -- all
 */

const assert = require('assert');
const { getProvider, getAllProviders, getProviderDefinitions } = require('../src/providers');

const args = process.argv.slice(2);
const targetArg = args.find(a => !a.startsWith('--')) || 'all';
const isLive = args.includes('--live');

let passed = 0;
let failed = 0;

function logPass(msg) {
  passed++;
  console.log(`  \x1b[32m✔\x1b[0m ${msg}`);
}

function logFail(msg, err) {
  failed++;
  console.error(`  \x1b[31m✖\x1b[0m ${msg}`);
  if (err) console.error(`    \x1b[33mError: ${err.message || err}\x1b[0m`);
}

async function testAdapter(provider) {
  const def = provider.getDefinition();
  console.log(`\n\x1b[36mTesting Provider Adapter: [${def.id}] ${def.name}\x1b[0m`);

  // 1. Definition check
  try {
    assert.ok(def.id, 'Definition must have an id');
    assert.ok(def.name, 'Definition must have a name');
    assert.ok(def.provider, 'Definition must have a provider brand');
    assert.ok(Array.isArray(def.availableTariffs) && def.availableTariffs.length > 0, 'Must have at least 1 tariff');
    assert.ok(def.defaultTariff, 'Must define a defaultTariff');
    assert.ok(def.availableTariffs.some(t => t.id === def.defaultTariff), 'defaultTariff must exist in availableTariffs');
    logPass('Definition structure & tariffs verified');
  } catch (e) {
    logFail('Definition structure invalid', e);
  }

  // 2. Offline simulated authentication
  try {
    const res = await provider.authenticate({
      username: 'test.driver@example.cz',
      tariffId: def.defaultTariff
    });
    assert.strictEqual(res.ok, true, 'authenticate should return ok: true for simulated profile');
    assert.strictEqual(res.verifiedTariff, def.defaultTariff, 'Tariff should match default');
    assert.ok(res.statusMessage, 'Status message should be provided');
    logPass(`Offline authentication simulation passed: "${res.statusMessage.slice(0, 50)}..."`);
  } catch (e) {
    logFail('Offline authentication failed', e);
  }

  // 3. Provider-specific feature tests
  if (def.id === 'tesla_supercharger') {
    try {
      const oauth = provider.generateOAuthParams();
      assert.ok(oauth.authUrl.includes('https://auth.tesla.com/oauth2/v3/authorize'), 'authUrl contains authorize URL');
      assert.ok(oauth.codeVerifier.length > 20, 'codeVerifier generated');
      assert.ok(oauth.codeChallenge.length > 20, 'codeChallenge generated');
      assert.ok(oauth.state.length > 10, 'state generated');
      logPass('Tesla PKCE OAuth parameter generation verified');
    } catch (e) {
      logFail('Tesla PKCE generation failed', e);
    }

    try {
      await assert.rejects(
        () => provider.refreshToken(''),
        /Chýba Tesla refresh token/
      );
      logPass('Tesla refreshToken validates empty input properly');
    } catch (e) {
      logFail('Tesla refreshToken validation failed', e);
    }

    try {
      await assert.rejects(
        () => provider.fetchLivePricing('12345', { token: '', refreshToken: '' }),
        /Tesla token nie je k dispozícii/
      );
      logPass('Tesla fetchLivePricing validates missing credentials properly');
    } catch (e) {
      logFail('Tesla fetchLivePricing validation failed', e);
    }
  }

  if (def.id === 'octopus_electroverse') {
    try {
      const resFleet = await provider.authenticate({ tariffId: 'octopus_ev_fleet' });
      assert.strictEqual(resFleet.discountPercent, 10, 'Octopus fleet should receive 10% discount');
      const resClient = await provider.authenticate({ tariffId: 'octopus_energy_client' });
      assert.strictEqual(resClient.discountPercent, 5, 'Octopus client should receive 5% discount');
      logPass('Octopus tariff-based discounts (5% & 10%) verified');
    } catch (e) {
      logFail('Octopus discount check failed', e);
    }
  }

  if (def.id === 'lidl_plus') {
    try {
      const resCoupon = await provider.authenticate({ tariffId: 'coupon_discount' });
      assert.strictEqual(resCoupon.discountPercent, 20, 'Lidl Plus coupon discount should be 20%');
      logPass('Lidl Plus coupon discount (-20%) verified');
    } catch (e) {
      logFail('Lidl coupon discount check failed', e);
    }
  }

  if (def.id === 'omv_emotion') {
    try {
      assert.ok(def.blockingFeePolicy, 'OMV eMotion must define blockingFeePolicy');
      assert.strictEqual(def.blockingFeePolicy.AC.freeMinutes, 240, 'OMV AC free minutes must be 240 min (4 hours)');
      assert.strictEqual(def.blockingFeePolicy.DC.freeMinutes, 90, 'OMV DC free minutes must be 90 min (1.5 hours)');
      assert.strictEqual(def.blockingFeePolicy.UFC.freeMinutes, 60, 'OMV UFC free minutes must be 60 min (1 hour)');
      logPass('OMV eMotion idle/blocking fee rules (240 min AC / 90 min DC / 60 min UFC) verified');
    } catch (e) {
      logFail('OMV eMotion blocking fee rules check failed', e);
    }
  }

  // 4. Connectivity check (if --live or endpoint exists)
  if (isLive) {
    try {
      const conn = await provider.testConnection();
      console.log(`    \x1b[35m[LIVE CHECK]\x1b[0m Latency: ${conn.latencyMs}ms, Status: ${conn.status}`);
      logPass(`Live connection check completed (${conn.status})`);
    } catch (e) {
      logFail('Live connection check failed', e);
    }
  }
}

async function run() {
  console.log(`========================================`);
  console.log(`🚀 Isolated Charging Provider Test Runner`);
  console.log(`Target: ${targetArg.toUpperCase()} (Live: ${isLive ? 'YES' : 'NO'})`);
  console.log(`========================================`);

  let targets = [];
  if (targetArg === 'all') {
    targets = getAllProviders();
  } else {
    // Lookup by exact id or fuzzy name
    const found = getProvider(targetArg) ||
      getAllProviders().find(p => p.id.includes(targetArg) || p.name.toLowerCase().includes(targetArg.toLowerCase()));
    if (!found) {
      console.error(`\x1b[31mProvider not found: "${targetArg}"\x1b[0m`);
      console.log('Available providers:');
      for (const p of getAllProviders()) {
        console.log(`  - ${p.id} (${p.name})`);
      }
      process.exit(1);
    }
    targets = [found];
  }

  for (const provider of targets) {
    await testAdapter(provider);
  }

  console.log(`\n----------------------------------------`);
  console.log(`Results: \x1b[32m${passed} passed\x1b[0m, \x1b[31m${failed} failed\x1b[0m`);
  console.log(`----------------------------------------`);

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
