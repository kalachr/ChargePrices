const fs = require('fs');
const zlib = require('zlib');

const buf = fs.readFileSync('tmp/cenik_elektromobilita_10_2026_cz.pdf');
let pos = 0;
while (pos < buf.length) {
  const streamIdx = buf.indexOf(Buffer.from('stream'), pos);
  if (streamIdx === -1) break;
  
  // Find start of stream data: after 'stream\r\n' or 'stream\n'
  let dataStart = streamIdx + 6;
  if (buf[dataStart] === 0x0d && buf[dataStart+1] === 0x0a) dataStart += 2;
  else if (buf[dataStart] === 0x0a) dataStart += 1;

  const endIdx = buf.indexOf(Buffer.from('endstream'), dataStart);
  if (endIdx === -1) break;

  const raw = buf.slice(dataStart, endIdx);
  try {
    const decomp = zlib.inflateSync(raw);
    const text = decomp.toString('utf8');
    console.log(`Stream at ${streamIdx}: decompressed ${decomp.length} bytes. Sample:`);
    console.log(text.slice(0, 300));
  } catch(e) {
    // maybe DCT or other
  }
  pos = endIdx + 9;
}
