const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/abrp.har', 'utf8'));
const entries = har.log.entries.filter(e => {
  const t = e.response.content && e.response.content.text;
  return t && (t.includes('"name":') || t.includes('"address":'));
});
console.log('Entries with name/address:', entries.length);
entries.slice(0, 15).forEach(e => console.log('URL:', e.request.url));
