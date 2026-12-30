import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Info,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import {
  clearAudioCache,
  clearVideoHistory,
  getMediaCacheStats,
} from '../services/mediaStore';
import { clearQuranCache, getCacheStats } from '../services/storage';
import {
  APP_VERSION,
  APP_VERSION_CODE,
  checkForAppUpdate,
  normalizeGithubRepo,
  openExternalDownload,
} from '../services/updateService';
import type { AppSettings, UpdateInfo } from '../types/quran';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  updateInfo: UpdateInfo | null;
  onUpdateInfo: (info: UpdateInfo) => void;
  onHistoryCleared: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  updateInfo,
  onUpdateInfo,
  onHistoryCleared,
  onNotify,
}: SettingsViewProps) {
  const [repoInput, setRepoInput] = useState(settings.githubRepo);
  const [checking, setChecking] = useState(false);
  const [textStats, setTextStats] = useState(() => getCacheStats());
  const [mediaStats, setMediaStats] = useState({
    audioCount: 0,
    audioMB: 0,
    videoCount: 0,
    videoMB: 0,
  });

  const refreshStats = () => {
    setTextStats(getCacheStats());
    getMediaCacheStats()
      .then(setMediaStats)
      .catch(() => {});
  };

  useEffect(() => {
    refreshStats();
  }, []);

  const handleSaveAndCheck = async () => {
    const normalized = normalizeGithubRepo(repoInput);
    if (repoInput.trim() && !normalized) {
      onNotify('Format repository tidak valid. Gunakan: username/nama-repo');
      return;
    }
    onUpdateSettings({ githubRepo: normalized });
    setRepoInput(normalized);
    setChecking(true);
    try {
      const info = await checkForAppUpdate(normalized);
      onUpdateInfo(info);
      onUpdateSettings({ lastCheckedUpdate: info.checkedAt });
      if (info.error) {
        onNotify(info.error);
      } else if (info.available) {
        onNotify(`Pembaruan v${info.latestVersion} tersedia`);
      } else {
        onNotify('Reel Quran sudah versi terbaru');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleClearAudioAndText = async () => {
    clearQuranCache();
    await clearAudioCache();
    refreshStats();
    onNotify('Cache ayat dan suara qari dibersihkan');
  };

  const handleClearVideos = async () => {
    await clearVideoHistory();
    onHistoryCleared();
    refreshStats();
    onNotify('Riwayat video lokal dibersihkan');
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            Setelan &amp; Pembaruan
          </h1>
          <p className="mt-1 text-sm text-[#14201D]/65 dark:text-[#F3EFE6]/65">
            Preferensi default, penyimpanan offline di HP, dan pembaruan APK tanpa uninstall
          </p>
        </div>

        {/* APK In-Place Update & PWA Install */}
        <section className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#14201D]/8 dark:border-white/8">
            <div className="flex items-start gap-3.5">
              <img
                src="/assets/aistudio/icon-reel-quran_e8ac6831.png"
                alt="Reel Quran"
                className="h-12 w-12 rounded-xl shrink-0"
              />
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#2F7D66] dark:text-[#6CC4A8]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Siap Update Tanpa Uninstall</span>
                </div>
                <h2 className="mt-0.5 font-display text-xl font-semibold tabular-nums">
                  Reel Quran v{APP_VERSION}
                </h2>
                <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 tabular-nums">
                  Build {APP_VERSION_CODE} · ID Paket: id.reelquran.app
                </p>
              </div>
            </div>

            <PWAInstallButton compact />
          </div>

          <div className="space-y-3">
            <label
              htmlFor="github-repo-input"
              className="block text-xs font-medium text-[#14201D]/75 dark:text-[#F3EFE6]/75"
            >
              Repository GitHub APK (untuk cek rilis otomatis)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="github-repo-input"
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="contoh: username/reel-quran"
                className="flex-1 min-h-[44px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
              />
              <button
                type="button"
                disabled={checking}
                onClick={() => void handleSaveAndCheck()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#E5C670] text-[#041C1A] text-sm font-semibold hover:bg-[#EDD385] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Memeriksa...' : 'Simpan & Periksa'}</span>
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#14201D]/60 dark:text-[#F3EFE6]/60">
              Workflow GitHub Actions mengunci <strong>applicationId</strong> yang sama, menaikkan{' '}
              <strong>versionCode</strong> secara otomatis, dan mendukung keystore permanen di
              GitHub Secrets agar setiap APK baru bisa langsung menimpa versi lama tanpa uninstall.
            </p>
          </div>

          {updateInfo && (
            <div
              className={`rounded-xl p-4 border text-sm space-y-2.5 ${
                updateInfo.available
                  ? 'bg-[#E5C670]/12 border-[#E5C670]/45'
                  : updateInfo.error
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-[#2F7D66]/10 border-[#2F7D66]/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold tabular-nums">
                  {updateInfo.available
                    ? `Versi Baru Tersedia: v${updateInfo.latestVersion} (Build ${updateInfo.latestVersionCode})`
                    : updateInfo.error
                      ? 'Gagal Memeriksa Pembaruan'
                      : `Sudah Versi Terbaru (v${updateInfo.currentVersion})`}
                </p>
                {updateInfo.available && <Check className="h-4 w-4 text-[#E5C670] shrink-0" />}
              </div>
              {(updateInfo.error || updateInfo.releaseNotes) && (
                <p className="text-xs leading-relaxed opacity-80 whitespace-pre-line">
                  {updateInfo.error || updateInfo.releaseNotes}
                </p>
              )}
              {updateInfo.apkUrl && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void openExternalDownload(updateInfo.apkUrl)}
                    className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{updateInfo.available ? 'Unduh & Update APK' : 'Unduh APK'}</span>
                  </button>
                  {updateInfo.releaseUrl && (
                    <button
                      type="button"
                      onClick={() => void openExternalDownload(updateInfo.releaseUrl)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Halaman Rilis</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Preferensi Default Studio */}
        <section className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold">Preferensi Studio</h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Tema Tampilan</p>
              <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60">
                Gelap zamrud atau terang bersih
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                  settings.theme === 'dark' ? 'bg-[#17322E] text-[#E5C670]' : 'opacity-65'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Gelap</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                  settings.theme === 'light' ? 'bg-white text-[#14201D] shadow-xs' : 'opacity-65'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Terang</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#14201D]/8 dark:border-white/8">
            <div className="space-y-1.5">
              <label
                htmlFor="default-reciter"
                className="text-xs font-medium text-[#14201D]/70 dark:text-[#F3EFE6]/70"
              >
                Qari Default
              </label>
              <select
                id="default-reciter"
                value={settings.defaultReciterId}
                onChange={(e) => onUpdateSettings({ defaultReciterId: e.target.value })}
                className="w-full min-h-[42px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="default-handle"
                className="text-xs font-medium text-[#14201D]/70 dark:text-[#F3EFE6]/70"
              >
                Nama Akun Default
              </label>
              <input
                id="default-handle"
                type="text"
                value={settings.defaultAccountHandle}
                onChange={(e) => onUpdateSettings({ defaultAccountHandle: e.target.value })}
                placeholder="@namaakunmu"
                className="w-full min-h-[42px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
              />
            </div>
          </div>
        </section>

        {/* Penyimpanan Lokal (HP) */}
        <section className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Penyimpanan Offline di Perangkat</h2>
            <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 mt-0.5">
              Ayat dan suara qari yang sudah diunduh otomatis disimpan lokal agar hemat kuota.
            </p>
          </div>

          <div className="divide-y divide-[#14201D]/8 dark:divide-white/8">
            <div className="flex items-center justify-between gap-4 py-3">
              <div className="text-xs tabular-nums">
                <p className="font-medium text-sm">Ayat &amp; Suara Qari</p>
                <p className="opacity-65 mt-0.5">
                  {textStats.surahCount} surah (±{textStats.approxKB} KB) · {mediaStats.audioCount} file audio ({mediaStats.audioMB} MB)
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleClearAudioAndText()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium hover:bg-red-500/10 hover:text-red-500 cursor-pointer shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3">
              <div className="text-xs tabular-nums">
                <p className="font-medium text-sm">Riwayat File Video</p>
                <p className="opacity-65 mt-0.5">
                  {mediaStats.videoCount} video tersimpan ({mediaStats.videoMB} MB)
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleClearVideos()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium hover:bg-red-500/10 hover:text-red-500 cursor-pointer shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Semua</span>
              </button>
            </div>
          </div>
        </section>

        {/* Honest Transparency Note */}
        <section className="rounded-2xl bg-[#042422]/8 dark:bg-[#0C201E] border border-[#14201D]/10 dark:border-white/8 p-5 flex items-start gap-3">
          <Info className="h-5 w-5 text-[#9A7426] dark:text-[#E5C670] shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed text-[#14201D]/78 dark:text-[#F3EFE6]/78">
            <p className="font-semibold text-[#14201D] dark:text-[#F3EFE6]">Catatan Penting</p>
            <p>
              Reel Quran tidak memakai AI generatif. Teks Arab dan terjemahan diambil dari sumber
              Al-Qur&apos;an daring (eQuran.id dan AlQuran.cloud), sedangkan suara qari diambil dari
              EveryAyah.com. Fitur sorot kata bersifat perkiraan berdasarkan panjang huruf dan
              durasi audio. Video diekspor ke MP4 (H.264/AAC) dan dibagikan lewat menu Share
              perangkat (bukan posting otomatis tanpa membuka aplikasi medsos). File yang diunduh
              di APK disimpan di folder <strong>Dokumen/ReelQuran</strong>. Harap selalu periksa
              kembali teks, suara, dan hasil video di perangkat Anda sebelum diunggah.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
