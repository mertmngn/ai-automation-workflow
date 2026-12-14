const fs = require('fs');
const lines = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8').split('\n');

const showLines = (start1Based, end1Based) => {
  console.log(`=== APP.TSX (${start1Based}-${end1Based}) ===`);
  for (let i = start1Based - 1; i < Math.min(end1Based, lines.length); i++) {
    console.log(`${i + 1}: ${lines[i]}`);
  }
};

showLines(1330, 1365);
showLines(1780, 1825);
