const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

const entry99 = har.log.entries[99];
const resJson = JSON.parse(entry99.response.content.text);
console.log('Keys in entry 99 response stations:', Object.keys(resJson.stations).length);

const stRes = resJson.stations['ABRP_98917844320'];
console.log('Result for ABRP_98917844320:', JSON.stringify(stRes, null, 2));
