const fs = require('fs');

const c = JSON.parse(fs.readFileSync('data/station_prices_cache.json', 'utf8'));
const stKeys = Object.keys(c.stations || {});

const suspicious = [];
for (const k of stKeys) {
  const item = c.stations[k];
  const name = item.stationName || '';
  if (/restaurace|bistro|kavárna|caffé|hospoda|pivnice|pension|hotel|park|profil|makronk|škola|skiservis|kadeřnictví|nehty/i.test(name)) {
    suspicious.push({ key: k, name, op: item.operator, price: item.bestPricePerKwh });
  }
}

console.log('Suspicious cached stations:', suspicious.length);
suspicious.forEach(s => console.log(s.key, `"${s.name}"`, s.op, s.price));
