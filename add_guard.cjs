const fs = require('fs');

// 1. Siyah ekranı engelleyen React ErrorBoundary + Otomatik Kurtarma bileşeni
const guardCode = `import React from 'react';

export class ScreenGuard extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorMsg: String(error?.message || error) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h2 className="text-lg font-bold text-orange-400">Ekran Yenileniyor</h2>
          <p className="text-xs text-zinc-400 max-w-xs">{this.state.errorMsg}</p>
          <button
            type="button"
            onClick={() => {
              localStorage.clear();
              window.location.reload();
            }}
            className="px-5 py-3 rounded-xl bg-orange-500 text-black font-bold text-xs"
          >
            Ana Sayfaya Dön
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
`;
fs.writeFileSync('C:/VULQ/src/components/ScreenGuard.tsx', guardCode, 'utf8');

// 2. main.tsx içine ScreenGuard sarmalayıcısını ekle
let mainPath = 'C:/VULQ/src/main.tsx';
let main = fs.readFileSync(mainPath, 'utf8');
if (!main.includes('ScreenGuard')) {
  main = `import { ScreenGuard } from './components/ScreenGuard';\n` + main;
  main = main.replace('<App />', '<ScreenGuard><App /></ScreenGuard>');
  fs.writeFileSync(mainPath, main, 'utf8');
}
console.log('GUARD_OK');
