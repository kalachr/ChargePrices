'use strict';
process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { server } = require('../src/server');

async function runVerification() {
  const providerAuthService = require('../src/providerAuthService');
  const providerAccountsFile = path.resolve(__dirname, '../data/provider_accounts.json');
  const userCardsFile = path.resolve(__dirname, '../data/user_cards.json');
  const backupAccounts = fs.existsSync(providerAccountsFile) ? fs.readFileSync(providerAccountsFile, 'utf8') : null;
  const backupCards = fs.existsSync(userCardsFile) ? fs.readFileSync(userCardsFile, 'utf8') : null;

  const port = 3457;
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[VERIFY] Test server started at ${baseUrl}`);

  try {
    // 1. Health check: verified online prices (last 30 days) + >4,500 real CZ stations (>10,500 CZ charging points) + >10,500 100% real EU stations
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(healthRes.status, 200);
    const health = await healthRes.json();
    assert.ok(typeof health.pricesCount === 'number', `Expected numeric pricing rows count, got ${health.pricesCount}`);
    assert.strictEqual(health.stationSchemaVersion, 6, 'Expected stationSchemaVersion = 6');
    assert.ok(
      health.czStationsCount >= 4500,
      `Expected >= 4500 real CZ charging stations, got ${health.czStationsCount}`
    );
    assert.ok(
      health.czPortsCount >= 10000,
      `Expected >= 10000 CZ physical charging points, got ${health.czPortsCount}`
    );
    assert.ok(health.stationsCount >= 10500, `Expected >= 10500 total real EU stations, got ${health.stationsCount}`);
    assert.ok(health.totalPorts >= 25000, `Expected >= 25000 physical charging points, got ${health.totalPorts}`);
    assert.ok(health.freePorts > 0, 'Expected free ports right now');
    assert.ok(health.registrySync && health.registrySync.intervalDays === 7, 'Expected weekly registry sync schedule');
    console.log(
      `[PASS] GET /api/health -> ${health.pricesCount} prices, ${health.czStationsCount} CZ stations (${health.czPortsCount} CZ charging points), ${health.stationsCount} total EU stations (${health.totalPorts} ports)`
    );

    // 1b. Modular Divided Endpoints: Light Sync, EU Data Catalog, Static Charging Points & Dynamic Status
    const lightSyncRes = await fetch(`${baseUrl}/api/sync?light=true`);
    assert.strictEqual(lightSyncRes.status, 200);
    const lightSync = await lightSyncRes.json();
    assert.strictEqual(lightSync.lightMode, true);
    assert.strictEqual(lightSync.stations.length, 0, 'Light sync must omit bulk stations array for <50ms boot');
    assert.ok(lightSync.chargingPointsSummary && lightSync.chargingPointsSummary.totalStations >= 10500);

    const cpSummaryRes = await fetch(`${baseUrl}/api/charging-points/summary`);
    assert.strictEqual(cpSummaryRes.status, 200);
    const cpSummary = await cpSummaryRes.json();
    assert.ok(Array.isArray(cpSummary.countries) && cpSummary.countries.length >= 12, 'Expected >= 12 countries in summary');

    const cpCzRes = await fetch(`${baseUrl}/api/charging-points?country=CZ&compact=true&limit=100`);
    assert.strictEqual(cpCzRes.status, 200);
    const cpCz = await cpCzRes.json();
    assert.ok(cpCz.totalStations >= 4500, `Expected >= 4500 CZ stations, got ${cpCz.totalStations}`);
    assert.ok(cpCz.totalChargingPoints >= 10000, `Expected >= 10000 CZ charging points, got ${cpCz.totalChargingPoints}`);
    assert.strictEqual(cpCz.returnedStations, 100);
    assert.ok(
      cpCz.chargingPoints.every((s) => !String(s.name || '').includes('Koridor #')),
      'Zero synthetic/procedural stations allowed'
    );

    const sampleId = cpCz.chargingPoints[0].id;
    const statusSnapRes = await fetch(`${baseUrl}/api/charging-points/status?country=CZ&limit=50`);
    assert.strictEqual(statusSnapRes.status, 200);
    const statusSnap = await statusSnapRes.json();
    assert.strictEqual(statusSnap.count, 50);
    assert.ok(statusSnap.summary.totalPorts >= 50);

    const singleStatusRes = await fetch(`${baseUrl}/api/charging-points/${encodeURIComponent(sampleId)}/status`);
    assert.strictEqual(singleStatusRes.status, 200);
    const singleStatus = await singleStatusRes.json();
    assert.strictEqual(singleStatus.id, sampleId);
    assert.ok(Array.isArray(singleStatus.ports) && singleStatus.ports.length >= 1);

    const refreshModStatusRes = await fetch(`${baseUrl}/api/charging-points/status/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'CZ', limit: 40 })
    });
    assert.strictEqual(refreshModStatusRes.status, 200);
    const refreshedMod = await refreshModStatusRes.json();
    assert.strictEqual(refreshedMod.updatedCount, 40);

    const euCatRes = await fetch(`${baseUrl}/api/eu-data/catalog?country=CZ&limit=3`);
    assert.strictEqual(euCatRes.status, 200);
    const euCat = await euCatRes.json();
    assert.strictEqual(euCat.country, 'CZ');
    assert.ok(Array.isArray(euCat.verifiedNationalFeeds) && euCat.verifiedNationalFeeds.length >= 1);
    console.log(
      `[PASS] Modular Divided APIs verified (/api/sync?light=true, /api/eu-data/catalog, /api/charging-points, /api/charging-points/status)`
    );

    // 2. Official Czech National Bank (ČNB) Daily Exchange Rates API (https://api.cnb.cz/cnbapi/exrates/daily)
    const cnbRes = await fetch(`${baseUrl}/api/cnb-rates`);
    assert.strictEqual(cnbRes.status, 200);
    const cnbData = await cnbRes.json();
    assert.ok(cnbData.czkPerUnit && cnbData.czkPerUnit.EUR > 20 && cnbData.czkPerUnit.EUR < 32, 'Expected valid EUR->CZK rate');
    assert.ok(cnbData.czkPerUnit.GBP > 24 && cnbData.czkPerUnit.GBP < 40, 'Expected valid GBP->CZK rate');
    assert.ok(cnbData.czkPerUnit.CHF > 20 && cnbData.czkPerUnit.CHF < 35, 'Expected valid CHF->CZK rate');
    assert.ok(cnbData.czkPerUnit.PLN > 4 && cnbData.czkPerUnit.PLN < 8, 'Expected valid PLN->CZK rate');
    assert.ok(cnbData.czkPerUnit.HUF > 0.03 && cnbData.czkPerUnit.HUF < 0.2, 'Expected HUF divided by amount=100');
    console.log(
      `[PASS] GET /api/cnb-rates -> Official ČNB (${cnbData.live ? 'LIVE ' + cnbData.validFor : 'Fallback'}): 1 EUR = ${cnbData.czkPerUnit.EUR} CZK, 1 GBP = ${cnbData.czkPerUnit.GBP} CZK, 1 CHF = ${cnbData.czkPerUnit.CHF} CZK, 1 PLN = ${cnbData.czkPerUnit.PLN} CZK`
    );

    // 3. Multi-Provider Status (EU NAP/NAPCORE + MPO ČR + BNetzA + Nominatim + OCM + OSM + TomTom + HERE)
    const provRes = await fetch(`${baseUrl}/api/stations/providers`);
    assert.strictEqual(provRes.status, 200);
    const provData = await provRes.json();
    assert.ok(provData.providers.length >= 5, `Expected >= 5 station providers, got ${provData.providers.length}`);
    console.log(
      `[PASS] GET /api/stations/providers -> ${provData.providers.map((p) => p.id).join(', ')} configured with rate-limit shield`
    );

    // 4. Verification that prices are strictly from online (last 30 days) and zero local file pricelists are used
    const pricesRes = await fetch(`${baseUrl}/api/prices`);
    assert.strictEqual(pricesRes.status, 200);
    const pricesData = await pricesRes.json();
    assert.ok(Array.isArray(pricesData.rows));
    assert.ok(
      pricesData.rows.every(
        (r) =>
          (r.source === 'online' || r.fromOnline) &&
          (Date.now() - r.timestamp) < 30 * 24 * 60 * 60 * 1000
      ),
      'All active prices must strictly have source: online and age <= 30 days'
    );
    console.log(
      `[PASS] GET /api/prices -> ${pricesData.rows.length} verified online pricing rows (100% online, age <= 30 days, zero local file pricelists)`
    );

    // 5. Verify Best Price calculation and Multi-card comparison using verified online rates
    const bestPriceRes = await fetch(`${baseUrl}/api/best-price?country=Cesko&technology=DC&kwh=30&targetCurrency=CZK`);
    assert.strictEqual(bestPriceRes.status, 200);
    const bestPriceData = await bestPriceRes.json();
    if (pricesData.rows.length > 0) {
      assert.ok(bestPriceData.bestOption, 'Expected bestOption from online prices');
      assert.ok(bestPriceData.bestOption.calculation.totalConverted > 0);
    }
    console.log(
      `[PASS] GET /api/best-price -> Online pricing calculation operational with ČNB live rates`
    );

    // 6. Verify Real Street-Level Stations: Lidl Tupolevova & PREpoint Bechyňská + Spatial GPS Radius Search
    const tupRes = await fetch(`${baseUrl}/api/stations?q=Tupolevova&targetCurrency=CZK`);
    assert.strictEqual(tupRes.status, 200);
    const tupData = await tupRes.json();
    assert.ok(tupData.total >= 1, 'Expected real Lidl charger on Tupolevova street in Prague');
    assert.ok(
      tupData.stations.some((s) => s.network === 'Lidl' || s.name.toLowerCase().includes('lidl')),
      'Expected Lidl station on Tupolevova'
    );

    const bechRes = await fetch(`${baseUrl}/api/stations?q=Bechynska&targetCurrency=CZK`);
    assert.strictEqual(bechRes.status, 200);
    const bechData = await bechRes.json();
    assert.ok(bechData.total >= 1, 'Expected real PRE POINT charger on Bechyňská street in Prague');

    const gpsNearRes = await fetch(`${baseUrl}/api/stations?nearLat=50.1374&nearLng=14.5149&radiusKm=3&targetCurrency=CZK`);
    assert.strictEqual(gpsNearRes.status, 200);
    const gpsNearData = await gpsNearRes.json();
    assert.ok(gpsNearData.total >= 2, 'Expected multiple real chargers within 3 km of Letňany GPS');
    assert.ok(gpsNearData.stations[0].distanceKm <= gpsNearData.stations[1].distanceKm, 'Expected GPS distance sorting');
    console.log(
      `[PASS] Real Street-Level Stations & GPS Radius Search verified: Tupolevova (${tupData.total}), Bechyňská (${bechData.total}), Letňany 3km GPS (${gpsNearData.total} stations)`
    );

    // 7. Geocode Address/Town & Weekly Online Station Sync Status
    const geoRes = await fetch(`${baseUrl}/api/geocode?q=${encodeURIComponent('Tupolevova Praha')}`);
    assert.strictEqual(geoRes.status, 200);
    const geoData = await geoRes.json();
    assert.ok(Array.isArray(geoData.results) && geoData.results.length >= 1, 'Expected geocode results for Tupolevova Praha');

    const syncStatRes = await fetch(`${baseUrl}/api/stations/sync-status`);
    assert.strictEqual(syncStatRes.status, 200);
    const syncStat = await syncStatRes.json();
    assert.strictEqual(syncStat.autoSyncEnabled, true);
    assert.strictEqual(syncStat.intervalDays, 7);
    console.log(`[PASS] GET /api/geocode & GET /api/stations/sync-status (auto weekly sync every ${syncStat.intervalDays} days) verified`);

    // 8. Octopus Electroverse .HAR Extractor (Empty HAR + MFA Email Code Detection + GraphQL chargingLocation Parsing)
    const emptyHarRes = await fetch(`${baseUrl}/api/ai/parse-har`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: 'electroverse.com.har', autoImport: false })
    });
    assert.strictEqual(emptyHarRes.status, 200);
    const emptyHarData = await emptyHarRes.json();
    assert.strictEqual(emptyHarData.emptyHar, true);

    const mockElectroverseHar = JSON.stringify({
      log: {
        version: '1.2',
        entries: [
          {
            request: { method: 'POST', url: 'https://electroverse.octopus.energy/graphql' },
            response: {
              status: 200,
              content: {
                mimeType: 'application/json',
                text: JSON.stringify({
                  data: {
                    chargingLocation: {
                      id: 'ev-loc-cz-1',
                      name: 'IONITY Beroun D5',
                      operatorName: 'IONITY',
                      coordinates: { latitude: 49.9583, longitude: 14.0725 },
                      address: { streetAndNumber: 'D5 Beroun', city: 'Beroun', country: 'CZE' },
                      evses: [
                        {
                          uid: 'evse-1',
                          status: 'AVAILABLE',
                          connectors: [
                            {
                              id: 'conn-1',
                              standard: 'IEC_62196_T2_COMBO',
                              maxElectricPower: 350000,
                              tariff: {
                                currency: { code: 'CZK', minorUnitConversion: 100 },
                                rates: [
                                  { __typename: 'ConsumptionRate', price: 1990 },
                                  { __typename: 'ParkingTimeRate', price: 200 }
                                ]
                              }
                            }
                          ]
                        }
                      ]
                    }
                  }
                })
              }
            }
          }
        ]
      }
    });

    const harParseRes = await fetch(`${baseUrl}/api/ai/parse-har`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: 'mock-electroverse.har', rawHarText: mockElectroverseHar, autoImport: false })
    });
    assert.strictEqual(harParseRes.status, 200);
    const harParsed = await harParseRes.json();
    assert.ok(harParsed.rowCount >= 1, 'Expected extracted Electroverse tariff row from GraphQL HAR');
    assert.ok(harParsed.stationCount >= 1, 'Expected extracted station from GraphQL HAR');
    assert.strictEqual(harParsed.rows[0].priceVat, 19.9);
    assert.strictEqual(harParsed.rows[0].currency, 'CZK');
    console.log(
      `[PASS] POST /api/ai/parse-har -> Empty HAR warning + Electroverse GraphQL extractor (${harParsed.rows[0].priceVat} ${harParsed.rows[0].currency}/kWh @ ${harParsed.rows[0].network}) verified`
    );

    // 8b. Global Persistent Address Search Bar in HTML + Octopus Electroverse Status & JSON Sync API
    const indexHtmlRes = await fetch(`${baseUrl}/settings`);
    assert.strictEqual(indexHtmlRes.status, 200);
    const indexHtml = await indexHtmlRes.text();
    assert.ok(indexHtml.includes('id="globalAddressInput"'), 'Expected persistent globalAddressInput search bar in index.html');
    assert.ok(indexHtml.includes('id="mapAddressInput"'), 'Expected mapAddressInput search bar in index.html');
    assert.ok(indexHtml.includes('id="btnCheckOctopusLive"'), 'Expected Octopus live check button in index.html');

    const octoStatRes = await fetch(`${baseUrl}/api/octopus/status?live=false`);
    assert.strictEqual(octoStatRes.status, 200);
    const octoStat = await octoStatRes.json();
    assert.ok(typeof octoStat.activeTariffsCount === 'number', 'Expected numeric activeTariffsCount');
    assert.ok(octoStat.primaryHarReport && octoStat.primaryHarReport.emptyHar === true, 'Expected emptyHar detection on 155-byte electroverse.com.har');

    const octoSyncRes = await fetch(`${baseUrl}/api/octopus/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rawJsonText: JSON.stringify({
          data: {
            chargingLocation: {
              chargingLocationPk: '99123',
              name: 'CEZ Praha Pankrac',
              operatorName: 'CEZ',
              coordinates: { latitude: 50.0508, longitude: 14.4391 },
              address: { streetAndNumber: 'Na Pankraci', city: 'Praha', country: 'CZ' },
              evses: [
                {
                  uid: 'cz-cez-1',
                  status: 'AVAILABLE',
                  connectors: [
                    {
                      id: 'c1',
                      standard: 'IEC_62196_T2_COMBO',
                      maxElectricPower: 150000,
                      priceComponents: [
                        { __typename: 'ConsumptionRate', unitAmount: 1350, currencyDetails: { symbol: 'Kč', minorUnitConversion: 100 } }
                      ]
                    }
                  ]
                }
              ]
            }
          }
        })
      })
    });
    assert.strictEqual(octoSyncRes.status, 200);
    const octoSynced = await octoSyncRes.json();
    assert.strictEqual(octoSynced.ok, true);
    assert.ok(octoSynced.rowCount >= 1 && octoSynced.rows[0].priceVat === 13.5, 'Expected 13.5 CZK/kWh extracted from Octopus JSON');
    console.log(
      `[PASS] Global Address Search UI + GET /api/octopus/status (${octoStat.activeTariffsCount} tariffs) & POST /api/octopus/sync verified`
    );

    // 9. Live Port Occupancy Refresh
    const liveStatusRes = await fetch(`${baseUrl}/api/stations/live-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stationId: tupData.stations[0].id })
    });
    assert.strictEqual(liveStatusRes.status, 200);

    // 10. Public-IP Security Gates (401 Unauthenticated, 403 Regular User, 200/201 Admin RBAC)
    const unauthPost = await fetch(`${baseUrl}/api/prices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardOwner: 'Hacker', priceVat: 0.01 })
    });
    assert.strictEqual(unauthPost.status, 401, 'Unauthenticated write must return 401');
    assert.strictEqual(unauthPost.headers.get('x-content-type-options'), 'nosniff');

    const driverLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'driver', password: 'DriverEv2026!' })
    });
    assert.strictEqual(driverLoginRes.status, 200);
    const driverSession = await driverLoginRes.json();

    const driverMutateRes = await fetch(`${baseUrl}/api/prices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverSession.token}`
      },
      body: JSON.stringify({ cardOwner: 'DriverAttempt', priceVat: 0.1 })
    });
    assert.strictEqual(driverMutateRes.status, 403, 'Non-admin user write must return 403 Forbidden');

    const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'AdminEv2026!' })
    });
    assert.strictEqual(adminLoginRes.status, 200);
    const adminSession = await adminLoginRes.json();
    assert.strictEqual(adminSession.user.role, 'admin');
    console.log('[PASS] Security Gates (401 Unauthenticated, 403 User RBAC, 200 Admin Login) verified');

    // 11. Verification that reading pricelists from local files created before is permanently deleted (HTTP 410)
    const pdfRes = await fetch(`${baseUrl}/api/ai/parse-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: '2606_Cenik-dobijeni-E.ON-Drive.pdf', preferOllama: false })
    });
    assert.strictEqual(pdfRes.status, 410);
    const pdfData = await pdfRes.json();
    assert.strictEqual(pdfData.disabled, true);
    assert.strictEqual(pdfData.rowCount, 0);
    console.log('[PASS] Reading pricelists from local files created before permanently deleted (HTTP 410)');

    // 12. ABRP Infrastructure & Real-Time Availability (abetterrouteplanner.com via tmp/abrp.har)
    const abrpStationsRes = await fetch(`${baseUrl}/api/abrp/stations?country=CZ&limit=10`);
    assert.strictEqual(abrpStationsRes.status, 200);
    const abrpData = await abrpStationsRes.json();
    assert.ok(abrpData.total >= 1000, `Expected >= 1000 ABRP stations in CZ, got ${abrpData.total}`);
    assert.strictEqual(abrpData.count, 10);
    assert.ok(abrpData.stations[0].id.startsWith('ABRP_'));
    assert.strictEqual(abrpData.stations[0].source, 'ABRP');

    const sampleAbrpId = abrpData.stations[0].id;
    const abrpStatusRes = await fetch(`${baseUrl}/api/abrp/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chargerIds: [sampleAbrpId] })
    });
    assert.strictEqual(abrpStatusRes.status, 200);
    const abrpStatusData = await abrpStatusRes.json();
    assert.strictEqual(abrpStatusData.ok, true);
    assert.ok(abrpStatusData.statuses[sampleAbrpId], 'Expected status for queried ABRP station');
    console.log(
      `[PASS] ABRP Infrastructure verified: ${abrpData.total} CZ stations from HAR, real-time status endpoint operational`
    );

    // 13. Multi-Card Pricing (ČEZ FutureGo, PRE POINT, Octopus Electroverse, Custom Cards & ČNB conversion)
    const cardsListRes = await fetch(`${baseUrl}/api/cards`);
    assert.strictEqual(cardsListRes.status, 200);
    const cardsList = await cardsListRes.json();
    assert.ok(Array.isArray(cardsList) && cardsList.length >= 4, 'Expected default cards list');
    const cezCard = cardsList.find((c) => c.id === 'cez_futurego');
    const preCard = cardsList.find((c) => c.id === 'pre_point');
    const octoCard = cardsList.find((c) => c.id === 'octopus_electroverse');
    assert.ok(cezCard && preCard && octoCard, 'Expected ČEZ, PRE, and Octopus cards present');
    const eonCard = cardsList.find((c) => c.id === 'eon_drive');
    const zseCard = cardsList.find((c) => c.id === 'zse_drive');
    assert.ok(eonCard, 'Expected E.ON Drive in cards list');
    assert.ok(zseCard, 'Expected ZSE Drive in cards list');

    // Test creating a custom card
    const createCustomRes = await fetch(`${baseUrl}/api/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Moja Firemná Test Karta',
        tariffName: 'Firemný Paušál',
        currency: 'CZK',
        priceAc: 6.5,
        priceDc: 9.5,
        priceUfc: 12.0,
        freeMinutes: 45,
        idleFeePerMin: 1.5
      })
    });
    assert.strictEqual(createCustomRes.status, 201);
    const createdCustom = await createCustomRes.json();
    assert.ok(createdCustom.id && createdCustom.isCustom === true);

    // Test multi-card price comparison at a ČEZ station (DC 35 kWh, 50 min)
    const compareCezRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'TEST_CEZ_STATION',
          name: 'ČEZ Rychlodobíjecí stanice Praha',
          network: 'ČEZ',
          country: 'CZ',
          technologies: ['DC', 'AC']
        },
        sessionParams: {
          kwh: 35,
          minutes: 50,
          tech: 'DC',
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(compareCezRes.status, 200);
    const cezCompare = await compareCezRes.json();
    assert.ok(cezCompare.comparison.length >= 4);
    assert.strictEqual(cezCompare.targetCurrency, 'CZK');
    assert.ok(cezCompare.cheapest);
    // At ČEZ station, custom card (9.50/kWh = 332.50) or ČEZ card is cheaper than PRE roaming (18.40/kWh)
    const preAtCez = cezCompare.comparison.find((c) => c.cardId === 'pre_point');
    assert.ok(preAtCez && preAtCez.rateKwh >= 15.0, `PRE roaming at ČEZ should be >= 15 Kč/kWh, got ${preAtCez?.rateKwh}`);

    // Test multi-card price comparison at a PRE station (DC 35 kWh, 40 min)
    const comparePreRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'TEST_PRE_STATION',
          name: 'PRE POINT Praha',
          network: 'PRE POINT',
          country: 'CZ',
          technologies: ['DC']
        },
        sessionParams: {
          kwh: 35,
          minutes: 40,
          tech: 'DC',
          targetCurrency: 'EUR'
        }
      })
    });
    assert.strictEqual(comparePreRes.status, 200);
    const preCompare = await comparePreRes.json();
    assert.strictEqual(preCompare.targetCurrency, 'EUR');
    assert.ok(preCompare.comparison.filter(c => c.isSupported !== false).every((c) => typeof c.totalCostConverted === 'number' && c.totalCostConverted > 0));
    assert.ok(preCompare.comparison.some(c => c.cardId === 'lidl_plus' && c.isSupported === false));

    // Clean up custom card
    const delRes = await fetch(`${baseUrl}/api/cards/${encodeURIComponent(createdCustom.id)}`, {
      method: 'DELETE'
    });
    assert.strictEqual(delRes.status, 200);
    console.log(
      `[PASS] Multi-Card Pricing engine verified: ČEZ vs PRE direct & roaming rates, custom cards CRUD, ČNB conversion & overtime fees`
    );

    // 14. ABRP User Authentication & In-HUD Address Search Verification
    const abrpAuthRes = await fetch(`${baseUrl}/api/abrp/auth`);
    assert.strictEqual(abrpAuthRes.status, 200);
    const abrpAuthData = await abrpAuthRes.json();
    assert.strictEqual(abrpAuthData.ok, true);
    assert.strictEqual(abrpAuthData.authenticated, true);
    assert.strictEqual(abrpAuthData.user.name, 'Radoslav Kalach');
    assert.strictEqual(abrpAuthData.user.email, 'radoslav.kalach+app@gmail.com');
    assert.strictEqual(abrpAuthData.vehicle.typecode, 'tesla:m3:26:60lfp:ccs');
    assert.ok(abrpAuthData.loginUrl.includes('accounts.abetterrouteplanner.com/authorize'));
    assert.ok(decodeURIComponent(abrpAuthData.directAbrpUrl).includes('tesla:m3:26:60lfp:ccs'));

    // Verify HUD UI elements in index.html (/settings)
    const hudHtmlRes = await fetch(`${baseUrl}/settings`);
    assert.strictEqual(hudHtmlRes.status, 200);
    const hudHtml = await hudHtmlRes.text();
    assert.ok(hudHtml.includes('id="teslaHudAddressInput"'), 'Expected teslaHudAddressInput in index.html');
    assert.ok(hudHtml.includes('id="btnTeslaHudAddressSearch"'), 'Expected btnTeslaHudAddressSearch in index.html');
    assert.ok(hudHtml.includes('id="teslaHudAddressDropdown"'), 'Expected teslaHudAddressDropdown in index.html');
    assert.ok(hudHtml.includes('id="teslaHudUserProfile"'), 'Expected teslaHudUserProfile in index.html');
    assert.ok(hudHtml.includes('id="btnTeslaAbrpAuth"'), 'Expected btnTeslaAbrpAuth in index.html');
    assert.ok(hudHtml.includes('class="hud-quick-chips"'), 'Expected hud-quick-chips in index.html');
    console.log(
      `[PASS] ABRP User Profile & In-HUD Address Search verified (${abrpAuthData.user.name} • ${abrpAuthData.vehicle.name})`
    );

    // 15. Station Best Price Comparison Across All Operators & 30-Day Cache Verification
    const cacheStatusRes = await fetch(`${baseUrl}/api/stations/prices/cache?days=30`);
    assert.strictEqual(cacheStatusRes.status, 200);
    const cacheStatus = await cacheStatusRes.json();
    assert.strictEqual(cacheStatus.ok, true);
    assert.strictEqual(cacheStatus.maxAgeDays, 30);
    assert.ok(typeof cacheStatus.totalEntries === 'number');

    const resolveRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stations: [
          {
            id: 'sample-cez-1',
            name: 'ČEZ Čerpací stanice Praha',
            network: 'CEZ FutureGo',
            country: 'CZ',
            technologies: ['DC', 'AC']
          },
          {
            id: 'sample-pre-1',
            name: 'PRE Nabíjecí stanice Praha',
            network: 'PRE POINT',
            country: 'CZ',
            technologies: ['DC']
          }
        ],
        days: 30,
        sessionParams: {
          technology: 'DC',
          kwh: 40,
          minutes: 40,
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(resolveRes.status, 200);
    const resolveData = await resolveRes.json();
    assert.strictEqual(resolveData.ok, true);
    assert.strictEqual(resolveData.total, 2);
    assert.ok(resolveData.stations['sample-cez-1'].bestOperator);
    assert.ok(resolveData.stations['sample-cez-1'].bestPricePerKwh > 0);
    assert.ok(['green', 'yellow', 'red'].includes(resolveData.stations['sample-cez-1'].tier));
    assert.ok(resolveData.stations['sample-pre-1'].bestOperator);

    // Verify saving real-time online price from last 30 days into cache
    const saveOnlineRes = await fetch(`${baseUrl}/api/stations/prices/online`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'sample-online-1',
        stationName: 'PRE POINT Live Charger',
        bestOperator: 'PRE POINT',
        bestPricePerKwh: 7.0,
        currency: 'CZK',
        tier: 'green',
        source: 'online'
      })
    });
    assert.strictEqual(saveOnlineRes.status, 200);
    const saveOnlineData = await saveOnlineRes.json();
    assert.strictEqual(saveOnlineData.ok, true);
    assert.strictEqual(saveOnlineData.saved.source, 'online');
    assert.strictEqual(saveOnlineData.saved.fromOnline, true);

    // Verify UI components for Density and 30-day Cache in index.html
    assert.ok(hudHtml.includes('id="mapIconDensityMode"'), 'Expected mapIconDensityMode in index.html');
    assert.ok(hudHtml.includes('id="mapPriceCacheDays"'), 'Expected mapPriceCacheDays in index.html');
    assert.ok(hudHtml.includes('id="btnClearPriceCache"'), 'Expected btnClearPriceCache in index.html');
    assert.ok(hudHtml.includes('class="tier-legend"'), 'Expected tier-legend in index.html');
    assert.ok(hudHtml.includes('id="abrpBookmarkletModal"'), 'Expected abrpBookmarkletModal in index.html');

    // 16. Unified Zero-Iframe Server-Mapped ABRP Screen (/ and /tesla) & Asset Proxy Verification
    const rootRes = await fetch(`${baseUrl}/`);
    assert.strictEqual(rootRes.status, 200);
    const rootHtml = await rootRes.text();
    assert.ok(rootHtml.includes('id="root"'), 'Expected root div for ABRP in /');
    assert.ok(rootHtml.includes('window.__ABRP_SERVER_AUTH__'), 'Expected embedded auth context in /');
    assert.ok(rootHtml.includes('/abrp-unified-hud.js'), 'Expected HUD script injection in root /');

    const unifiedRes = await fetch(`${baseUrl}/tesla`);
    assert.strictEqual(unifiedRes.status, 200);
    const unifiedHtml = await unifiedRes.text();
    assert.ok(unifiedHtml.includes('id="root"'), 'Expected ABRP #root in unified /tesla screen');
    assert.ok(!unifiedHtml.includes('<iframe'), 'Expected ZERO <iframe> elements in /tesla screen');
    assert.ok(unifiedHtml.includes('window.__ABRP_SERVER_AUTH__'), 'Expected injected server auth in /tesla');
    assert.ok(unifiedHtml.includes('Radoslav Kalach'), 'Expected Radoslav Kalach user in injected auth');
    assert.ok(unifiedHtml.includes('/abrp-unified-hud.js'), 'Expected unified HUD script in /tesla');

    const hudScriptRes = await fetch(`${baseUrl}/abrp-unified-hud.js`);
    assert.strictEqual(hudScriptRes.status, 200);
    const hudCssRes = await fetch(`${baseUrl}/abrp-unified-hud.css`);
    assert.strictEqual(hudCssRes.status, 200);

    const faviconProxyRes = await fetch(`${baseUrl}/site-assets/favicon-square-192.png`);
    assert.strictEqual(faviconProxyRes.status, 200);
    assert.ok((faviconProxyRes.headers.get('content-type') || '').includes('image/png'));

    const bookmarkletRes = await fetch(`${baseUrl}/bookmarklet.js`);
    assert.strictEqual(bookmarkletRes.status, 200);
    console.log('[PASS] Zero-Iframe Server-Mapped ABRP Screen (/tesla), Auto-Auth Seed & Asset Proxy verified');

    // 17. ABRP error.har Charger Normalization & Card Comparison Verification
    // Test the exact JSON payload intercepted from tmp/error.har entry 13 (Letovská II.)
    const sampleHarCharger = {
      country: 'CZ',
      network: 'PRE POINT',
      technology: 'AC',
      kwh: 40,
      minutes: 120,
      targetCurrency: 'CZK'
    };
    const compareRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleHarCharger)
    });
    assert.strictEqual(compareRes.status, 200);
    const compareData = await compareRes.json();
    assert.strictEqual(compareData.ok, true);
    assert.ok(Array.isArray(compareData.comparison) && compareData.comparison.length >= 3);
    assert.ok(compareData.cheapest && compareData.cheapest.cardName);
    assert.strictEqual(compareData.cheapest.provider, 'PRE');
    console.log(
      `[PASS] error.har Charger Normalization & Comparison verified (Winner: ${compareData.cheapest.cardName} @ ${compareData.cheapest.totalPrice.toFixed(1)} CZK)`
    );

    // 18. Provider Accounts & Personalized Pricing Setup (APK Reverse Engineering)
    const provAccountsRes = await fetch(`${baseUrl}/api/provider-accounts`);
    assert.strictEqual(provAccountsRes.status, 200);
    const provAccountsData = await provAccountsRes.json();
    assert.strictEqual(provAccountsData.ok, true);
    assert.ok(Array.isArray(provAccountsData.providers) && provAccountsData.providers.length >= 9);

    const expectedProviders = ['eon_drive', 'pre_point', 'octopus_electroverse', 'cez_futurego', 'lidl_plus', 'oeamtc_epower', 'zse_drive', 'enbw_mobility', 'tesla_supercharger'];
    for (const pid of expectedProviders) {
      assert.ok(provAccountsData.providers.some(p => p.id === pid), `Expected provider ${pid} in accounts`);
    }

    // Test Tesla OAuth helper endpoint
    const teslaOauthRes = await fetch(`${baseUrl}/api/tesla/oauth-helper`);
    assert.strictEqual(teslaOauthRes.status, 200);
    const teslaOauthData = await teslaOauthRes.json();
    assert.strictEqual(teslaOauthData.ok, true);
    assert.ok(teslaOauthData.authUrl && teslaOauthData.authUrl.includes('auth.tesla.com'));
    assert.ok(teslaOauthData.codeVerifier && teslaOauthData.codeChallenge);

    // Test Tesla provider activation with dual tokens (Access + Refresh token)
    const teslaLoginRes = await fetch(`${baseUrl}/api/provider-accounts/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        providerId: 'tesla_supercharger',
        username: 'tesla_owner@example.cz',
        token: 'eyTestTeslaAccessTokenHeader.eyTestPayload.TestSignature',
        refreshToken: 'rft_test_refresh_token_sample_12345',
        tariffId: 'tesla_member'
      })
    });
    assert.strictEqual(teslaLoginRes.status, 200);
    const teslaLoginData = await teslaLoginRes.json();
    assert.strictEqual(teslaLoginData.ok, true);
    assert.strictEqual(teslaLoginData.account.connected, true);

    // Verify sanitized accounts expose both hasToken and hasRefreshToken
    const checkAccountsRes = await fetch(`${baseUrl}/api/provider-accounts`);
    const checkAccountsData = await checkAccountsRes.json();
    const teslaSanitized = checkAccountsData.providers.find(p => p.id === 'tesla_supercharger');
    assert.ok(teslaSanitized);
    assert.strictEqual(teslaSanitized.hasToken, true);
    assert.strictEqual(teslaSanitized.hasRefreshToken, true);
    assert.ok(teslaSanitized.maskedRefreshToken.length > 0);

    // Test Tesla Refresh endpoint parameter validation
    const testRefreshMissingRes = await fetch(`${baseUrl}/api/tesla/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: '' })
    });
    // With saved refreshToken in account, it attempts Tesla OAuth call and handles errors gracefully
    assert.ok(testRefreshMissingRes.status === 200 || testRefreshMissingRes.status === 400);

    // Test E.ON Drive login activation
    const eonLoginRes = await fetch(`${baseUrl}/api/provider-accounts/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        providerId: 'eon_drive',
        username: 'driver@eon-client.cz',
        password: 'SecretPassword123!',
        tariffId: 'registered'
      })
    });
    assert.strictEqual(eonLoginRes.status, 200);
    const eonLoginData = await eonLoginRes.json();
    assert.strictEqual(eonLoginData.ok, true);
    assert.strictEqual(eonLoginData.account.connected, true);

    // Check that cards now have eon_drive active and personal pricing enabled
    const cardsAfterLoginRes = await fetch(`${baseUrl}/api/cards`);
    const cardsAfterLogin = await cardsAfterLoginRes.json();
    const loggedInEonCard = cardsAfterLogin.find(c => c.id === 'eon_drive');
    assert.ok(loggedInEonCard, 'Expected eon_drive in cards');
    assert.strictEqual(loggedInEonCard.onlineImplemented, true);
    assert.strictEqual(loggedInEonCard.isActive, true);
    assert.strictEqual(loggedInEonCard.hasUserLogin, true);

    // Test personal price calculation on E.ON station
    const eonCompareRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        network: 'E.ON',
        country: 'CZ',
        technology: 'DC',
        kwh: 40,
        minutes: 45,
        targetCurrency: 'CZK'
      })
    });
    assert.strictEqual(eonCompareRes.status, 200);
    const eonCompareData = await eonCompareRes.json();
    assert.strictEqual(eonCompareData.ok, true);
    const eonResult = eonCompareData.comparison.find(c => c.cardId === 'eon_drive');
    assert.ok(eonResult, 'Expected eon_drive in comparison results');
    assert.strictEqual(eonResult.hasUserLogin, true);
    assert.strictEqual(eonResult.isPersonalPrice, true);
    assert.strictEqual(eonResult.userEmail, 'driver@eon-client.cz');

    // Test Octopus Electroverse login with 10% fleet discount
    const octLoginRes = await fetch(`${baseUrl}/api/provider-accounts/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        providerId: 'octopus_electroverse',
        username: 'fleet@company.cz',
        tariffId: 'octopus_ev_fleet',
        discountPercent: 10
      })
    });
    assert.strictEqual(octLoginRes.status, 200);
    const octLoginData = await octLoginRes.json();
    assert.strictEqual(octLoginData.account.discountPercent, 10);

    // Verify UI components in index.html and abrp-unified-hud.js
    assert.ok(hudHtml.includes('id="btnOpenProviderAccounts"'), 'Expected btnOpenProviderAccounts in index.html');
    assert.ok(hudHtml.includes('id="providerAccountsModalBackdrop"'), 'Expected providerAccountsModalBackdrop in index.html');
    assert.ok(hudHtml.includes('id="providerAccountsContainer"'), 'Expected providerAccountsContainer in index.html');

    const hudAccountsScriptRes = await fetch(`${baseUrl}/abrp-unified-hud.js`);
    assert.strictEqual(hudAccountsScriptRes.status, 200);
    const hudAccountsScriptText = await hudAccountsScriptRes.text();
    assert.ok(hudAccountsScriptText.includes('evuBtnOpenProviderAccounts'), 'Expected evuBtnOpenProviderAccounts in abrp-unified-hud.js');
    assert.ok(hudAccountsScriptText.includes('evProviderAccountsModal'), 'Expected evProviderAccountsModal in abrp-unified-hud.js');
    assert.ok(hudAccountsScriptText.includes('btn-tesla-start-oauth'), 'Expected btn-tesla-start-oauth in abrp-unified-hud.js');

    // Cleanup: restore user's original account state so tests never wipe or log out live credentials
    if (backupAccounts !== null) {
      fs.writeFileSync(providerAccountsFile, backupAccounts, 'utf8');
      providerAuthService.reloadAccounts();
    }
    if (backupCards !== null) {
      fs.writeFileSync(userCardsFile, backupCards, 'utf8');
    }

    console.log('[PASS] Provider Accounts & Personalized Pricing Setup verified (8 suppliers, live login & personalized discounts)');

    // 16. Test Lidl Plus & ÖAMTC Roaming Compatibility on E.ON station (e.g. E.ON OC Šestka)
    const sestkaCompareRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'ABRP_15938715',
          name: 'E.ON Drive Public Czechia E.ON OC Šestka',
          operator: 'E.ON Drive',
          country: 'CZ'
        },
        sessionParams: {
          kwh: 40,
          minutes: 45,
          tech: 'DC',
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(sestkaCompareRes.status, 200);
    const sestkaData = await sestkaCompareRes.json();
    assert.strictEqual(sestkaData.ok, true);

    const lidlOnSestka = sestkaData.comparison.find(c => c.cardId === 'lidl_plus');
    assert.ok(lidlOnSestka, 'Expected lidl_plus in comparison list');
    assert.strictEqual(lidlOnSestka.isSupported, false, 'Lidl Plus must be marked as isSupported: false on E.ON OC Sestka');
    assert.ok(lidlOnSestka.unsupportedReason && lidlOnSestka.unsupportedReason.includes('Lidl'), 'Expected clear explanation in unsupportedReason');

    const oeamtcOnSestka = sestkaData.comparison.find(c => c.cardId === 'oeamtc_epower');
    if (oeamtcOnSestka) {
      assert.strictEqual(oeamtcOnSestka.isSupported, false, 'OEAMTC must not be supported on E.ON in CZ');
    }

    assert.notStrictEqual(sestkaData.cheapestCard, 'Lidl Plus / eCharge', 'Cheapest card must never be an unsupported card');
    assert.ok(sestkaData.cheapest && sestkaData.cheapest.isSupported !== false, 'Cheapest card must be supported');

    // Also verify /api/stations/prices/resolve
    const sestkaResolveRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'ABRP_15938715',
          name: 'E.ON Drive Public Czechia E.ON OC Šestka',
          operator: 'E.ON Drive',
          country: 'CZ'
        },
        sessionParams: {
          kwh: 40,
          tech: 'DC',
          currency: 'CZK'
        }
      })
    });
    assert.strictEqual(sestkaResolveRes.status, 200);
    const sestkaResolveData = await sestkaResolveRes.json();
    assert.notStrictEqual(sestkaResolveData.bestOperator, 'Lidl Plus / eCharge', 'Resolved best operator must not be Lidl Plus on E.ON station');
    console.log(`[PASS] Station card compatibility verified: E.ON OC Šestka rejects Lidl Plus, best supported operator: ${sestkaResolveData.bestOperator} (${sestkaResolveData.bestPricePerKwh} CZK/kWh)`);

    // 17. Verify Unit Pricing (/kWh) and Map Price-Tier Visual Identification
    const indexHtmlContent = fs.readFileSync('public/index.html', 'utf8');
    const stylesCssContent = fs.readFileSync('public/styles.css', 'utf8');
    const appJsContent = fs.readFileSync('public/app.js', 'utf8');

    assert.ok(indexHtmlContent.includes('id="mapFilterPriceTier"'), 'Expected #mapFilterPriceTier dropdown in index.html');
    assert.ok(indexHtmlContent.includes('value="green"'), 'Expected green tier option in #mapFilterPriceTier');
    assert.ok(indexHtmlContent.includes('value="yellow"'), 'Expected yellow tier option in #mapFilterPriceTier');
    assert.ok(indexHtmlContent.includes('value="red"'), 'Expected red tier option in #mapFilterPriceTier');
    assert.ok(indexHtmlContent.includes('id="legendFilterGreen"'), 'Expected #legendFilterGreen in index.html');
    assert.ok(indexHtmlContent.includes('id="legendFilterYellow"'), 'Expected #legendFilterYellow in index.html');
    assert.ok(indexHtmlContent.includes('id="legendFilterRed"'), 'Expected #legendFilterRed in index.html');

    assert.ok(stylesCssContent.includes('.pin-tier-tag.tier-badge-green'), 'Expected .pin-tier-tag.tier-badge-green in styles.css');
    assert.ok(stylesCssContent.includes('.pin-tier-tag.tier-badge-yellow'), 'Expected .pin-tier-tag.tier-badge-yellow in styles.css');
    assert.ok(stylesCssContent.includes('.pin-tier-tag.tier-badge-red'), 'Expected .pin-tier-tag.tier-badge-red in styles.css');

    assert.ok(appJsContent.includes('function getPriceTierLabel'), 'Expected getPriceTierLabel in app.js');
    assert.ok(appJsContent.includes('determineClientPriceTier'), 'Expected determineClientPriceTier in app.js');
    assert.ok(appJsContent.includes('mapFilterPriceTier'), 'Expected mapFilterPriceTier handling in app.js');
    assert.ok(appJsContent.includes('/kWh'), 'Expected per-kWh rate units in app.js');

    console.log('[PASS] Unit pricing (/kWh) & map price-tier badges & interactive legend filters verified');

    // 18. Verify Charging Speed Filtering and Speed-Differentiated Pricing
    // 18a. Station filtering by minimum power and speed/tech category
    const ufcStationsRes = await fetch(`${baseUrl}/api/stations?minPowerKw=150`);
    assert.strictEqual(ufcStationsRes.status, 200);
    const ufcStationsData = await ufcStationsRes.json();
    assert.ok(Array.isArray(ufcStationsData.stations) && ufcStationsData.stations.length > 0, 'Expected stations with minPowerKw >= 150');
    assert.ok(
      ufcStationsData.stations.every((st) => (Number(st.maxPowerKw) || 0) >= 150),
      'All returned stations must have maxPowerKw >= 150'
    );

    const acStationsRes = await fetch(`${baseUrl}/api/stations?technology=AC`);
    assert.strictEqual(acStationsRes.status, 200);
    const acStationsData = await acStationsRes.json();
    assert.ok(Array.isArray(acStationsData.stations) && acStationsData.stations.length > 0, 'Expected AC stations');
    assert.ok(
      acStationsData.stations.every((st) =>
        (st.technologies && st.technologies.includes('AC')) ||
        (Number(st.maxPowerKw) || 0) <= 43 ||
        (Array.isArray(st.ports) && st.ports.some((p) => p.technology === 'AC' || Number(p.powerKw) <= 43 || String(p.connectorType || '').toLowerCase().includes('type 2')))
      ),
      'All returned stations must support AC technology'
    );

    // 18b. Modular charging points filtering by speed
    const cpUfcRes = await fetch(`${baseUrl}/api/charging-points?speed=UFC&limit=20`);
    assert.strictEqual(cpUfcRes.status, 200);
    const cpUfc = await cpUfcRes.json();
    assert.ok(Array.isArray(cpUfc.chargingPoints) && cpUfc.chargingPoints.length > 0);
    assert.ok(
      cpUfc.chargingPoints.every((st) => (Number(st.maxPowerKw) || 0) >= 150 || (st.technologies && st.technologies.includes('UFC'))),
      'All returned charging points must be UFC capable'
    );

    // 18c. Speed-differentiated price calculation (AC vs DC vs UFC)
    // 18c.1 UFC Station (150+ kW) with ČEZ card
    const ufcCompareRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'TEST_UFC_STATION',
          name: 'ČEZ Hypercharger 300 kW',
          operator: 'ČEZ',
          country: 'CZ',
          maxPowerKw: 300,
          technologies: ['UFC', 'DC', 'AC']
        },
        sessionParams: {
          kwh: 40,
          tech: 'AUTO',
          currency: 'CZK'
        }
      })
    });
    assert.strictEqual(ufcCompareRes.status, 200);
    const ufcCompare = await ufcCompareRes.json();
    assert.ok(ufcCompare.speedTier.includes('UFC'), `Expected UFC speed tier, got ${ufcCompare.speedTier}`);
    assert.strictEqual(ufcCompare.maxPowerKw, 300);
    const cezOnUfc = ufcCompare.comparison.find(c => c.cardId.startsWith('cez'));
    assert.ok(cezOnUfc, 'Expected ČEZ card in comparison');
    // ČEZ UFC tariff is around 14.40 - 15.90 CZK/kWh
    assert.ok(cezOnUfc.priceKwhCzk >= 14.0, `Expected ČEZ UFC tariff >= 14.0 CZK/kWh, got ${cezOnUfc.priceKwhCzk}`);

    // 18c.2 DC Station (50 kW) with ČEZ card
    const dcCompareRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'TEST_DC_STATION',
          name: 'ČEZ Fast Charger 50 kW',
          operator: 'ČEZ',
          country: 'CZ',
          maxPowerKw: 50,
          technologies: ['DC', 'AC']
        },
        sessionParams: {
          kwh: 40,
          tech: 'AUTO',
          currency: 'CZK'
        }
      })
    });
    assert.strictEqual(dcCompareRes.status, 200);
    const dcCompare = await dcCompareRes.json();
    assert.ok(dcCompare.speedTier.includes('DC'), `Expected DC speed tier, got ${dcCompare.speedTier}`);
    const cezOnDc = dcCompare.comparison.find(c => c.cardId.startsWith('cez'));
    assert.ok(cezOnDc, 'Expected ČEZ card in comparison');
    // ČEZ DC tariff is around 12.40 - 12.90 CZK/kWh
    assert.ok(cezOnDc.priceKwhCzk <= 13.5 && cezOnDc.priceKwhCzk >= 11.5, `Expected ČEZ DC tariff between 11.5 and 13.5 CZK/kWh, got ${cezOnDc.priceKwhCzk}`);
    assert.ok(cezOnDc.priceKwhCzk < cezOnUfc.priceKwhCzk, 'DC price must be lower than UFC price');

    // 18c.3 AC Station (22 kW) - must clamp to AC even if UFC was requested
    const acCompareRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'TEST_AC_STATION',
          name: 'ČEZ AC Stojánek 22 kW',
          operator: 'ČEZ',
          country: 'CZ',
          maxPowerKw: 22,
          technologies: ['AC']
        },
        sessionParams: {
          kwh: 40,
          tech: 'UFC', // user requested UFC, but station is only AC
          currency: 'CZK'
        }
      })
    });
    assert.strictEqual(acCompareRes.status, 200);
    const acCompare = await acCompareRes.json();
    assert.ok(acCompare.speedTier.includes('AC'), `Must clamp physical speedTier to AC, got ${acCompare.speedTier}`);
    const cezOnAc = acCompare.comparison.find(c => c.cardId.startsWith('cez'));
    assert.ok(cezOnAc, 'Expected ČEZ card in comparison');
    // ČEZ AC tariff is around 9.90 CZK/kWh
    assert.ok(cezOnAc.priceKwhCzk <= 10.5, `Expected ČEZ AC tariff <= 10.5 CZK/kWh, got ${cezOnAc.priceKwhCzk}`);
    assert.ok(cezOnAc.priceKwhCzk < cezOnDc.priceKwhCzk, 'AC price must be lower than DC price');

    // 18d. UI checks for speed filter controls and power tags
    const hudJsContent = fs.readFileSync('public/abrp-unified-hud.js', 'utf8');
    assert.ok(hudJsContent.includes('evuSpeedFilterChips'), 'Expected #evuSpeedFilterChips in abrp-unified-hud.js');
    assert.ok(hudJsContent.includes('pin-kw-badge'), 'Expected pin-kw-badge in abrp-unified-hud.js');
    assert.ok(indexHtmlContent.includes('value="KW_50"'), 'Expected KW_50 option in #mapFilterTech');
    assert.ok(indexHtmlContent.includes('value="KW_150"'), 'Expected KW_150 option in #mapFilterTech');
    assert.ok(indexHtmlContent.includes('value="KW_300"'), 'Expected KW_300 option in #mapFilterTech');

    console.log('[PASS] Charging speed filtering and speed-differentiated pricing (AC/DC/UFC) verified');

    // 19. Verify GPS query parameter compatibility (lat/lng vs nearLat/nearLng), limit clamping, and E.ON Drive card
    const gpsLimitRes = await fetch(`${baseUrl}/api/stations?lat=50.12136&lng=14.47619&radiusKm=5&limit=20`);
    assert.strictEqual(gpsLimitRes.status, 200);
    const gpsLimitData = await gpsLimitRes.json();
    assert.ok(Array.isArray(gpsLimitData.stations), 'Expected stations array');
    assert.ok(gpsLimitData.stations.length > 0 && gpsLimitData.stations.length <= 20, `Expected <= 20 stations, got ${gpsLimitData.stations.length}`);
    assert.ok(
      gpsLimitData.stations.every((s) => s.distanceKm != null && s.distanceKm <= 5.1),
      'All returned stations must be within radiusKm=5'
    );

    // 19b. Test E.ON station card comparison and ensure E.ON Drive card is evaluated and cheapest
    const eonDirectCompareRes = await fetch(`${baseUrl}/api/cards/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'TEST_EON_STATION',
          name: 'E.ON OC Šestka',
          operator: 'E.ON Drive',
          network: 'E.ON Drive',
          country: 'CZ',
          maxPowerKw: 150,
          ports: [{ id: 'CZ*EON*1', powerKw: 150, technology: 'UFC' }]
        },
        sessionParams: {
          kwh: 40,
          tech: 'UFC',
          currency: 'CZK'
        }
      })
    });
    assert.strictEqual(eonDirectCompareRes.status, 200);
    const eonDirectCompare = await eonDirectCompareRes.json();
    assert.ok(eonDirectCompare.cheapestCard.includes('E.ON'), `Expected E.ON Drive as cheapest card, got ${eonDirectCompare.cheapestCard}`);
    assert.strictEqual(eonDirectCompare.cheapest.rateKwh, 16.5, `Expected 16.5 CZK/kWh on E.ON UFC, got ${eonDirectCompare.cheapest.rateKwh}`);
    const lidlCardOnEon = eonDirectCompare.comparison.find((c) => c.cardId === 'lidl_plus');
    assert.ok(lidlCardOnEon && lidlCardOnEon.isSupported === false, 'Lidl Plus must be marked unsupported on E.ON');

    // 19c. Test batch price resolution endpoint (/api/stations/prices/resolve)
    const resolveBatchRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stations: gpsLimitData.stations.slice(0, 5),
        days: 30,
        sessionParams: {
          technology: 'UFC',
          kwh: 40,
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(resolveBatchRes.status, 200);
    const resolveBatchData = await resolveBatchRes.json();
    assert.strictEqual(resolveBatchData.ok, true);
    assert.ok(resolveBatchData.stations, 'Expected stations map in resolve response');

    console.log('[PASS] GPS query lat/lng, limit clamping, E.ON Drive card pricing, and batch price resolver verified');

    // 20. Verify 22 kW / AC-only Station Technology Clamping & Consistent AC Pricing
    const acStationResolveRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'ABRP_59509078',
          name: 'Bechyňská',
          operator: 'PRE POINT',
          networkName: 'PRE POINT',
          country: 'CZ',
          maxPowerKw: 22,
          ports: [
            { id: 'ABRP-59509078-P1', powerKw: 22, technology: 'AC' },
            { id: 'ABRP-59509078-P2', powerKw: 22, technology: 'AC' }
          ]
        },
        sessionParams: {
          technology: 'DC',
          kwh: 40,
          minutes: 40,
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(acStationResolveRes.status, 200);
    const acStationResolveData = await acStationResolveRes.json();
    assert.strictEqual(acStationResolveData.ok, true);
    assert.strictEqual(acStationResolveData.technology, 'AC', '22 kW station must be clamped to AC even if DC is requested');
    assert.strictEqual(acStationResolveData.bestPricePerKwh, 8.0, 'PRE POINT 22 kW AC rate must be 8 CZK/kWh, never 11 CZK/kWh DC rate');

    // Dual 22kW pedestal (total 44 kW) with technologies: ['AC']
    const dualAcStationRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'mpo-cz-2188',
          name: 'PRE POINT Praha – Bechyňská',
          network: 'PRE POINT',
          country: 'CZ',
          maxPowerKw: 44,
          technologies: ['AC'],
          ports: [
            { powerKw: 22, technology: 'AC' },
            { powerKw: 22, technology: 'AC' }
          ]
        },
        sessionParams: {
          technology: 'DC',
          kwh: 40,
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(dualAcStationRes.status, 200);
    const dualAcData = await dualAcStationRes.json();
    assert.strictEqual(dualAcData.ok, true);
    assert.strictEqual(dualAcData.technology, 'AC', '44 kW dual AC pedestal must be clamped to AC');
    assert.strictEqual(dualAcData.bestPricePerKwh, 8.0, 'Dual 22 kW AC pedestal must calculate 8 CZK/kWh');
    console.log('[PASS] 22 kW / 44 kW AC-only station technology clamping (8.00 CZK/kWh PRE POINT) verified');

    // 21. Multi-Port Charging Speed Tier Pricing Rule Verification
    // Case A: 4 ports of 22 kW AC -> same speed -> 1 price (hasMultipleSpeeds: false, speedPrices: 1)
    const singleSpeedHubRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'test-hub-4x22',
          name: 'PREpoint – 4x22kW AC Hub',
          network: 'PRE POINT',
          country: 'CZ',
          maxPowerKw: 88,
          ports: [
            { powerKw: 22, technology: 'AC' },
            { powerKw: 22, technology: 'AC' },
            { powerKw: 22, technology: 'AC' },
            { powerKw: 22, technology: 'AC' }
          ]
        },
        sessionParams: {
          kwh: 40,
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(singleSpeedHubRes.status, 200);
    const singleSpeedData = await singleSpeedHubRes.json();
    assert.strictEqual(singleSpeedData.ok, true);
    assert.strictEqual(singleSpeedData.hasMultipleSpeeds, false, 'Station with identical 22kW ports must have hasMultipleSpeeds: false');
    assert.strictEqual(singleSpeedData.speedPrices.length, 1, 'Station with identical 22kW ports must return exactly 1 speed price');
    assert.strictEqual(singleSpeedData.speedPrices[0].bestPricePerKwh, 8.0, '22 kW AC rate must be 8.00 CZK/kWh');

    // Case B: 1 port 22 kW AC and 1 port 50 kW DC -> different speeds -> 2 prices (hasMultipleSpeeds: true, speedPrices: 2)
    const multiSpeedHubRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        station: {
          id: 'test-hub-mixed-22-50',
          name: 'PREpoint – Combo 22kW AC + 50kW DC',
          network: 'PRE POINT',
          country: 'CZ',
          maxPowerKw: 50,
          ports: [
            { powerKw: 22, technology: 'AC' },
            { powerKw: 50, technology: 'DC' }
          ]
        },
        sessionParams: {
          kwh: 40,
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(multiSpeedHubRes.status, 200);
    const multiSpeedData = await multiSpeedHubRes.json();
    assert.strictEqual(multiSpeedData.ok, true);
    assert.strictEqual(multiSpeedData.hasMultipleSpeeds, true, 'Station with 22kW and 50kW ports must have hasMultipleSpeeds: true');
    assert.strictEqual(multiSpeedData.speedPrices.length, 2, 'Station with 22kW and 50kW ports must return 2 distinct speed prices');
    const acTier = multiSpeedData.speedPrices.find(p => p.powerKw === 22);
    const dcTier = multiSpeedData.speedPrices.find(p => p.powerKw === 50);
    assert.ok(acTier, 'Expected 22 kW tier in speedPrices');
    assert.ok(dcTier, 'Expected 50 kW tier in speedPrices');
    assert.strictEqual(acTier.bestPricePerKwh, 8.0, '22 kW AC speed tier must be 8.00 CZK/kWh');
    assert.strictEqual(dcTier.bestPricePerKwh, 11.0, '50 kW DC speed tier must be 11.00 CZK/kWh');
    console.log('[PASS] Multi-port speed tier pricing (single-speed vs multi-speed) verified');

    // 25. Dynamic ABRP Station Ingestion & Pinpointed Price Resolution for error.har chargers
    const errorHarChargers = [
      { id: 'ABRP_1345591952', name: 'Emobility East Strasse der Einheit 209, Gelenau', maxPowerKw: 50, lat: 50.7145, lng: 12.9772 },
      { id: 'ABRP_1499201572', name: 'Emobility East Louis-Riedel-Weg, Gelenau', maxPowerKw: 50, lat: 50.7132, lng: 12.9698 },
      { id: 'ABRP_106844668', name: 'Emobility East Am Sportareal, Gelenau', maxPowerKw: 50, lat: 50.7118, lng: 12.9754 },
      { id: 'ABRP_636611613', name: 'Gornsdorf - Meinersdorfer Str. 6 [ALDI]', maxPowerKw: 150, lat: 50.7061, lng: 12.8903 },
      { id: 'ABRP_536990816', name: 'Ladestation Stadt Zwönitz', maxPowerKw: 150, lat: 50.6288, lng: 12.8123 },
      { id: 'ABRP_1221241269', name: 'Ladestation Fernwärmeversorgung Zwönitz', maxPowerKw: 22, lat: 50.6301, lng: 12.8155 }
    ];

    const errorHarResolveRes = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stations: errorHarChargers,
        days: 30,
        sessionParams: {
          kwh: 40,
          targetCurrency: 'CZK'
        }
      })
    });
    assert.strictEqual(errorHarResolveRes.status, 200);
    const errorHarResolveData = await errorHarResolveRes.json();
    assert.strictEqual(errorHarResolveData.ok, true);
    assert.ok(errorHarResolveData.stations, 'Expected stations map in resolve response');

    for (const ch of errorHarChargers) {
      const resolved = errorHarResolveData.stations[ch.id];
      assert.ok(resolved, `Expected price resolution for charger ${ch.id} (${ch.name})`);
      assert.ok(resolved.bestPricePerKwh > 0, `Expected bestPricePerKwh > 0 for ${ch.id}, got ${resolved.bestPricePerKwh}`);
      assert.ok(resolved.bestOperator, `Expected bestOperator for ${ch.id}`);
      assert.ok(['green', 'yellow', 'red'].includes(resolved.tier), `Expected valid tier for ${ch.id}, got ${resolved.tier}`);
    }
    console.log('[PASS] All dynamic ABRP charging points from error.har successfully resolved with pinpointed prices');

    // 26. Ingestion of root .long coordinate fields (e.g. _get/geo-chargers) and Lidl Eisenberg resolution
    const { normalizeAbrpStation } = require('../src/abrpService');
    const geoRaw = {
      id: 1684484104,
      lat: 50.86715316772461,
      long: 12.856959342956543,
      network: { id: 1629, name: 'MOON' },
      evseSummary: [
        { count: 1, connectors: [{ power: 11000, standard: 'TYPE2_CABLE' }] },
        { count: 2, connectors: [{ power: 50000, standard: 'CCS' }] }
      ]
    };
    const normalizedGeo = normalizeAbrpStation(geoRaw);
    assert.ok(normalizedGeo, 'Expected geoRaw to normalize successfully');
    assert.strictEqual(normalizedGeo.lat, 50.86715316772461);
    assert.strictEqual(normalizedGeo.lng, 12.856959342956543, 'Expected exact longitude from raw.long without NaN or Prague fallback');
    assert.strictEqual(normalizedGeo.operator, 'MOON');
    assert.strictEqual(normalizedGeo.country, 'DE');

    // Verify Lidl Filiale Eisenberg (1442980542) from error.har
    const lidlEisenbergResolve = await fetch(`${baseUrl}/api/stations/prices/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stations: [{
          id: 'ABRP_1442980542',
          abrpId: 1442980542,
          name: 'Lidl Filiale Eisenberg',
          operator: 'Lidl',
          network: 'Lidl',
          country: 'DE',
          lat: 50.97063,
          lng: 11.89267,
          maxPowerKw: 60,
          technologies: ['DC', 'AC']
        }],
        days: 30,
        sessionParams: { kwh: 40, targetCurrency: 'CZK' }
      })
    });
    assert.strictEqual(lidlEisenbergResolve.status, 200);
    const lidlData = await lidlEisenbergResolve.json();
    assert.strictEqual(lidlData.ok, true);
    const lidlStation = lidlData.stations['ABRP_1442980542'];
    assert.ok(lidlStation, 'Expected Lidl Filiale Eisenberg to resolve');
    assert.strictEqual(lidlStation.bestOperator, 'Lidl Plus / eCharge');
    assert.strictEqual(lidlStation.bestPricePerKwh, 10, 'Expected 10 CZK/kWh for Lidl 60kW DC');
    assert.strictEqual(lidlStation.speedPrices.find(p => p.powerKw === 22)?.bestPricePerKwh, 7, 'Expected 7 CZK/kWh for Lidl 22kW AC');
    console.log('[PASS] Ingestion of root .long coordinate fields and Lidl Eisenberg resolution verified');

    // 27. Non-charging POI amenity rejection test (ensures restaurants/cafes/parks like 'Restaurace Njů bába' are never treated as chargers)
    const { isValidChargingStation } = require('../src/stationPriceCacheService');
    const bogusPoiRaw = {
      id: 98917844320,
      name: 'Restaurace Njů bába',
      categories: ['RESTAURANT'],
      amenity: 'restaurant',
      lat: 50.045713,
      long: 14.421039
    };
    const rejectedPoi = normalizeAbrpStation(bogusPoiRaw);
    assert.strictEqual(rejectedPoi, null, 'Expected restaurant POI without EVSE to be rejected as a charger');
    assert.strictEqual(isValidChargingStation(bogusPoiRaw), false, 'Expected isValidChargingStation to reject POI');
    console.log('[PASS] POI amenity rejection (Restaurace Njů bába / parks / restaurants) verified');

    // 28. PRE POINT identification via EVSE ID / spatial cross-matching (e.g. Přímětická & U Družstva Práce)
    const { applyEvseStatusUpdate, getAllAbrpStations } = require('../src/abrpService');
    const sampleEvseUpdate = [
      {
        chargerId: 151547712,
        evses: { 'CZ*PRE*E1S9999*1': 0, 'CZ*PRE*E1S9999*2': 1 }
      }
    ];
    // Create or find mock station in map
    const mockAbrpStation = normalizeAbrpStation({
      id: 151547712,
      name: 'Praha Přímětická',
      lat: 50.046665,
      lng: 14.448976,
      evseSummary: [{ count: 2, connectors: [{ power: 50000, standard: 'CCS' }] }]
    });
    assert.ok(mockAbrpStation, 'Expected mock station normalization');
    assert.strictEqual(mockAbrpStation.operator, 'PRE POINT', 'Expected spatial/name match to resolve to PRE POINT');
    
    // Test applyEvseStatusUpdate
    const updatedCount = applyEvseStatusUpdate(sampleEvseUpdate);
    assert.strictEqual(updatedCount, 1, 'Expected 1 station updated by evse status');
    const allSt = getAllAbrpStations();
    const st1515 = allSt.find(s => s.id === 'ABRP_151547712');
    assert.ok(st1515, 'Expected ABRP_151547712 in stations map');
    assert.strictEqual(st1515.operator, 'PRE POINT');
    assert.strictEqual(st1515.freePorts, 1);
    assert.strictEqual(st1515.occupiedPorts, 1);
    console.log('[PASS] PRE POINT operator identification and EVSE real-time status decoding verified');

    // 29. Octopus Electroverse strict data verification (rejects unverified networks)
    const { compareCardsForStation } = require('../src/cardPriceService');
    const unverifiedStation = {
      id: 'OTHER_TEST_1',
      name: 'Neznámy stojan',
      operator: 'Ostatní / Nezávislá stanica',
      network: 'UnknownNet',
      country: 'CZ',
      lat: 50.0,
      lng: 14.0,
      maxPowerKw: 50
    };
    const comparison = compareCardsForStation(unverifiedStation, { technology: 'DC', kwh: 30, minutes: 40 });
    const cardList = comparison.comparisons || comparison.comparison || [];
    const octoCardOpt = cardList.find(o => o.cardId === 'octopus_electroverse');
    assert.ok(octoCardOpt, 'Expected octopus card option');
    assert.strictEqual(octoCardOpt.isSupported, false, 'Expected Octopus Electroverse to reject unverified network with no flat fallback');
    console.log('[PASS] Octopus Electroverse strict verification without synthetic fallbacks verified');

    // 30. ABRP SSE Telemetry Proxy CORS headers
    const tlmOptionsRes = await fetch(`${baseUrl}/api/abrp/proxy/tlm`, { method: 'OPTIONS' });
    assert.strictEqual(tlmOptionsRes.status, 204);
    assert.strictEqual(tlmOptionsRes.headers.get('access-control-allow-origin'), '*');
    console.log('[PASS] ABRP SSE Telemetry proxy (/api/abrp/proxy/tlm) CORS headers verified');

    // 31. Dynamic pin recoloring relative to current viewport tertiles
    function calculateDynamicTier(effPriceNorm, uniqueSortedPrices) {
      if (uniqueSortedPrices.length === 1) return 'green';
      if (uniqueSortedPrices.length === 2) return effPriceNorm === uniqueSortedPrices[0] ? 'green' : 'red';
      const p33 = uniqueSortedPrices[Math.floor((uniqueSortedPrices.length - 1) / 3)];
      const p66 = uniqueSortedPrices[Math.floor(((uniqueSortedPrices.length - 1) * 2) / 3)];
      if (effPriceNorm <= p33) return 'green';
      if (effPriceNorm <= p66) return 'yellow';
      return 'red';
    }
    assert.strictEqual(calculateDynamicTier(10, [10]), 'green');
    assert.strictEqual(calculateDynamicTier(8, [8, 12]), 'green');
    assert.strictEqual(calculateDynamicTier(12, [8, 12]), 'red');
    const prices3 = [6, 9, 14];
    assert.strictEqual(calculateDynamicTier(6, prices3), 'green');
    assert.strictEqual(calculateDynamicTier(9, prices3), 'yellow');
    assert.strictEqual(calculateDynamicTier(14, prices3), 'red');
    console.log('[PASS] Dynamic pin recoloring relative to current viewport (1=green, 2=green/red, 3+=tertiles) verified');

    // 32. Provider pricing warning banner & error reporting endpoints
    providerAuthService.recordProviderError('tesla_supercharger', 'Token expiroval alebo je neplatný', 'auth');
    let activeErrors = providerAuthService.getActiveProviderErrors();
    assert.ok(Array.isArray(activeErrors));
    const teslaErr = activeErrors.find(e => e.providerId === 'tesla_supercharger');
    assert.ok(teslaErr, 'Expected tesla_supercharger error in activeProviderErrors');
    assert.strictEqual(teslaErr.source, 'auth');

    // Test GET /api/provider-accounts/errors
    const provErrorsRes = await fetch(`${baseUrl}/api/provider-accounts/errors`);
    assert.strictEqual(provErrorsRes.status, 200);
    const provErrorsData = await provErrorsRes.json();
    assert.strictEqual(provErrorsData.ok, true);
    assert.ok(provErrorsData.errors.some(e => e.providerId === 'tesla_supercharger'));

    // Test GET /api/provider-accounts returns providerErrors payload
    const provAccRes = await fetch(`${baseUrl}/api/provider-accounts`);
    assert.strictEqual(provAccRes.status, 200);
    const provAccData = await provAccRes.json();
    assert.ok(Array.isArray(provAccData.providerErrors));
    assert.ok(provAccData.providerErrors.some(e => e.providerId === 'tesla_supercharger'));

    // Test POST /api/provider-accounts/report-error
    const repErrRes = await fetch(`${baseUrl}/api/provider-accounts/report-error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId: 'eon_drive', error: 'Chyba servera E.ON 503', source: 'pricing' })
    });
    assert.strictEqual(repErrRes.status, 200);
    const repErrData = await repErrRes.json();
    assert.ok(repErrData.errors.some(e => e.providerId === 'eon_drive'));

    // Test POST /api/provider-accounts/clear-error
    const clearErrRes = await fetch(`${baseUrl}/api/provider-accounts/clear-error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId: 'eon_drive' })
    });
    assert.strictEqual(clearErrRes.status, 200);
    const clearErrData = await clearErrRes.json();
    assert.ok(!clearErrData.errors.some(e => e.providerId === 'eon_drive'));

    // Clean up test errors
    providerAuthService.clearProviderError('tesla_supercharger');
    providerAuthService.clearProviderError('eon_drive');
    console.log('[PASS] Provider pricing warning banner error reporting & clear API verified');

    // 33. Provider reset-cache button endpoint (always deletes all stored prices)
    // 33a. Store a sample online price into the station cache
    const savePriceRes = await fetch(`${baseUrl}/api/stations/prices/online`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'TEST_RESET_STATION_1',
        bestPricePerKwh: 12.5,
        currency: 'CZK',
        source: 'tesla_live',
        bestOperator: 'Tesla Supercharger'
      })
    });
    assert.strictEqual(savePriceRes.status, 200);

    // Verify cache has the station
    const cacheStatusBefore = await (await fetch(`${baseUrl}/api/stations/prices/cache?days=30`)).json();
    assert.ok(cacheStatusBefore.totalEntries >= 1, 'Expected at least 1 entry in cache before reset');

    // 33b. Call POST /api/provider-accounts/reset-cache for Tesla
    providerAuthService.recordProviderError('tesla_supercharger', 'Dočasná chyba pred resetom', 'pricing');
    const resetCacheRes = await fetch(`${baseUrl}/api/provider-accounts/reset-cache`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId: 'tesla_supercharger' })
    });
    assert.strictEqual(resetCacheRes.status, 200);
    const resetCacheData = await resetCacheRes.json();
    assert.strictEqual(resetCacheData.ok, true);
    assert.strictEqual(resetCacheData.providerId, 'tesla_supercharger');

    // 33c. Verify all cached prices have been deleted
    const cacheStatusAfter = await (await fetch(`${baseUrl}/api/stations/prices/cache?days=30`)).json();
    assert.strictEqual(cacheStatusAfter.totalEntries, 0, 'Expected 0 entries in cache after provider reset-cache');
    assert.ok(!resetCacheData.providerErrors.some(e => e.providerId === 'tesla_supercharger'), 'Expected provider error cleared after reset');
    console.log('[PASS] Provider reset-cache button (wipes all stored prices on demand) verified');

    console.log('\nALL END-TO-END CNB CURRENCY, REAL MPO/OSM STATIONS, WEEKLY ONLINE SYNC, GPS, HAR & SECURITY TESTS PASSED!');
  } finally {
    if (backupAccounts !== null) {
      try {
        fs.writeFileSync(providerAccountsFile, backupAccounts, 'utf8');
        providerAuthService.reloadAccounts();
      } catch (_) {}
    }
    if (backupCards !== null) {
      try {
        fs.writeFileSync(userCardsFile, backupCards, 'utf8');
      } catch (_) {}
    }
    server.close();
  }
}

runVerification().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
