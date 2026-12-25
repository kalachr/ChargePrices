const fs = require('fs');

const har = JSON.parse(fs.readFileSync('tmp/error.har', 'utf8'));

for (let i = 0; i < har.log.entries.length; i++) {
  const e = har.log.entries[i];
  if (e.request.url.includes('151547712/amenities')) {
    console.log(`[Entry ${i}] URL: ${e.request.url}`);
    const json = JSON.parse(e.response.content.text);
    console.log('Items count:', json.items?.length);
    json.items?.forEach(item => {
      console.log(`id: ${item.id}, name: "${item.name}", cat: ${item.categories}`);
    });
  }
}
