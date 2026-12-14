const fs = require('fs');
const lines = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8').split('\n');
for (let i = 2384; i < Math.min(lines.length, 2545); i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
