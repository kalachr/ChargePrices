const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

const entry98 = har.log.entries[98];
console.log('Entry 98 URL:', entry98.request.url);
const resText = entry98.response.content.text || '';
console.log('Entry 98 response contains 98917844320?', resText.includes('98917844320'));
console.log('Entry 98 response contains Njů bába?', resText.includes('Njů bába'));
