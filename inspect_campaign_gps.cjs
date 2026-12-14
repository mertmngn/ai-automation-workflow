const fs = require('fs');
const lines = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (/activeBrandCampaignId|activeGpsRouteId|<LiveGpsView/.test(l)) {
    console.log(`${i + 1}: ${l.trim()}`);
  }
});
