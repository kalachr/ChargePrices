const fs = require('fs');

async function inspectCezStreams() {
  const buf = fs.readFileSync('tmp/cenik_elektromobilita_10_2026_cz.pdf');
  const str = buf.toString('binary');
  const zlib = require('zlib');
  
  // Find all objects
  const objRegex = /(\d+)\s+(\d+)\s+obj([\s\S]*?)endobj/g;
  let match;
  let objCount = 0;
  while ((match = objRegex.exec(str)) !== null) {
    objCount++;
    const id = match[1];
    const body = match[3];
    if (body.includes('stream')) {
      const streamData = body.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
      if (streamData) {
        try {
          const raw = Buffer.from(streamData[1], 'binary');
          const decomp = zlib.inflateSync(raw);
          const s = decomp.toString('utf8');
          console.log(`Obj ${id} decompressed length: ${s.length}, preview: ${s.slice(0, 100)}`);
        } catch(e) {
          // console.log(`Obj ${id} inflate error: ${e.message}`);
        }
      }
    }
  }
  console.log(`Total objects checked: ${objCount}`);
}

inspectCezStreams();
