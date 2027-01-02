import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Share2,
  SkipForward,
  X,
} from 'lucide-react';
import { getCuratedMoodForAyah } from '../data/curatedReels';
import {
  buildAutoCaption,
  buildYouTubeShortsTitle,
  getPlatformCaptionLimit,
  sanitizeSingleLineTitle,
  YOUTUBE_SHORTS_TITLE_LIMIT,
} from '../services/captionBuilder';
import {
  copyTextToClipboard,
  saveImageDataUrlToDevice,
  saveVideoToDevice,
  shareVideoFile,
} from '../services/nativeShare';
import { buildSrtContent, downloadSrtFile } from '../services/srtExport';
import type { RenderProgress, RenderResult } from '../services/videoRenderer';
import type { CaptionPlatform, ReelAyah, StudioConfig } from '../types/quran';

interface RenderModalProps {
  open: boolean;
  isRendering: boolean;
  progress: RenderProgress | null;
  error: string | null;
  result: RenderResult | null;
  ayahs: ReelAyah[];
  config: StudioConfig;
  reciterName: string;
  isTestRender?: boolean;
  partNumber?: number;
  onExportMultiRatio?: () => void;
  onNextEpisode?: () => void;
  nextEpisodeLabel?: string;
  onCancel: () => void;
  onRetry: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const PLATFORMS: { id: CaptionPlatform; label: string }[] = [
  { id: 'instagram', label: 'Reels' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'whatsapp', label: 'WhatsApp' },
];

export function RenderModal({
  open,
  isRendering,
  progress,
  error,
  result,
  ayahs,
  config,
  reciterName,
  isTestRender,
  partNumber,
  onExportMultiRatio,
  onNextEpisode,
  nextEpisodeLabel,
  onCancel,
  onRetry,
  onClose,
  onNotify,
}: RenderModalProps) {
  const [platform, setPlatform] = useState<CaptionPlatform>('instagram');
  const [captionText, setCaptionText] = useState('');
  const [shortsTitle, setShortsTitle] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [saving, setSaving] = useState(false);

  const videoUrl = useMemo(() => {
    if (!result) return '';
    return URL.createObjectURL(result.blob);
  }, [result]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    if (!open || ayahs.length === 0) return;
    const mood = ayahs[0]?.mood ?? getCuratedMoodForAyah(ayahs[0].surahNumber, ayahs[0].ayahNumber);
    setCaptionText(
      buildAutoCaption({
        ayahs,
        reciterName,
        accountHandle: config.accountHandle,
        platform,
        languageMode: config.languageMode,
        mood,
        partNumber,
      })
    );
  }, [open, ayahs, reciterName, config.accountHandle, platform, config.languageMode, partNumber]);

  useEffect(() => {
    if (!open || ayahs.length === 0) return;
    const mood = ayahs[0]?.mood ?? getCuratedMoodForAyah(ayahs[0].surahNumber, ayahs[0].ayahNumber);
    setShortsTitle(
      buildYouTubeShortsTitle({
        ayahs,
        reciterName,
        mood,
        partNumber,
      })
    );
  }, [open, ayahs, reciterName, partNumber]);

  if (!open) return null;

  const isMp4 = (result?.mimeType ?? '').includes('mp4');
  const ext = isMp4 ? 'mp4' : 'webm';
  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  const fileName = first
    ? `reel-quran-${first.surahNumber}-${first.ayahNumber}${
        last && last.ayahNumber !== first.ayahNumber ? `-${last.ayahNumber}` : ''
      }.${ext}`
    : `reel-quran.${ext}`;
  const sizeMB = result ? Math.max(0.1, result.blob.size / (1024 * 1024)).toFixed(1) : '0.0';

  const isShorts = platform === 'shorts';
  const cleanShortsTitle = sanitizeSingleLineTitle(shortsTitle, YOUTUBE_SHORTS_TITLE_LIMIT);
  const captionLimit = getPlatformCaptionLimit(platform);
  const isCaptionOver = captionText.length > captionLimit;
  const isTitleOver = shortsTitle.length > YOUTUBE_SHORTS_TITLE_LIMIT;

