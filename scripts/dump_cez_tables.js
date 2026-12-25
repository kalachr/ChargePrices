const fs = require('fs');
const zlib = require('zlib');

function decodePdfStream(buf, streamIdx) {
  let dataStart = streamIdx + 6;
  if (buf[dataStart] === 0x0d && buf[dataStart+1] === 0x0a) dataStart += 2;
  else if (buf[dataStart] === 0x0a) dataStart += 1;
  const endIdx = buf.indexOf(Buffer.from('endstream'), dataStart);
  const raw = buf.slice(dataStart, endIdx);
  return zlib.inflateSync(raw).toString('utf8');
}

const buf = fs.readFileSync('tmp/cenik_elektromobilita_10_2026_cz.pdf');
// Check streams at 34175 and 37298
for (const offset of [34175, 37298]) {
  console.log(`\n================ OFFSET ${offset} ================`);
  const text = decodePdfStream(buf, offset);
  
  // Extract all text operations: [(...)]TJ or (...)Tj
  const tjRegex = /(?:\[(.*?)\]\s*TJ|\((.*?)\)\s*Tj)/g;
  let m;
  const lines = [];
  while ((m = tjRegex.exec(text)) !== null) {
    if (m[1]) {
      // TJ array
      const parts = m[1].match(/\(([^)]*)\)/g) || [];
      const joined = parts.map(p => p.slice(1, -1)).join('');
      lines.push(joined);
    } else if (m[2]) {
      lines.push(m[2]);
    }
  }
  console.log('Extracted lines count:', lines.length);
  console.log(lines.join(' | '));
}
