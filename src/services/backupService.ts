import type {
  AppSettings,
  BookmarkedAyah,
  ScheduledContentItem,
  StylePreset,
} from '../types/quran';
import {
  loadBookmarks,
  loadSettings,
  loadStylePresets,
  loadUsedAyahKeys,
  loadWeeklySchedule,
  saveBookmarks,
  saveSettings,
  saveStylePresets,
  saveUsedAyahKeys,
  saveWeeklySchedule,
} from './storage';
import { APP_VERSION } from './updateService';

export interface ReelQuranBackupPayload {
  app: 'reel-quran';
  schemaVersion: 1;
  appVersion: string;
  exportedAt: string;
  settings: AppSettings;
  bookmarks: BookmarkedAyah[];
  usedAyahKeys: string[];
  stylePresets: StylePreset[];
  weeklySchedule: ScheduledContentItem[];
}

export function buildBackupPayload(): ReelQuranBackupPayload {
  return {
    app: 'reel-quran',
    schemaVersion: 1,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    bookmarks: loadBookmarks(),
    usedAyahKeys: loadUsedAyahKeys(),
    stylePresets: loadStylePresets(),
    weeklySchedule: loadWeeklySchedule(),
  };
}

export function downloadBackupJson(): { fileName: string; summary: string } {
  const payload = buildBackupPayload();
  const datePart = new Date().toISOString().slice(0, 10);
  const fileName = `reel-quran-backup-${datePart}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 1500);

  return {
    fileName,
    summary: `${payload.usedAyahKeys.length} ayat terkunci, ${payload.bookmarks.length} favorit, ${payload.stylePresets.length} preset, ${payload.weeklySchedule.length} jadwal`,
  };
}

export function restoreBackupFromJsonText(rawText: string): {
  settings: AppSettings;
  bookmarks: BookmarkedAyah[];
  usedAyahKeys: string[];
  stylePresets: StylePreset[];
  weeklySchedule: ScheduledContentItem[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File cadangan tidak valid (format JSON rusak).');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur file cadangan tidak dikenali.');
  }

  const obj = parsed as Partial<ReelQuranBackupPayload>;
  if (obj.app !== 'reel-quran') {
    throw new Error('File ini bukan file cadangan resmi Reel Quran.');
  }

  const currentSettings = loadSettings();
  const mergedSettings: AppSettings =
    obj.settings && typeof obj.settings === 'object'
      ? {
          ...currentSettings,
          theme: obj.settings.theme === 'light' ? 'light' : 'dark',
          defaultReciterId:
            typeof obj.settings.defaultReciterId === 'string' && obj.settings.defaultReciterId
              ? obj.settings.defaultReciterId
              : currentSettings.defaultReciterId,
          defaultAccountHandle:
            typeof obj.settings.defaultAccountHandle === 'string'
              ? obj.settings.defaultAccountHandle
              : currentSettings.defaultAccountHandle,
          githubRepo:
            typeof obj.settings.githubRepo === 'string' && obj.settings.githubRepo.trim()
              ? obj.settings.githubRepo.trim()
              : currentSettings.githubRepo,
          autoDownloadUpdate:
            typeof obj.settings.autoDownloadUpdate === 'boolean'
              ? obj.settings.autoDownloadUpdate
              : currentSettings.autoDownloadUpdate,
          dailyReminderEnabled:
            typeof obj.settings.dailyReminderEnabled === 'boolean'
              ? obj.settings.dailyReminderEnabled
              : currentSettings.dailyReminderEnabled,
          dailyReminderTime:
            typeof obj.settings.dailyReminderTime === 'string' &&
            /^\d{2}:\d{2}$/.test(obj.settings.dailyReminderTime)
              ? obj.settings.dailyReminderTime
              : currentSettings.dailyReminderTime,
          lastReminderDate:
            typeof obj.settings.lastReminderDate === 'string'
              ? obj.settings.lastReminderDate
              : null,
        }
      : currentSettings;

  const bookmarks: BookmarkedAyah[] = Array.isArray(obj.bookmarks)
    ? obj.bookmarks.filter(
        (b): b is BookmarkedAyah =>
          Boolean(
            b &&
              typeof b.id === 'string' &&
              typeof b.surahNumber === 'number' &&
              typeof b.ayahNumber === 'number' &&
              typeof b.arabic === 'string'
          )
      )
    : [];

  const usedAyahKeys: string[] = Array.isArray(obj.usedAyahKeys)
    ? Array.from(
        new Set([
          ...loadUsedAyahKeys(),
          ...obj.usedAyahKeys.filter((k): k is string => typeof k === 'string' && /^\d+:\d+$/.test(k)),
        ])
      )
    : loadUsedAyahKeys();

  const stylePresets: StylePreset[] = Array.isArray(obj.stylePresets)
    ? obj.stylePresets.filter(
        (p): p is StylePreset =>
          Boolean(p && typeof p.id === 'string' && typeof p.name === 'string')
      )
    : [];

  const weeklySchedule: ScheduledContentItem[] = Array.isArray(obj.weeklySchedule)
    ? obj.weeklySchedule.filter(
        (s): s is ScheduledContentItem =>
          Boolean(
            s &&
              typeof s.id === 'string' &&
              typeof s.date === 'string' &&
              /^\d{4}-\d{2}-\d{2}$/.test(s.date) &&
              typeof s.surahNumber === 'number' &&
              typeof s.startAyah === 'number' &&
              typeof s.endAyah === 'number'
          )
      )
    : [];

  saveSettings(mergedSettings);
  if (Array.isArray(obj.bookmarks)) saveBookmarks(bookmarks);
  saveUsedAyahKeys(usedAyahKeys);
  if (Array.isArray(obj.stylePresets)) saveStylePresets(stylePresets);
  if (Array.isArray(obj.weeklySchedule)) saveWeeklySchedule(weeklySchedule);

  return {
    settings: mergedSettings,
    bookmarks: Array.isArray(obj.bookmarks) ? bookmarks : loadBookmarks(),
    usedAyahKeys,
    stylePresets: Array.isArray(obj.stylePresets) ? stylePresets : loadStylePresets(),
    weeklySchedule: Array.isArray(obj.weeklySchedule) ? weeklySchedule : loadWeeklySchedule(),
  };
}
