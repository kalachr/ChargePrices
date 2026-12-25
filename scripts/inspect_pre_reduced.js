const fs = require('fs');

async function inspectPreReduced() {
  const data = JSON.parse(fs.readFileSync('tmp/pre.har', 'utf8'));
  const entries = data.log.entries;
  
  const m = entries.filter(e => e.request.url.includes('/b2c/locations/reduced') && !e.request.url.includes('/bounding-box') && e.response.content.text);
  console.log('Reduced entries:', m.length);
  for (const entry of m) {
    const text = entry.response.content.text;
    console.log('Text length:', text.length);
    const parsed = JSON.parse(text);
    console.log('Parsed items count:', parsed.length);
    if (parsed.length > 0) {
      console.log('First item:', JSON.stringify(parsed[0], null, 2));
      console.log('Second item:', JSON.stringify(parsed[1], null, 2));
      // count operators
      const ops = {};
      parsed.forEach(p => {
        const op = (p.operator && p.operator.name) || (p.suboperator && p.suboperator.name) || 'Unknown';
        ops[op] = (ops[op] || 0) + 1;
      });
      console.log('Operators breakdown:', ops);
    }
  }

  // Check pricing in location-ids detail
  const locDetail = entries.filter(e => e.request.url.includes('/b2c/locations/location-ids') && e.response.content.text);
  for (const d of locDetail) {
    const parsed = JSON.parse(d.response.content.text);
    if (parsed.length > 0) {
      console.log('\nDetail keys for location-ids:');
      console.log(Object.keys(parsed[0]));
      if (parsed[0].evses && parsed[0].evses[0]) {
        console.log('EVSE keys:', Object.keys(parsed[0].evses[0]));
        console.log('EVSE connectors:', JSON.stringify(parsed[0].evses[0].connectors));
        console.log('EVSE tariff / pricing fields?', parsed[0].evses[0].tariffs, parsed[0].evses[0].pricing);
      }
    }
  }
}

inspectPreReduced().catch(console.error);
