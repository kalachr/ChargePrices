const fs = require('fs');

const cache = JSON.parse(fs.readFileSync('data/station_prices_cache.json', 'utf8'));
const keys = Object.keys(cache);
console.log('Total cached stations:', keys.length);

const bogus = keys.filter(k => {
  const entry = cache[k];
  const name = (entry.stationName || '').toLowerCase();
  return name.includes('restaurace') || name.includes('bistro') || name.includes('kavárna') || name.includes('park') || name.includes('caffé') || name.includes('skiservis') || name.includes('profil');
});

console.log('Bogus POI cached entries count:', bogus.length);
bogus.forEach(k => console.log(k, cache[k].stationName));
