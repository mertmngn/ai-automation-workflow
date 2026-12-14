const fs = require('fs');

// 1. DiscoverView.tsx ve Garage3DCard.tsx içeriğini incele
console.log('=== GARAGE3DCARD.TSX ===');
if (fs.existsSync('C:/VULQ/src/components/Garage3DCard.tsx')) {
  console.log(fs.readFileSync('C:/VULQ/src/components/Garage3DCard.tsx', 'utf8'));
}

console.log('=== DISCOVERVIEW.TSX (ILK 120 SATIR) ===');
if (fs.existsSync('C:/VULQ/src/components/DiscoverView.tsx')) {
  console.log(fs.readFileSync('C:/VULQ/src/components/DiscoverView.tsx', 'utf8').split('\n').slice(0, 120).join('\n'));
}

// 2. App.tsx içinde sekmeleri ScreenGuard ile izole et ki uygulama asla en başa atmasın
const appPath = 'C:/VULQ/src/App.tsx';
let appCode = fs.readFileSync(appPath, 'utf8');

if (!appCode.includes("from './components/ScreenGuard'")) {
  appCode = appCode.replace(
    "import { BottomSheet } from './components/BottomSheet';",
    "import { BottomSheet } from './components/BottomSheet';\nimport { ScreenGuard } from './components/ScreenGuard';"
  );

  // Ana sekme bileşenlerini izole et (biri çökse bile diğerleri ve alt menü çalışır)
  appCode = appCode.replace(/<DiscoverView\b([\s\S]*?)\/>/g, '<ScreenGuard><DiscoverView$1/></ScreenGuard>');
  appCode = appCode.replace(/<RoutesView\b([\s\S]*?)\/>/g, '<ScreenGuard><RoutesView$1/></ScreenGuard>');
  appCode = appCode.replace(/<ChatsView\b([\s\S]*?)\/>/g, '<ScreenGuard><ChatsView$1/></ScreenGuard>');
  appCode = appCode.replace(/<LiveGpsView\b([\s\S]*?)\/>/g, '<ScreenGuard><LiveGpsView$1/></ScreenGuard>');
  appCode = appCode.replace(/<GarageProfileView\b([\s\S]*?)\/>/g, '<ScreenGuard><GarageProfileView$1/></ScreenGuard>');

  fs.writeFileSync(appPath, appCode, 'utf8');
  console.log('APP_TABS_ISOLATED_WITH_SCREENGUARD');
}
