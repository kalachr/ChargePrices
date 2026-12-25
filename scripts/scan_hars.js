const fs = require('fs');
const readline = require('readline');

async function scanHar(filePath) {
  console.log('=== Scanning ' + filePath + ' ===');
  const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  
  const urls = new Map();
  let count = 0;
  for await (const line of rl) {
    const match = line.match(/"url":\s*"(https?:\/\/[^"]+)"/);
    if (match) {
      count++;
      const fullUrl = match[1];
      try {
        const parsed = new URL(fullUrl);
        const key = parsed.origin + parsed.pathname;
        urls.set(key, (urls.get(key) || 0) + 1);
      } catch (e) {
        urls.set(fullUrl.slice(0, 80), (urls.get(fullUrl.slice(0, 80)) || 0) + 1);
      }
    }
  }
  console.log('Total URLs found in HAR: ' + count);
  console.log('Unique endpoints:');
  const sorted = Array.from(urls.entries()).sort((a,b) => b[1] - a[1]);
  for (const [url, c] of sorted.slice(0, 30)) {
    console.log('  [' + c + '] ' + url);
  }
}

async function main() {
  await scanHar('tmp/abrp.har');
  await scanHar('tmp/pre.har');
}

main().catch(err => console.error(err));
