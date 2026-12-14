const fs = require('fs');

const guardCode = [
  "import React from 'react';",
  "",
  "export class ScreenGuard extends React.Component<{ children: React.ReactNode }, { hasError: boolean; errorMsg: string; stackInfo: string }> {",
  "  constructor(props: any) {",
  "    super(props);",
  "    this.state = { hasError: false, errorMsg: '', stackInfo: '' };",
  "  }",
  "  static getDerivedStateFromError(error: any) {",
  "    const nl = String.fromCharCode(10);",
  "    return {",
  "      hasError: true,",
  "      errorMsg: String(error?.message || error),",
  "      stackInfo: String(error?.stack || '').split(nl).slice(0, 6).join(nl)",
  "    };",
  "  }",
  "  render() {",
  "    if (this.state.hasError) {",
  "      return (",
  "        <div className=\"min-h-screen bg-[#0A0A0A] text-white flex flex-col items-center justify-center p-6 text-center space-y-4\">",
  "          <h2 className=\"text-lg font-bold text-orange-400\">Hata Detayı Yakalandı</h2>",
  "          <p className=\"text-sm font-semibold text-red-400\">{this.state.errorMsg}</p>",
  "          <pre className=\"text-[10px] text-zinc-400 bg-zinc-900 p-3 rounded-lg max-w-sm overflow-x-auto text-left whitespace-pre-wrap\">{this.state.stackInfo}</pre>",
  "          <button type=\"button\" onClick={() => this.setState({ hasError: false, errorMsg: '', stackInfo: '' })} className=\"px-5 py-3 rounded-xl bg-orange-500 text-black font-bold text-xs\">Geri Dön ve Devam Et</button>",
  "        </div>",
  "      );",
  "    }",
  "    return this.props.children;",
  "  }",
  "}"
].join(String.fromCharCode(10));

fs.writeFileSync('C:/VULQ/src/components/ScreenGuard.tsx', guardCode, 'utf8');
console.log('GUARD_FIXED_OK');
