const fs = require('fs');

// 1. App.tsx içindeki bozuk yamaları temizle
const appPath = 'C:/VULQ/src/App.tsx';
let app = fs.readFileSync(appPath, 'utf8');
app = app.replace(/const autoTranslateText = async[\s\S]*?\};\s*/g, '');
app = app.replace(/\/\* VULQ_AUTO_TRANSLATOR \*\/[\s\S]*?return \(\s*<div className="mt-1[\s\S]*?\);\s*\};\s*/g, '');
fs.writeFileSync(appPath, app, 'utf8');

// 2. App.tsx'in geri kalanını ve src/ içindeki dosya listesini yazdır
console.log('--- SRC DOSYALARI ---');
console.log(fs.readdirSync('C:/VULQ/src'));
if (fs.existsSync('C:/VULQ/src/components')) {
  console.log('--- COMPONENTS ---');
  console.log(fs.readdirSync('C:/VULQ/src/components'));
}
console.log('--- APP.TSX (60-200) ---');
console.log(app.split('\n').slice(0, 140).join('\n'));
