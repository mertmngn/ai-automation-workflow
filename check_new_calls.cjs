const fs = require('fs');
const path = require('path');

console.log('=== SCREENGUARD.TSX ===');
console.log(fs.readFileSync('C:/VULQ/src/components/ScreenGuard.tsx', 'utf8'));

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(name)) {
      const lines = fs.readFileSync(p, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (/\bnew\s+[A-Za-z_$]/.test(line)) {
          console.log(`${path.relative('C:/VULQ', p)}:${i + 1}: ${line.trim()}`);
        }
      });
    }
  }
}
console.log('=== SRC ICINDEKI "new " KULLANIMLARI ===');
walk('C:/VULQ/src');
