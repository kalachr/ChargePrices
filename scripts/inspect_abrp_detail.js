const fs = require('fs');

async function inspectAbprDetail() {
  console.log('Reading tmp/abrp.har...');
  const data = JSON.parse(fs.readFileSync('tmp/abrp.har', 'utf8'));
  const entries = data.log.entries;

  // Let's examine geo-chargers items
  const geoEntries = entries.filter(e => e.request.url.includes('/2/charger/_get/geo-chargers') && e.response.content.text);
  console.log('Found geo-chargers entries:', geoEntries.length);
  
  let allStations = [];
  for (const entry of geoEntries) {
    try {
      const parsed = JSON.parse(entry.response.content.text);
      if (parsed && Array.isArray(parsed.items)) {
        allStations.push(...parsed.items);
      }
    } catch(e) {}
  }
  console.log('Total stations across all geo-chargers responses in HAR:', allStations.length);
  if (allStations.length > 0) {
    const s = allStations[0];
    console.log('\nSample station keys:', Object.keys(s));
    console.log('Sample station JSON:');
    console.log(JSON.stringify(s, null, 2).slice(0, 1500));
  }

  // Let's check /2/charger/_get/details
  const detailEntries = entries.filter(e => e.request.url.includes('/2/charger/_get/details') && e.response.content.text);
  console.log('\nFound details entries:', detailEntries.length);
  for (const entry of detailEntries.slice(0, 2)) {
    try {
      const parsed = JSON.parse(entry.response.content.text);
      if (parsed.items && parsed.items[0]) {
        console.log('\nDetail item sample keys:', Object.keys(parsed.items[0].item || parsed.items[0]));
        console.log('Name:', (parsed.items[0].item || parsed.items[0]).name);
        console.log('Address:', (parsed.items[0].item || parsed.items[0]).address);
        console.log('Operator/Network:', (parsed.items[0].item || parsed.items[0]).network);
        console.log('Operator info:', (parsed.items[0].item || parsed.items[0]).operator);
        console.log('evses:', (parsed.items[0].item || parsed.items[0]).evses ? (parsed.items[0].item || parsed.items[0]).evses.length : 'none');
      }
    } catch(e) {}
  }
}

inspectAbprDetail().catch(console.error);
