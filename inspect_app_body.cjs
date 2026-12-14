const fs = require('fs');
const path = require('path');

// 1. App.tsx dosyasının JSX return kısmını ve useEffect bloklarını yazdır
const appLines = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8').split('\n');
console.log('=== APP.TSX (140 - SONU, TOPLAM: ' + appLines.length + ') ===');
console.log(appLines.slice(140, 360).join('\n'));
