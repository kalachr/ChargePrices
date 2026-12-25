const fs = require('fs');

async function testAbrpCities() {
  const cities = [
    { name: 'Praha', lat: 50.0755, long: 14.4378 },
    { name: 'Brno', lat: 49.1951, long: 16.6068 },
    { name: 'Ostrava', lat: 49.8209, long: 18.2625 },
    { name: 'Plzen', lat: 49.7384, long: 13.3736 },
    { name: 'Liberec', lat: 50.7663, long: 15.0543 },
    { name: 'Olomouc', lat: 49.5938, long: 17.2509 },
    { name: 'Ceske Budejovice', lat: 48.9745, long: 14.4743 },
    { name: 'Hradec Kralove', lat: 50.2104, long: 15.8252 },
    { name: 'Usti nad Labem', lat: 50.6607, long: 14.0323 },
    { name: 'Pardubice', lat: 50.0343, long: 15.7812 },
    { name: 'Zlin', lat: 49.2243, long: 17.6627 },
    { name: 'Karlovy Vary', lat: 50.2319, long: 12.8720 },
    { name: 'Jihlava', lat: 49.3961, long: 15.5912 }
  ];

  const allFound = new Map();
  for (const c of cities) {
    try {
      const res = await fetch('https://api.iternio.com/2/charger/_search/geopoint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'f4128c06-5e39-4852-95f9-3286712a9f3a',
          'x-abrp-version': '8.0.1',
          'User-Agent': 'Mozilla/5.0'
        },
        body: JSON.stringify({
          location: { lat: c.lat, long: c.long },
          maxDistance: 35000,
          sortBy: 'DISTANCE',
          limit: 100
        })
      });
      const data = await res.json();
      const items = data.items || [];
      console.log(`City: ${c.name} -> found ${items.length} stations within 35km`);
      items.forEach(item => {
        allFound.set(item.id, item);
      });
    } catch(err) {
      console.log(`Error querying ${c.name}:`, err.message);
    }
  }

  console.log(`\nTotal unique live stations across Czech cities: ${allFound.size}`);
  const first = Array.from(allFound.values())[0];
  console.log('Sample station:', JSON.stringify(first, null, 2));
}

testAbrpCities().catch(console.error);
