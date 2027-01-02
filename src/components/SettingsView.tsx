import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Info,
  KeyRound,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { getDailyCuratedGroup } from '../data/curatedReels';
import { RECITERS } from '../data/reciters';
import { downloadBackupJson, restoreBackupFromJsonText } from '../services/backupService';
import {
  clearAudioCache,
  clearVideoHistory,
  getMediaCacheStats,
} from '../services/mediaStore';
import { clearQuranCache, getCacheStats } from '../services/storage';
import {
  APP_CERT_SHA256,
  APP_SIGNING_MODE,
  APP_VERSION,
  APP_VERSION_CODE,
  checkForAppUpdate,
  DEFAULT_GITHUB_REPO,
  formatApkSize,
  getSigningCompatibility,
  normalizeCertSha256,
  normalizeGithubRepo,
  openExternalDownload,
} from '../services/updateService';
import type { AppSettings, UpdateInfo } from '../types/quran';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  usedAyahKeys: Set<string>;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  updateInfo: UpdateInfo | null;
  onUpdateInfo: (info: UpdateInfo) => void;
  onHistoryCleared: () => void;
  onBackupRestored: () => void;
  onUseDailyAyah: (surahNumber: number, ayahNumber: number) => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  settings,
  usedAyahKeys,
  onUpdateSettings,
  updateInfo,
  onUpdateInfo,
  onHistoryCleared,
  onBackupRestored,
  onUseDailyAyah,
  onNotify,
}: SettingsViewProps) {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const dailyGroup = useMemo(() => getDailyCuratedGroup(new Date(), usedAyahKeys), [usedAyahKeys]);
  const dailyAlreadyUsed = dailyGroup.ayahs.some((a) =>
    usedAyahKeys.has(`${a.surahNumber}:${a.ayahNumber}`)
  );
  const dailyRangeLabel =
    dailyGroup.startAyah === dailyGroup.endAyah
      ? `${dailyGroup.startAyah}`
      : `${dailyGroup.startAyah}–${dailyGroup.endAyah}`;
  const [repoInput, setRepoInput] = useState(settings.githubRepo || DEFAULT_GITHUB_REPO);
  const [showRepoConfig, setShowRepoConfig] = useState(false);
  const [showKeystoreGuide, setShowKeystoreGuide] = useState(false);
  const [confirmIncompatibleDownload, setConfirmIncompatibleDownload] = useState(false);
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

  const handleCheckUpdate = async () => {
    const normalized = normalizeGithubRepo(repoInput) || DEFAULT_GITHUB_REPO;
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
        const compat = getSigningCompatibility(APP_SIGNING_MODE, APP_CERT_SHA256, info);
        if (compat === 'debug-release' || compat === 'debug-installed' || compat === 'cert-mismatch') {
          setConfirmIncompatibleDownload(true);
          onNotify(
            `Versi v${info.latestVersion} tersedia — periksa peringatan tanda tangan APK sebelum mengunduh`
          );
        } else if (settings.autoDownloadUpdate && info.apkUrl) {
          onNotify(
            `Versi terbaru v${info.latestVersion} ditemukan — memulai unduhan langsung ReelQuran.apk`
          );
          await openExternalDownload(info.apkUrl, info.apkFileName || 'ReelQuran.apk');
        } else {
          onNotify(`Pembaruan v${info.latestVersion} (Build ${info.latestVersionCode}) tersedia`);
        }
      } else {
        onNotify(`Sudah versi terbaru (v${info.latestVersion})`);
      }
    } finally {
      setChecking(false);
    }
  };

  const signingCompat = getSigningCompatibility(APP_SIGNING_MODE, APP_CERT_SHA256, updateInfo);
  const needsCompatWarning =
    Boolean(updateInfo && !updateInfo.error) &&
    (signingCompat === 'debug-release' ||
      signingCompat === 'debug-installed' ||
      signingCompat === 'cert-mismatch');
  const formatShortCert = (cert?: string) => {
    const clean = normalizeCertSha256(cert);
    return clean ? `${clean.slice(0, 8)}…${clean.slice(-4)}` : 'Tidak diketahui';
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

  const apkSizeLabel = formatApkSize(updateInfo?.apkSizeBytes);

  return (
    <div className="h-full overflow-y-auto bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6] animate-view-enter">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            Setelan &amp; Pembaruan
          </h1>
          <p className="mt-1 text-sm text-[#14201D]/65 dark:text-[#F3EFE6]/65">
            Preferensi default, penyimpanan offline di HP, dan update APK langsung dari GitHub
          </p>
        </div>

        {/* APK In-Place Update & PWA Install */}
        <section className="surface-card rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#14201D]/8 dark:border-white/8">
            <div className="flex items-start gap-3.5">
              <img
                src="/assets/aistudio/icon-reel-quran_e8ac6831.png"
                alt="Reel Quran"
                className="h-12 w-12 rounded-xl shrink-0"
              />
              <div>
                {APP_SIGNING_MODE === 'debug' || updateInfo?.signingMode === 'debug' ? (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                    <KeyRound className="h-4 w-4 shrink-0" />
                    <span>
                      {APP_SIGNING_MODE === 'debug'
                        ? 'Build Debug Sementara (perlu 4 GitHub Secrets)'
                        : 'Rilis Terbaru Masih Debug (lengkapi Secrets)'}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#2F7D66] dark:text-[#6CC4A8]">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>
                      {APP_SIGNING_MODE === 'release'
                        ? 'Update Langsung Tanpa Ekstrak & Tanpa Uninstall'
                        : 'Update Langsung APK (Cek Status Rilis di Bawah)'}
                    </span>
                  </div>
                )}
                <h2 className="mt-0.5 font-display text-xl font-semibold tabular-nums">
                  Reel Quran v{APP_VERSION}
                </h2>
                <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 tabular-nums">
                  Build {APP_VERSION_CODE} · ID Paket: id.reelquran.app
                </p>
                <p className="mt-0.5 text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55 font-mono">
                  Kunci terpasang:{' '}
                  <strong className="font-sans">
                    {APP_SIGNING_MODE === 'release'
                      ? 'Release'
                      : APP_SIGNING_MODE === 'debug'
                        ? 'Debug Sementara'
                        : 'Belum Terdeteksi'}
                  </strong>
                  {APP_CERT_SHA256 ? ` · ${formatShortCert(APP_CERT_SHA256)}` : ''}
                </p>
              </div>
            </div>

            <PWAInstallButton compact />
          </div>

          {/* Visible Side-by-Side Signing Compatibility Check (above the fold) */}
          {updateInfo && !updateInfo.error && (
            <div
              className={`rounded-xl px-3.5 py-2.5 border text-[11px] grid grid-cols-2 gap-2.5 ${
                needsCompatWarning
                  ? 'bg-amber-500/12 border-amber-500/45 text-amber-900 dark:text-amber-200'
                  : 'bg-emerald-600/10 border-emerald-600/30 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <div className="min-w-0">
                <p className="opacity-70">Terpasang</p>
                <p className="font-semibold truncate tabular-nums">
                  {APP_SIGNING_MODE === 'release'
                    ? 'Release'
                    : APP_SIGNING_MODE === 'debug'
                      ? 'Debug'
                      : 'Web/Lokal'}{' '}
                  · {formatShortCert(APP_CERT_SHA256)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="opacity-70">Rilis v{updateInfo.latestVersion}</p>
                <p className="font-semibold truncate tabular-nums">
                  {updateInfo.signingMode === 'release'
                    ? 'Release'
                    : updateInfo.signingMode === 'debug'
                      ? 'Debug'
                      : 'Belum Tercatat'}{' '}
                  · {formatShortCert(updateInfo.certSha256)}
                </p>
              </div>
            </div>
          )}

          {/* Primary 1-tap Check Update Bar */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                disabled={checking}
                onClick={() => void handleCheckUpdate()}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl btn-gold-primary text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
                <span>
                  {checking ? 'Memeriksa rilis GitHub...' : 'Cek Pembaruan & Unduh Otomatis'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowRepoConfig((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-[#14201D]/12 dark:border-white/12 text-xs font-medium opacity-80 hover:opacity-100 cursor-pointer shrink-0"
              >
                <span>Sumber GitHub</span>
                {showRepoConfig ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {/* Auto-download toggle */}
            <label className="flex items-center justify-between gap-3 rounded-xl bg-[#F6F4EF] dark:bg-[#061312] px-3.5 py-3 cursor-pointer">
              <div className="min-w-0">
                <p className="text-xs font-semibold">Unduh otomatis saat versi baru ditemukan</p>
                <p className="text-[11px] opacity-65">
                  Langsung mengambil file ReelQuran.apk dari GitHub Releases (bukan ZIP).
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoDownloadUpdate}
                onChange={(e) => onUpdateSettings({ autoDownloadUpdate: e.target.checked })}
                className="h-4 w-4 accent-[#E5C670] shrink-0 cursor-pointer"
              />
            </label>

            {showRepoConfig && (
              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="github-repo-input"
                  className="block text-xs font-medium text-[#14201D]/70 dark:text-[#F3EFE6]/70"
                >
                  Repository GitHub APK
                </label>
                <input
                  id="github-repo-input"
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="fajrulmubarok2025-ai/Reel-Qur-an"
                  className="w-full min-h-[42px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                />
              </div>
            )}
          </div>

          {updateInfo && (
            <div
              className={`rounded-xl p-4 border text-sm space-y-3 ${
                updateInfo.available
                  ? 'bg-[#E5C670]/14 border-[#E5C670]/55'
                  : updateInfo.error
                    ? 'bg-amber-500/10 border-amber-500/35'
                    : 'bg-[#2F7D66]/10 border-[#2F7D66]/35'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold tabular-nums">
                    {updateInfo.available
                      ? `Versi Baru Tersedia: v${updateInfo.latestVersion} (Build ${updateInfo.latestVersionCode})`
                      : updateInfo.error
                        ? 'Gagal Memeriksa Pembaruan'
                        : `Sudah Versi Terbaru: v${updateInfo.latestVersion} (Build ${updateInfo.latestVersionCode})`}
                  </p>
                  {!updateInfo.error && (
                    <p className="text-[11px] opacity-70 mt-0.5 tabular-nums">
                      Terpasang: v{updateInfo.currentVersion} (b{updateInfo.currentVersionCode})
                      {apkSizeLabel ? ` · ${updateInfo.apkFileName || 'ReelQuran.apk'} (${apkSizeLabel})` : ''}
                      {updateInfo.publishedAt
                        ? ` · ${new Date(updateInfo.publishedAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}`
                        : ''}
                    </p>
                  )}
                </div>
                {updateInfo.available && <Check className="h-4 w-4 text-[#E5C670] shrink-0 mt-0.5" />}
              </div>

              {(updateInfo.error || updateInfo.releaseNotes) && (
                <p className="text-xs leading-relaxed opacity-85 whitespace-pre-line">
                  {updateInfo.error || updateInfo.releaseNotes}
                </p>
              )}

              {!updateInfo.error && updateInfo.signingMode === 'debug' && (
                <div className="rounded-lg bg-amber-500/12 border border-amber-500/40 px-3 py-2.5 text-[11px] leading-relaxed space-y-1.5 text-amber-900 dark:text-amber-200">
                  <p className="font-semibold">
                    Penyebab APK harus uninstall dulu: rilis ini masih memakai kunci Debug sementara.
                  </p>
                  <p className="opacity-90">
                    Kunci debug GitHub berubah di setiap build. Jalankan <strong>scripts/setup-signing.ps1</strong> (Windows) atau <strong>scripts/setup-signing.sh</strong> lalu isi ke-4 GitHub Secrets agar semua update berikutnya cukup timpa tanpa uninstall.
                  </p>
                </div>
              )}

              {!updateInfo.error && updateInfo.signingMode === 'release' && (
                signingCompat === 'debug-installed' || signingCompat === 'cert-mismatch' ? (
                  <div className="rounded-lg bg-amber-500/12 border border-amber-500/40 px-3 py-2.5 text-[11px] leading-relaxed space-y-1 text-amber-900 dark:text-amber-200">
                    <p className="font-semibold">
                      Perlu pindah kunci sekali ini saja
                    </p>
                    <p className="opacity-90">
                      {signingCompat === 'debug-installed'
                        ? 'Aplikasi terpasang memakai kunci Debug sementara, sedangkan rilis baru sudah memakai Keystore permanen. Cadangkan data (.json), hapus versi lama sekali ini, lalu semua update berikutnya aman timpa tanpa uninstall.'
                        : 'Tanda tangan Keystore rilis berbeda dari APK yang sedang terpasang. Pastikan 4 GitHub Secrets tidak diganti.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const res = downloadBackupJson();
                          onNotify(`Cadangan diunduh (${res.summary})`);
                        } catch {
                          onNotify('Gagal membuat file cadangan.');
                        }
                      }}
                      className="mt-1 inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-white dark:bg-[#0D201E] border border-amber-500/45 text-[11px] font-semibold cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Cadangkan Data (.json)</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-lg bg-emerald-600/12 border border-emerald-600/35 px-3 py-2 text-[11px] text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">
                      {signingCompat === 'compatible' && APP_CERT_SHA256 && updateInfo.certSha256
                        ? 'Tanda tangan Keystore cocok — aman update tanpa uninstall'
                        : 'Keystore permanen aktif — aman update tanpa uninstall'}
                      {updateInfo.certSha256
                        ? ` (${formatShortCert(updateInfo.certSha256)})`
                        : ''}
                    </span>
                  </div>
                )
              )}

              {updateInfo.apkUrl && (
                <div className="space-y-2.5 pt-0.5">
                  {needsCompatWarning && confirmIncompatibleDownload && (
                    <div className="rounded-lg bg-amber-500/14 border border-amber-500/45 p-3 space-y-2 text-[11px] text-amber-950 dark:text-amber-100">
                      <p className="font-semibold">
                        Konfirmasi sebelum mengunduh (cegah &quot;Aplikasi tidak diinstal&quot;)
                      </p>
                      <p className="opacity-90 leading-relaxed">
                        {signingCompat === 'debug-release'
                          ? 'APK rilis terbaru masih bertanda tangan Debug sementara. Disarankan isi 4 GitHub Secrets terlebih dahulu lalu build ulang agar tidak perlu uninstall.'
                          : 'Kunci APK terpasang berbeda dengan rilis terbaru. Cadangkan data (.json) dulu, hapus versi lama sekali saja, lalu instal APK baru ini.'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              const res = downloadBackupJson();
                              onNotify(`Cadangan diunduh (${res.summary})`);
                            } catch {
                              onNotify('Gagal membuat file cadangan.');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#0D201E] border border-amber-500/45 text-[11px] font-semibold cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Ekspor Cadangan (.json)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmIncompatibleDownload(false);
                            onNotify(
                              `Mengunduh ${updateInfo.apkFileName || 'ReelQuran.apk'} dari GitHub...`
                            );
                            void openExternalDownload(
                              updateInfo.apkUrl,
                              updateInfo.apkFileName || 'ReelQuran.apk'
                            );
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <span>Tetap Unduh APK</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (needsCompatWarning) {
                          setConfirmIncompatibleDownload(true);
                          onNotify('Periksa peringatan tanda tangan APK di atas terlebih dahulu');
                          return;
                        }
                        onNotify(`Mengunduh ${updateInfo.apkFileName || 'ReelQuran.apk'} langsung dari GitHub...`);
                        void openExternalDownload(
                          updateInfo.apkUrl,
                          updateInfo.apkFileName || 'ReelQuran.apk'
                        );
                      }}
                      className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {updateInfo.available
                          ? `Unduh & Update APK${apkSizeLabel ? ` (${apkSizeLabel})` : ''}`
                          : 'Unduh Ulang File APK'}
                      </span>
                    </button>
                    {updateInfo.releaseUrl && (
                      <button
                        type="button"
                        onClick={() => void openExternalDownload(updateInfo.releaseUrl)}
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Lihat Rilis</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <p className="text-[11px] leading-relaxed opacity-65">
                File diunduh langsung dalam format <strong>.apk</strong> (tanpa perlu ekstrak ZIP).
                Setelah unduhan selesai di notifikasi HP, ketuk file lalu pilih <strong>Perbarui / Install</strong>.
              </p>

              <div className="rounded-lg bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/10 dark:border-white/10 p-3 space-y-1.5 text-[11px] leading-relaxed">
                <p className="font-semibold text-[#14201D] dark:text-[#F3EFE6]">
                  Muncul &quot;Aplikasi tidak diinstal&quot;? Cek 3 hal ini:
                </p>
                <ol className="list-decimal list-inside space-y-1 opacity-80">
                  <li>
                    Unduh <strong>ReelQuran.apk</strong> langsung dari <strong>GitHub Releases</strong> (bukan ekstrak ZIP <em>ReelQuran-APK-*</em> dari menu Actions).
                  </li>
                  <li>
                    Jika aplikasi lama berasal dari build <strong>Debug</strong> atau kunci berbeda, cadangkan data lalu hapus versi lama <strong>1 kali saja</strong> — update berikutnya aman timpa langsung.
                  </li>
                  <li>
                    Pastikan sisa memori HP minimal <strong>150 MB</strong> dan versi APK lebih baru.
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const res = downloadBackupJson();
                      onNotify(`Cadangan diunduh (${res.summary})`);
                    } catch {
                      onNotify('Gagal membuat file cadangan.');
                    }
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-white dark:bg-[#0D201E] border border-[#14201D]/15 dark:border-white/15 text-[11px] font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Cadangkan Data (.json) Sebelum Instal Ulang</span>
                </button>
              </div>
            </div>
          )}

          {/* Collapsible GitHub Secrets Keystore Verification Guide */}
          <div className="pt-2 border-t border-[#14201D]/8 dark:border-white/8">
            <button
              type="button"
              onClick={() => setShowKeystoreGuide((v) => !v)}
              className="w-full min-h-[40px] flex items-center justify-between gap-2 text-xs font-medium opacity-80 hover:opacity-100 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5 text-[#9A7426] dark:text-[#E5C670]" />
                <span>Cek GitHub Secrets Keystore (update tanpa uninstall)</span>
              </span>
              {showKeystoreGuide ? (
                <ChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" />
              )}
            </button>

            {showKeystoreGuide && (
              <div className="mt-2 rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/10 dark:border-white/10 p-3.5 space-y-2.5 text-xs">
                <p className="leading-relaxed opacity-80">
                  Agar setiap APK baru selalu bisa dipasang menimpa versi lama tanpa kehilangan
                  riwayat &amp; setelan, pastikan ke-4 secret ini tersedia di repository GitHub:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[11px]">
                  {['KEYSTORE_BASE64', 'KEYSTORE_PASSWORD', 'KEY_ALIAS', 'KEY_PASSWORD'].map(
                    (name) => (
                      <div
                        key={name}
                        className="rounded-lg bg-white dark:bg-[#0D201E] border border-[#14201D]/10 dark:border-white/10 px-2.5 py-1.5 text-[#8A6623] dark:text-[#E5C670]"
                      >
                        {name}
                      </div>
                    )
                  )}
                </div>
                <p className="text-[11px] opacity-70 leading-relaxed">
                  Saat GitHub Actions berjalan, ringkasan <strong>Summary</strong> akan otomatis
                  menandai apakah masing-masing secret sudah terpasang atau masih kosong (tanpa
                  menampilkan nilainya).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const cleanRepo =
                      normalizeGithubRepo(settings.githubRepo || DEFAULT_GITHUB_REPO) ||
                      DEFAULT_GITHUB_REPO;
                    void openExternalDownload(
                      `https://github.com/${cleanRepo}/settings/secrets/actions`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D201E] text-xs font-medium cursor-pointer hover:border-[#E5C670]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Buka GitHub Secrets</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Preferensi Default Studio */}
        <section className="surface-card rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-5">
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

          <div className="space-y-3 pt-4 border-t border-[#14201D]/8 dark:border-white/8">
            <label className="flex items-center justify-between gap-3 rounded-xl bg-[#F6F4EF] dark:bg-[#061312] px-3.5 py-3 cursor-pointer">
              <div className="min-w-0">
                <p className="text-xs font-semibold">Sinkronisasi Otomatis Lengkap</p>
                <p className="text-[11px] opacity-65">
                  Saat memilih ayat baru, otomatis sesuaikan tema, template, qari, font Arab, bingkai, filter warna &amp; suara latar.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPickFullStack !== false}
                onChange={(e) => onUpdateSettings({ autoPickFullStack: e.target.checked })}
                className="h-4 w-4 accent-[#E5C670] shrink-0 cursor-pointer"
              />
            </label>

            {(() => {
              const offsetEntries = Object.entries(settings.reciterSyncOffsets ?? {}).filter(
                ([, val]) => typeof val === 'number' && Math.abs(val) > 0.001
              );
              return (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F6F4EF] dark:bg-[#061312] px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">Kalibrasi Sinkronisasi Qari</p>
                    <p className="text-[11px] opacity-65 tabular-nums">
                      {offsetEntries.length === 0
                        ? 'Belum ada offset tersimpan (diatur dari slider Geser Sinkron di Studio).'
                        : `${offsetEntries.length} qari memiliki offset sinkronisasi tersimpan.`}
                    </p>
                  </div>
                  {offsetEntries.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSettings({ reciterSyncOffsets: {} });
                        onNotify('Semua kalibrasi sinkronisasi qari direset');
                      }}
                      className="min-h-[34px] px-3 rounded-lg border border-[#14201D]/15 dark:border-white/15 text-[11px] font-medium hover:bg-red-500/10 hover:text-red-500 cursor-pointer shrink-0"
                    >
                      Reset
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </section>

        {/* Pengingat Konten Harian */}
        <section className="surface-card rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Bell className="h-5 w-5 text-[#9A7426] dark:text-[#E5C670] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-lg font-semibold">Pengingat Konten Harian</h2>
                <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 mt-0.5">
                  Pengingat lokal di perangkat + saran ayat harian untuk membuat konten rutin.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.dailyReminderEnabled}
              onClick={async () => {
                const next = !settings.dailyReminderEnabled;
                onUpdateSettings({ dailyReminderEnabled: next });
                if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  try {
                    const perm = await Notification.requestPermission();
                    onNotify(
                      perm === 'granted'
                        ? `Pengingat harian aktif pukul ${settings.dailyReminderTime}`
                        : `Pengingat dalam aplikasi aktif pukul ${settings.dailyReminderTime}`
                    );
                  } catch {
                    onNotify(`Pengingat dalam aplikasi aktif pukul ${settings.dailyReminderTime}`);
                  }
                } else {
                  onNotify(
                    next
                      ? `Pengingat harian aktif pukul ${settings.dailyReminderTime}`
                      : 'Pengingat harian dimatikan'
                  );
                }
              }}
              className={`h-6 w-11 rounded-full relative transition-colors cursor-pointer shrink-0 ${
                settings.dailyReminderEnabled ? 'bg-[#E5C670]' : 'bg-[#14201D]/20 dark:bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.dailyReminderEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#14201D]/8 dark:border-white/8">
            <label
              htmlFor="daily-reminder-time"
              className="text-xs font-medium text-[#14201D]/75 dark:text-[#F3EFE6]/75"
            >
              Waktu pengingat setiap hari
            </label>
            <input
              id="daily-reminder-time"
              type="time"
              value={settings.dailyReminderTime}
              onChange={(e) => {
                onUpdateSettings({ dailyReminderTime: e.target.value || '06:00' });
              }}
              className="min-h-[40px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
            />
          </div>

          <div className="rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/8 dark:border-white/8 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-semibold text-[#9A7426] dark:text-[#E5C670] tabular-nums">
                Saran Ayat Hari Ini · QS. {dailyGroup.surahNameLatin} {dailyGroup.surahNumber}:{dailyRangeLabel}
                {dailyGroup.ayahs.length > 1 ? ` (${dailyGroup.ayahs.length} ayat utuh)` : ''}
                {dailyAlreadyUsed ? ' · Sudah Dibuat' : ''}
              </p>
              {dailyGroup.title && (
                <p className="text-xs font-semibold truncate">{dailyGroup.title}</p>
              )}
              <p className="text-xs opacity-75 line-clamp-2">
                {dailyGroup.reflectionId || dailyGroup.ayahs[0]?.translationId}
              </p>
            </div>
            <button
              type="button"
              disabled={dailyAlreadyUsed}
              onClick={() => onUseDailyAyah(dailyGroup.surahNumber, dailyGroup.startAyah)}
              className="shrink-0 min-h-[38px] px-3.5 rounded-xl bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {dailyAlreadyUsed ? 'Sudah Dibuat' : 'Buat Sekarang'}
            </button>
          </div>
        </section>

        {/* Penyimpanan Lokal (HP) */}
        <section className="surface-card rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Penyimpanan Offline di Perangkat</h2>
            <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 mt-0.5">
              Ayat dan suara qari yang sudah diunduh otomatis disimpan lokal agar hemat kuota.
            </p>
          </div>

          {mediaStats.audioMB + mediaStats.videoMB >= 100 && (
            <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 tabular-nums">
              Penyimpanan lokal sudah mencapai{' '}
              <strong>{(mediaStats.audioMB + mediaStats.videoMB).toFixed(1)} MB</strong>. Bersihkan
              cache audio lama atau hapus video riwayat yang sudah diunggah agar aplikasi tetap
              ringan.
            </div>
          )}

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

        {/* Cadangkan & Pulihkan Data Lokal */}
        <section className="surface-card rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Cadangkan &amp; Pulihkan Data</h2>
            <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 mt-0.5">
              Simpan daftar ayat Sudah Dibuat, Favorit, Preset Tampilan, Jadwal 7 Hari, dan Setelan ke satu file cadangan (.json) agar aman saat ganti HP.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                try {
                  const res = downloadBackupJson();
                  onNotify(`Cadangan diunduh (${res.summary})`);
                } catch {
                  onNotify('Gagal membuat file cadangan.');
                }
              }}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Cadangan (.json)</span>
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-semibold cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Pulihkan dari File</span>
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const text = await file.text();
                  const restored = restoreBackupFromJsonText(text);
                  onBackupRestored();
                  onNotify(
                    `Data dipulihkan: ${restored.usedAyahKeys.length} terkunci, ${restored.bookmarks.length} favorit, ${restored.weeklySchedule.length} jadwal`
                  );
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Gagal memulihkan cadangan.');
                }
              }}
            />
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
              perangkat (bukan posting otomatis tanpa membuka aplikasi medsos). Video yang diunduh
              di APK disimpan langsung ke <strong>Galeri (Movies/ReelQuran)</strong> dengan cadangan
              otomatis ke <strong>Dokumen/ReelQuran</strong> bila dibatasi sistem Android. Harap
              selalu periksa kembali teks, suara, dan hasil video di perangkat Anda sebelum diunggah.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
