import { useState } from 'react';
import { Check, Download, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="inline-flex items-center gap-2 text-xs font-medium text-[#2F7D66] dark:text-[#6CC4A8]">
        <Check className="h-4 w-4 shrink-0" />
        <span>Terinstal sebagai Aplikasi</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#C8A25A] text-[#0B1211] font-semibold transition-colors hover:bg-[#D4B16E] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[40px] px-3.5 py-2 text-xs' : 'min-h-[44px] px-4 py-2.5 text-sm w-full sm:w-auto'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Instal Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white/80 dark:bg-white/5 text-[#14201D] dark:text-[#F3EFE6] font-medium transition-colors hover:bg-white dark:hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[40px] px-3.5 py-2 text-xs' : 'min-h-[44px] px-4 py-2.5 text-sm w-full sm:w-auto'
          }`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>Instal di iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Panduan instalasi iOS"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#F6F4EF] dark:bg-[#121B19] border border-[#14201D]/10 dark:border-white/10 p-6 text-[#14201D] dark:text-[#F3EFE6] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#14201D]/15 dark:bg-white/20 sm:hidden" />
              <h3 className="font-display text-lg font-semibold">Instal di iPhone / iPad</h3>
              <ol className="mt-3 space-y-2 text-sm leading-relaxed text-[#14201D]/80 dark:text-[#F3EFE6]/80 list-decimal list-inside">
                <li>Ketuk tombol <strong>Bagikan</strong> (Share) di bilah Safari.</li>
                <li>Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
                <li>Ketuk <strong>Tambah</strong> untuk membuka Reel Quran layar penuh.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#14201D] text-white dark:bg-[#C8A25A] dark:text-[#0B1211] text-sm font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <p className="text-xs leading-relaxed text-[#14201D]/65 dark:text-[#F3EFE6]/60">
      Buka menu browser lalu pilih &ldquo;Instal aplikasi&rdquo; / &ldquo;Tambahkan ke layar utama&rdquo; atau unduh APK Android dari GitHub Releases.
    </p>
  );
}
