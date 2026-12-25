const fs = require('fs');

async function inspectPrePayloads() {
  console.log('Reading tmp/pre.har...');
  const data = JSON.parse(fs.readFileSync('tmp/pre.har', 'utf8'));
  const entries = data.log.entries;
  console.log('Entries total:', entries.length);

  const smatricsEntries = entries.filter(e => e.request.url.includes('smatrics'));
  console.log('Smatrics entries:', smatricsEntries.length);

  const urls = new Map();
  for (const e of smatricsEntries) {
    try {
      const u = new URL(e.request.url);
      const k = u.origin + u.pathname;
      urls.set(k, (urls.get(k) || 0) + 1);
    } catch(err) {}
  }
  console.log('Smatrics endpoints:');
  for (const [k, count] of urls.entries()) {
    console.log(`  [${count}] ${k}`);
  }

  // Inspect responses from:
  // /b2c/locations/reduced
  // /b2c/locations/reduced/bounding-box
  // /b2c/locations/location-ids
  // /b2c/evses/status
  for (const pattern of ['/b2c/locations/reduced', '/b2c/locations/location-ids', '/b2c/evses/status']) {
    console.log('\n========================================');
    console.log('Pattern:', pattern);
    const m = smatricsEntries.filter(e => e.request.url.includes(pattern) && e.response.content.text);
    console.log('Matches:', m.length);
    if (m.length > 0) {
      const sample = m[0];
      console.log('Sample URL:', sample.request.url);
      console.log('Sample Method:', sample.request.method);
      if (sample.request.postData) {
        console.log('Sample PostData:', sample.request.postData.text.slice(0, 300));
      }
      console.log('Sample Resp Text (first 600 chars):', sample.response.content.text.slice(0, 600));
      try {
        const parsed = JSON.parse(sample.response.content.text);
        if (Array.isArray(parsed)) {
          console.log('Array length:', parsed.length);
          console.log('Sample element:', JSON.stringify(parsed[0], null, 2).slice(0, 800));
        } else {
          console.log('Object keys:', Object.keys(parsed));
          console.log('Sample data:', JSON.stringify(parsed, null, 2).slice(0, 800));
        }
      } catch(e) {}
    }
  }
}

inspectPrePayloads().catch(console.error);
