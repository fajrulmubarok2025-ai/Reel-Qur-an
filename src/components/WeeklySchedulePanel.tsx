import { useMemo } from 'react';
import { CalendarDays, CheckCircle2, Play, Sparkles, Trash2 } from 'lucide-react';
import {
  getCompletePassageForAyah,
  getCuratedMoodForAyah,
  getGroupedCuratedByMood,
} from '../data/curatedReels';
import { getSurahMeta } from '../data/surahs';
import { getAyahThemeRecommendation } from '../data/templates';
import { getAyahKey } from '../services/storage';
import type { AmbientSoundId, ScheduledContentItem, VideoTemplateId } from '../types/quran';

interface WeeklySchedulePanelProps {
  schedule: ScheduledContentItem[];
  usedAyahKeys: Set<string>;
  onSaveSchedule: (items: ScheduledContentItem[]) => void;
  onOpenInStudio: (
    surahNumber: number,
    startAyah: number,
    endAyah: number,
    presetId?: number,
    templateId?: VideoTemplateId,
    scrimOpacity?: number,
    ambientSound?: AmbientSoundId,
    gradientId?: string
  ) => void;
  onNotify: (msg: string) => void;
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function WeeklySchedulePanel({
  schedule,
  usedAyahKeys,
  onSaveSchedule,
  onOpenInStudio,
  onNotify,
}: WeeklySchedulePanelProps) {
  const days = useMemo(() => {
    const out: { dateKey: string; label: string; sub: string }[] = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const dateKey = toDateKey(d);
      const label =
        i === 0
          ? 'Hari ini'
          : i === 1
            ? 'Besok'
            : d.toLocaleDateString('id-ID', { weekday: 'long' });
      const sub = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      out.push({ dateKey, label, sub });
    }
    return out;
  }, []);

  const byDate = useMemo(() => {
    const map = new Map<string, ScheduledContentItem>();
    for (const item of schedule) {
      map.set(item.date, item);
    }
    return map;
  }, [schedule]);

  const handleAutoFillWeek = () => {
    const alreadyScheduledKeys = new Set<string>();
    for (const s of schedule) {
      for (let n = s.startAyah; n <= s.endAyah; n++) {
        alreadyScheduledKeys.add(getAyahKey(s.surahNumber, n));
      }
    }
    const pool = getGroupedCuratedByMood('pilihan').filter(
      (g) =>
        !g.ayahs.some((a) => {
          const key = getAyahKey(a.surahNumber, a.ayahNumber);
          return usedAyahKeys.has(key) || alreadyScheduledKeys.has(key);
        })
    );

    const nextMap = new Map(byDate);
    let added = 0;
    let poolIdx = 0;

    for (const day of days) {
      if (nextMap.has(day.dateKey)) continue;
      const pick = pool[poolIdx++];
      if (!pick) break;
      nextMap.set(day.dateKey, {
        id: `sch-${day.dateKey}-${Date.now()}-${added}`,
        date: day.dateKey,
        surahNumber: pick.surahNumber,
        startAyah: pick.startAyah,
        endAyah: pick.endAyah,
      });
      added += 1;
    }

    if (added === 0) {
      onNotify('Semua 7 hari sudah terisi atau semua paket ayat pilihan sudah dibuat.');
      return;
    }
    onSaveSchedule(Array.from(nextMap.values()).sort((a, b) => a.date.localeCompare(b.date)));
    onNotify(`${added} hari diisi otomatis dengan paket ayat satu makna yang belum dibuat`);
  };

  const handleRemoveDay = (dateKey: string) => {
    onSaveSchedule(schedule.filter((s) => s.date !== dateKey));
  };

  const handleClearWeek = () => {
    const visibleDates = new Set(days.map((d) => d.dateKey));
    onSaveSchedule(schedule.filter((s) => !visibleDates.has(s.date)));
    onNotify('Antrean 7 hari dikosongkan');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white dark:bg-[#0C201E] border border-[#14201D]/8 dark:border-white/8 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CalendarDays className="h-5 w-5 text-[#9A7426] dark:text-[#E5C670] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold">Kalender Antrean Konten 7 Hari</h2>
            <p className="text-xs opacity-65 mt-0.5">
              Susun rencana konten sepekan dari ayat yang belum dibuat agar tidak bingung saat waktu unggah tiba.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {schedule.length > 0 && (
            <button
              type="button"
              onClick={handleClearWeek}
              className="min-h-[38px] px-3 rounded-xl border border-[#14201D]/15 dark:border-white/15 text-xs font-medium cursor-pointer"
            >
              Kosongkan
            </button>
          )}
          <button
            type="button"
            onClick={handleAutoFillWeek}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl btn-gold-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Isi Otomatis 7 Hari</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {days.map((day) => {
          const item = byDate.get(day.dateKey);
          if (!item) {
            return (
              <div
                key={day.dateKey}
                className="rounded-2xl border border-dashed border-[#14201D]/15 dark:border-white/15 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold capitalize">{day.label}</p>
                  <p className="text-[11px] opacity-55">{day.sub}</p>
                </div>
                <p className="text-xs opacity-50">Belum ada rencana ayat.</p>
              </div>
            );
          }

          const meta = getSurahMeta(item.surahNumber);
          const passage = getCompletePassageForAyah(item.surahNumber, item.startAyah);
          const themeRec = getAyahThemeRecommendation(
            item.surahNumber,
            item.startAyah,
            passage?.mood ?? getCuratedMoodForAyah(item.surahNumber, item.startAyah),
            passage?.reflectionId
          );
          const isUsed = usedAyahKeys.has(getAyahKey(item.surahNumber, item.startAyah));
          const rangeText =
            item.startAyah === item.endAyah
              ? `${item.startAyah}`
              : `${item.startAyah}–${item.endAyah}`;
          const ayahCount = item.endAyah - item.startAyah + 1;

          return (
            <article
              key={day.dateKey}
              className={`surface-card rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                isUsed
                  ? 'bg-[#EAE7E0]/75 dark:bg-[#0A1816]/80 border-emerald-700/25 dark:border-emerald-500/25'
                  : 'bg-white dark:bg-[#0C201E] border-[#14201D]/8 dark:border-white/8'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold capitalize text-[#9A7426] dark:text-[#E5C670]">
                      {day.label} · {day.sub}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveDay(day.dateKey)}
                    aria-label="Hapus dari jadwal"
                    className="h-7 w-7 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-sm font-semibold tabular-nums">
                  QS. {meta.nameLatin} · {item.surahNumber}:{rangeText}
                  {ayahCount > 1 ? ` (${ayahCount} ayat)` : ''}
                </p>
                {passage?.title && (
                  <p className="text-xs font-medium opacity-85 line-clamp-1">{passage.title}</p>
                )}
                <p className="text-[11px] opacity-60">Tema {themeRec.themeLabel}</p>
              </div>

              {isUsed ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Sudah Dibuat Video</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenInStudio(
                      item.surahNumber,
                      item.startAyah,
                      item.endAyah,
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
                  <span>Buat Sekarang</span>
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
