const fs = require('fs');

console.log('Reading index.android.bundle...');
const buf = fs.readFileSync('tmp/index.android.bundle');
console.log('Bundle size:', buf.length, 'bytes');

// Extract printable ASCII strings >= 5 chars
const strings = new Set();
let cur = [];

for (let i = 0; i < buf.length; i++) {
  const b = buf[i];
  if (b >= 32 && b <= 126) {
    cur.push(String.fromCharCode(b));
  } else {
    if (cur.length >= 5) {
      strings.add(cur.join(''));
    }
    cur = [];
  }
}
if (cur.length >= 5) strings.add(cur.join(''));

console.log('Total extracted ASCII strings:', strings.size);

// 1. Search for Tesla URLs
const urls = [];
const authMatches = [];
const chargingEndpoints = [];
const pricingMatches = [];

for (const s of strings) {
  if (s.includes('https://') && (s.includes('tesla') || s.includes('iternio') || s.includes('supercharg'))) {
    urls.push(s);
  }
  if (/oauth|client_id|audience|auth\.tesla|token|refresh_token/i.test(s) && s.length < 120 && s.includes('tesla')) {
    authMatches.push(s);
  }
  if (/charging\/sites|charging\/site|nearby_charging_sites|supercharger|rate_tariffs/i.test(s) && s.length < 150) {
    chargingEndpoints.push(s);
  }
  if (/price.*kwh|cost.*kwh|kwh.*price|supercharger.*price|billing.*rate|tier.*price/i.test(s) && s.length < 120) {
    pricingMatches.push(s);
  }
}

console.log('\n--- Found Tesla URLs (' + urls.length + ') ---');
urls.slice(0, 40).forEach(u => console.log(' ', u));

console.log('\n--- Auth / OAuth Matches (' + authMatches.length + ') ---');
authMatches.slice(0, 30).forEach(a => console.log(' ', a));

console.log('\n--- Charging Endpoints (' + chargingEndpoints.length + ') ---');
chargingEndpoints.slice(0, 30).forEach(c => console.log(' ', c));

console.log('\n--- Pricing Matches (' + pricingMatches.length + ') ---');
pricingMatches.slice(0, 30).forEach(p => console.log(' ', p));
