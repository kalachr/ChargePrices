const fs = require('fs');

async function testAbrpLiveCz() {
  console.log('Testing live fetch of bounding boxes across Czechia...');
  // Divide CZ into a 3x3 grid or similar
  // CZ is approx lat: 48.55 to 51.05, lng: 12.09 to 18.85
  const boxes = [
    // West
    { coordinates: [{ lat: 49.5, long: 12.0 }, { lat: 51.1, long: 14.5 }] },
    // South-West
    { coordinates: [{ lat: 48.5, long: 12.0 }, { lat: 49.6, long: 14.5 }] },
    // Central & North (Prague, Liberec)
    { coordinates: [{ lat: 49.5, long: 14.4 }, { lat: 51.1, long: 16.5 }] },
    // South-Central (Jihlava, Ceske Budejovice)
    { coordinates: [{ lat: 48.5, long: 14.4 }, { lat: 49.6, long: 16.5 }] },
    // East (Moravia, Ostrava, Brno)
    { coordinates: [{ lat: 49.2, long: 16.4 }, { lat: 50.5, long: 18.9 }] },
    // South-East
    { coordinates: [{ lat: 48.5, long: 16.4 }, { lat: 49.3, long: 18.9 }] }
  ];

  const allIds = new Set();
  for (const [idx, box] of boxes.entries()) {
    console.log(`Querying box ${idx + 1}/${boxes.length}...`);
    try {
      const res = await fetch('https://api.iternio.com/2/charger/_search/bounding-boxes/ids', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
          'x-abrp-version': '8.0.1',
          'User-Agent': 'Mozilla/5.0'
        },
        body: JSON.stringify({
          sortBy: "POWER",
          filter: {
            connectorTypes: ["SC", "TESLA_CCS", "CCS", "TYPE2", "OTHER", "J1772", "CHADEMO"]
          },
          limit: 1000,
          boundingBoxes: [box]
        })
      });
      const data = await res.json();
      if (data.items && data.items[0] && data.items[0].chargers) {
        let boxCount = 0;
        for (const c of data.items[0].chargers) {
          if (c.id) { allIds.add(c.id); boxCount++; }
          if (c.group) {
            c.group.forEach(g => { if (g.id) { allIds.add(g.id); boxCount++; } });
          }
        }
        console.log(`  Box ${idx + 1} returned ${boxCount} chargers. Total unique IDs so far: ${allIds.size}`);
      }
    } catch(err) {
      console.log(`  Box ${idx + 1} error:`, err.message);
    }
  }

  console.log(`\nTotal unique ABRP charger IDs collected across CZ: ${allIds.size}`);
  
  // Test fetching geo-chargers for first 100
  const sampleIds = Array.from(allIds).slice(0, 100);
  const geoRes = await fetch('https://api.iternio.com/2/charger/_get/geo-chargers', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
      'x-abrp-version': '8.0.1',
      'User-Agent': 'Mozilla/5.0'
    },
    body: JSON.stringify({ chargerIds: sampleIds })
  });
  const geoData = await geoRes.json();
  console.log(`Geo-chargers returned for 100 IDs: ${geoData.items ? geoData.items.length : 0}`);
}

testAbrpLiveCz().catch(console.error);
