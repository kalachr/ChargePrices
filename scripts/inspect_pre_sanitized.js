const fs = require('fs');

async function inspectPreSanitized() {
  const data = JSON.parse(fs.readFileSync('tmp/pre.har', 'utf8'));
  const entries = data.log.entries;
  
  const m = entries.filter(e => e.request.url.includes('/b2c/locations/reduced') && !e.request.url.includes('/bounding-box') && e.response.content.text);
  console.log('Reduced entries:', m.length);
  for (const entry of m) {
    let raw = entry.response.content.text;
    console.log('Raw text length:', raw.length);
    // Sanitize unescaped control chars (e.g. raw tabs or newlines inside strings)
    const sanitized = raw.replace(/[\u0000-\u001F\u007F-\u009F]/g, (c) => {
      if (c === '\r' || c === '\n' || c === '\t') return ' ';
      return '';
    });
    try {
      const parsed = JSON.parse(sanitized);
      console.log('Successfully parsed reduced locations! Count:', parsed.length);
      const ops = {};
      let czCount = 0;
      for (const p of parsed) {
        const op = (p.operator && p.operator.name) || (p.suboperator && p.suboperator.name) || 'Unknown';
        ops[op] = (ops[op] || 0) + 1;
        if (p.coordinates && p.coordinates.latitude > 48.5 && p.coordinates.latitude < 51.1 &&
            p.coordinates.longitude > 12.0 && p.coordinates.longitude < 18.9) {
          czCount++;
        }
      }
      console.log('Stations in CZ bounding box:', czCount);
      console.log('Top operators:');
      const sorted = Object.entries(ops).sort((a,b) => b[1] - a[1]);
      for (const [op, c] of sorted.slice(0, 15)) {
        console.log(`  ${op}: ${c}`);
      }
    } catch(err) {
      console.log('Still parse error:', err.message);
    }
  }
}

inspectPreSanitized().catch(console.error);
