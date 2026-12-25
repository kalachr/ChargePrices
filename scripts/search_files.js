const fs = require('fs');

const files = [
  'data/stations.json',
  'data/station_prices_cache.json',
  'src/realOsmStations.json',
  'src/ocmReferenceMap.json',
  'tmp/electroverse.com.har',
  'tmp/abrp.har'
];

for (const f of files) {
  if (!fs.existsSync(f)) continue;
  const content = fs.readFileSync(f, 'utf8');
  if (content.includes('98917844320') || content.includes('Njů bába')) {
    console.log(`FOUND in ${f}!`);
  }
}
