const fs = require('fs');

// 1. ScreenGuard.tsx içine componentStack yazdırmayı ekle ki çöken bileşenin tam adını görelim
const sgPath = 'C:/VULQ/src/components/ScreenGuard.tsx';
let sg = fs.readFileSync(sgPath, 'utf8');
if (!sg.includes('componentStack')) {
  sg = sg.replace(
    'componentDidCatch(error: Error) {',
    'componentDidCatch(error: Error, info: any) { try { (this as any)._compStack = info?.componentStack || ""; } catch {}'
  );
  sg = sg.replace(
    '{this.state.error.stack}',
    '{this.state.error.stack}\n{(this as any)._compStack ? "\\n--- BILESEN ZINCIRI ---" + (this as any)._compStack : ""}'
  );
  fs.writeFileSync(sgPath, sg, 'utf8');
  console.log('SCREENGUARD_COMPONENT_STACK_ADDED');
}

// 2. App.tsx içinde onboarded=true olduğunda render edilen tüm JSX bileşenlerini listele
const app = fs.readFileSync('C:/VULQ/src/App.tsx', 'utf8');
const jsxTags = [...new Set((app.match(/<[A-Z][A-Za-z0-9_]*/g) || []).map(t => t.slice(1)))];
console.log('=== APP.TSX ICINDEKI BILESENLER ===');
console.log(jsxTags.join(', '));
