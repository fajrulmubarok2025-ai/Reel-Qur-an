import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Images, Loader2, Share2, X } from 'lucide-react';
import { getCuratedMoodForAyah } from '../data/curatedReels';
import { buildAutoCaption } from '../services/captionBuilder';
import {
  exportCarouselSlides,
  exportCoverThumbnail,
  type CarouselSlide,
} from '../services/carouselExporter';
import {
  copyTextToClipboard,
  saveImageDataUrlToDevice,
  shareVideoFile,
} from '../services/nativeShare';
import type { ReelAyah, StudioConfig } from '../types/quran';

interface CarouselModalProps {
  open: boolean;
  ayahs: ReelAyah[];
  config: StudioConfig;
  reciterName: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function CarouselModal({
  open,
  ayahs,
  config,
  reciterName,
  onClose,
  onNotify,
}: CarouselModalProps) {
  const [format, setFormat] = useState<'jpg' | 'png'>('jpg');
  const [loading, setLoading] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [coverSlide, setCoverSlide] = useState<CarouselSlide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const firstAyah = ayahs[0];
  const caption = useMemo(
    () =>
      buildAutoCaption({
        ayahs,
        reciterName,
        accountHandle: config.accountHandle,
        platform: 'instagram',
        languageMode: config.languageMode,
        mood: firstAyah
          ? firstAyah.mood ?? getCuratedMoodForAyah(firstAyah.surahNumber, firstAyah.ayahNumber)
          : undefined,
      }),
    [ayahs, reciterName, config.accountHandle, config.languageMode, firstAyah]
  );

  useEffect(() => {
    if (!open || ayahs.length === 0) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      exportCarouselSlides({ ayahs, config, format }),
      exportCoverThumbnail({ ayahs, config, format }),
    ])
      .then(([res, cover]) => {
        if (!cancelled) {
          setSlides(res);
          setCoverSlide(cover);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal membuat slide gambar.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, ayahs, config, format]);

  if (!open) return null;

  const aspectClass =
    config.aspectRatio === '1:1'
      ? 'aspect-square'
      : config.aspectRatio === '4:5'
        ? 'aspect-[4/5]'
        : 'aspect-[9/16]';

  const handleSaveOne = async (slide: CarouselSlide) => {
    const saved = await saveImageDataUrlToDevice({
      dataUrl: slide.dataUrl,
      fileName: slide.fileName,
    });
    onNotify(saved.message);
  };

  const handleShareOne = async (slide: CarouselSlide) => {
    if (caption.trim()) {
      await copyTextToClipboard(caption);
    }
    const outcome = await shareVideoFile({
      blob: slide.blob,
      fileName: slide.fileName,
      mimeType: slide.mimeType,
      caption,
    });
    if (outcome === 'fallback-download') {
      await handleSaveOne(slide);
    } else if (outcome === 'native-shared' || outcome === 'web-shared') {
      onNotify(`Slide ${slide.index} dibagikan — caption ikut disalin.`);
    }
  };

  const handleSaveAll = async () => {
    if (slides.length === 0 || savingAll) return;
    setSavingAll(true);
    let okCount = 0;
    try {
      for (const slide of slides) {
        const saved = await saveImageDataUrlToDevice({
          dataUrl: slide.dataUrl,
          fileName: slide.fileName,
        });
        if (saved.ok) okCount += 1;
        await new Promise((r) => window.setTimeout(r, 160));
      }
      onNotify(
        `${okCount}/${slides.length} slide ${format.toUpperCase()} tersimpan (Galeri → Pictures/ReelQuran)`
      );
    } finally {
      setSavingAll(false);
    }
  };

  const handleCopyCaption = async () => {
    const ok = await copyTextToClipboard(caption);
    if (ok) {
      setCopied(true);
      onNotify('Caption carousel tersalin');
      window.setTimeout(() => setCopied(false), 1600);
    } else {
      onNotify('Gagal menyalin caption');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/78 backdrop-blur-xs p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ekspor Paket Gambar Carousel"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-3xl max-h-[92%] flex flex-col rounded-t-3xl md:rounded-2xl bg-[#F6F4EF] dark:bg-[#0D1A18] border border-[#14201D]/10 dark:border-white/10 text-[#14201D] dark:text-[#F3EFE6] shadow-2xl overflow-hidden animate-subtle-fade"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#14201D]/10 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <Images className="h-5 w-5 text-[#9A7426] dark:text-[#E5C670] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold truncate">
                Paket Gambar (Carousel)
              </h2>
              <p className="text-xs opacity-60 tabular-nums">
                {slides.length > 0 ? `${slides.length} slide · ` : ''}Rasio {config.aspectRatio} · {config.quality}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex p-0.5 rounded-lg bg-[#14201D]/6 dark:bg-white/8">
              {(['jpg', 'png'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={`px-2.5 py-1 text-[11px] font-semibold uppercase rounded-md cursor-pointer ${
                    format === f
                      ? 'bg-white dark:bg-[#17322E] text-[#14201D] dark:text-[#E5C670]'
                      : 'opacity-60'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[#14201D]/8 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading && (
            <div className="py-12 flex flex-col items-center gap-2.5 opacity-80">
              <Loader2 className="h-8 w-8 animate-spin text-[#E5C670]" />
              <p className="text-xs font-medium">Menyiapkan slide gambar siap unggah...</p>
            </div>
          )}

          {!loading && error && (
            <p className="py-8 text-center text-xs text-amber-600 dark:text-amber-300">{error}</p>
          )}

          {!loading && !error && slides.length > 0 && (
            <>
              {coverSlide && (
                <div className="rounded-2xl bg-white dark:bg-[#091816] border border-[#E5C670]/35 p-3.5 flex items-center gap-3.5">
                  <div className={`w-16 sm:w-20 shrink-0 ${aspectClass} rounded-xl overflow-hidden bg-black border border-white/12`}>
                    <img
                      src={coverSlide.dataUrl}
                      alt={coverSlide.label}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C670] truncate">
                      Cover Thumbnail Khusus Grid Profil
                    </p>
                    <p className="text-[11px] opacity-70">
                      Sampul judul surah rapi terpisah untuk cover Reels / TikTok agar feed seragam.
                    </p>
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => void handleSaveOne(coverSlide)}
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] text-[11px] font-semibold cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Simpan Cover</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareOne(coverSlide)}
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg border border-[#14201D]/15 dark:border-white/15 text-[11px] font-medium cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Bagikan</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
                {slides.map((slide) => (
                  <div
                    key={slide.fileName}
                    className="shrink-0 w-[190px] sm:w-[210px] snap-start space-y-2"
                  >
                    <div
                      className={`w-full ${aspectClass} rounded-xl overflow-hidden bg-black border border-white/12 shadow-lg`}
                    >
                      <img
                        src={slide.dataUrl}
                        alt={slide.label}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold truncate">
                          {slide.index}. {slide.label}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleShareOne(slide)}
                          aria-label={`Bagikan slide ${slide.index}`}
                          className="h-7 w-7 flex items-center justify-center rounded-lg bg-[#E5C670]/18 text-[#8A6623] dark:text-[#E5C670] cursor-pointer"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveOne(slide)}
                          aria-label={`Unduh slide ${slide.index}`}
                          className="h-7 w-7 flex items-center justify-center rounded-lg border border-[#14201D]/15 dark:border-white/15 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#14201D]/10 dark:border-white/10">
                <button
                  type="button"
                  disabled={savingAll}
                  onClick={() => void handleSaveAll()}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl btn-gold-primary text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingAll ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>
                    {savingAll
                      ? 'Menyimpan semua slide...'
                      : `Unduh Semua Slide (${slides.length} ${format.toUpperCase()})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyCaption()}
                  className="min-h-[46px] px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-semibold cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#6CC4A8]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copied ? 'Caption Tersalin' : 'Salin Caption'}</span>
                </button>
              </div>
              <p className="text-[11px] opacity-60 text-center">
                Slide disimpan ke Galeri (Pictures/ReelQuran) di APK atau folder Unduhan di browser.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
