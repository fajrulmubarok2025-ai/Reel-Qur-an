import { useMemo, useState } from 'react';
import { Play, Search } from 'lucide-react';
import { MOOD_OPTIONS } from '../data/backdrops';
import { getCuratedByMood } from '../data/curatedReels';
import { JUZ_LIST, SURAHS } from '../data/surahs';
import type { MoodId, ReelAyah } from '../types/quran';

interface TemaSuggestionsViewProps {
  onUseAyahInStudio: (surahNumber: number, ayahNumber: number, moodPresetId?: number) => void;
}

export function TemaSuggestionsView({ onUseAyahInStudio }: TemaSuggestionsViewProps) {
  const [mood, setMood] = useState<MoodId>('pilihan');
  const [showSurahDirectory, setShowSurahDirectory] = useState(false);
  const [query, setQuery] = useState('');

  const suggestions: ReelAyah[] = useMemo(() => getCuratedByMood(mood), [mood]);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.nameLatin.toLowerCase().includes(q) ||
        s.meaningId.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [query]);

  return (
    <div className="h-full overflow-y-auto bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Saran Ayat Menurut Tema
            </h1>
            <p className="mt-1 text-sm text-[#14201D]/65 dark:text-[#F3EFE6]/65">
              Pilih ayat inspiratif untuk langsung diubah menjadi video 9:16 di Studio
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8 self-start">
            <button
              type="button"
              onClick={() => setShowSurahDirectory(false)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                !showSurahDirectory
                  ? 'bg-white dark:bg-[#0E2A27] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                  : 'text-[#14201D]/65 dark:text-[#F3EFE6]/65'
              }`}
            >
              Menurut Tema
            </button>
            <button
              type="button"
              onClick={() => setShowSurahDirectory(true)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                showSurahDirectory
                  ? 'bg-white dark:bg-[#0E2A27] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                  : 'text-[#14201D]/65 dark:text-[#F3EFE6]/65'
              }`}
            >
              114 Surah &amp; Juz
            </button>
          </div>
        </div>

        {!showSurahDirectory ? (
          <>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    mood === m.id
                      ? 'bg-[#E5C670] text-[#051B19] font-semibold'
                      : 'bg-[#14201D]/6 dark:bg-white/6 text-[#14201D]/72 dark:text-[#F3EFE6]/72 hover:text-[#14201D] dark:hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suggestions.map((ayah) => (
                <article
                  key={ayah.id}
                  className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#9A7426] dark:text-[#E5C670]">
                      <span className="font-semibold">
                        {ayah.surahNameLatin} · {ayah.surahNumber}:{ayah.ayahNumber}
                      </span>
                      <span className="text-[#14201D]/55 dark:text-[#F3EFE6]/55">
                        Juz {ayah.juz}
                      </span>
                    </div>
                    <p
                      dir="rtl"
                      className="font-arabic text-right text-xl leading-[2.05] text-[#14201D] dark:text-[#FCF9F2]"
                    >
                      {ayah.arabic}
                    </p>
                    <p className="text-sm leading-relaxed text-[#14201D]/78 dark:text-[#F3EFE6]/78 line-clamp-3">
                      {ayah.translationId}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUseAyahInStudio(ayah.surahNumber, ayah.ayahNumber, ayah.backdropIndex)
                    }
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#042A27] text-[#F4F1E8] dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Pakai di Studio</span>
                  </button>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-45" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama surah, arti, atau nomor (1–114)..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#0C201E] border border-[#14201D]/12 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
              />
            </div>

            {!query && (
              <div className="space-y-2">
                <h2 className="text-xs font-semibold text-[#14201D]/65 dark:text-[#F3EFE6]/65">
                  Lompat Cepat Juz (1–30)
                </h2>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {JUZ_LIST.map((j) => (
                    <button
                      key={j.juz}
                      type="button"
                      onClick={() => onUseAyahInStudio(j.surahNumber, j.ayahNumber)}
                      className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#0C201E] border border-[#14201D]/10 dark:border-white/10 text-xs font-medium tabular-nums whitespace-nowrap shrink-0 hover:border-[#E5C670] cursor-pointer"
                    >
                      Juz {j.juz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredSurahs.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => onUseAyahInStudio(s.number, 1)}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 hover:border-[#E5C670]/60 transition-colors cursor-pointer text-left min-h-[66px]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-9 w-9 shrink-0 rounded-xl bg-[#14201D]/5 dark:bg-white/6 flex items-center justify-center text-xs font-semibold tabular-nums text-[#9A7426] dark:text-[#E5C670]">
                      {s.number}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{s.nameLatin}</p>
                      <p className="text-xs opacity-60 truncate tabular-nums">
                        {s.meaningId} · {s.ayahCount} ayat
                      </p>
                    </div>
                  </div>
                  <span className="font-arabic text-xl opacity-85 shrink-0">{s.nameArabic}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
