const fs = require('fs');
const appLines = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8').split('\n');
appLines.forEach((l, i) => {
  if (/useState<RouteItem\[\]>|useState<BrandCampaign\[\]>|SEED_|MOCK_|INITIAL_/i.test(l)) {
    console.log(`APP:${i + 1}: ${l.trim()}`);
  }
});
const rvLines = fs.readFileSync('C:/VULQ/src/components/RoutesView.tsx', 'utf8').split('\n');
rvLines.forEach((l, i) => {
  if (/onToggleJoin|Katıl|sürücü|participants/i.test(l)) {
    console.log(`ROUTES:${i + 1}: ${l.trim()}`);
  }
});
