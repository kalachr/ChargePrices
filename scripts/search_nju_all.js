const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

for (let i = 0; i < har.log.entries.length; i++) {
  const entry = har.log.entries[i];
  const str = JSON.stringify(entry);
  if (str.includes('98917844320') || str.includes('Njů bába')) {
    console.log(`[Entry ${i}] has 98917844320 or Njů bába in:`);
    if (JSON.stringify(entry.request).includes('Njů bába')) console.log('  - in REQUEST');
    if (JSON.stringify(entry.response).includes('Njů bába')) console.log('  - in RESPONSE');
  }
}
