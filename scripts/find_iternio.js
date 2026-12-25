const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

for (let i = 0; i < har.log.entries.length; i++) {
  const entry = har.log.entries[i];
  const url = entry.request.url;
  if (url.includes('iternio') || url.includes('chargers') || url.includes('geo') || url.includes('stations')) {
    console.log(`[Entry ${i}] ${entry.request.method} ${url.slice(0, 100)}`);
  }
}
