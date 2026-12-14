const fs = require('fs');
console.log('=== INDEX.HTML ===');
console.log(fs.readFileSync('C:/VULQ/index.html', 'utf8'));
console.log('=== PUBLIC DIR ===');
console.log(fs.existsSync('C:/VULQ/public') ? fs.readdirSync('C:/VULQ/public') : 'NO_PUBLIC');
