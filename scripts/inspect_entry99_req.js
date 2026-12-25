const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

const entry99 = har.log.entries[99];
const reqBody = JSON.parse(entry99.request.postData.text);
const stations = reqBody.stations || [];
console.log('Total stations in Entry 99 request:', stations.length);

const abrpStations = stations.filter(s => String(s.id).startsWith('ABRP_'));
console.log('ABRP stations count:', abrpStations.length);

abrpStations.slice(0, 30).forEach(s => {
  console.log(`id: ${s.id}, abrpId: ${s.abrpId}, name: "${s.name}", lat: ${s.lat}, lng: ${s.lng}, operator: "${s.operator}"`);
});
