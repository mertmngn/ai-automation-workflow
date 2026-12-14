const fs = require('fs');
const path = require('path');

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else if (/\.(ts|tsx|css)$/.test(name) && !name.endsWith('.backup.tsx')) {
      let code = fs.readFileSync(p, 'utf8');
      const before = code;

      code = code
        .replace(/#F97316/gi, '#B45309')
        .replace(/#FB923C/gi, '#D97706')
        .replace(/#EA580C/gi, '#92400E')
        .replace(/bg-orange-500/g, 'bg-amber-700')
        .replace(/bg-orange-600/g, 'bg-amber-800')
        .replace(/hover:bg-orange-400/g, 'hover:bg-amber-600')
        .replace(/hover:bg-orange-500/g, 'hover:bg-amber-700')
        .replace(/text-orange-400/g, 'text-amber-500/90')
        .replace(/text-orange-300/g, 'text-amber-400/90')
        .replace(/border-orange-500/g, 'border-amber-700/70')
        .replace(/from-orange-500/g, 'from-amber-700')
        .replace(/to-orange-600/g, 'to-amber-800')
        .replace(/text-amber-300/g, 'text-amber-400/90');

      if (code !== before) {
        fs.writeFileSync(p, code, 'utf8');
        console.log('DIMMED:', path.relative('C:/VULQ', p));
      }
    }
  }
}

walk('C:/VULQ/src');
