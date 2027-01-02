import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { MOOD_OPTIONS } from '../data/backdrops';
import {
  CURATED_REELS,
  getCuratedMoodForAyah,
  getGroupedCuratedByMood,
  type CuratedReelGroup,
} from '../data/curatedReels';
import { JUZ_LIST, matchesSurahQuery, SURAHS } from '../data/surahs';
import {
  AMBIENT_EFFECT_OPTIONS,
  getAyahThemeRecommendation,
  getTemplateById,
} from '../data/templates';
import { getAmbientSoundLabel } from '../services/ambientAudio';
import { bookmarkToReelAyah, getAyahKey } from '../services/storage';
import type {
  AmbientSoundId,
  BookmarkedAyah,
  MoodId,
  ReelAyah,
  ScheduledContentItem,
  VideoTemplateId,
} from '../types/quran';
import { SurahSeriesPanel } from './SurahSeriesPanel';
import { WeeklySchedulePanel } from './WeeklySchedulePanel';

type TemaTab = 'tema' | 'favorit' | 'seri' | 'jadwal' | 'surah';
type UsedFilter = 'semua' | 'belum' | 'sudah';

interface TemaSuggestionsViewProps {
  bookmarks: BookmarkedAyah[];
  usedAyahKeys: Set<string>;
  weeklySchedule: ScheduledContentItem[];
  onSaveWeeklySchedule: (items: ScheduledContentItem[]) => void;
  onToggleBookmark: (ayah: ReelAyah) => void;
  onUnlockUsedAyah: (key: string) => void;
  onUseCustomAyahsInStudio: (ayahs: ReelAyah[]) => void;
  onUseRangeInStudio: (
    surahNumber: number,
    startAyah: number,
    endAyah: number,
    moodPresetId?: number,
    templateId?: VideoTemplateId,
    scrimOpacity?: number,
    ambientSound?: AmbientSoundId,
    gradientId?: string
  ) => void;
  onUseAyahInStudio: (
    surahNumber: number,
    ayahNumber: number,
    moodPresetId?: number,
    templateId?: VideoTemplateId,
    scrimOpacity?: number,
    ambientSound?: AmbientSoundId,
    gradientId?: string
  ) => void;
  onStartBatchRender: (groups: CuratedReelGroup[]) => void;
  onNotify: (msg: string) => void;
}

