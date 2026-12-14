const fs = require('fs');
const map = JSON.parse(fs.readFileSync('C:/VULQ/dist/assets/index-x1cEpBgp.js.map', 'utf8'));

// VLQ decoder to map generated line 10, column 49051 back to original source & line
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const mapChar = new Map(CHARS.split('').map((c, i) => [c, i]));

function decodeVLQ(str, startIdx) {
  let result = 0, shift = 0, idx = startIdx;
  while (idx < str.length) {
    const b = mapChar.get(str[idx++]);
    if (b === undefined) break;
    result += (b & 31) << shift;
    if ((b & 32) === 0) {
      const neg = (result & 1) === 1;
      result >>= 1;
      return { value: neg ? -result : result, nextIdx: idx };
    }
    shift += 5;
  }
  return null;
}

const groups = map.mappings.split(';');
const lineSegs = (groups[9] || '').split(',');
let genCol = 0, srcIdx = 0, origLine = 0, origCol = 0;
let best = null;

for (const seg of lineSegs) {
  if (!seg) continue;
  let i = 0;
  const dGenCol = decodeVLQ(seg, i); if (!dGenCol) continue;
  genCol += dGenCol.value; i = dGenCol.nextIdx;
  if (i >= seg.length) {
    if (genCol <= 49051) best = { genCol, srcIdx, origLine, origCol };
    continue;
  }
  const dSrc = decodeVLQ(seg, i); if (!dSrc) continue;
  srcIdx += dSrc.value; i = dSrc.nextIdx;
  const dOrigLine = decodeVLQ(seg, i); if (!dOrigLine) continue;
  origLine += dOrigLine.value; i = dOrigLine.nextIdx;
  const dOrigCol = decodeVLQ(seg, i); if (!dOrigCol) continue;
  origCol += dOrigCol.value;
  if (genCol <= 49051) best = { genCol, srcIdx, origLine, origCol };
}

console.log('Closest mapping <= 49051:', best);
if (best) {
  console.log('Source file:', map.sources[best.srcIdx]);
  console.log('Original line (1-based):', best.origLine + 1, 'col:', best.origCol);
  const content = map.sourcesContent && map.sourcesContent[best.srcIdx];
  if (content) {
    const srcLines = content.split('\n');
    const start = Math.max(0, best.origLine - 8);
    const end = Math.min(srcLines.length, best.origLine + 9);
    console.log('--- SOURCE SNIPPET ---');
    for (let l = start; l < end; l++) {
      console.log(`${l + 1}${l === best.origLine ? ' >>>' : '    '}: ${srcLines[l]}`);
    }
  }
}