  const handleDownload = async () => {
    if (!result || saving) return;
    setSaving(true);
    try {
      const saved = await saveVideoToDevice({
        blob: result.blob,
        fileName,
        mimeType: result.mimeType || `video/${ext}`,
        caption: isShorts ? cleanShortsTitle : captionText,
      });
      onNotify(saved.message);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!result) return;
    const sharePayloadText = isShorts ? cleanShortsTitle : captionText;
    // Copy full description on Shorts (so user can paste into "Tambahkan deskripsi")
    // or full caption on Reels/TikTok/WA as a reliable backup
    const copiedBackup = await copyTextToClipboard(captionText);
    const outcome = await shareVideoFile({
      blob: result.blob,
      fileName,
      mimeType: result.mimeType || `video/${ext}`,
      caption: sharePayloadText,
      shareTitle: isShorts ? cleanShortsTitle : 'Reel Quran',
    });
    if (outcome === 'fallback-download') {
      await handleDownload();
      onNotify(
        isShorts
          ? copiedBackup
            ? 'Video disimpan & deskripsi Shorts disalin.'
            : 'Video disimpan untuk diunggah ke YouTube Shorts.'
          : copiedBackup
            ? 'Video disimpan & caption disalin — unggah ke Reels/TikTok/WA.'
            : 'File disimpan untuk diunggah manual.'
      );
    } else if (outcome === 'native-shared' || outcome === 'web-shared') {
      onNotify(
        isShorts
          ? copiedBackup
            ? 'Judul Shorts dikirim (≤100 karakter) & Deskripsi disalin ke clipboard.'
            : 'Judul Shorts (≤100 karakter) dikirim ke menu bagikan.'
          : copiedBackup
            ? 'Menu bagikan dibuka — caption lengkap ikut dikirim & disalin.'
            : 'Menu bagikan dibuka — caption ikut disiapkan.'
      );
    }
  };

