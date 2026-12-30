import { getSurahMeta } from '../data/surahs';
import { DEFAULT_GITHUB_REPO } from './updateService';
import type { AppSettings, ReelAyah, StudioConfig } from '../types/quran';

const KEYS = {
  SETTINGS: 'reelquran:settings:v2',
  STUDIO_DRAFT: 'reelquran:studio-draft:v1',
  SURAH_CACHE_PREFIX: 'reelquran:surah:v1:',
  TAFSIR_CACHE_PREFIX: 'reelquran:tafsir:v1:',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultReciterId: 'Alafasy_128kbps',
  defaultAccountHandle: '',
  githubRepo: DEFAULT_GITHUB_REPO,
  autoDownloadUpdate: true,
  lastCheckedUpdate: null,
};

export function createDefaultStudioConfig(settings: AppSettings): StudioConfig {
  return {
    surahNumber: 94,
    startAyah: 5,
    endAyah: 6,
    reciterId: settings.defaultReciterId || 'Alafasy_128kbps',
    templateId: 'klasik-mihrab',
    background: {
      kind: 'preset',
      presetId: 0,
      gradientId: 'zamrud',
      customVideoMuted: true,
    },
    scrimOpacity: 0.62,
    arabicSize: 64,
    translationSize: 32,
    showTranslation: true,
    showTransliteration: false,
    showReference: true,
    showArabic: true,
    languageMode: 'id',
    highlightStyle: 'gold',
    accountHandle: settings.defaultAccountHandle || '',
    handlePosition: 'bottom',
    socialPlatforms: ['instagram', 'tiktok', 'facebook'],
    autoMatchTheme: true,
    playbackRate: 1,
    quality: '720p',
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as AppSettings;
    if (merged.defaultReciterId?.startsWith('ar.')) {
      merged.defaultReciterId = 'Alafasy_128kbps';
    }
    if (!merged.githubRepo?.trim()) {
      merged.githubRepo = DEFAULT_GITHUB_REPO;
    }
    if (typeof merged.autoDownloadUpdate !== 'boolean') {
      merged.autoDownloadUpdate = true;
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Storage quota exceeded or disabled
  }
}

export function loadStudioDraft(settings: AppSettings): StudioConfig {
  const base = createDefaultStudioConfig(settings);
  try {
    const raw = localStorage.getItem(KEYS.STUDIO_DRAFT);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<StudioConfig>;
    const merged: StudioConfig = {
      ...base,
      ...parsed,
      background: {
        ...base.background,
        ...(parsed.background ?? {}),
      },
    };
    if (merged.reciterId?.startsWith('ar.')) {
      merged.reciterId = 'Alafasy_128kbps';
    }
    if (!Array.isArray(merged.socialPlatforms)) {
      merged.socialPlatforms = ['instagram', 'tiktok', 'facebook'];
    }
    if (typeof merged.autoMatchTheme !== 'boolean') {
      merged.autoMatchTheme = true;
    }
    // Avoid stale blob URLs across page reloads
    if (merged.background.kind === 'video') {
      merged.background.kind = 'preset';
      merged.background.customUrl = undefined;
      merged.background.customName = undefined;
    }
    return merged;
  } catch {
    return base;
  }
}

export function saveStudioDraft(config: StudioConfig): void {
  try {
    const safeCopy: StudioConfig = {
      ...config,
      background: {
        ...config.background,
        // Don't persist huge base64 images or ephemeral blob URLs inside localStorage
        customUrl: config.background.kind === 'video' ? undefined : config.background.customUrl?.startsWith('data:') && config.background.customUrl.length > 400_000 ? undefined : config.background.customUrl,
      },
    };
    localStorage.setItem(KEYS.STUDIO_DRAFT, JSON.stringify(safeCopy));
  } catch {
    // Ignore quota errors
  }
}

export function getCachedSurah(surahNumber: number): ReelAyah[] | null {
  try {
    const raw = localStorage.getItem(`${KEYS.SURAH_CACHE_PREFIX}${surahNumber}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const meta = getSurahMeta(surahNumber);
    return parsed.map((item: ReelAyah) => ({
      ...item,
      surahNameLatin: meta.nameLatin,
      surahNameArabic: meta.nameArabic,
      surahMeaningId: meta.meaningId,
      revelationType: meta.revelationType,
    }));
  } catch {
    return null;
  }
}

export function setCachedSurah(surahNumber: number, ayahs: ReelAyah[]): void {
  try {
    localStorage.setItem(`${KEYS.SURAH_CACHE_PREFIX}${surahNumber}`, JSON.stringify(ayahs));
  } catch {
    // Cache full; safely ignore
  }
}

export function getCachedTafsir(surahNumber: number): Record<number, string> | null {
  try {
    const raw = localStorage.getItem(`${KEYS.TAFSIR_CACHE_PREFIX}${surahNumber}`);
    if (!raw) return null;
    return JSON.parse(raw) as Record<number, string>;
  } catch {
    return null;
  }
}

export function setCachedTafsir(surahNumber: number, tafsirMap: Record<number, string>): void {
  try {
    localStorage.setItem(`${KEYS.TAFSIR_CACHE_PREFIX}${surahNumber}`, JSON.stringify(tafsirMap));
  } catch {
    // Ignore quota errors
  }
}

export function getCacheStats(): { surahCount: number; approxKB: number } {
  let surahCount = 0;
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith(KEYS.SURAH_CACHE_PREFIX)) surahCount += 1;
      if (k.startsWith('reelquran:')) {
        bytes += (localStorage.getItem(k)?.length ?? 0) * 2;
      }
    }
  } catch {
    // Ignore
  }
  return { surahCount, approxKB: Math.round(bytes / 1024) };
}

export function clearQuranCache(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith(KEYS.SURAH_CACHE_PREFIX) || k.startsWith(KEYS.TAFSIR_CACHE_PREFIX))
      ) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore
  }
}
