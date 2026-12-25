const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

for (let i = 0; i < har.log.entries.length; i++) {
  const e = har.log.entries[i];
  const reqUrl = e.request.url;
  const reqBody = e.request.postData?.text || '';
  const resBody = e.response.content?.text || '';

  if (reqBody.includes('98917844320') || reqBody.includes('Njů bába')) {
    console.log(`[Entry ${i}] REQUEST URL: ${reqUrl.slice(0, 100)}`);
  }
  if (resBody.includes('98917844320') || resBody.includes('Njů bába')) {
    console.log(`[Entry ${i}] RESPONSE URL: ${reqUrl.slice(0, 100)}`);
  }
}
