const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

for (let i = 0; i < har.log.entries.length; i++) {
  const e = har.log.entries[i];
  if (e.request.url.includes('/amenities')) {
    console.log(`[Entry ${i}] URL: ${e.request.url}`);
    const text = e.response.content.text || '';
    console.log('Response excerpt:', text.slice(0, 800));
    break;
  }
}
