import { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Lock, Play } from 'lucide-react';
import { getSurahMeta, SURAHS } from '../data/surahs';
import { getSurahThemeRecommendation } from '../data/templates';
import { getAyahKey } from '../services/storage';
import type { AmbientSoundId, VideoTemplateId } from '../types/quran';

interface SurahSeriesPanelProps {
  usedAyahKeys: Set<string>;
  onOpenEpisodeInStudio: (
    surahNumber: number,
    startAyah: number,
    endAyah: number,
    presetId?: number,
    templateId?: VideoTemplateId,
    scrimOpacity?: number,
    ambientSound?: AmbientSoundId,
    gradientId?: string
  ) => void;
}

const FEATURED_SERIES_SURAHS = [67, 36, 55, 56, 18, 32, 78, 93, 94];

export function SurahSeriesPanel({
  usedAyahKeys,
  onOpenEpisodeInStudio,
}: SurahSeriesPanelProps) {
  const [surahNumber, setSurahNumber] = useState(67); // Al-Mulk default
  const [chunkSize, setChunkSize] = useState<3 | 5 | 7 | 10>(3);

  const surahMeta = useMemo(() => getSurahMeta(surahNumber), [surahNumber]);
  const themeRec = useMemo(() => getSurahThemeRecommendation(surahNumber), [surahNumber]);

  const episodes = useMemo(() => {
    const list: {
      episode: number;
      startAyah: number;
      endAyah: number;
      usedCount: number;
      total: number;
      allUsed: boolean;
    }[] = [];
    let ep = 1;
    for (let start = 1; start <= surahMeta.ayahCount; start += chunkSize) {
      const end = Math.min(surahMeta.ayahCount, start + chunkSize - 1);
      let usedCount = 0;
      for (let n = start; n <= end; n++) {
        if (usedAyahKeys.has(getAyahKey(surahNumber, n))) usedCount += 1;
      }
      const total = end - start + 1;
      list.push({
        episode: ep++,
        startAyah: start,
        endAyah: end,
        usedCount,
        total,
        allUsed: usedCount === total,
      });
    }
    return list;
  }, [surahMeta.ayahCount, chunkSize, surahNumber, usedAyahKeys]);

  const completedEpisodes = episodes.filter((e) => e.allUsed).length;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Layers className="h-5 w-5 text-[#9A7426] dark:text-[#E5C670] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold">Mode Seri Surah Bersambung</h2>
              <p className="text-xs opacity-65 mt-0.5">
                Bagi satu surah panjang menjadi beberapa episode otomatis &amp; lacak bagian yang sudah selesai.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold tabular-nums px-3 py-1 rounded-full bg-[#E5C670]/16 text-[#8A6623] dark:text-[#E5C670] self-start">
            {completedEpisodes}/{episodes.length} episode selesai
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {FEATURED_SERIES_SURAHS.map((num) => {
            const meta = getSurahMeta(num);
            return (
              <button
                key={num}
                type="button"
                onClick={() => setSurahNumber(num)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  surahNumber === num
                    ? 'bg-[#E5C670] text-[#051B19] border-[#E5C670] font-semibold'
                    : 'border-[#14201D]/12 dark:border-white/12 opacity-80 hover:opacity-100'
                }`}
              >
                {meta.nameLatin}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="block text-[11px] font-medium opacity-70">Pilih Surah (1–114)</span>
            <select
              value={surahNumber}
              onChange={(e) => setSurahNumber(Number(e.target.value))}
              className="w-full min-h-[42px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
            >
              {SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.nameLatin} ({s.ayahCount} ayat)
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1">
            <span className="block text-[11px] font-medium opacity-70">Jumlah Ayat per Episode</span>
            <div className="grid grid-cols-4 gap-1.5">
              {([3, 5, 7, 10] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setChunkSize(n)}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer tabular-nums transition-colors ${
                    chunkSize === n
                      ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                      : 'bg-[#F6F4EF] dark:bg-[#061312] border-[#14201D]/12 dark:border-white/12'
                  }`}
                >
                  {n} ayat
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {episodes.map((ep) => {
          const isLocked = ep.usedCount > 0;
          return (
            <article
              key={`${surahNumber}-${ep.episode}`}
              className={`surface-card rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                ep.allUsed
                  ? 'bg-[#EAE7E0]/75 dark:bg-[#0A1816]/80 border-emerald-700/25 dark:border-emerald-500/25'
                  : 'bg-white dark:bg-[#0C201E] border-[#14201D]/8 dark:border-white/8'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C670] tabular-nums">
                    Bagian {ep.episode} / {episodes.length}
                  </p>
                  <p className="text-sm font-semibold mt-0.5 tabular-nums">
                    {surahMeta.nameLatin} · {ep.startAyah}–{ep.endAyah}
                  </p>
                  <p className="text-[11px] opacity-60 mt-0.5 tabular-nums">
                    {ep.total} ayat · Tema {themeRec.themeLabel}
                  </p>
                </div>
                {ep.allUsed && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold shrink-0">
                    <CheckCircle2 className="h-3 w-3" />
                    Selesai
                  </span>
                )}
              </div>

              {isLocked ? (
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14201D]/10 dark:bg-white/8 text-[#14201D]/55 dark:text-[#F3EFE6]/55 text-xs font-semibold cursor-not-allowed"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>
                    {ep.allUsed ? 'Sudah Dibuat (Terkunci)' : `${ep.usedCount}/${ep.total} sudah dibuat`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenEpisodeInStudio(
                      surahNumber,
                      ep.startAyah,
                      ep.endAyah,
                      themeRec.backdropId,
                      themeRec.templateId,
                      themeRec.scrimOpacity,
                      themeRec.ambientSound,
                      themeRec.gradientId
                    )
                  }
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#042A27] text-[#F4F1E8] dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Buat Bagian {ep.episode}</span>
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
