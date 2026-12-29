import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error): void {
    // Keep console record for debugging while showing friendly recovery UI
    console.error('Studio Runtime Error:', error);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetLocal = (): void => {
    try {
      indexedDB.deleteDatabase('personal_puppet_studio_db');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div className="h-screen w-screen bg-[#121418] text-[#E6E9EF] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl bg-[#181B21] border border-[#2A303B] p-6 space-y-4 shadow-2xl">
          <div className="space-y-1">
            <h1 className="font-display text-base font-semibold text-[#E6E9EF]">
              Terjadi kendala pada tampilan studio
            </h1>
            <p className="text-xs text-[#8D96A5] leading-relaxed">
              Muat ulang halaman untuk mencoba lagi. Jika masalah berlanjut akibat data tersimpan lama, gunakan tombol reset data lokal.
            </p>
          </div>
          <div className="rounded-md bg-[#121418] border border-[#2A303B] p-3 text-[11px] font-mono text-[#E27A66] break-words">
            {this.state.error.message || 'Kesalahan tidak diketahui'}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#E5A035] hover:bg-[#EFB04B] text-[#121418] text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={this.handleResetLocal}
              className="px-3.5 py-2 rounded-md bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-xs text-[#C8CFD9] cursor-pointer"
            >
              Reset Data Lokal
            </button>
          </div>
        </div>
      </div>
    );
  }
}
