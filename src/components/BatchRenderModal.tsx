import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  History,
  Layers,
  Loader2,
  X,
} from 'lucide-react';
import type { CuratedReelGroup } from '../data/curatedReels';
import { getReciterById } from '../data/reciters';
import { getSurahMeta } from '../data/surahs';
import { getAyahThemeRecommendation, getTemplateById } from '../data/templates';
import { getAmbientSoundLabel } from '../services/ambientAudio';
import { buildAutoCaption, buildYouTubeShortsTitle } from '../services/captionBuilder';
import { saveRenderHistoryItem } from '../services/mediaStore';
import { renderReelVideo } from '../services/videoRenderer';
import type { RenderHistoryItem, StudioConfig } from '../types/quran';

type BatchItemStatus = 'waiting' | 'rendering' | 'done' | 'error' | 'cancelled';

interface BatchQueueEntry {
  group: CuratedReelGroup;
  status: BatchItemStatus;
  percent: number;
  label: string;
  error?: string;
}

interface BatchRenderModalProps {
  open: boolean;
  groups: CuratedReelGroup[];
  baseConfig: StudioConfig;
  onItemCompleted: (group: CuratedReelGroup, historyItem: RenderHistoryItem) => void;
  onClose: () => void;
  onOpenHistory: () => void;
  onNotify: (msg: string) => void;
}

