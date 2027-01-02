import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Play,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { SOCIAL_PLATFORM_OPTIONS } from '../data/backdrops';
import { getSurahMeta } from '../data/surahs';
import { getTemplateById } from '../data/templates';
import {
  buildYouTubeShortsTitleFromMeta,
  getYouTubeDescriptionFromHistory,
  sanitizeSingleLineTitle,
  YOUTUBE_SHORTS_TITLE_LIMIT,
} from '../services/captionBuilder';
import { getRenderVideoBlob } from '../services/mediaStore';
import {
  copyTextToClipboard,
  saveImageDataUrlToDevice,
  saveVideoToDevice,
  shareVideoFile,
} from '../services/nativeShare';
import type { RenderHistoryItem, SocialPlatformId } from '../types/quran';

type UploadFilter = 'semua' | 'belum' | 'sudah';

interface HistoryViewProps {
  items: RenderHistoryItem[];
  onReopenInStudio: (item: RenderHistoryItem) => void;
  onToggleUploadedPlatform: (id: string, platform: SocialPlatformId) => void;
  onDeleteItem: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function HistoryView({
  items,
  onReopenInStudio,
  onToggleUploadedPlatform,
  onDeleteItem,
  onNotify,
}: HistoryViewProps) {
  const [previewItem, setPreviewItem] = useState<{
    item: RenderHistoryItem;
    url: string;
  } | null>(null);
  const [uploadFilter, setUploadFilter] = useState<UploadFilter>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [previewCaption, setPreviewCaption] = useState('');
  const [previewShortsTitle, setPreviewShortsTitle] = useState('');
  const [previewShortsDesc, setPreviewShortsDesc] = useState('');
  const [previewMode, setPreviewMode] = useState<'caption' | 'shorts'>('caption');

  useEffect(() => {
    const url = previewItem?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [previewItem?.url]);

  const uploadedCount = useMemo(
    () => items.filter((it) => (it.uploadedPlatforms?.length ?? 0) > 0).length,
    [items]
  );
  const pendingUploadCount = items.length - uploadedCount;

  const consistencyStats = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weeklyItems = items.filter((it) => {
      const ts = new Date(it.createdAt).getTime();
      return Number.isFinite(ts) && ts >= sevenDaysAgo;
    });
    const surahCounts = new Map<number, number>();
    for (const it of items) {
      surahCounts.set(it.surahNumber, (surahCounts.get(it.surahNumber) ?? 0) + 1);
    }
    let topSurahNum: number | null = null;
    let topSurahCount = 0;
    for (const [num, count] of surahCounts.entries()) {
      if (count > topSurahCount) {
        topSurahNum = num;
        topSurahCount = count;
      }
    }
    const postedThisWeek = new Set<SocialPlatformId>();
    for (const it of weeklyItems) {
      for (const p of it.uploadedPlatforms ?? []) {
        postedThisWeek.add(p);
      }
    }
    const missingPlatforms = SOCIAL_PLATFORM_OPTIONS.filter(
      (p) => !postedThisWeek.has(p.id)
    );
    const dayKeys = new Set<string>();
    for (const it of items) {
      const d = new Date(it.createdAt);
      if (Number.isFinite(d.getTime())) {
        dayKeys.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
      }
    }
    let streakDays = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const k = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
      if (dayKeys.has(k)) {
        streakDays += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        // Still allow streak from yesterday if user hasn't rendered today yet
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return {
      weeklyCount: weeklyItems.length,
      streakDays,
      topSurahLabel:
        topSurahNum !== null
          ? `${getSurahMeta(topSurahNum).nameLatin} (${topSurahCount}×)`
          : '—',
      missingPlatforms,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((it) => {
      if (uploadFilter === 'sudah' && (it.uploadedPlatforms?.length ?? 0) === 0) return false;
      if (uploadFilter === 'belum' && (it.uploadedPlatforms?.length ?? 0) > 0) return false;
      if (!q) return true;
      const surahLatin = getSurahMeta(it.surahNumber).nameLatin.toLowerCase();
      const tplName = getTemplateById(it.templateId).name.toLowerCase();
      const refStr = `${it.surahNumber}:${it.startAyah}-${it.endAyah}`;
      return (
        surahLatin.includes(q) ||
        refStr.includes(q) ||
        String(it.surahNumber) === q ||
        it.reciterName.toLowerCase().includes(q) ||
        tplName.includes(q)
      );
    });
  }, [items, searchQuery, uploadFilter]);

  const openVideo = async (item: RenderHistoryItem, downloadAfter = false) => {
    const blob = await getRenderVideoBlob(item.id);
    if (!blob) {
      onNotify('File video sudah tidak tersimpan lokal — buka ulang di Studio untuk membuat kembali.');
      return;
    }
    if (downloadAfter) {
      if (savingId) return;
      setSavingId(item.id);
      try {
        const ext = item.mimeType.includes('mp4') ? 'mp4' : 'webm';
        const fileName = `reel-quran-${item.surahNumber}-${item.startAyah}${
          item.endAyah !== item.startAyah ? `-${item.endAyah}` : ''
        }.${ext}`;
        const saved = await saveVideoToDevice({
          blob,
          fileName,
          mimeType: item.mimeType || `video/${ext}`,
          caption: item.caption,
        });
        onNotify(saved.message);
      } finally {
        setSavingId(null);
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    if (previewItem?.url) URL.revokeObjectURL(previewItem.url);
    const ytTitle =
      item.shortsTitle?.trim() ||
      buildYouTubeShortsTitleFromMeta({
        surahNumber: item.surahNumber,
        startAyah: item.startAyah,
        endAyah: item.endAyah,
        surahNameLatin: getSurahMeta(item.surahNumber).nameLatin,
        reciterName: item.reciterName,
      });
    setPreviewCaption(item.caption);
    setPreviewShortsTitle(sanitizeSingleLineTitle(ytTitle, YOUTUBE_SHORTS_TITLE_LIMIT));
    setPreviewShortsDesc(getYouTubeDescriptionFromHistory(item));
    setPreviewMode('caption');
    setPreviewItem({ item, url });
  };

  const getItemShortsTitle = (item: RenderHistoryItem): string =>
    sanitizeSingleLineTitle(
      item.shortsTitle?.trim() ||
        buildYouTubeShortsTitleFromMeta({
          surahNumber: item.surahNumber,
          startAyah: item.startAyah,
          endAyah: item.endAyah,
          surahNameLatin: getSurahMeta(item.surahNumber).nameLatin,
          reciterName: item.reciterName,
        }),
      YOUTUBE_SHORTS_TITLE_LIMIT
    );

  const shareHistoryVideo = async (
    item: RenderHistoryItem,
    options?: { customCaption?: string; mode?: 'default' | 'shorts'; customShortsTitle?: string }
  ) => {
    const blob = await getRenderVideoBlob(item.id);
    if (!blob) {
      onNotify('File video sudah tidak tersimpan lokal — buka ulang di Studio.');
      return;
    }
    const isShorts = options?.mode === 'shorts';
    const captionToCopy = isShorts
      ? options?.customCaption?.trim() || getYouTubeDescriptionFromHistory(item)
      : options?.customCaption ?? item.caption;
    const shareText = isShorts
      ? sanitizeSingleLineTitle(
          options?.customShortsTitle?.trim() || getItemShortsTitle(item),
          YOUTUBE_SHORTS_TITLE_LIMIT
        )
      : captionToCopy;

    const copiedBackup = await copyTextToClipboard(captionToCopy);
    const ext = item.mimeType.includes('mp4') ? 'mp4' : 'webm';
    const fileName = `reel-quran-${item.surahNumber}-${item.startAyah}${
      item.endAyah !== item.startAyah ? `-${item.endAyah}` : ''
    }.${ext}`;
    const outcome = await shareVideoFile({
      blob,
      fileName,
      mimeType: item.mimeType || `video/${ext}`,
      caption: shareText,
      shareTitle: isShorts ? shareText : 'Reel Quran',
    });
    if (outcome === 'fallback-download') {
      await openVideo(item, true);
      if (copiedBackup) {
        onNotify(
          isShorts
            ? 'Video disimpan & deskripsi Shorts disalin.'
            : 'Video disimpan & caption disalin untuk ditempel di medsos.'
        );
      }
    } else if (outcome === 'native-shared' || outcome === 'web-shared') {
      onNotify(
        isShorts
          ? copiedBackup
            ? 'Judul Shorts dikirim (≤100) & Deskripsi disalin ke clipboard.'
            : 'Judul Shorts (≤100) dikirim ke menu bagikan.'
          : copiedBackup
            ? 'Menu bagikan dibuka — caption lengkap ikut dikirim & disalin.'
            : 'Menu bagikan dibuka.'
      );
    }
  };

  const closePreview = () => {
    if (previewItem?.url) URL.revokeObjectURL(previewItem.url);
    setPreviewItem(null);
  };

  const copyCaption = async (
    item: RenderHistoryItem,
    customText?: string,
    label = 'Caption lengkap tersalin'
  ) => {
    const ok = await copyTextToClipboard(customText ?? item.caption);
    if (ok) {
      setCopiedId(item.id);
      onNotify(label);
      window.setTimeout(() => setCopiedId(null), 1600);
    } else {
      onNotify('Gagal menyalin teks');
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6] animate-view-enter">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Riwayat Video
            </h1>
            <p className="mt-1 text-sm text-[#14201D]/65 dark:text-[#F3EFE6]/65 tabular-nums">
              {items.length} proyek tersimpan lokal · centang platform yang sudah diunggah
            </p>
          </div>
          {items.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'semua', label: `Semua (${items.length})` },
                  { id: 'belum', label: `Belum (${pendingUploadCount})` },
                  { id: 'sudah', label: `Sudah Diunggah (${uploadedCount})` },
                ] as { id: UploadFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUploadFilter(f.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-[11px] font-medium tabular-nums cursor-pointer border transition-colors whitespace-nowrap ${
                    uploadFilter === f.id
                      ? 'border-[#E5C670] bg-[#E5C670]/16 text-[#8A6623] dark:text-[#E5C670]'
                      : 'border-[#14201D]/12 dark:border-white/12 text-[#14201D]/65 dark:text-[#F3EFE6]/65'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama surah, nomor (mis. 94:5), qari, atau template..."
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0C201E] border border-[#14201D]/12 dark:border-white/12 pl-10 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
            />
          </div>
        )}

        {items.length > 0 && (
          <section className="surface-card rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <p className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55">
                Rekap Konsistensi
              </p>
              <p className="text-sm font-semibold tabular-nums mt-0.5">
                {items.length} total · {consistencyStats.weeklyCount} minggu ini
                {consistencyStats.streakDays > 0 ? ` · ${consistencyStats.streakDays} hari beruntun` : ''}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55">
                Surah Paling Sering
              </p>
              <p className="text-sm font-semibold truncate mt-0.5">
                {consistencyStats.topSurahLabel}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55">
                Belum Diunggah Minggu Ini
              </p>
              {consistencyStats.missingPlatforms.length === 0 ? (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 mt-1">
                  Semua platform sudah terisi
                </p>
              ) : (
                <div className="flex flex-wrap gap-1 mt-1">
                  {consistencyStats.missingPlatforms.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-500/12 border border-amber-500/35 text-amber-800 dark:text-amber-200"
                    >
                      {p.short}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#14201D]/15 dark:border-white/15 py-16 px-6 text-center space-y-2.5">
            <Film className="h-8 w-8 mx-auto opacity-30" />
            <p className="text-sm font-medium">Belum ada video yang dibuat</p>
            <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 max-w-xs mx-auto">
              Buka tab <strong>Buat</strong>, pilih surah &amp; ayat, lalu ketuk <strong>Buat video</strong>. Hasilnya akan tercatat otomatis di sini.
            </p>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#14201D]/15 dark:border-white/15 py-14 px-6 text-center space-y-2.5">
            <p className="text-sm font-medium">Tidak ada video di filter ini</p>
            <button
              type="button"
              onClick={() => {
                setUploadFilter('semua');
                setSearchQuery('');
              }}
              className="min-h-[36px] px-4 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
            >
              Tampilkan Semua
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleItems.map((item) => {
              const tpl = getTemplateById(item.templateId);
              const surahLabel = getSurahMeta(item.surahNumber).nameLatin;
              const rangeLabel =
                item.startAyah === item.endAyah
                  ? `${item.startAyah}`
                  : `${item.startAyah}–${item.endAyah}`;
              const sizeMB = Math.max(0.1, item.fileSizeBytes / (1024 * 1024)).toFixed(1);
              const dateLabel = new Date(item.createdAt).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });
              const uploaded = new Set(item.uploadedPlatforms ?? []);

              return (
                <article
                  key={item.id}
                  className="surface-card rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 hover:border-[#E5C670]/40 p-4 flex gap-4"
                >
                  <button
                    type="button"
                    onClick={() => void openVideo(item, false)}
                    className="relative w-20 sm:w-24 aspect-[9/16] rounded-xl overflow-hidden bg-black shrink-0 cursor-pointer group self-start"
                    aria-label={`Putar video ${surahLabel}`}
                  >
                    {item.thumbnailDataUrl ? (
                      <img
                        src={item.thumbnailDataUrl}
                        alt={surahLabel}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full" style={{ background: tpl.previewBg }} />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-90 group-hover:bg-black/45 transition-colors">
                      <Play className="h-6 w-6 text-white fill-white" />
                    </span>
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold truncate">
                        {surahLabel} · {item.surahNumber}:{rangeLabel}
                      </p>
                      <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 mt-0.5 truncate">
                        {tpl.name} · {item.reciterName}
                      </p>
                      <p className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55 mt-1 tabular-nums">
                        {dateLabel} · {item.durationSec.toFixed(1)}d · {sizeMB} MB
                      </p>

                      {/* Sudah Diunggah per Platform */}
                      <div className="mt-2.5 space-y-1">
                        <p className="text-[10px] font-medium text-[#14201D]/55 dark:text-[#F3EFE6]/55">
                          Sudah diunggah ke:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {SOCIAL_PLATFORM_OPTIONS.map((p) => {
                            const active = uploaded.has(p.id);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => onToggleUploadedPlatform(item.id, p.id)}
                                aria-pressed={active}
                                className={`inline-flex items-center gap-1 min-h-[26px] px-2 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-emerald-600/18 border-emerald-600/45 text-emerald-700 dark:text-emerald-300'
                                    : 'border-[#14201D]/12 dark:border-white/12 text-[#14201D]/50 dark:text-[#F3EFE6]/50 hover:text-[#14201D] dark:hover:text-white'
                                }`}
                              >
                                {active && <Check className="h-2.5 w-2.5" />}
                                <span>{p.short}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void shareHistoryVideo(item)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-[#E5C670] text-[#041C1A] text-xs font-semibold cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Bagikan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void shareHistoryVideo(item, { mode: 'shorts' })}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg bg-red-600/12 dark:bg-red-500/18 border border-red-600/30 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
                      >
                        <span>YT Shorts</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => void openVideo(item, true)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg border border-[#14201D]/12 dark:border-white/12 text-xs font-medium disabled:opacity-55 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{savingId === item.id ? 'Menyimpan...' : 'Unduh'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyCaption(item)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg border border-[#14201D]/12 dark:border-white/12 text-xs font-medium cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <Check className="h-3.5 w-3.5 text-[#6CC4A8]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 opacity-70" />
                        )}
                        <span>Caption</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReopenInStudio(item)}
                        aria-label="Edit ulang di Studio"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#14201D]/12 dark:border-white/12 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5 opacity-75" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label="Hapus riwayat"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Video Playback & Caption Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-xs p-4"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-sm max-h-[90%] overflow-y-auto rounded-2xl bg-[#0D1A18] border border-white/12 p-4 space-y-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold truncate">
                {getSurahMeta(previewItem.item.surahNumber).nameLatin} ·{' '}
                {previewItem.item.startAyah}
                {previewItem.item.endAyah !== previewItem.item.startAyah
                  ? `–${previewItem.item.endAyah}`
                  : ''}
              </p>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Tutup pratinjau"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-[9/16] max-h-[44dvh] mx-auto rounded-xl overflow-hidden bg-black shadow-2xl">
              <video
                src={previewItem.url}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-white/75">
                  {previewMode === 'shorts' ? 'YouTube Shorts' : 'Caption Lengkap'}
                </span>
                <div className="flex p-0.5 rounded-lg bg-white/10">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('caption')}
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-md cursor-pointer ${
                      previewMode === 'caption' ? 'bg-[#E5C670] text-[#041C1A]' : 'text-white/70'
                    }`}
                  >
                    Reels/WA
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('shorts')}
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-md cursor-pointer ${
                      previewMode === 'shorts' ? 'bg-[#E5C670] text-[#041C1A]' : 'text-white/70'
                    }`}
                  >
                    Shorts
                  </button>
                </div>
              </div>

              {previewMode === 'shorts' ? (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <label htmlFor="history-shorts-title" className="text-[#E5C670] font-semibold">
                        Judul Shorts (otomatis ke YouTube)
                      </label>
                      <span
                        className={`tabular-nums font-semibold ${
                          previewShortsTitle.length > YOUTUBE_SHORTS_TITLE_LIMIT
                            ? 'text-red-400'
                            : 'text-emerald-300'
                        }`}
                      >
                        {previewShortsTitle.length}/{YOUTUBE_SHORTS_TITLE_LIMIT}
                      </span>
                    </div>
                    <input
                      id="history-shorts-title"
                      type="text"
                      value={previewShortsTitle}
                      onChange={(e) =>
                        setPreviewShortsTitle(e.target.value.replace(/[\r\n]+/g, ' '))
                      }
                      className="w-full min-h-[38px] rounded-xl bg-black/40 border border-white/15 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                    />
                  </div>
                  <textarea
                    id="history-caption-edit"
                    rows={3}
                    value={previewShortsDesc}
                    onChange={(e) => setPreviewShortsDesc(e.target.value)}
                    placeholder="Deskripsi Shorts (disalin otomatis ke clipboard)"
                    className="w-full rounded-xl bg-black/40 border border-white/15 p-2.5 text-xs leading-relaxed text-white focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50 resize-none"
                  />
                </div>
              ) : (
                <textarea
                  id="history-caption-edit"
                  rows={4}
                  value={previewCaption}
                  onChange={(e) => setPreviewCaption(e.target.value)}
                  className="w-full rounded-xl bg-black/40 border border-white/15 p-2.5 text-xs leading-relaxed text-white focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50 resize-none"
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void shareHistoryVideo(previewItem.item, {
                    mode: previewMode === 'shorts' ? 'shorts' : 'default',
                    customCaption: previewMode === 'shorts' ? previewShortsDesc : previewCaption,
                    customShortsTitle: previewShortsTitle,
                  })
                }
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5C670] text-[#041C1A] text-xs font-semibold cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>
                  {previewMode === 'shorts'
                    ? 'Bagikan ke YT Shorts'
                    : 'Bagikan Video + Caption'}
                </span>
              </button>
              {previewItem.item.thumbnailDataUrl && (
                <button
                  type="button"
                  onClick={async () => {
                    const it = previewItem.item;
                    const saved = await saveImageDataUrlToDevice({
                      dataUrl: it.thumbnailDataUrl!,
                      fileName: `reel-quran-${it.surahNumber}-${it.startAyah}-cover.jpg`,
                    });
                    onNotify(saved.message);
                  }}
                  aria-label="Simpan gambar cover"
                  title="Simpan Cover JPG"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/12 text-white hover:bg-white/20 cursor-pointer"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => void openVideo(previewItem.item, true)}
                aria-label="Unduh video"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/12 text-white hover:bg-white/20 cursor-pointer"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  void copyCaption(
                    previewItem.item,
                    previewMode === 'shorts' ? previewShortsTitle : previewCaption,
                    previewMode === 'shorts'
                      ? 'Judul Shorts tersalin'
                      : 'Caption lengkap tersalin'
                  )
                }
                aria-label="Salin caption"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/12 text-white hover:bg-white/20 cursor-pointer"
              >
                {copiedId === previewItem.item.id ? (
                  <Check className="h-4 w-4 text-[#6CC4A8]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
