'use strict';

const fs = require('fs');
const path = require('path');
const { haversineKm } = require('../src/geocodeService');
const { isValidChargingStation } = require('../src/stationPriceCacheService');

// 1. Clean station_prices_cache.json
const cachePath = path.resolve(__dirname, '../data/station_prices_cache.json');
let cacheCleaned = 0;
if (fs.existsSync(cachePath)) {
  const cacheData = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
  const cleanedStations = {};
  for (const [k, v] of Object.entries(cacheData.stations || {})) {
    const rawSt = v.station || {};
    const op = String(rawSt.operator || rawSt.network || v.bestOperator || '').toLowerCase();
    const name = String(rawSt.name || '').toLowerCase();
    if (op.includes('verejná') || name.includes('verejná') || !isValidChargingStation(rawSt)) {
      cacheCleaned++;
    } else {
      cleanedStations[k] = v;
    }
  }
  cacheData.stations = cleanedStations;
  fs.writeFileSync(cachePath, JSON.stringify(cacheData, null, 2), 'utf8');
  console.log(`Cleaned station_prices_cache.json: ${cacheCleaned} entries removed. Remaining: ${Object.keys(cleanedStations).length}`);
}

// 2. Enrich data/stations.json
const dbPath = path.resolve(__dirname, '../data/stations.json');
if (fs.existsSync(dbPath)) {
  const stations = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const verifiedList = stations.filter(s => {
    const op = String(s.operator || s.network || '').toLowerCase();
    return !op.includes('ostatn') && !op.includes('nezávisl') && !op.includes('verejn') && op.length > 0;
  });

  let enrichedCount = 0;
  for (const s of stations) {
    const op = String(s.operator || s.network || '').toLowerCase();
    if (op.includes('ostatn') || op.includes('nezávisl') || op.includes('verejn') || !s.operator) {
      let bestMatch = null;
      let minD = 0.050; // 50m
      for (const v of verifiedList) {
        const d = haversineKm(s.lat, s.lng, v.lat, v.lng);
        if (d < minD) {
          minD = d;
          bestMatch = v;
        }
      }
      if (bestMatch) {
        const realOp = bestMatch.operator || bestMatch.network;
        s.operator = realOp;
        s.network = realOp;
        if (s.name && (s.name.includes('Ostatní') || s.name.includes('Verejná'))) {
          s.name = `${realOp} - ${s.address || s.city || ''}`;
        }
        enrichedCount++;
      }
    }
  }
  fs.writeFileSync(dbPath, JSON.stringify(stations, null, 2), 'utf8');
  console.log(`Enriched generic stations in data/stations.json: ${enrichedCount}`);
}
