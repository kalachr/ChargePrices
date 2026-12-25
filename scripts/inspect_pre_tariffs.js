const fs = require('fs');

async function inspectPreTariffs() {
  const data = JSON.parse(fs.readFileSync('tmp/pre.har', 'utf8'));
  const entries = data.log.entries;

  console.log('Searching pre.har for price or tariff keywords...');
  for (const [i, entry] of entries.entries()) {
    const url = entry.request.url;
    const text = entry.response.content && entry.response.content.text;
    if (!text) continue;

    if (url.includes('smatrics') || url.includes('chargepre') || url.includes('pre')) {
      if (text.includes('Kč') || text.includes('CZK') || text.includes('kwh') || text.includes('kWh') || text.includes('tariff') || text.includes('cenik')) {
        console.log(`\nEntry #${i} matches URL: ${url}`);
        console.log('Text snippet:', text.slice(0, 300));
      }
    }
  }
}

inspectPreTariffs().catch(console.error);
