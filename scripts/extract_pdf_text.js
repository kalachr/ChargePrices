const fs = require('fs');
const zlib = require('zlib');

function extractPdfText(filePath) {
  console.log('Extracting text from:', filePath);
  const buf = fs.readFileSync(filePath);
  const content = buf.toString('binary');
  
  // Find all FlateDecode streams
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  let allText = '';

  while ((match = streamRegex.exec(content)) !== null) {
    const rawStream = Buffer.from(match[1], 'binary');
    try {
      const decompressed = zlib.inflateSync(rawStream);
      const text = decompressed.toString('utf8');
      
      // Look for text in BT ... ET blocks or string literals ( ... ) Tj / TJ
      const tjMatches = text.match(/\(([^)]+)\)\s*(?:Tj|'|")/g) || [];
      for (const m of tjMatches) {
        const inner = m.match(/\(([^)]+)\)/);
        if (inner && inner[1]) {
          allText += inner[1] + ' ';
        }
      }
      
      // Also look for TJ arrays: [ (str) num (str) ] TJ
      const arrayMatches = text.match(/\[(.*?)\]\s*TJ/g) || [];
      for (const m of arrayMatches) {
        const parts = m.match(/\(([^)]+)\)/g) || [];
        for (const p of parts) {
          allText += p.slice(1, -1);
        }
        allText += ' ';
      }
    } catch(e) {
      // not a flate stream or uncompressed
    }
  }

  console.log('Total extracted text length:', allText.length);
  console.log('Preview (first 1000 chars):');
  console.log(allText.slice(0, 1000));
  
  // Search for prices
  const czkMatches = allText.match(/[^\.\n\r]{0,30}(?:Kč|kwh|kč|CZK|AC|DC|HPC|paušál|tarif)[^\.\n\r]{0,30}/gi) || [];
  console.log('\nRelevant price snippets count:', czkMatches.length);
  console.log('Sample snippets:', czkMatches.slice(0, 20));
}

extractPdfText('tmp/cenik_elektromobilita_10_2026_cz.pdf');
console.log('\n=============================================');
extractPdfText('tmp/cenik-dobijeni-v-siti-pre-point-aktualne-platny-2.pdf');
