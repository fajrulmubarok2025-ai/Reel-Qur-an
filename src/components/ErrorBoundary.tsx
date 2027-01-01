import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi gangguan sementara pada tampilan aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Reel Quran UI Error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleClearTempAndReload = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Ignore cleanup failures
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#061312] text-[#F3EFE6] px-6 py-10">
        <div className="w-full max-w-sm rounded-2xl bg-[#0C201E] border border-white/12 p-6 space-y-4 text-center shadow-2xl">
          <img
            src="/assets/aistudio/icon-reel-quran_e8ac6831.png"
            alt="Reel Quran"
            className="h-12 w-12 rounded-xl mx-auto"
          />
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold">Reel Quran Perlu Dimuat Ulang</h1>
            <p className="text-xs text-[#F3EFE6]/70 leading-relaxed">
              {this.state.message}
            </p>
            <p className="text-[11px] text-[#F3EFE6]/55">
              Data riwayat, favorit, dan setelan Anda tetap aman tersimpan.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[44px] rounded-xl bg-[#E5C670] text-[#041C1A] text-sm font-semibold cursor-pointer"
            >
              Muat Ulang Aplikasi
            </button>
            <button
              type="button"
              onClick={() => void this.handleClearTempAndReload()}
              className="w-full min-h-[40px] rounded-xl border border-white/15 text-xs font-medium text-[#F3EFE6]/80 cursor-pointer"
            >
              Bersihkan Cache Sementara &amp; Muat Ulang
            </button>
          </div>
        </div>
      </div>
    );
  }
}
