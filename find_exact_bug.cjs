const fs = require('fs');
const path = require('path');

function scanDir(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) scanDir(p);
    else if (p.endsWith('.ts') || p.endsWith('.tsx')) {
      const txt = fs.readFileSync(p, 'utf8');
      const matches = txt.match(/new\s+[A-Za-z0-9_.$]+\s*\(/g);
      if (matches) {
        const filtered = matches.filter(m => !/new\s+(Date|Map|Set|Array|Promise|Error|RegExp|URLSearchParams|FormData|FileReader|Blob)\b/.test(m));
        if (filtered.length) console.log(path.basename(p), '-->', [...new Set(filtered)].join(', '));
      }
    }
  }
}
console.log('=== TUM OZEL NEW CAGRISI YAPAN DOSYALAR ===');
scanDir('C:/VULQ/src');

console.log('=== CHATSVIEW ILK 90 SATIR ===');
console.log(fs.readFileSync('C:/VULQ/src/components/ChatsView.tsx', 'utf8').split('\n').slice(0, 90).join('\n'));
