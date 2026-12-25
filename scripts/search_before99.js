const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

for (let i = 0; i < 99; i++) {
  const e = har.log.entries[i];
  const str = JSON.stringify(e);
  if (str.includes('98917844320') || str.includes('Njů') || str.includes('bába') || str.includes('Dvorecká') || str.includes('Pekařce') || str.includes('Pekařkou')) {
    console.log(`[Entry ${i}] matched: ${e.request.url.slice(0, 100)}`);
  }
}