export function BatchRenderModal({
  open,
  groups,
  baseConfig,
  onItemCompleted,
  onClose,
  onOpenHistory,
  onNotify,
}: BatchRenderModalProps) {
  const [entries, setEntries] = useState<BatchQueueEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const cancelledRef = useRef(false);
  const onItemCompletedRef = useRef(onItemCompleted);
  const onNotifyRef = useRef(onNotify);
  const baseConfigRef = useRef(baseConfig);

  onItemCompletedRef.current = onItemCompleted;
  onNotifyRef.current = onNotify;
  baseConfigRef.current = baseConfig;

  const groupIdsKey = useMemo(() => groups.map((g) => g.id).join('|'), [groups]);

  useEffect(() => {
    if (!open || groups.length === 0) return;

    cancelledRef.current = false;
    setCancelled(false);
    setIsRunning(true);
    setEntries(
      groups.map((group) => ({
        group,
        status: 'waiting',
        percent: 0,
        label: 'Menunggu giliran',
      }))
    );

    const runQueue = async () => {
      const cfg = baseConfigRef.current;
      let doneCount = 0;

      for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        if (cancelledRef.current) {
          setEntries((prev) =>
            prev.map((e, idx) =>
              idx >= i && (e.status === 'waiting' || e.status === 'rendering')
                ? { ...e, status: 'cancelled', label: 'Dibatalkan' }
                : e
            )
          );
          break;
        }

        const themeRec = getAyahThemeRecommendation(
          group.surahNumber,
          group.startAyah,
          group.mood,
          group.ayahs.map((a) => a.translationId).join(' ')
        );

        const chosenReciter = themeRec.reciterId ?? cfg.reciterId;
        const itemConfig: StudioConfig = {
          ...cfg,
          surahNumber: group.surahNumber,
          startAyah: group.startAyah,
          endAyah: group.endAyah,
          templateId: themeRec.templateId,
          scrimOpacity: themeRec.scrimOpacity,
          ambientSound: themeRec.ambientSound,
          transitionStyle: themeRec.transitionStyle,
          highlightStyle: themeRec.highlightStyle,
          cornerOrnament: themeRec.cornerOrnament,
          progressBarPosition: themeRec.progressBarPosition,
          ambientEffect: themeRec.ambientEffect,
          bgMotion: themeRec.bgMotion,
          slowZoomBg: themeRec.bgMotion !== 'none',
          reciterId: chosenReciter,
          arabicFont: themeRec.arabicFont ?? cfg.arabicFont,
          frameStyleOverride: themeRec.frameStyleOverride ?? 'auto',
          bgFilter: themeRec.bgFilter ?? 'none',
          playbackRate: themeRec.playbackRate ?? cfg.playbackRate,
          showArabic: true,
          quoteCardMode: false,
          background: {
            ...cfg.background,
            kind: 'preset',
            presetId: themeRec.backdropId,
            gradientId: themeRec.gradientId,
          },
          // Keep custom hook text only when user typed one; otherwise leave empty so each card auto-picks its mood hook
          hookText: cfg.hookText ?? '',
        };

        setEntries((prev) =>
          prev.map((e, idx) =>
            idx === i
              ? { ...e, status: 'rendering', percent: 4, label: 'Menyiapkan...' }
              : e
          )
        );

        const controller = new AbortController();
        abortRef.current = controller;

        try {
          const result = await renderReelVideo({
            ayahs: group.ayahs,
            config: itemConfig,
            signal: controller.signal,
            onProgress: (p) => {
              setEntries((prev) =>
                prev.map((e, idx) =>
                  idx === i
                    ? { ...e, status: 'rendering', percent: p.percent, label: p.label }
                    : e
                )
              );
            },
          });

          const surahMeta = getSurahMeta(group.surahNumber);
          const itemReciter = getReciterById(chosenReciter);
          const caption = buildAutoCaption({
            ayahs: group.ayahs,
            reciterName: itemReciter.name,
            accountHandle: itemConfig.accountHandle,
            platform: 'instagram',
            languageMode: itemConfig.languageMode,
            mood: group.mood,
          });
          const shortsTitle = buildYouTubeShortsTitle({
            ayahs: group.ayahs,
            reciterName: itemReciter.name,
            mood: group.mood,
          });
          const shortsCaption = buildAutoCaption({
            ayahs: group.ayahs,
            reciterName: itemReciter.name,
            accountHandle: itemConfig.accountHandle,
            platform: 'shorts',
            languageMode: itemConfig.languageMode,
            mood: group.mood,
          });

          const historyItem: RenderHistoryItem = {
            id: `rq-${Date.now()}-${i}`,
            createdAt: new Date().toISOString(),
            surahNumber: group.surahNumber,
            startAyah: group.startAyah,
            endAyah: group.endAyah,
            surahNameLatin: surahMeta.nameLatin,
            surahNameArabic: surahMeta.nameArabic,
            templateId: itemConfig.templateId,
            reciterId: itemConfig.reciterId,
            reciterName: itemReciter.name,
            accountHandle: itemConfig.accountHandle,
            caption,
            shortsTitle,
            shortsCaption,
            durationSec: result.durationSec,
            mimeType: result.mimeType,
            fileSizeBytes: result.blob.size,
            thumbnailDataUrl: result.thumbnailDataUrl,
            hasVideoBlob: true,
            configSnapshot: {
              ...itemConfig,
              background: {
                kind: 'preset',
                presetId: themeRec.backdropId,
                gradientId: themeRec.gradientId,
                customName: '',
                customVideoMuted: true,
              },
            },
          };

          await saveRenderHistoryItem(historyItem, result.blob);
          doneCount++;
          onItemCompletedRef.current(group, historyItem);

          setEntries((prev) =>
            prev.map((e, idx) =>
              idx === i
                ? {
                    ...e,
                    status: 'done',
                    percent: 100,
                    label: `Tersimpan (${result.durationSec.toFixed(1)} dtk)`,
                  }
                : e
            )
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal membuat video.';
          if (cancelledRef.current || msg.toLowerCase().includes('dibatalkan')) {
            setEntries((prev) =>
              prev.map((e, idx) =>
                idx >= i && (e.status === 'waiting' || e.status === 'rendering')
                  ? { ...e, status: 'cancelled', label: 'Dibatalkan' }
                  : e
              )
            );
            break;
          }
          setEntries((prev) =>
            prev.map((e, idx) =>
              idx === i
                ? { ...e, status: 'error', percent: 0, label: 'Gagal', error: msg }
                : e
            )
          );
        }
      }

      abortRef.current = null;
      setIsRunning(false);
      if (cancelledRef.current) {
        onNotifyRef.current(`Antrean dibatalkan (${doneCount} video sempat tersimpan)`);
      } else {
        onNotifyRef.current(`Stok konten selesai: ${doneCount}/${groups.length} video tersimpan di Riwayat`);
      }
    };

    void runQueue();

    return () => {
      cancelledRef.current = true;
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, groupIdsKey]);

  if (!open) return null;

  const doneCount = entries.filter((e) => e.status === 'done').length;
  const errorCount = entries.filter((e) => e.status === 'error').length;
  const overallPercent =
    entries.length === 0
      ? 0
      : Math.round(
          entries.reduce(
            (sum, e) => sum + (e.status === 'done' ? 100 : e.status === 'rendering' ? e.percent : 0),
            0
          ) / entries.length
        );

  const handleCancelQueue = () => {
    cancelledRef.current = true;
    setCancelled(true);
    abortRef.current?.abort();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-xs p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Antrean render otomatis stok konten"
      onClick={() => {
        if (!isRunning) onClose();
      }}
    >
      <div
        className="w-full md:max-w-xl max-h-[90%] flex flex-col rounded-t-3xl md:rounded-2xl bg-[#F6F4EF] dark:bg-[#0D1A18] border border-[#14201D]/10 dark:border-white/10 text-[#14201D] dark:text-[#F3EFE6] shadow-2xl overflow-hidden animate-subtle-fade"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#14201D]/10 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#E5C670]/20 text-[#9A7426] dark:text-[#E5C670] flex items-center justify-center shrink-0">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold truncate">
                {isRunning
                  ? 'Membuat Stok Konten'
                  : cancelled
                    ? 'Antrean Dihentikan'
                    : 'Stok Konten Selesai'}
              </h2>
              <p className="text-[11px] text-[#14201D]/60 dark:text-[#F3EFE6]/60 tabular-nums">
                {doneCount}/{entries.length} selesai
                {errorCount > 0 ? ` · ${errorCount} gagal` : ''} · {overallPercent}%
              </p>
            </div>
          </div>
          {!isRunning && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[#14201D]/6 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Overall Progress */}
        <div className="px-5 pt-4 pb-2 space-y-1.5">
          <div className="h-2 w-full rounded-full bg-[#14201D]/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E5C670] transition-[width] duration-200"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-[#14201D]/60 dark:text-[#F3EFE6]/60">
            Tiap kartu dirender berurutan memakai template, latar, efek &amp; suara otomatis sesuai temanya, lalu disimpan ke Riwayat.
          </p>
          {entries.reduce((s, e) => s + e.group.ayahs.length, 0) >= 12 && (
            <p className="text-[10px] text-amber-700 dark:text-amber-300">
              Antrean berisi {entries.reduce((s, e) => s + e.group.ayahs.length, 0)} ayat total — biarkan layar tetap menyala selama proses render ({baseConfig.quality}).
            </p>
          )}
        </div>

        {/* Queue List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5">
          {entries.map((entry) => {
            const { group } = entry;
            const rec = getAyahThemeRecommendation(
              group.surahNumber,
              group.startAyah,
              group.mood,
              group.ayahs.map((a) => a.translationId).join(' ')
            );
            const tpl = getTemplateById(rec.templateId);
            const rangeLabel =
              group.startAyah === group.endAyah
                ? `${group.surahNumber}:${group.startAyah}`
                : `${group.surahNumber}:${group.startAyah}–${group.endAyah}`;

            return (
              <div
                key={group.id}
                className={`rounded-xl border p-3.5 space-y-2 transition-colors ${
                  entry.status === 'rendering'
                    ? 'bg-white dark:bg-[#102623] border-[#E5C670]/60'
                    : entry.status === 'done'
                      ? 'bg-emerald-600/8 dark:bg-emerald-500/10 border-emerald-700/20 dark:border-emerald-400/25'
                      : entry.status === 'error'
                        ? 'bg-red-500/8 border-red-500/25'
                        : 'bg-white/70 dark:bg-[#0A1A18] border-[#14201D]/8 dark:border-white/8'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold truncate tabular-nums">
                      QS. {group.surahNameLatin} · {rangeLabel}
                      {group.ayahs.length > 1 ? ` (${group.ayahs.length} ayat)` : ''}
                    </p>
                    <p className="text-[11px] opacity-65 truncate">
                      {tpl.name} · {getAmbientSoundLabel(rec.ambientSound)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-semibold">
                    {entry.status === 'rendering' && (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5C670]" />
                        <span className="tabular-nums text-[#9A7426] dark:text-[#E5C670]">
                          {entry.percent}%
                        </span>
                      </>
                    )}
                    {entry.status === 'done' && (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-700 dark:text-emerald-300">Selesai</span>
                      </>
                    )}
                    {entry.status === 'error' && (
                      <>
                        <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                        <span className="text-red-600 dark:text-red-400">Gagal</span>
                      </>
                    )}
                    {entry.status === 'waiting' && (
                      <span className="opacity-55">Menunggu</span>
                    )}
                    {entry.status === 'cancelled' && (
                      <span className="opacity-55">Batal</span>
                    )}
                  </div>
                </div>

                {entry.status === 'rendering' && (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-[#14201D]/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#E5C670] transition-[width] duration-150"
                        style={{ width: `${entry.percent}%` }}
                      />
                    </div>
                    <p className="text-[10px] opacity-65 truncate">{entry.label}</p>
                  </div>
                )}

                {entry.status === 'done' && (
                  <p className="text-[10px] text-emerald-700/85 dark:text-emerald-300/85">
                    {entry.label} · otomatis ditandai Sudah Dibuat
                  </p>
                )}

                {entry.status === 'error' && entry.error && (
                  <p className="text-[10px] text-red-600 dark:text-red-300 leading-snug">
                    {entry.error}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-[#14201D]/10 dark:border-white/10 flex items-center justify-end gap-2.5">
          {isRunning ? (
            <button
              type="button"
              onClick={handleCancelQueue}
              className="w-full min-h-[44px] rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-semibold hover:bg-[#14201D]/5 dark:hover:bg-white/8 cursor-pointer"
            >
              Batalkan Antrean
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={onOpenHistory}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl btn-gold-primary text-xs font-semibold cursor-pointer"
              >
                <History className="h-4 w-4" />
                <span>Lihat di Riwayat ({doneCount})</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
