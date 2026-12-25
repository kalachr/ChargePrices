const fs = require('fs');

async function testLiveSmatrics() {
  console.log('Testing Smatrics live endpoint: https://poi-service.smatrics-api.com/b2c/locations/reduced/bounding-box');
  // Prague bounding box or CZ bounding box
  // [14.2, 49.9, 14.7, 50.2]
  const url = 'https://poi-service.smatrics-api.com/b2c/locations/reduced/bounding-box?min_longitude=14.2&min_latitude=49.9&max_longitude=14.7&max_latitude=50.2';
  try {
    const resp = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0'
      }
    });
    console.log('Status:', resp.status, resp.statusText);
    if (resp.ok) {
      const json = await resp.json();
      console.log('Stations returned in Prague bounding box:', json.length);
      if (json.length > 0) {
        console.log('Sample station:', JSON.stringify(json[0], null, 2));
      }
    } else {
      console.log('Error text:', await resp.text());
    }
  } catch(e) {
    console.error('Fetch error:', e.message);
  }
}

testLiveSmatrics();