export function TemaSuggestionsView({
  bookmarks,
  usedAyahKeys,
  weeklySchedule,
  onSaveWeeklySchedule,
  onToggleBookmark,
  onUnlockUsedAyah,
  onUseCustomAyahsInStudio,
  onUseRangeInStudio,
  onUseAyahInStudio,
  onStartBatchRender,
  onNotify,
}: TemaSuggestionsViewProps) {
  const [mood, setMood] = useState<MoodId>('pilihan');
  const [subTab, setSubTab] = useState<TemaTab>('tema');
  const [usedFilter, setUsedFilter] = useState<UsedFilter>('semua');
  const [confirmUnlockKey, setConfirmUnlockKey] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchMode, setBatchMode] = useState(false);
  const [batchSelectedIds, setBatchSelectedIds] = useState<string[]>([]);
  const [expandedGroupKeys, setExpandedGroupKeys] = useState<Set<string>>(() => new Set());

  const toggleExpandGroup = (groupKey: string) => {
    setExpandedGroupKeys((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  };

  const allGroups: CuratedReelGroup[] = useMemo(() => getGroupedCuratedByMood('pilihan'), []);
  const moodGroups: CuratedReelGroup[] = useMemo(
    () => (mood === 'pilihan' ? allGroups : getGroupedCuratedByMood(mood)),
    [mood, allGroups]
  );

  const isGroupUsed = (group: CuratedReelGroup) =>
    group.ayahs.some((a) => usedAyahKeys.has(getAyahKey(a.surahNumber, a.ayahNumber)));

  const moodAyahCount = useMemo(
    () => moodGroups.reduce((sum, g) => sum + g.ayahs.length, 0),
    [moodGroups]
  );

  const usedInMoodCount = useMemo(
    () => moodGroups.filter((g) => isGroupUsed(g)).length,
    [moodGroups, usedAyahKeys]
  );
  const unusedInMoodCount = moodGroups.length - usedInMoodCount;

  const suggestions: CuratedReelGroup[] = useMemo(() => {
    if (usedFilter === 'belum') {
      return moodGroups.filter((g) => !isGroupUsed(g));
    }
    if (usedFilter === 'sudah') {
      return moodGroups.filter((g) => isGroupUsed(g));
    }
    return moodGroups;
  }, [moodGroups, usedFilter, usedAyahKeys]);

  const activeMoodMeta = useMemo(
    () => MOOD_OPTIONS.find((m) => m.id === mood) ?? MOOD_OPTIONS[0],
    [mood]
  );

  const bookmarkedIdSet = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const filteredSurahs = useMemo(() => {
    if (!query.trim()) return SURAHS;
    return SURAHS.filter((s) => matchesSurahQuery(s, query));
  }, [query]);

  const toggleSelectId = (id: string) => {
    if (usedAyahKeys.has(id)) return;
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 10
          ? prev
          : [...prev, id]
    );
  };

  const handleUseSelectedBookmarks = () => {
    const picked = selectedIds
      .filter((id) => !usedAyahKeys.has(id))
      .map((id) => bookmarks.find((b) => b.id === id))
      .filter((b): b is BookmarkedAyah => Boolean(b))
      .map(bookmarkToReelAyah);
    if (picked.length === 0) return;
    onUseCustomAyahsInStudio(picked);
  };

  const handlePickRandomUnused = () => {
    const moodUnused = moodGroups.filter((g) => !isGroupUsed(g));
    const pool = moodUnused.length > 0 ? moodUnused : allGroups.filter((g) => !isGroupUsed(g));
    if (pool.length === 0) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const combinedText = [
      ...chosen.ayahs.map((a) => a.translationId),
      chosen.reflectionId ?? '',
    ]
      .filter(Boolean)
      .join(' ');
    const themeRec = getAyahThemeRecommendation(
      chosen.surahNumber,
      chosen.startAyah,
      chosen.mood,
      combinedText
    );
    onUseRangeInStudio(
      chosen.surahNumber,
      chosen.startAyah,
      chosen.endAyah,
      themeRec.backdropId,
      themeRec.templateId,
      themeRec.scrimOpacity,
      themeRec.ambientSound,
      themeRec.gradientId
    );
  };

  const handleUnlockClick = (key: string) => {
    if (confirmUnlockKey === key) {
      onUnlockUsedAyah(key);
      setConfirmUnlockKey(null);
    } else {
      setConfirmUnlockKey(key);
    }
  };

  const handleUnlockGroupClick = (groupKey: string, keysToUnlock: string[]) => {
    if (confirmUnlockKey === groupKey) {
      keysToUnlock.forEach((k) => onUnlockUsedAyah(k));
      setConfirmUnlockKey(null);
    } else {
      setConfirmUnlockKey(groupKey);
    }
  };

  const handleToggleGroupBookmark = (group: CuratedReelGroup, allSaved: boolean) => {
    if (allSaved) {
      group.ayahs.forEach((a) => onToggleBookmark(a));
    } else {
      group.ayahs.forEach((a) => {
        if (!bookmarkedIdSet.has(getAyahKey(a.surahNumber, a.ayahNumber))) {
          onToggleBookmark(a);
        }
      });
    }
  };

  const totalUnusedAll = useMemo(
    () => allGroups.filter((g) => !isGroupUsed(g)).length,
    [allGroups, usedAyahKeys]
  );

  const toggleBatchGroup = (group: CuratedReelGroup) => {
    if (isGroupUsed(group)) return;
    setBatchSelectedIds((prev) => {
      if (prev.includes(group.id)) {
        return prev.filter((id) => id !== group.id);
      }
      if (prev.length >= 5) {
        onNotify('Maksimal 5 kartu sekaligus dalam satu antrean stok');
        return prev;
      }
      return [...prev, group.id];
    });
  };

  const handleLaunchBatchRender = () => {
    const picked = batchSelectedIds
      .map((id) => allGroups.find((g) => g.id === id))
      .filter((g): g is CuratedReelGroup => Boolean(g) && !isGroupUsed(g!));
    if (picked.length === 0) return;
    setBatchMode(false);
    setBatchSelectedIds([]);
    onStartBatchRender(picked);
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6] animate-view-enter">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Saran Ayat &amp; Favorit
            </h1>
            <p className="mt-1 text-sm text-[#14201D]/65 dark:text-[#F3EFE6]/65 tabular-nums">
              {allGroups.length} paket satu makna utuh ({CURATED_REELS.length} ayat · {totalUnusedAll} belum dibuat)
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8 self-start overflow-x-auto max-w-full">
            {(
              [
                { id: 'tema', label: 'Tema' },
                { id: 'favorit', label: `Favorit (${bookmarks.length})` },
                { id: 'seri', label: 'Seri' },
                { id: 'jadwal', label: 'Jadwal 7H' },
                { id: 'surah', label: '114 Surah' },
              ] as { id: TemaTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                  subTab === t.id
                    ? 'bg-white dark:bg-[#0E2A27] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                    : 'text-[#14201D]/65 dark:text-[#F3EFE6]/65'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {subTab === 'tema' && (
          <>
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMood(m.id);
                      setConfirmUnlockKey(null);
                    }}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      mood === m.id
                        ? 'bg-[#E5C670] text-[#051B19] font-semibold'
                        : 'bg-[#14201D]/6 dark:bg-white/6 text-[#14201D]/72 dark:text-[#F3EFE6]/72 hover:text-[#14201D] dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  {(
                    [
                      { id: 'semua', label: `Semua (${moodGroups.length})` },
                      { id: 'belum', label: `Belum Dibuat (${unusedInMoodCount})` },
                      { id: 'sudah', label: `Sudah Dibuat (${usedInMoodCount})` },
                    ] as { id: UsedFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setUsedFilter(f.id)}
                      className={`min-h-[32px] px-3 rounded-lg text-[11px] font-medium tabular-nums cursor-pointer border transition-colors whitespace-nowrap ${
                        usedFilter === f.id
                          ? 'border-[#E5C670] bg-[#E5C670]/16 text-[#8A6623] dark:text-[#E5C670]'
                          : 'border-[#14201D]/12 dark:border-white/12 text-[#14201D]/65 dark:text-[#F3EFE6]/65 hover:text-[#14201D] dark:hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                  <button
                    type="button"
                    disabled={totalUnusedAll === 0}
                    onClick={() => {
                      setBatchMode((prev) => {
                        if (prev) setBatchSelectedIds([]);
                        return !prev;
                      });
                    }}
                    aria-pressed={batchMode}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap ${
                      batchMode
                        ? 'bg-[#E5C670] text-[#051B19] border-[#E5C670]'
                        : 'bg-white dark:bg-[#0C201E] text-[#14201D] dark:text-[#F3EFE6] border-[#14201D]/15 dark:border-white/15 hover:border-[#E5C670]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{batchMode ? 'Tutup Mode Stok' : 'Mode Stok'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={totalUnusedAll === 0}
                    onClick={handlePickRandomUnused}
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-lg bg-[#042A27] text-[#F4F1E8] dark:bg-[#E5C670]/18 dark:text-[#E5C670] border border-transparent dark:border-[#E5C670]/40 text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Acak Belum Dibuat</span>
                  </button>
                </div>
              </div>

              {batchMode && (
                <div className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#E5C670]/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold tabular-nums">
                      Antrean Stok Konten ({batchSelectedIds.length}/5 kartu dipilih)
                    </p>
                    <p className="text-[11px] opacity-65">
                      Pilih hingga 5 kartu belum dibuat untuk dirender otomatis sekaligus ke Riwayat.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {batchSelectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setBatchSelectedIds([])}
                        className="min-h-[36px] px-3 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={batchSelectedIds.length === 0}
                      onClick={handleLaunchBatchRender}
                      className="min-h-[36px] px-4 rounded-xl btn-gold-primary text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      Render Stok ({batchSelectedIds.length})
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 px-0.5">
                <span>{activeMoodMeta.description}</span>
                <span className="tabular-nums shrink-0">
                  {suggestions.length} kartu · {moodAyahCount} ayat
                </span>
              </div>
            </div>

            {suggestions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#14201D]/15 dark:border-white/15 py-14 px-6 text-center space-y-2.5">
                <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500/70" />
                <p className="text-sm font-medium">
                  {usedFilter === 'belum'
                    ? 'Semua ayat di tema ini sudah pernah dibuat video.'
                    : 'Belum ada ayat yang dibuat video di tema ini.'}
                </p>
                <button
                  type="button"
                  onClick={() => setUsedFilter('semua')}
                  className="min-h-[36px] px-4 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
                >
                  Tampilkan Semua
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {suggestions.map((group) => {
                  const usedKeysInGroup = group.ayahs
                    .map((a) => getAyahKey(a.surahNumber, a.ayahNumber))
                    .filter((k) => usedAyahKeys.has(k));
                  const isUsed = usedKeysInGroup.length > 0;
                  const allUsed = usedKeysInGroup.length === group.ayahs.length;
                  const isMulti = group.ayahs.length > 1;
                  const combinedText = [
                    ...group.ayahs.map((a) => a.translationId),
                    group.reflectionId ?? '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  const themeRec = getAyahThemeRecommendation(
                    group.surahNumber,
                    group.startAyah,
                    group.mood,
                    combinedText
                  );
                  const tpl = getTemplateById(themeRec.templateId);
                  const allSaved = group.ayahs.every((a) =>
                    bookmarkedIdSet.has(getAyahKey(a.surahNumber, a.ayahNumber))
                  );
                  const groupKey = `${mood}-${group.id}`;
                  const confirmingUnlock = confirmUnlockKey === groupKey;
                  const isExpanded = expandedGroupKeys.has(groupKey);
                  const maxPreview = isExpanded
                    ? group.ayahs.length
                    : Math.min(3, group.ayahs.length);
                  const previewAyahs = group.ayahs.slice(0, maxPreview);
                  const hiddenCount = group.ayahs.length - previewAyahs.length;
                  const rangeLabel = isMulti
                    ? `${group.surahNumber}:${group.startAyah}–${group.endAyah}`
                    : `${group.surahNumber}:${group.startAyah}`;

                  const isBatchPicked = !isUsed && batchSelectedIds.includes(group.id);
                  return (
                    <article
                      key={groupKey}
                      onClick={() => {
                        if (batchMode && !isUsed) toggleBatchGroup(group);
                      }}
                      className={`surface-card rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                        isUsed
                          ? 'bg-[#EAE7E0]/75 dark:bg-[#0A1816]/80 border-emerald-700/25 dark:border-emerald-500/25'
                          : isBatchPicked
                            ? 'bg-white dark:bg-[#0C201E] border-[#E5C670] ring-2 ring-[#E5C670]/35 cursor-pointer'
                            : batchMode
                              ? 'bg-white dark:bg-[#0C201E] border-[#14201D]/12 dark:border-white/12 hover:border-[#E5C670]/60 cursor-pointer'
                              : 'bg-white dark:bg-[#0C201E] border-[#14201D]/8 dark:border-white/8 hover:border-[#E5C670]/45'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#9A7426] dark:text-[#E5C670]">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            {batchMode && !isUsed && (
                              <span
                                className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isBatchPicked
                                    ? 'bg-[#E5C670] border-[#E5C670] text-[#041C1A]'
                                    : 'border-[#14201D]/30 dark:border-white/30'
                                }`}
                              >
                                {isBatchPicked && <Check className="h-3.5 w-3.5" />}
                              </span>
                            )}
                            <span className="font-semibold truncate tabular-nums">
                              {group.surahNameLatin} · {rangeLabel}
                            </span>
                            {isMulti && (
                              <span className="px-1.5 py-0.5 rounded-md bg-[#E5C670]/16 text-[#8A6623] dark:text-[#E5C670] text-[10px] font-semibold shrink-0 tabular-nums">
                                {group.ayahs.length} ayat utuh
                              </span>
                            )}
                            {isUsed && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold shrink-0 tabular-nums">
                                <CheckCircle2 className="h-3 w-3" />
                                {allUsed
                                  ? 'Sudah Dibuat'
                                  : `${usedKeysInGroup.length}/${group.ayahs.length} Dibuat`}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[#14201D]/55 dark:text-[#F3EFE6]/55">
                              Juz {group.juz}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleGroupBookmark(group, allSaved)}
                              aria-label={
                                allSaved ? 'Hapus dari favorit' : 'Simpan ke favorit'
                              }
                              className={`h-8 w-8 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                allSaved
                                  ? 'bg-[#E5C670]/22 text-[#9A7426] dark:text-[#E5C670]'
                                  : 'hover:bg-[#14201D]/6 dark:hover:bg-white/8 text-[#14201D]/45 dark:text-[#F3EFE6]/45'
                              }`}
                            >
                              <Bookmark
                                className={`h-4 w-4 ${allSaved ? 'fill-current' : ''}`}
                              />
                            </button>
                          </div>
                        </div>

                        {group.title && (
                          <p
                            className={`text-sm font-semibold leading-snug text-[#14201D] dark:text-[#FCF9F2] ${
                              isUsed ? 'opacity-65' : ''
                            }`}
                          >
                            {group.title}
                          </p>
                        )}

                        {isMulti ? (
                          <div className={`space-y-2.5 ${isUsed ? 'opacity-65' : ''}`}>
                            <p
                              dir="rtl"
                              className="font-arabic text-right text-[19px] leading-[2.05] text-[#14201D] dark:text-[#FCF9F2]"
                            >
                              {previewAyahs.map((a, idx) => (
                                <span key={a.id}>
                                  {a.arabic}
                                  <span className="text-[12px] font-sans font-semibold text-[#9A7426] dark:text-[#E5C670] mx-1.5 tabular-nums">
                                    ({a.ayahNumber})
                                  </span>
                                  {idx < previewAyahs.length - 1 ? ' ' : ''}
                                </span>
                              ))}
                            </p>
                            <div className="space-y-1 text-[13px] leading-relaxed text-[#14201D]/78 dark:text-[#F3EFE6]/78">
                              {previewAyahs.map((a) => (
                                <p key={a.id} className={isExpanded ? '' : 'line-clamp-2'}>
                                  <span className="font-semibold text-[#9A7426] dark:text-[#E5C670] mr-1 tabular-nums">
                                    {a.ayahNumber}.
                                  </span>
                                  {a.translationId}
                                </p>
                              ))}
                              {(hiddenCount > 0 || (isExpanded && group.ayahs.length > 3)) && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpandGroup(groupKey);
                                  }}
                                  className="text-[11px] font-semibold text-[#9A7426] dark:text-[#E5C670] hover:underline pt-0.5 tabular-nums cursor-pointer"
                                >
                                  {isExpanded
                                    ? 'Ringkas'
                                    : `Lihat semua ${group.ayahs.length} ayat`}
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <>
                            <p
                              dir="rtl"
                              className={`font-arabic text-right text-xl leading-[2.05] text-[#14201D] dark:text-[#FCF9F2] ${
                                isUsed ? 'opacity-65' : ''
                              }`}
                            >
                              {group.ayahs[0].arabic}
                            </p>
                            <p
                              className={`text-sm leading-relaxed text-[#14201D]/78 dark:text-[#F3EFE6]/78 ${
                                isExpanded ? '' : 'line-clamp-3'
                              } ${isUsed ? 'opacity-65' : ''}`}
                            >
                              {group.ayahs[0].translationId}
                            </p>
                          </>
                        )}

                        {group.reflectionId && (
                          <div
                            className={`rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/8 dark:border-white/8 px-3 py-2 text-[11.5px] leading-relaxed text-[#14201D]/78 dark:text-[#F3EFE6]/78 ${
                              isUsed ? 'opacity-65' : ''
                            }`}
                          >
                            <span className="font-semibold text-[#9A7426] dark:text-[#E5C670]">
                              Makna:{' '}
                            </span>
                            <span className={isExpanded ? '' : 'line-clamp-3'}>
                              {group.reflectionId}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#14201D]/58 dark:text-[#F3EFE6]/58">
                          <span className="truncate">Tema: {themeRec.themeLabel}</span>
                          <span className="inline-flex items-center gap-1.5 shrink-0 font-medium text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-white/25 shrink-0"
                              style={{ background: tpl.previewBg }}
                            />
                            {tpl.name}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#14201D]/50 dark:text-[#F3EFE6]/50 truncate">
                          Otomatis: suara {getAmbientSoundLabel(themeRec.ambientSound)} · efek{' '}
                          {AMBIENT_EFFECT_OPTIONS.find((e) => e.id === themeRec.ambientEffect)?.label ??
                            'Cahaya'}
                        </p>

                        {isUsed ? (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              disabled
                              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#14201D]/10 dark:bg-white/8 text-[#14201D]/55 dark:text-[#F3EFE6]/55 text-xs font-semibold cursor-not-allowed"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              <span>
                                {allUsed
                                  ? 'Sudah Dibuat (Terkunci)'
                                  : 'Sebagian Sudah Dibuat (Terkunci)'}
                              </span>
                            </button>
                            <div className="flex items-center justify-end gap-2">
                              {confirmingUnlock && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmUnlockKey(null)}
                                  className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55 hover:underline cursor-pointer"
                                >
                                  Batal
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleUnlockGroupClick(groupKey, usedKeysInGroup)
                                }
                                className={`inline-flex items-center gap-1 text-[11px] cursor-pointer hover:underline ${
                                  confirmingUnlock
                                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                    : 'text-[#14201D]/50 dark:text-[#F3EFE6]/45'
                                }`}
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>
                                  {confirmingUnlock ? 'Ya, buka kunci' : 'Buka kunci'}
                                </span>
                              </button>
                            </div>
                          </div>
                        ) : batchMode ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBatchGroup(group);
                            }}
                            className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                              isBatchPicked
                                ? 'bg-[#E5C670] text-[#041C1A]'
                                : 'bg-[#14201D]/8 dark:bg-white/10 text-[#14201D] dark:text-[#F3EFE6] hover:bg-[#E5C670]/25'
                            }`}
                          >
                            {isBatchPicked && <Check className="h-3.5 w-3.5" />}
                            <span>{isBatchPicked ? 'Masuk Antrean Stok' : 'Pilih untuk Stok'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onUseRangeInStudio(
                                group.surahNumber,
                                group.startAyah,
                                group.endAyah,
                                themeRec.backdropId,
                                themeRec.templateId,
                                themeRec.scrimOpacity,
                                themeRec.ambientSound,
                                themeRec.gradientId
                              )
                            }
                            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#042A27] text-[#F4F1E8] dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>
                              {isMulti
                                ? `Pakai ${group.ayahs.length} Ayat + Paket Tema`
                                : 'Pakai di Studio + Paket Tema'}
                            </span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {subTab === 'favorit' && (
          <div className="space-y-4">
            {bookmarks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#14201D]/15 dark:border-white/15 py-16 px-6 text-center space-y-2.5">
                <Bookmark className="h-8 w-8 mx-auto opacity-30" />
                <p className="text-sm font-medium">Belum ada ayat favorit</p>
                <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 max-w-sm mx-auto">
                  Ketuk ikon pita simpan pada ayat di tab <strong>Menurut Tema</strong> atau di dalam daftar ayat <strong>Studio</strong> untuk menyimpannya di sini.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#0C201E] border border-[#E5C670]/35 p-4">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold">
                      Gabungkan Ayat Favorit (maks. 10 ayat, boleh beda surah)
                    </p>
                    <p className="text-[11px] opacity-65 tabular-nums">
                      {selectedIds.length > 0
                        ? `${selectedIds.length} ayat dipilih untuk dibuat satu video/carousel.`
                        : 'Centang beberapa ayat yang belum dibuat video lalu ketuk Gabungkan.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="min-h-[38px] px-3 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={handleUseSelectedBookmarks}
                      className="min-h-[38px] px-4 rounded-xl btn-gold-primary text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      Pakai Gabungan ({selectedIds.length})
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {bookmarks.map((bm) => {
                    const isUsed = usedAyahKeys.has(bm.id);
                    const checked = !isUsed && selectedIds.includes(bm.id);
                    const themeRec = getAyahThemeRecommendation(
                      bm.surahNumber,
                      bm.ayahNumber,
                      getCuratedMoodForAyah(bm.surahNumber, bm.ayahNumber)
                    );
                    const confirmingUnlock = confirmUnlockKey === bm.id;

                    return (
                      <article
                        key={bm.id}
                        className={`surface-card rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                          isUsed
                            ? 'bg-[#EAE7E0]/75 dark:bg-[#0A1816]/80 border-emerald-700/25 dark:border-emerald-500/25'
                            : checked
                              ? 'bg-white dark:bg-[#0C201E] border-[#E5C670] ring-2 ring-[#E5C670]/25'
                              : 'bg-white dark:bg-[#0C201E] border-[#14201D]/8 dark:border-white/8'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={isUsed}
                              onClick={() => toggleSelectId(bm.id)}
                              className={`inline-flex items-center gap-2 text-xs font-semibold ${
                                isUsed
                                  ? 'text-emerald-700 dark:text-emerald-300 cursor-not-allowed'
                                  : 'text-[#9A7426] dark:text-[#E5C670] cursor-pointer'
                              }`}
                            >
                              <span
                                className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                                  isUsed
                                    ? 'bg-emerald-600/15 border-emerald-600/35 text-emerald-700 dark:text-emerald-300'
                                    : checked
                                      ? 'bg-[#E5C670] border-[#E5C670] text-[#041C1A]'
                                      : 'border-[#14201D]/25 dark:border-white/25'
                                }`}
                              >
                                {isUsed ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                ) : (
                                  checked && <Check className="h-3.5 w-3.5" />
                                )}
                              </span>
                              <span>
                                {bm.surahNameLatin} · {bm.surahNumber}:{bm.ayahNumber}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedIds((prev) => prev.filter((id) => id !== bm.id));
                                onToggleBookmark(bookmarkToReelAyah(bm));
                              }}
                              aria-label="Hapus bookmark"
                              className="h-8 w-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p
                            dir="rtl"
                            className={`font-arabic text-right text-xl leading-[2.05] text-[#14201D] dark:text-[#FCF9F2] ${
                              isUsed ? 'opacity-65' : ''
                            }`}
                          >
                            {bm.arabic}
                          </p>
                          <p
                            className={`text-sm leading-relaxed text-[#14201D]/78 dark:text-[#F3EFE6]/78 line-clamp-3 ${
                              isUsed ? 'opacity-65' : ''
                            }`}
                          >
                            {bm.translationId}
                          </p>
                        </div>

                        {isUsed ? (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              disabled
                              className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#14201D]/10 dark:bg-white/8 text-[#14201D]/55 dark:text-[#F3EFE6]/55 text-xs font-semibold cursor-not-allowed"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              <span>Sudah Dibuat (Terkunci)</span>
                            </button>
                            <div className="flex items-center justify-end gap-2">
                              {confirmingUnlock && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmUnlockKey(null)}
                                  className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55 hover:underline cursor-pointer"
                                >
                                  Batal
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleUnlockClick(bm.id)}
                                className={`inline-flex items-center gap-1 text-[11px] cursor-pointer hover:underline ${
                                  confirmingUnlock
                                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                    : 'text-[#14201D]/50 dark:text-[#F3EFE6]/45'
                                }`}
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>{confirmingUnlock ? 'Ya, buka kunci' : 'Buka kunci'}</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onUseAyahInStudio(
                                bm.surahNumber,
                                bm.ayahNumber,
                                themeRec.backdropId,
                                themeRec.templateId,
                                themeRec.scrimOpacity,
                                themeRec.ambientSound,
                                themeRec.gradientId
                              )
                            }
                            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#042A27] text-[#F4F1E8] dark:bg-[#E5C670] dark:text-[#041C1A] text-xs font-semibold hover:opacity-90 cursor-pointer"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>Pakai Ayat Ini</span>
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {subTab === 'seri' && (
          <SurahSeriesPanel
            usedAyahKeys={usedAyahKeys}
            onOpenEpisodeInStudio={onUseRangeInStudio}
          />
        )}

        {subTab === 'jadwal' && (
          <WeeklySchedulePanel
            schedule={weeklySchedule}
            usedAyahKeys={usedAyahKeys}
            onSaveSchedule={onSaveWeeklySchedule}
            onOpenInStudio={onUseRangeInStudio}
            onNotify={onNotify}
          />
        )}

        {subTab === 'surah' && (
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
                  className="surface-card flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 hover:border-[#E5C670]/60 cursor-pointer text-left min-h-[66px]"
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
                  <span dir="rtl" className="font-arabic text-xl opacity-85 shrink-0">{s.nameArabic}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
