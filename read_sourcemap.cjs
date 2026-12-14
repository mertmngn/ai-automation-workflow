const fs = require('fs');
const path = require('path');

// 1. Hata yakalayıcıdaki (ScreenGuard) önceki stack satırını sourcemap üzerinden çöz ve DiscoverView / OnboardingFlow içeriğini kontrol et
const assetsDir = 'C:/VULQ/dist/assets';
const mapFile = fs.readdirSync(assetsDir).find(f => f.endsWith('.js.map'));
if (mapFile) {
  const map = JSON.parse(fs.readFileSync(path.join(assetsDir, mapFile), 'utf8'));
  console.log('=== PAKET ICINDEKI KAYNAK DOSYALAR ===');
  console.log(map.sources.filter(s => s.includes('src/')));
}

// 2. OnboardingFlow.tsx ve DiscoverView.tsx dosyalarındaki olası çökme noktalarını yazdır
console.log('=== ONBOARDINGFLOW.TSX ===');
if (fs.existsSync('C:/VULQ/src/components/OnboardingFlow.tsx')) {
  console.log(fs.readFileSync('C:/VULQ/src/components/OnboardingFlow.tsx', 'utf8'));
}
