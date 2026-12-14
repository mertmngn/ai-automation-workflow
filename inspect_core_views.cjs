const fs = require('fs');
const path = require('path');

const files = [
  'src/App.tsx',
  'src/components/ChatsView.tsx',
  'src/components/CreateRouteView.tsx',
  'src/components/GarageProfileView.tsx',
  'src/components/LiveGpsView.tsx',
  'src/components/RoutesView.tsx'
];

for (const rel of files) {
  const full = path.join('C:/VULQ', rel);
  if (fs.existsSync(full)) {
    const content = fs.readFileSync(full, 'utf8');
    console.log(`=== ${rel} (${content.split('\n').length} lines) ===`);
    console.log(content.slice(0, 1200));
  } else {
    console.log(`=== ${rel} (MISSING) ===`);
  }
}
