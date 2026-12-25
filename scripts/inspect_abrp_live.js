const fs = require('fs');

async function inspectAbprLiveReq() {
  const data = JSON.parse(fs.readFileSync('tmp/abrp.har', 'utf8'));
  const entries = data.log.entries;
  
  const searchEntries = entries.filter(e => e.request.url.includes('/2/charger/_search/bounding-boxes/ids'));
  console.log('Search entries count:', searchEntries.length);
  if (searchEntries.length > 0) {
    const s = searchEntries[0];
    console.log('Search URL:', s.request.url);
    console.log('Search method:', s.request.method);
    console.log('Search headers:', s.request.headers.filter(h => !h.name.startsWith(':')));
    console.log('Search postData:', s.request.postData.text);
    console.log('Search response sample:', s.response.content.text.slice(0, 300));
  }

  // Find a search entry that returned non-empty chargers
  for (const s of searchEntries) {
    if (s.response.content.text && s.response.content.text.length > 50) {
      console.log('\nFound non-empty search response!');
      console.log('postData:', s.request.postData.text.slice(0, 300));
      console.log('response:', s.response.content.text.slice(0, 500));
      break;
    }
  }

  // Check /2/charger/_search/geopoint
  const geoSearch = entries.filter(e => e.request.url.includes('/2/charger/_search/geopoint'));
  console.log('\nGeopoint search count:', geoSearch.length);
  if (geoSearch.length > 0) {
    console.log('Geopoint URL:', geoSearch[0].request.url);
    console.log('Geopoint postData:', geoSearch[0].request.postData.text);
    console.log('Geopoint response:', geoSearch[0].response.content.text.slice(0, 400));
  }
}

inspectAbprLiveReq().catch(console.error);
