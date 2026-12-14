const fs = require('fs');
const code = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8');
const lines = code.split('\n');
lines.forEach((l, i) => {
  if (/activeTab|Sür|Garajım|Akış|<nav|Mağaza|PRO/.test(l)) {
    console.log(`${i + 1}: ${l}`);
  }
});
