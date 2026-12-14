import React from 'react';

interface ScreenGuardState {
  hasError: boolean;
  errorMsg: string;
  stackInfo: string;
  compStack: string;
}

export class ScreenGuard extends React.Component<{ children: React.ReactNode }, ScreenGuardState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '', stackInfo: '', compStack: '' };
  }

  static getDerivedStateFromError(error: unknown): Partial<ScreenGuardState> {
    const nl = String.fromCharCode(10);
    const err = error as { message?: string; stack?: string } | null;
    return {
      hasError: true,
      errorMsg: String(err?.message || error || 'Bilinmeyen hata'),
      stackInfo: String(err?.stack || '').split(nl).slice(0, 6).join(nl),
    };
  }

  componentDidCatch(_error: unknown, info: React.ErrorInfo) {
    if (info?.componentStack) {
      this.setState({ compStack: info.componentStack.trim().split('\n').slice(0, 8).join('\n') });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h2 className="text-lg font-bold text-amber-500/90">Hata Detayı Yakalandı</h2>
          <p className="text-sm font-semibold text-red-400">{this.state.errorMsg}</p>
          {this.state.compStack && (
            <pre className="text-[10px] text-amber-400/90 bg-zinc-900 border border-amber-500/30 p-3 rounded-lg max-w-sm overflow-x-auto text-left whitespace-pre-wrap">{this.state.compStack}</pre>
          )}
          <pre className="text-[10px] text-zinc-400 bg-zinc-900 p-3 rounded-lg max-w-sm overflow-x-auto text-left whitespace-pre-wrap">{this.state.stackInfo}</pre>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMsg: '', stackInfo: '', compStack: '' })}
            className="px-5 py-3 rounded-xl bg-amber-700 text-black font-bold text-xs cursor-pointer"
          >
            Geri Dön ve Devam Et
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
