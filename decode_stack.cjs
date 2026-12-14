const fs = require('fs');
const path = require('path');

const assetsDir = 'C:/VULQ/dist/assets';
const jsFile = fs.readdirSync(assetsDir).find(f => f.endsWith('.js'));
const jsCode = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');

// Ekran görüntüsündeki 5 stack pozisyonunun etrafındaki kodu yazdır (49051, 71858, 82776, 127996, 127043)
const lines = jsCode.split('\n');
const line10 = lines[9] || '';

[49051, 71858, 82776, 127996, 127043].forEach(col => {
  console.log(`=== COL ${col} ===`);
  console.log(line10.slice(Math.max(0, col - 220), col + 220));
});
