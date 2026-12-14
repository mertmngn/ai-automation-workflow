const fs = require('fs');
const appPath = 'C:/VULQ/src/App.tsx';
let code = fs.readFileSync(appPath, 'utf8');

const lines = code.split('\n');
lines.forEach((line, idx) => {
  if (line.includes('Navigation')) {
    console.log(`Line ${idx + 1}: ${line}`);
  }
});

// <Navigation ... /> etiketini güvenli bir inline SVG ikonuyla değiştir
code = code.replace(
  /<Navigation\b([^>]*)\/>/g,
  '<svg$1 viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>'
);

fs.writeFileSync(appPath, code, 'utf8');
console.log('REPLACED_NAVIGATION_ICON');
