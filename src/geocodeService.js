'use strict';

/**
 * Address, Town, Street Geocoding & GPS Proximity Service
 * Combines:
 *  1. Instant Offline Diacritic-Insensitive Gazetteer built from local stations & major EU/CZ/SK towns
 *  2. OpenStreetMap Nominatim API + Komoot Photon API (100% free, cached in-memory to respect rate limits)
 *  3. Reverse Geocoding for GPS coordinates (Online + Offline nearest-town fallback)
 */

const geocodeCache = new Map();
const reverseGeocodeCache = new Map();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function stripDiacritics(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function searchLocalGazetteer(query, stations = [], limit = 8) {
  const qNorm = stripDiacritics(query);
  if (!qNorm || qNorm.length < 2) return [];
  const qTokens = qNorm.split(/[\s,;/-]+/).filter((t) => t.length >= 2);

  const cityBuckets = new Map();
  const stationMatches = [];

  for (const st of stations) {
    const city = String(st.city || '').trim();
    const country = String(st.country || '').trim();
    if (city) {
      const cKey = `${stripDiacritics(city)}|${country}`;
      let bucket = cityBuckets.get(cKey);
      if (!bucket) {
        bucket = {
          type: 'town',
          label: `${city}, ${country}`,
          city,
          country,
          latSum: 0,
          lngSum: 0,
          count: 0,
          freePorts: 0
        };
        cityBuckets.set(cKey, bucket);
      }
      bucket.latSum += Number(st.lat) || 0;
      bucket.lngSum += Number(st.lng) || 0;
      bucket.count += 1;
      bucket.freePorts += Number(st.freePorts) || 0;
    }

    const hay = stripDiacritics(`${st.name} ${st.address} ${st.city} ${st.network}`);
    const isMatch = hay.includes(qNorm) || (qTokens.length > 0 && qTokens.every((tok) => hay.includes(tok)));
    if (isMatch && stationMatches.length < limit) {
      stationMatches.push({
        type: 'station',
        id: st.id,
        label: `${st.name} (${st.address || st.city}, ${st.country})`,
        city: st.city || '',
        address: st.address || '',
        country: st.country || '',
        network: st.network || '',
        lat: Number(st.lat),
        lng: Number(st.lng),
        stationCount: 1,
        freePorts: Number(st.freePorts) || 0,
        source: 'local-station'
      });
    }
  }

  const townResults = [];
  for (const [cKey, b] of cityBuckets.entries()) {
    const cityNorm = cKey.split('|')[0];
    if (cityNorm.includes(qNorm)) {
      const startsWith = cityNorm.startsWith(qNorm) ? 0 : 1;
      const exact = cityNorm === qNorm ? -1 : startsWith;
      townResults.push({
        type: 'town',
        label: `${b.city} (${b.country}) — ${b.count} staníc (${b.freePorts} voľných portov)`,
        city: b.city,
        address: b.city,
        country: b.country,
        lat: Number((b.latSum / b.count).toFixed(5)),
        lng: Number((b.lngSum / b.count).toFixed(5)),
        stationCount: b.count,
        freePorts: b.freePorts,
        rank: exact,
        source: 'local-gazetteer'
      });
    }
  }

  townResults.sort((a, b) => a.rank - b.rank || b.stationCount - a.stationCount);

  const combined = [...townResults.slice(0, 5), ...stationMatches.slice(0, 5)];
  return combined.slice(0, limit);
}

async function fetchNominatimResults(query, limit = 6) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=${limit}&accept-language=sk,cs,en&q=${encodeURIComponent(query)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EV-Charging-Price-Optimizer-RPi/2.1 (OpenSource Local Hub)'
      },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
    const items = await res.json();
    if (!Array.isArray(items)) return [];

    return items
      .filter((it) => it.lat && it.lon)
      .map((it) => {
        const addr = it.address || {};
        const city =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          addr.suburb ||
          addr.county ||
          '';
        const road = [addr.road, addr.house_number].filter(Boolean).join(' ');
        const countryCode = (addr.country_code || '').toUpperCase();
        return {
          type: road ? 'address' : 'place',
          label: it.display_name,
          shortLabel: [road || it.name, city, countryCode].filter(Boolean).join(', '),
          city,
          address: road || it.display_name,
          country: countryCode,
          lat: Number(it.lat),
          lng: Number(it.lon),
          boundingbox: Array.isArray(it.boundingbox) ? it.boundingbox.map(Number) : null,
          source: 'osm-nominatim'
        };
      });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPhotonResults(query, limit = 6) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=${limit}&lat=49.5&lon=16.5`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Photon HTTP ${res.status}`);
    const data = await res.json();
    const features = Array.isArray(data?.features) ? data.features : [];

    return features
      .filter((f) => Array.isArray(f.geometry?.coordinates))
      .map((f) => {
        const p = f.properties || {};
        const [lng, lat] = f.geometry.coordinates;
        const road = [p.street, p.housenumber].filter(Boolean).join(' ');
        const city = p.city || p.town || p.locality || p.district || p.name || '';
        const countryCode = String(p.countrycode || '').toUpperCase();
        const label = [p.name, road, city, p.postcode, countryCode].filter(Boolean).join(', ');
        return {
          type: road ? 'address' : 'place',
          label: label || city,
          shortLabel: [road || p.name, city, countryCode].filter(Boolean).join(', '),
          city,
          address: road || label,
          country: countryCode,
          lat: Number(lat),
          lng: Number(lng),
          source: 'komoot-photon'
        };
      });
  } finally {
    clearTimeout(timer);
  }
}

