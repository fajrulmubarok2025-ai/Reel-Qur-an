import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Play,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { getTemplateById } from '../data/templates';
import { getRenderVideoBlob } from '../services/mediaStore';
import { shareVideoFile } from '../services/nativeShare';
import type { RenderHistoryItem } from '../types/quran';

interface HistoryViewProps {
  items: RenderHistoryItem[];
  onReopenInStudio: (item: RenderHistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function HistoryView({
  items,
  onReopenInStudio,
  onDeleteItem,
  onNotify,
}: HistoryViewProps) {
  const [previewItem, setPreviewItem] = useState<{
    item: RenderHistoryItem;
    url: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openVideo = async (item: RenderHistoryItem, downloadAfter = false) => {
    const blob = await getRenderVideoBlob(item.id);
    if (!blob) {
      onNotify('File video sudah tidak tersimpan lokal — buka ulang di Studio untuk membuat kembali.');
      return;
    }
    const url = URL.createObjectURL(blob);
    if (downloadAfter) {
      const ext = item.mimeType.includes('mp4') ? 'mp4' : 'webm';
      const a = document.createElement('a');
      a.href = url;
      a.download = `reel-quran-${item.surahNumber}-${item.startAyah}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      onNotify('Video berhasil diunduh ulang');
      return;
    }
    if (previewItem?.url) URL.revokeObjectURL(previewItem.url);
    setPreviewItem({ item, url });
  };

  const shareHistoryVideo = async (item: RenderHistoryItem) => {
    const blob = await getRenderVideoBlob(item.id);
    if (!blob) {
      onNotify('File video sudah tidak tersimpan lokal — buka ulang di Studio.');
      return;
    }
    let copiedBackup = false;
    if (item.caption.trim() && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(item.caption);
        copiedBackup = true;
      } catch {
        // Ignore clipboard errors
      }
    }
    const ext = item.mimeType.includes('mp4') ? 'mp4' : 'webm';
    const fileName = `reel-quran-${item.surahNumber}-${item.startAyah}.${ext}`;
    const outcome = await shareVideoFile({
      blob,
      fileName,
      mimeType: item.mimeType || `video/${ext}`,
      caption: item.caption,
    });
    if (outcome === 'fallback-download') {
      void openVideo(item, true);
      if (copiedBackup) {
        onNotify('Video diunduh & caption disalin untuk ditempel di medsos.');
      }
    } else if (outcome === 'native-shared' || outcome === 'web-shared') {
      onNotify(
        copiedBackup
          ? 'Menu bagikan dibuka — caption ikut dikirim & disalin.'
          : 'Menu bagikan dibuka.'
      );
    }
  };

  const closePreview = () => {
    if (previewItem?.url) URL.revokeObjectURL(previewItem.url);
    setPreviewItem(null);
  };

  const copyCaption = async (item: RenderHistoryItem) => {
    try {
      await navigator.clipboard.writeText(item.caption);
      setCopiedId(item.id);
      onNotify('Caption tersalin');
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onNotify('Gagal menyalin caption');
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            Riwayat Video
          </h1>
          <p className="mt-1 text-sm text-[#14201D]/65 dark:text-[#F3EFE6]/65 tabular-nums">
            {items.length} proyek tersimpan lokal di perangkat Anda
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#14201D]/15 dark:border-white/15 py-16 px-6 text-center space-y-2.5">
            <Film className="h-8 w-8 mx-auto opacity-30" />
            <p className="text-sm font-medium">Belum ada video yang dibuat</p>
            <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 max-w-xs mx-auto">
              Buka tab <strong>Buat</strong>, pilih surah &amp; ayat, lalu ketuk <strong>Buat video</strong>. Hasilnya akan tercatat otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => {
              const tpl = getTemplateById(item.templateId);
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

              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-4 flex gap-4"
                >
                  <button
                    type="button"
                    onClick={() => void openVideo(item, false)}
                    className="relative w-20 sm:w-24 aspect-[9/16] rounded-xl overflow-hidden bg-black shrink-0 cursor-pointer group"
                    aria-label={`Putar video ${item.surahNameLatin}`}
                  >
                    {item.thumbnailDataUrl ? (
                      <img
                        src={item.thumbnailDataUrl}
                        alt={item.surahNameLatin}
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
                        {item.surahNameLatin} · {item.surahNumber}:{rangeLabel}
                      </p>
                      <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 mt-0.5 truncate">
                        {tpl.name} · {item.reciterName}
                      </p>
                      <p className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55 mt-1 tabular-nums">
                        {dateLabel} · {item.durationSec.toFixed(1)}d · {sizeMB} MB
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void shareHistoryVideo(item)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-[#E5C670] text-[#041C1A] text-xs font-semibold cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Bagikan + Caption</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void openVideo(item, true)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg border border-[#14201D]/12 dark:border-white/12 text-xs font-medium cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Unduh</span>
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

      {/* Inline Video Playback Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-xs space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white">
              <p className="text-sm font-semibold truncate">
                {previewItem.item.surahNameLatin} · {previewItem.item.startAyah}
                {previewItem.item.endAyah !== previewItem.item.startAyah
                  ? `–${previewItem.item.endAyah}`
                  : ''}
              </p>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Tutup pratinjau"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-[9/16] w-full rounded-2xl overflow-hidden bg-black shadow-2xl">
              <video
                src={previewItem.url}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void shareHistoryVideo(previewItem.item)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5C670] text-[#041C1A] text-xs font-semibold cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>Bagikan Video + Caption</span>
              </button>
              <button
                type="button"
                onClick={() => void copyCaption(previewItem.item)}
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
