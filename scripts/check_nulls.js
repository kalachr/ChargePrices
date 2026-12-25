const fs = require('fs');

const data = JSON.parse(fs.readFileSync('tmp/pre.har', 'utf8'));
const entry = data.log.entries.find(e => e.request.url.includes('/b2c/locations/reduced') && !e.request.url.includes('/bounding-box') && e.response.content.text);
const raw = entry.response.content.text;
const idx = raw.indexOf('\u0000');
console.log('First null byte at:', idx);
let nextNonZero = idx;
while (nextNonZero < raw.length && raw.charCodeAt(nextNonZero) === 0) {
  nextNonZero++;
}
console.log('Null run length:', nextNonZero - idx);
console.log('After nulls (150 chars):', JSON.stringify(raw.slice(nextNonZero, nextNonZero + 150)));