async function geocodeAddressOrTown(query, stations = [], options = {}) {
  const raw = String(query || '').trim();
  if (!raw) return { query: '', results: [], fromCache: false };

  // Check if user pasted direct GPS coordinates like "50.0755, 14.4378"
  const coordMatch = raw.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      const rev = await reverseGeocodeCoordinates(lat, lng, stations);
      return {
        query: raw,
        fromCache: true,
        results: [
          {
            type: 'gps-coords',
            label: rev.label || `GPS ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            shortLabel: rev.shortLabel || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            city: rev.city || '',
            country: rev.country || '',
            lat,
            lng,
            source: 'coordinates'
          }
        ]
      };
    }
  }

  const localResults = searchLocalGazetteer(raw, stations, 8);
  const cacheKey = stripDiacritics(raw);
  const cached = geocodeCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return {
      query: raw,
      fromCache: true,
      results: mergeGeocodeResults(localResults, cached.remoteResults, options.limit || 10)
    };
  }

  let remoteResults = [];
  if (options.online !== false) {
    try {
      remoteResults = await fetchNominatimResults(raw, 6);
    } catch (_) {
      try {
        remoteResults = await fetchPhotonResults(raw, 6);
      } catch (_2) {
        remoteResults = [];
      }
    }
    if (remoteResults.length > 0) {
      geocodeCache.set(cacheKey, { ts: Date.now(), remoteResults });
    }
  }

  return {
    query: raw,
    fromCache: false,
    results: mergeGeocodeResults(localResults, remoteResults, options.limit || 10)
  };
}

function mergeGeocodeResults(localResults, remoteResults, limit = 10) {
  const merged = [];
  const seen = new Set();

  // Put exact town gazetteer hits & street-level remote hits cleanly without duplicates
  for (const item of [...localResults.filter((r) => r.type === 'town'), ...remoteResults, ...localResults.filter((r) => r.type === 'station')]) {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) continue;
    const coordKey = `${item.type === 'station' ? item.id : Math.round(item.lat * 200) + '_' + Math.round(item.lng * 200)}`;
    if (seen.has(coordKey)) continue;
    seen.add(coordKey);
    merged.push(item);
    if (merged.length >= limit) break;
  }
  return merged;
}

async function reverseGeocodeCoordinates(lat, lng, stations = []) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) {
    return { label: 'Neznáma poloha', shortLabel: '', city: '', country: '' };
  }

  const key = `${nLat.toFixed(3)}_${nLng.toFixed(3)}`;
  const cached = reverseGeocodeCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  // Find nearest local station / town as instant fallback
  let nearestSt = null;
  let minKm = Infinity;
  for (const st of stations) {
    const d = haversineKm(nLat, nLng, st.lat, st.lng);
    if (d < minKm) {
      minKm = d;
      nearestSt = st;
    }
  }

  const fallback = nearestSt
    ? {
        label: minKm < 2.5
          ? `${nearestSt.address || nearestSt.city}, ${nearestSt.country}`
          : `Pri meste ${nearestSt.city} (${minKm.toFixed(1)} km), ${nearestSt.country}`,
        shortLabel: `${nearestSt.city} (${nearestSt.country})`,
        city: nearestSt.city || '',
        country: nearestSt.country || '',
        nearestStationKm: Number(minKm.toFixed(2)),
        source: 'local-nearest'
      }
    : {
        label: `GPS ${nLat.toFixed(4)}, ${nLng.toFixed(4)}`,
        shortLabel: `${nLat.toFixed(4)}, ${nLng.toFixed(4)}`,
        city: '',
        country: '',
        source: 'gps'
      };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${nLat}&lon=${nLng}&accept-language=sk,cs,en`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EV-Charging-Price-Optimizer-RPi/2.1 (OpenSource Local Hub)'
      },
      signal: controller.signal
    });
    if (res.ok) {
      const json = await res.json();
      const addr = json.address || {};
      const city = addr.city || addr.town || addr.village || addr.municipality || addr.suburb || fallback.city;
      const road = [addr.road, addr.house_number].filter(Boolean).join(' ');
      const country = String(addr.country_code || fallback.country || '').toUpperCase();
      const shortLabel = [road, city, country].filter(Boolean).join(', ');
      const data = {
        label: json.display_name || shortLabel || fallback.label,
        shortLabel: shortLabel || fallback.shortLabel,
        city,
        country,
        nearestStationKm: fallback.nearestStationKm,
        source: 'osm-nominatim'
      };
      reverseGeocodeCache.set(key, { ts: Date.now(), data });
      return data;
    }
  } catch (_) {
    // Offline or rate-limited -> return local nearest town fallback
  } finally {
    clearTimeout(timer);
  }

  return fallback;
}

module.exports = {
  stripDiacritics,
  haversineKm,
  searchLocalGazetteer,
  geocodeAddressOrTown,
  reverseGeocodeCoordinates
};
