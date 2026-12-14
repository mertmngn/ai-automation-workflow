const fs = require('fs');

const gpsLines = fs.readFileSync('C:/VULQ/src/components/LiveGpsView.tsx', 'utf8').split('\n');
console.log('=== LIVEGPSVIEW.TSX (250-460) ===');
for (let i = 249; i < Math.min(460, gpsLines.length); i++) console.log(`${i + 1}: ${gpsLines[i]}`);

const appLines = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8').split('\n');
appLines.forEach((l, i) => {
  if (/GPS ile Resmi Sürüşü Başlat|handleStartBrandCampaignGps|handleToggleJoinRoute|participants/.test(l)) {
    console.log(`APP:${i + 1}: ${l.trim()}`);
  }
});
