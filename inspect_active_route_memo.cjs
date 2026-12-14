const fs = require('fs');
const lines = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8').split('\n');

const show = (s, e) => {
  console.log(`=== APP.TSX (${s}-${e}) ===`);
  for (let i = s - 1; i < Math.min(e, lines.length); i++) console.log(`${i + 1}: ${lines[i]}`);
};

show(1178, 1205);
show(2725, 2748);
