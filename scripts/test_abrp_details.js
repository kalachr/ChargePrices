const fs = require('fs');

async function testAbrpLocalDetails() {
  const geoRes = await fetch('https://api.iternio.com/2/charger/_search/geopoint', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
      'x-abrp-version': '8.0.1',
      'User-Agent': 'Mozilla/5.0'
    },
    body: JSON.stringify({
      location: { lat: 50.0755, long: 14.4378 },
      maxDistance: 5000,
      sortBy: 'DISTANCE',
      limit: 5
    })
  });
  const geoData = await geoRes.json();
  const ids = (geoData.items || []).map(i => i.id);
  console.log('Got charger IDs:', ids);

  const detRes = await fetch('https://api.iternio.com/2/charger/_get/details', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
      'x-abrp-version': '8.0.1',
      'User-Agent': 'Mozilla/5.0'
    },
    body: JSON.stringify({ chargerIds: ids })
  });
  console.log('Details status:', detRes.status);
  const detData = await detRes.json();
  if (detData.items && detData.items.length > 0) {
    const d0 = detData.items[0].item || detData.items[0];
    console.log('Sample detail:', JSON.stringify(d0, null, 2).slice(0, 1500));
  }
}

testAbrpLocalDetails().catch(console.error);
