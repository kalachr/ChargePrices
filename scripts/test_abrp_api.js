const fs = require('fs');

async function testAbrpApi() {
  console.log('Testing ABRP API config...');
  const res = await fetch('https://api.iternio.com/2/app/config', {
    headers: {
      'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
      'x-abrp-version': '8.0.1',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0'
    }
  });
  console.log('Status:', res.status);
  const data = await res.json();
  console.log('Data keys:', Object.keys(data));

  console.log('\nTesting ABRP search geopoint (Prague center)...');
  const geoRes = await fetch('https://api.iternio.com/2/charger/_search/geopoint', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
      'x-abrp-version': '8.0.1',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0'
    },
    body: JSON.stringify({
      location: { lat: 50.0755, long: 14.4378 },
      maxDistance: 10000,
      sortBy: 'DISTANCE',
      limit: 10
    })
  });
  console.log('Geopoint Status:', geoRes.status);
  const geoData = await geoRes.json();
  console.log('Geopoint items found:', geoData.items ? geoData.items.length : 'no items');
  if (geoData.items && geoData.items.length > 0) {
    console.log('Sample item:', JSON.stringify(geoData.items[0], null, 2));
  }
}

testAbrpApi().catch(console.error);
