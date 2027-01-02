import { getSurahMeta } from '../data/surahs';
import { DEFAULT_GITHUB_REPO } from './updateService';
import type {
  AppSettings,
  BookmarkedAyah,
  ReelAyah,
  ScheduledContentItem,
  StudioConfig,
  StylePreset,
} from '../types/quran';

const KEYS = {
  SETTINGS: 'reelquran:settings:v2',
  STUDIO_DRAFT: 'reelquran:studio-draft:v1',
  STYLE_PRESETS: 'reelquran:style-presets:v1',
  BOOKMARKS: 'reelquran:bookmarks:v1',
  USED_AYAHS: 'reelquran:used-ayahs:v1',
  WEEKLY_SCHEDULE: 'reelquran:schedule:v1',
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
  dailyReminderEnabled: false,
  dailyReminderTime: '06:00',
  lastReminderDate: null,
  reciterSyncOffsets: {},
  autoPickFullStack: true,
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
    aspectRatio: '9:16',
    textPosition: 'center',
    textOffsetY: 0,
    ambientSound: 'none',
    ambientVolume: 0.16,
    ayahPauseSec: 0.5,
    ayahRepeatCount: 1,
    showIntro: false,
    showOutro: false,
    outroText: 'Semoga bermanfaat',
    transitionStyle: 'slide-up',
    slowZoomBg: true,
    progressBarPosition: 'bottom',
    showHook: false,
    hookText: '',
    showHikmahCard: false,
    cornerOrnament: true,
    splitLongAyah: true,
    ambientEffect: 'dust',
    bgMotion: 'zoom-in',
    audioSyncOffsetSec: 0,
    arabicFont: 'amiri',
    frameStyleOverride: 'auto',
    bgFilter: 'none',
    safeRenderMode: false,
    normalizeAudio: true,
    quoteCardMode: false,
    watermarkOpacity: 0.78,
    watermarkSize: 84,
    watermarkCorner: 'top-right',
    highlightKeywords: true,
    introOutroDurationSec: 2.1,
    outroPreset: 'custom',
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
    if (typeof merged.dailyReminderEnabled !== 'boolean') {
      merged.dailyReminderEnabled = false;
    }
    if (typeof merged.dailyReminderTime !== 'string' || !/^\d{2}:\d{2}$/.test(merged.dailyReminderTime)) {
      merged.dailyReminderTime = '06:00';
    }
    if (!merged.reciterSyncOffsets || typeof merged.reciterSyncOffsets !== 'object') {
      merged.reciterSyncOffsets = {};
    }
    if (typeof merged.autoPickFullStack !== 'boolean') {
      merged.autoPickFullStack = true;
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
    if (typeof merged.ayahPauseSec !== 'number' || ![0.3, 0.5, 1].includes(merged.ayahPauseSec)) {
      merged.ayahPauseSec = 0.5;
    }
    if (merged.ayahRepeatCount !== 1 && merged.ayahRepeatCount !== 2 && merged.ayahRepeatCount !== 3) {
      merged.ayahRepeatCount = 1;
    }
    if (typeof merged.showIntro !== 'boolean') {
      merged.showIntro = false;
    }
    if (typeof merged.showOutro !== 'boolean') {
      merged.showOutro = false;
    }
    if (typeof merged.outroText !== 'string') {
      merged.outroText = 'Semoga bermanfaat';
    }
    if (merged.aspectRatio !== '9:16' && merged.aspectRatio !== '4:5' && merged.aspectRatio !== '1:1') {
      merged.aspectRatio = '9:16';
    }
    if (merged.textPosition !== 'top' && merged.textPosition !== 'center' && merged.textPosition !== 'bottom') {
      merged.textPosition = 'center';
    }
    if (typeof merged.textOffsetY !== 'number' || !Number.isFinite(merged.textOffsetY)) {
      merged.textOffsetY = 0;
    }
    const validAmbientSounds = [
      'none',
      'rain',
      'wind',
      'ocean',
      'river',
      'forest',
      'night',
      'dawn',
    ];
    if (!validAmbientSounds.includes(merged.ambientSound)) {
      merged.ambientSound = 'none';
    }
    if (typeof merged.ambientVolume !== 'number' || !Number.isFinite(merged.ambientVolume)) {
      merged.ambientVolume = 0.16;
    }
    if (
      merged.transitionStyle !== 'fade' &&
      merged.transitionStyle !== 'slide-up' &&
      merged.transitionStyle !== 'zoom-soft' &&
      merged.transitionStyle !== 'none'
    ) {
      merged.transitionStyle = 'slide-up';
    }
    if (typeof merged.slowZoomBg !== 'boolean') {
      merged.slowZoomBg = true;
    }
    if (
      merged.progressBarPosition !== 'bottom' &&
      merged.progressBarPosition !== 'top' &&
      merged.progressBarPosition !== 'none'
    ) {
      merged.progressBarPosition = 'bottom';
    }
    if (typeof merged.showHook !== 'boolean') {
      merged.showHook = false;
    }
    if (typeof merged.hookText !== 'string') {
      merged.hookText = '';
    }
    if (typeof merged.showHikmahCard !== 'boolean') {
      merged.showHikmahCard = false;
    }
    if (typeof merged.cornerOrnament !== 'boolean') {
      merged.cornerOrnament = true;
    }
    if (typeof merged.splitLongAyah !== 'boolean') {
      merged.splitLongAyah = true;
    }
    const validAmbientEffects = [
      'none',
      'dust',
      'rain',
      'stars',
      'vignette-glow',
      'god-rays',
      'mist',
      'moonlight',
      'water-ripple',
    ];
    if (!merged.ambientEffect || !validAmbientEffects.includes(merged.ambientEffect)) {
      merged.ambientEffect = 'dust';
    }
    const validBgMotions = ['zoom-in', 'zoom-out', 'pan-slow', 'none'];
    if (!merged.bgMotion || !validBgMotions.includes(merged.bgMotion)) {
      merged.bgMotion = merged.slowZoomBg ? 'zoom-in' : 'none';
    }
    if (
      typeof merged.audioSyncOffsetSec !== 'number' ||
      !Number.isFinite(merged.audioSyncOffsetSec)
    ) {
      merged.audioSyncOffsetSec = 0;
    } else {
      merged.audioSyncOffsetSec = Math.max(-0.8, Math.min(0.8, merged.audioSyncOffsetSec));
    }
    if (merged.arabicFont !== 'amiri' && merged.arabicFont !== 'scheherazade' && merged.arabicFont !== 'naskh') {
      merged.arabicFont = 'amiri';
    }
    const validFrames = ['auto', 'none', 'thin', 'mihrab', 'editorial', 'geometric'];
    if (!merged.frameStyleOverride || !validFrames.includes(merged.frameStyleOverride)) {
      merged.frameStyleOverride = 'auto';
    }
    const validFilters = ['none', 'warm-gold', 'cool-night', 'calm-sepia', 'mono-elegant'];
    if (!merged.bgFilter || !validFilters.includes(merged.bgFilter)) {
      merged.bgFilter = 'none';
    }
    if (typeof merged.safeRenderMode !== 'boolean') merged.safeRenderMode = false;
    if (typeof merged.normalizeAudio !== 'boolean') merged.normalizeAudio = true;
    if (typeof merged.quoteCardMode !== 'boolean') merged.quoteCardMode = false;
    if (typeof merged.watermarkOpacity !== 'number' || !Number.isFinite(merged.watermarkOpacity)) {
      merged.watermarkOpacity = 0.78;
    }
    if (typeof merged.watermarkSize !== 'number' || !Number.isFinite(merged.watermarkSize)) {
      merged.watermarkSize = 84;
    }
    const validCorners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
    if (!merged.watermarkCorner || !validCorners.includes(merged.watermarkCorner)) {
      merged.watermarkCorner = 'top-right';
    }
    if (typeof merged.highlightKeywords !== 'boolean') merged.highlightKeywords = true;
    if (
      typeof merged.introOutroDurationSec !== 'number' ||
      !Number.isFinite(merged.introOutroDurationSec)
    ) {
      merged.introOutroDurationSec = 2.1;
    } else {
      merged.introOutroDurationSec = Math.max(1.2, Math.min(4.5, merged.introOutroDurationSec));
    }
    const validOutros = ['custom', 'doa', 'simpan', 'renungan', 'lanjut'];
    if (!merged.outroPreset || !validOutros.includes(merged.outroPreset)) {
      merged.outroPreset = 'custom';
    }
    if (typeof merged.watermarkDataUrl === 'string' && !merged.watermarkDataUrl.startsWith('data:image/')) {
      merged.watermarkDataUrl = undefined;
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
      watermarkDataUrl:
        config.watermarkDataUrl && config.watermarkDataUrl.length <= 280_000
          ? config.watermarkDataUrl
          : undefined,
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

export function loadStylePresets(): StylePreset[] {
  try {
    const raw = localStorage.getItem(KEYS.STYLE_PRESETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StylePreset =>
        Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')
    );
  } catch {
    return [];
  }
}

export function saveStylePresets(presets: StylePreset[]): void {
  try {
    localStorage.setItem(KEYS.STYLE_PRESETS, JSON.stringify(presets.slice(0, 20)));
  } catch {
    // Ignore quota errors
  }
}

export function createStylePresetFromConfig(name: string, config: StudioConfig): StylePreset {
  return {
    id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim(),
    createdAt: new Date().toISOString(),
    templateId: config.templateId,
    reciterId: config.reciterId,
    background: {
      kind: config.background.kind === 'gradient' ? 'gradient' : 'preset',
      presetId: config.background.presetId,
      gradientId: config.background.gradientId,
    },
    scrimOpacity: config.scrimOpacity,
    arabicSize: config.arabicSize,
    translationSize: config.translationSize,
    showTranslation: config.showTranslation,
    showTransliteration: config.showTransliteration,
    showReference: config.showReference,
    showArabic: config.showArabic,
    languageMode: config.languageMode,
    highlightStyle: config.highlightStyle,
    accountHandle: config.accountHandle,
    handlePosition: config.handlePosition,
    socialPlatforms: Array.isArray(config.socialPlatforms) ? [...config.socialPlatforms] : [],
    playbackRate: config.playbackRate,
    quality: config.quality,
    aspectRatio: config.aspectRatio,
    textPosition: config.textPosition,
    textOffsetY: config.textOffsetY,
    ambientSound: config.ambientSound,
    ambientVolume: config.ambientVolume,
    ayahPauseSec: config.ayahPauseSec,
    ayahRepeatCount: config.ayahRepeatCount,
    showIntro: config.showIntro,
    showOutro: config.showOutro,
    outroText: config.outroText,
    transitionStyle: config.transitionStyle,
    slowZoomBg: config.slowZoomBg,
    progressBarPosition: config.progressBarPosition ?? 'bottom',
    cornerOrnament: config.cornerOrnament !== false,
    splitLongAyah: config.splitLongAyah !== false,
    showHook: Boolean(config.showHook),
    showHikmahCard: Boolean(config.showHikmahCard),
    ambientEffect: config.ambientEffect ?? 'dust',
    bgMotion: config.bgMotion ?? (config.slowZoomBg ? 'zoom-in' : 'none'),
    audioSyncOffsetSec:
      typeof config.audioSyncOffsetSec === 'number' ? config.audioSyncOffsetSec : 0,
    arabicFont: config.arabicFont ?? 'amiri',
    frameStyleOverride: config.frameStyleOverride ?? 'auto',
    bgFilter: config.bgFilter ?? 'none',
    normalizeAudio: config.normalizeAudio !== false,
    quoteCardMode: Boolean(config.quoteCardMode),
    watermarkOpacity: config.watermarkOpacity ?? 0.78,
    watermarkSize: config.watermarkSize ?? 84,
    watermarkCorner: config.watermarkCorner ?? 'top-right',
    highlightKeywords: config.highlightKeywords !== false,
    introOutroDurationSec: config.introOutroDurationSec ?? 2.1,
    outroPreset: config.outroPreset ?? 'custom',
  };
}

export function encodeStylePresetCode(preset: StylePreset): string {
  const json = JSON.stringify({ v: 1, p: preset });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return `RQ1:${btoa(bin)}`;
}

export function decodeStylePresetCode(rawCode: string): StylePreset {
  const cleaned = rawCode.trim();
  if (!cleaned.startsWith('RQ1:')) {
    throw new Error('Kode preset tidak valid (harus diawali RQ1:).');
  }
  const b64 = cleaned.slice(4).replace(/\s+/g, '');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { v?: number; p?: Partial<StylePreset> };
  if (!parsed || !parsed.p || typeof parsed.p.templateId !== 'string') {
    throw new Error('Isi kode preset tidak lengkap.');
  }
  const src = parsed.p;
  return {
    ...(src as StylePreset),
    id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: (src.name || 'Preset Impor').trim().slice(0, 48),
    createdAt: new Date().toISOString(),
  };
}

export function loadBookmarks(): BookmarkedAyah[] {
  try {
    const raw = localStorage.getItem(KEYS.BOOKMARKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is BookmarkedAyah =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.surahNumber === 'number' &&
              typeof item.ayahNumber === 'number'
          )
      )
      .map((item) => {
        const meta = getSurahMeta(item.surahNumber);
        return {
          ...item,
          surahNameLatin: meta.nameLatin,
          surahNameArabic: meta.nameArabic,
          surahMeaningId: meta.meaningId,
          revelationType: meta.revelationType,
        };
      });
  } catch {
    return [];
  }
}

export function saveBookmarks(list: BookmarkedAyah[]): void {
  try {
    localStorage.setItem(KEYS.BOOKMARKS, JSON.stringify(list.slice(0, 120)));
  } catch {
    // Ignore quota errors
  }
}

export function reelAyahToBookmark(ayah: ReelAyah): BookmarkedAyah {
  const meta = getSurahMeta(ayah.surahNumber);
  return {
    id: `${ayah.surahNumber}:${ayah.ayahNumber}`,
    surahNumber: ayah.surahNumber,
    ayahNumber: ayah.ayahNumber,
    globalNumber: ayah.globalNumber,
    surahNameLatin: meta.nameLatin,
    surahNameArabic: meta.nameArabic,
    surahMeaningId: meta.meaningId,
    revelationType: meta.revelationType,
    juz: ayah.juz,
    arabic: ayah.arabic,
    transliteration: ayah.transliteration,
    translationId: ayah.translationId,
    translationEn: ayah.translationEn,
    backdropIndex: ayah.backdropIndex,
    savedAt: new Date().toISOString(),
  };
}

export function bookmarkToReelAyah(bm: BookmarkedAyah): ReelAyah {
  const meta = getSurahMeta(bm.surahNumber);
  return {
    id: `${bm.surahNumber}:${bm.ayahNumber}`,
    surahNumber: bm.surahNumber,
    ayahNumber: bm.ayahNumber,
    globalNumber: bm.globalNumber,
    surahNameLatin: meta.nameLatin,
    surahNameArabic: meta.nameArabic,
    surahMeaningId: meta.meaningId,
    revelationType: meta.revelationType,
    juz: bm.juz,
    arabic: bm.arabic,
    transliteration: bm.transliteration,
    translationId: bm.translationId,
    translationEn: bm.translationEn,
    backdropIndex: bm.backdropIndex,
  };
}

export function getAyahKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

export function loadUsedAyahKeys(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.USED_AYAHS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.includes(':'));
  } catch {
    return [];
  }
}

export function saveUsedAyahKeys(keys: string[]): void {
  try {
    const unique = Array.from(new Set(keys)).slice(0, 6500);
    localStorage.setItem(KEYS.USED_AYAHS, JSON.stringify(unique));
  } catch {
    // Ignore quota errors
  }
}

export function loadWeeklySchedule(): ScheduledContentItem[] {
  try {
    const raw = localStorage.getItem(KEYS.WEEKLY_SCHEDULE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ScheduledContentItem =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.date === 'string' &&
              typeof item.surahNumber === 'number' &&
              typeof item.startAyah === 'number' &&
              typeof item.endAyah === 'number'
          )
      )
      .slice(0, 60);
  } catch {
    return [];
  }
}

export function saveWeeklySchedule(items: ScheduledContentItem[]): void {
  try {
    localStorage.setItem(KEYS.WEEKLY_SCHEDULE, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore quota errors
  }
}
