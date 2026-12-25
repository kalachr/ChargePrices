const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

for (let i = 0; i < har.log.entries.length; i++) {
  const e = har.log.entries[i];
  if (e.request.url.includes('_get/details') && e.response.content.text) {
    console.log(`[Entry ${i}] _get/details response:`);
    const json = JSON.parse(e.response.content.text);
    console.log(JSON.stringify(json, null, 2).slice(0, 1500));
    break;
  }
}
