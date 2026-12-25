const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));
console.log('Searching in error.har entries:', har.log.entries.length);

for (let i = 0; i < har.log.entries.length; i++) {
  const entry = har.log.entries[i];
  const url = entry.request.url;
  const resText = (entry.response.content && entry.response.content.text) || '';
  const reqText = (entry.request.postData && entry.request.postData.text) || '';
  if (resText.includes('98917844320') || resText.includes('Njů bába')) {
    console.log(`[Entry ${i}] RESPONSE has it. Method: ${entry.request.method}, URL: ${url}`);
  }
  if (reqText.includes('98917844320') || reqText.includes('Njů bába')) {
    console.log(`[Entry ${i}] REQUEST has it. Method: ${entry.request.method}, URL: ${url}`);
  }
}
