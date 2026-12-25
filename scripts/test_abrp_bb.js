const fs = require('fs');

async function testAbrpBoundingBox() {
  console.log('Testing ABRP search bounding-boxes/ids (CZ center)...');
  // Czechia bounding box: lat 48.55 to 51.05, long 12.09 to 18.85
  const res = await fetch('https://api.iternio.com/2/charger/_search/bounding-boxes/ids', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
      'x-abrp-version': '8.0.1',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0'
    },
    body: JSON.stringify({
      sortBy: "POWER",
      filter: {
        connectorTypes: ["SC", "TESLA_CCS", "CCS", "TYPE2", "OTHER", "J1772", "CHADEMO"]
      },
      limit: 500,
      boundingBoxes: [
        {
          coordinates: [
            { lat: 48.55, long: 12.09 },
            { lat: 51.05, long: 18.85 }
          ]
        }
      ]
    })
  });
  console.log('BB Search Status:', res.status);
  const data = await res.json();
  console.log('Response keys:', Object.keys(data));
  if (data.items && data.items[0]) {
    const chargers = data.items[0].chargers || [];
    console.log('Returned chargers count in CZ box:', chargers.length);
    console.log('Sample charger item:', JSON.stringify(chargers[0], null, 2));

    // Extract charger IDs
    const ids = [];
    for (const c of chargers.slice(0, 50)) {
      if (c.id) ids.push(c.id);
      if (c.group) c.group.forEach(g => ids.push(g.id));
    }
    console.log('Collected sample IDs count:', ids.length);

    // Call /2/charger/_get/geo-chargers with these IDs
    console.log('\nCalling /2/charger/_get/geo-chargers...');
    const geoResp = await fetch('https://api.iternio.com/2/charger/_get/geo-chargers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
        'x-abrp-version': '8.0.1',
        'User-Agent': 'Mozilla/5.0'
      },
      body: JSON.stringify({ chargerIds: ids.slice(0, 30) })
    });
    console.log('Geo-chargers status:', geoResp.status);
    const geoData = await geoResp.json();
    console.log('Geo-chargers items returned:', geoData.items ? geoData.items.length : 'none');
    if (geoData.items && geoData.items[0]) {
      console.log('Sample geo-charger:', JSON.stringify(geoData.items[0], null, 2));
    }

    // Call /2/charger/_evse-status/compact
    console.log('\nCalling /2/charger/_evse-status/compact for real-time status...');
    const statusResp = await fetch('https://api.iternio.com/2/charger/_evse-status/compact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
        'x-abrp-version': '8.0.1',
        'User-Agent': 'Mozilla/5.0'
      },
      body: JSON.stringify({ chargerIds: ids.slice(0, 10) })
    });
    console.log('Status compact resp:', statusResp.status);
    const statusData = await statusResp.json();
    console.log('Status items returned:', statusData.items ? statusData.items.length : 'none');
    if (statusData.items && statusData.items[0]) {
      console.log('Sample status item:', JSON.stringify(statusData.items[0], null, 2));
      console.log('Status dictionary statuses:', statusData.statuses);
    }
  }
}

testAbrpBoundingBox().catch(console.error);