  const handleDownloadThumb = async () => {
    if (!result?.thumbnailDataUrl || saving) return;
    setSaving(true);
    try {
      const saved = await saveImageDataUrlToDevice({
        dataUrl: result.thumbnailDataUrl,
        fileName: fileName.replace(/\.(mp4|webm)$/i, '-cover.jpg'),
      });
      onNotify(saved.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadSrt = () => {
    if (!result || ayahs.length === 0) return;
    const srt = buildSrtContent({
      ayahs,
      languageMode: config.languageMode,
      totalDurationSec: result.durationSec,
    });
    if (!srt.trim()) {
      onNotify('Tidak ada teks subtitle untuk diekspor');
      return;
    }
    const srtName = fileName.replace(/\.(mp4|webm)$/i, '.srt');
    downloadSrtFile(srtName, srt);
    onNotify(`Subtitle ${srtName} diunduh`);
  };

  const handleCopyCaption = async () => {
    const ok = await copyTextToClipboard(captionText);
    if (ok) {
      setCopied(true);
      onNotify(isShorts ? 'Deskripsi Shorts tersalin' : 'Caption otomatis tersalin');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      onNotify('Gagal menyalin teks');
    }
  };

  const handleCopyShortsTitle = async () => {
    const ok = await copyTextToClipboard(cleanShortsTitle);
    if (ok) {
      setCopiedTitle(true);
      onNotify('Judul Shorts (≤100 karakter) tersalin');
      window.setTimeout(() => setCopiedTitle(false), 1800);
    } else {
      onNotify('Gagal menyalin judul Shorts');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-xs p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Proses pembuatan video Reel Quran"
      onClick={() => {
        if (!isRendering) onClose();
      }}
    >
      <div
        className="w-full md:max-w-3xl max-h-[92%] flex flex-col rounded-t-3xl md:rounded-2xl bg-[#F6F4EF] dark:bg-[#0D1A18] border border-[#14201D]/10 dark:border-white/10 text-[#14201D] dark:text-[#F3EFE6] shadow-2xl overflow-hidden animate-subtle-fade"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#14201D]/10 dark:border-white/10">
          <div>
            <h2 className="font-display text-lg font-semibold">
              {isRendering
                ? isTestRender
                  ? 'Uji Render 3 Detik'
                  : `Membuat Video ${config.aspectRatio}`
                : error
                  ? 'Gagal Membuat Video'
                  : isTestRender
                    ? 'Hasil Uji Render 3 Detik'
                    : 'Video Siap Dibagikan'}
            </h2>
            {first && (
              <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 mt-0.5 tabular-nums">
                QS. {first.surahNameLatin}: {first.ayahNumber}
                {last && last.ayahNumber !== first.ayahNumber ? `–${last.ayahNumber}` : ''} · {reciterName}
              </p>
            )}
          </div>
          {!isRendering && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl hover:bg-[#14201D]/6 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {isRendering && (
            <div className="py-10 max-w-md mx-auto text-center space-y-5">
              <Loader2 className="h-9 w-9 animate-spin text-[#E5C670] mx-auto" />
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">{progress?.label ?? 'Memproses video...'}</p>
                <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60">
                  Biarkan layar ini terbuka sebentar hingga rekaman selesai.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="h-2.5 w-full rounded-full bg-[#14201D]/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#E5C670] transition-[width] duration-200"
                    style={{ width: `${progress?.percent ?? 5}%` }}
                  />
                </div>
                <p className="text-xs tabular-nums text-[#14201D]/60 dark:text-[#F3EFE6]/60">
                  {progress?.percent ?? 5}%
                </p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[42px] px-5 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium hover:bg-[#14201D]/5 dark:hover:bg-white/8 cursor-pointer"
              >
                Batalkan
              </button>
            </div>
          )}

          {!isRendering && error && (
            <div className="py-8 max-w-md mx-auto text-center space-y-4">
              <p className="text-sm leading-relaxed text-amber-700 dark:text-amber-300">{error}</p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-[44px] px-5 rounded-xl btn-gold-primary text-sm font-semibold cursor-pointer"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-5 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-sm font-medium cursor-pointer"
                >
                  Kembali
                </button>
              </div>
            </div>
          )}

          {!isRendering && !error && result && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Video Preview */}
              <div className="md:col-span-5 flex flex-col items-center gap-3">
                <div
                  className={`w-full rounded-2xl overflow-hidden bg-black border border-white/10 shadow-xl ${
                    config.aspectRatio === '1:1'
                      ? 'max-w-[260px] aspect-square'
                      : config.aspectRatio === '4:5'
                        ? 'max-w-[250px] aspect-[4/5]'
                        : 'max-w-[240px] aspect-[9/16]'
                  }`}
                >
                  <video
                    src={videoUrl}
                    controls
                    playsInline
                    className="h-full w-full object-contain"
                  />
                </div>
                <p className="text-[11px] text-[#14201D]/60 dark:text-[#F3EFE6]/60 tabular-nums">
                  {config.aspectRatio} · {result.durationSec.toFixed(1)} detik · {sizeMB} MB · {ext.toUpperCase()}
                </p>
              </div>

              {/* Actions + Auto Caption */}
              <div className="md:col-span-7 flex flex-col gap-5">
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    className="w-full min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl btn-gold-primary font-semibold text-sm cursor-pointer"
                  >
                    <Share2 className="h-4 w-4 shrink-0" />
                    <span>
                      {isShorts ? 'Bagikan ke YouTube Shorts' : 'Bagikan Video + Caption'}
                    </span>
                  </button>
                  <p className="text-[11px] text-center text-[#14201D]/60 dark:text-[#F3EFE6]/60">
                    {isShorts
                      ? 'Judul Shorts (≤100 karakter) otomatis dikirim & Deskripsi disalin ke clipboard'
                      : 'Untuk Reels, TikTok, YouTube Shorts, atau WhatsApp'}
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDownload()}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-semibold hover:bg-[#14201D]/5 dark:hover:bg-white/6 disabled:opacity-60 transition-colors cursor-pointer px-2"
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      ) : (
                        <Download className="h-4 w-4 shrink-0" />
                      )}
                      <span className="truncate">{saving ? 'Simpan...' : ext.toUpperCase()}</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDownloadThumb()}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium hover:bg-[#14201D]/5 dark:hover:bg-white/6 disabled:opacity-60 transition-colors cursor-pointer px-2"
                    >
                      <ImageIcon className="h-4 w-4 shrink-0" />
                      <span className="truncate">Sampul JPG</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSrt}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium hover:bg-[#14201D]/5 dark:hover:bg-white/6 transition-colors cursor-pointer px-2"
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate">Ekspor .SRT</span>
                    </button>
                  </div>

                  {!isTestRender && (onExportMultiRatio || onNextEpisode) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                      {onExportMultiRatio && (
                        <button
                          type="button"
                          onClick={onExportMultiRatio}
                          className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl bg-[#042A27]/8 dark:bg-white/8 border border-[#14201D]/12 dark:border-white/12 text-xs font-medium hover:border-[#E5C670] transition-colors cursor-pointer px-3"
                        >
                          <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[#9A7426] dark:text-[#E5C670]" />
                          <span className="truncate">
                            {config.aspectRatio === '9:16'
                              ? 'Buat Versi 4:5 (Feed)'
                              : 'Buat Versi 9:16 (Reels)'}
                          </span>
                        </button>
                      )}
                      {onNextEpisode && (
                        <button
                          type="button"
                          onClick={onNextEpisode}
                          className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl bg-[#E5C670]/15 border border-[#E5C670]/45 text-[#8A6623] dark:text-[#E5C670] text-xs font-semibold hover:bg-[#E5C670]/22 transition-colors cursor-pointer px-3"
                        >
                          <SkipForward className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {nextEpisodeLabel
                              ? `Lanjut ${nextEpisodeLabel}`
                              : 'Lanjut Episode Berikutnya'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {isTestRender && (
                    <p className="text-[11px] rounded-lg bg-[#E5C670]/12 border border-[#E5C670]/35 px-3 py-2 text-[#8A6623] dark:text-[#E5C670]">
                      Ini hanya uji render 3 detik (tidak mengunci ayat &amp; tidak disimpan ke Riwayat).
                    </p>
                  )}
                </div>

                {/* Caption Otomatis */}
                <div className="space-y-2.5 pt-4 border-t border-[#14201D]/10 dark:border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={isShorts ? 'shorts-title-input' : 'auto-caption-area'}
                      className="text-xs font-semibold text-[#14201D]/80 dark:text-[#F3EFE6]/80"
                    >
                      {isShorts ? 'Caption YouTube Shorts' : 'Caption Otomatis'}
                    </label>
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#14201D]/6 dark:bg-white/8">
                      {PLATFORMS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlatform(p.id)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                            platform === p.id
                              ? 'bg-white dark:bg-[#17322E] text-[#14201D] dark:text-[#E5C670]'
                              : 'text-[#14201D]/60 dark:text-[#F3EFE6]/60'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isShorts && (
                    <div className="space-y-1.5 rounded-xl bg-[#E5C670]/8 border border-[#E5C670]/30 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="shorts-title-input"
                          className="text-[11px] font-semibold text-[#8A6623] dark:text-[#E5C670]"
                        >
                          Judul Shorts (dikirim ke kolom Judul YouTube)
                        </label>
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isTitleOver
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {shortsTitle.length}/{YOUTUBE_SHORTS_TITLE_LIMIT}
                        </span>
                      </div>
                      <input
                        id="shorts-title-input"
                        type="text"
                        value={shortsTitle}
                        onChange={(e) =>
                          setShortsTitle(e.target.value.replace(/[\r\n]+/g, ' '))
                        }
                        className={`w-full min-h-[40px] rounded-lg bg-white dark:bg-[#081312] border px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50 ${
                          isTitleOver
                            ? 'border-red-500'
                            : 'border-[#14201D]/12 dark:border-white/12'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => void handleCopyShortsTitle()}
                        className="w-full min-h-[34px] flex items-center justify-center gap-1.5 rounded-lg bg-[#E5C670]/18 hover:bg-[#E5C670]/28 text-[#8A6623] dark:text-[#E5C670] text-[11px] font-semibold cursor-pointer"
                      >
                        {copiedTitle ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedTitle ? 'Judul Tersalin' : 'Salin Judul Shorts'}</span>
                      </button>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-[#14201D]/70 dark:text-[#F3EFE6]/70">
                        {isShorts
                          ? 'Deskripsi Shorts (tempel di "Tambahkan deskripsi")'
                          : 'Teks Caption'}
                      </span>
                      <span
                        className={`tabular-nums ${
                          isCaptionOver
                            ? 'text-red-600 dark:text-red-400 font-semibold'
                            : 'opacity-55'
                        }`}
                      >
                        {captionText.length}/{captionLimit}
                      </span>
                    </div>
                    <textarea
                      id="auto-caption-area"
                      rows={isShorts ? 4 : 5}
                      value={captionText}
                      onChange={(e) => setCaptionText(e.target.value)}
                      className={`w-full rounded-xl bg-white dark:bg-[#081312] border p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50 resize-none ${
                        isCaptionOver
                          ? 'border-red-500'
                          : 'border-[#14201D]/12 dark:border-white/12'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCaption()}
                    className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl bg-[#14201D] text-white dark:bg-white/10 dark:text-[#F3EFE6] text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#6CC4A8]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copied
                        ? isShorts
                          ? 'Deskripsi Tersalin'
                          : 'Caption Tersalin'
                        : isShorts
                          ? 'Salin Deskripsi Shorts'
                          : 'Salin Caption'}
                    </span>
                  </button>
                </div>

                <p className="text-[11px] leading-relaxed text-[#14201D]/55 dark:text-[#F3EFE6]/55">
                  Video dibagikan lewat menu Share perangkat (bukan auto-posting langsung ke akun
                  medsos). Periksa kembali teks Arab, terjemahan, dan suara qari sebelum diunggah.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
