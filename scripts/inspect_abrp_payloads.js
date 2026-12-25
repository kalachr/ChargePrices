const fs = require('fs');

async function inspectAbprPayloads() {
  console.log('Reading tmp/abrp.har...');
  const data = JSON.parse(fs.readFileSync('tmp/abrp.har', 'utf8'));
  const entries = data.log.entries;
  console.log('Entries total:', entries.length);

  const targetEndpoints = [
    '/2/charger/_search/bounding-boxes/ids',
    '/2/charger/_get/geo-chargers',
    '/2/charger/_get/details',
    '/2/charger/_evse-status/compact',
    '/2/charger/_search/geopoint'
  ];

  for (const ep of targetEndpoints) {
    console.log('\n========================================');
    console.log('ENDPOINT:', ep);
    const matches = entries.filter(e => e.request.url.includes(ep));
    console.log('Matches count:', matches.length);
    if (matches.length > 0) {
      const sample = matches[0];
      console.log('Sample URL:', sample.request.url);
      console.log('Sample Method:', sample.request.method);
      console.log('Sample Req Headers:', sample.request.headers.filter(h => ['authorization', 'apikey', 'user-agent', 'content-type', 'referer'].includes(h.name.toLowerCase())));
      if (sample.request.postData) {
        console.log('Sample PostData text (first 300 chars):', sample.request.postData.text ? sample.request.postData.text.slice(0, 300) : null);
      }
      console.log('Sample Resp Status:', sample.response.status);
      console.log('Sample Resp MIME:', sample.response.content.mimeType);
      if (sample.response.content.text) {
        console.log('Sample Resp Text (first 500 chars):', sample.response.content.text.slice(0, 500));
        try {
          const parsed = JSON.parse(sample.response.content.text);
          console.log('Parsed top-level keys:', Object.keys(parsed));
          if (Array.isArray(parsed)) {
            console.log('Parsed is array, length:', parsed.length);
            console.log('Sample item:', JSON.stringify(parsed[0]).slice(0, 300));
          } else if (parsed.data) {
            console.log('parsed.data type:', typeof parsed.data, Array.isArray(parsed.data) ? `Array length ${parsed.data.length}` : Object.keys(parsed.data));
            if (Array.isArray(parsed.data) && parsed.data.length > 0) {
              console.log('Sample item in parsed.data:', JSON.stringify(parsed.data[0]).slice(0, 300));
            }
          }
        } catch (e) {
          console.log('Could not parse JSON response:', e.message);
        }
      }
    }
  }
}

inspectAbprPayloads().catch(console.error);
