const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/abrp.har', 'utf8'));
const priceMatches = [];
for (const e of har.log.entries) {
  const t = e.response.content && e.response.content.text;
  if (t && (t.includes('"prices":') || t.includes('currentPrice'))) {
    priceMatches.push({ url: e.request.url, postData: e.request.postData && e.request.postData.text });
  }
}
console.log('Requests with prices in abrp.har:', priceMatches.length);
priceMatches.forEach(p => console.log('URL:', p.url, 'PostData:', (p.postData || '').slice(0, 100)));
