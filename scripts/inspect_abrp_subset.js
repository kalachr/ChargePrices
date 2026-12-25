const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

const entry99 = har.log.entries[99];
const reqBody = JSON.parse(entry99.request.postData.text);
const stations = reqBody.stations || [];

const abrpStations = stations.filter(s => String(s.id).startsWith('ABRP_'));
abrpStations.forEach((s, idx) => {
  if (s.name.includes('Njů') || s.name.includes('Bistro') || s.name.includes('Pekař') || s.name.includes('Centrální')) {
    console.log(`[${idx}] id: ${s.id}, name: "${s.name}", lat: ${s.lat}, lng: ${s.lng}`);
  }
});
