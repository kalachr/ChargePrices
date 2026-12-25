const fs = require('fs');
const zlib = require('zlib');

const buf = fs.readFileSync('tmp/cenik-dobijeni-v-siti-pre-point-aktualne-platny-2.pdf');
let pos = 0;
while (pos < buf.length) {
  const streamIdx = buf.indexOf(Buffer.from('stream'), pos);
  if (streamIdx === -1) break;
  let dataStart = streamIdx + 6;
  if (buf[dataStart] === 0x0d && buf[dataStart+1] === 0x0a) dataStart += 2;
  else if (buf[dataStart] === 0x0a) dataStart += 1;
  const endIdx = buf.indexOf(Buffer.from('endstream'), dataStart);
  if (endIdx === -1) break;

  const raw = buf.slice(dataStart, endIdx);
  try {
    const decomp = zlib.inflateSync(raw);
    const text = decomp.toString('utf8');
    if (text.includes('Kč') || text.includes('kWh') || text.includes('PRE CHARGE') || text.includes('SILVER') || text.includes('GOLD')) {
      console.log(`Stream at ${streamIdx}: decompressed ${decomp.length} bytes.`);
      const tjRegex = /(?:\[(.*?)\]\s*TJ|\((.*?)\)\s*Tj)/g;
      let m;
      const lines = [];
      while ((m = tjRegex.exec(text)) !== null) {
        if (m[1]) {
          const parts = m[1].match(/\(([^)]*)\)/g) || [];
          lines.push(parts.map(p => p.slice(1, -1)).join(''));
        } else if (m[2]) {
          lines.push(m[2]);
        }
      }
      console.log('Lines count:', lines.length);
      console.log(lines.join(' | '));
    }
  } catch(e) {}
  pos = endIdx + 9;
}
