export type TabId = 'studio' | 'tema' | 'riwayat' | 'setelan';

export type MoodId =
  | 'pilihan'
  | 'ketenangan'
  | 'sabar'
  | 'syukur'
  | 'doa'
  | 'rezeki'
  | 'cahaya'
  | 'orangtua'
  | 'keluarga'
  | 'akhlak'
  | 'ilmu'
  | 'akhirat'
  | 'pagi-petang'
  | 'harapan'
  | 'sholat'
  | 'sedekah'
  | 'jodoh'
  | 'malam'
  | 'kejujuran'
  | 'pemuda'
  | 'alam'
  | 'motivasi'
  | 'healing'
  | 'karir'
  | 'persahabatan'
  | 'maaf'
  | 'kesehatan';

export type LanguageMode = 'id' | 'en' | 'both';

export type ThemeMode = 'dark' | 'light';

export type RepeatCount = 1 | 3 | 5 | 0;

export type VideoTemplateId =
  | 'malam-zamrud'
  | 'klasik-mihrab'
  | 'fajar-emas'
  | 'sinema-gelap'
  | 'minimalis-putih'
  | 'kertas-hangat'
  | 'safir-langit'
  | 'marjan-hangat'
  | 'zaitun-teduh'
  | 'obsidian-perak'
  | 'hutan-embun'
  | 'samudra-dalam'
  | 'senja-terakota'
  | 'malam-lail';

export type HighlightStyle = 'gold' | 'underline' | 'bright' | 'none';

export type VideoQuality = '720p' | '1080p';

export type AspectRatioId = '9:16' | '4:5' | '1:1';

export type AmbientSoundId =
  | 'none'
  | 'rain'
  | 'wind'
  | 'ocean'
  | 'river'
  | 'forest'
  | 'night'
  | 'dawn';

export type TextPosition = 'top' | 'center' | 'bottom';

export type TransitionStyle = 'fade' | 'slide-up' | 'zoom-soft' | 'none';

export type AmbientEffectId =
  | 'none'
  | 'dust'
  | 'rain'
  | 'stars'
  | 'vignette-glow'
  | 'god-rays'
  | 'mist'
  | 'moonlight'
  | 'water-ripple';

export type BgMotionId = 'zoom-in' | 'zoom-out' | 'pan-slow' | 'none';

export type ProgressBarPosition = 'bottom' | 'top' | 'none';

export type SafeZoneGuide = 'none' | 'reels' | 'tiktok' | 'shorts';

export type CaptionPlatform = 'instagram' | 'tiktok' | 'shorts' | 'whatsapp';

export type SocialPlatformId = 'instagram' | 'tiktok' | 'facebook' | 'youtube' | 'whatsapp';

export type ArabicFontId = 'amiri' | 'scheherazade' | 'naskh';

export type FrameStyleOverride = 'auto' | 'none' | 'thin' | 'mihrab' | 'editorial' | 'geometric';

export type BgFilterId = 'none' | 'warm-gold' | 'cool-night' | 'calm-sepia' | 'mono-elegant';

export type WatermarkCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type MomentPresetId = 'subuh' | 'dhuha' | 'jumat' | 'malam' | 'tidur';

export interface BackgroundConfig {
  kind: 'preset' | 'gradient' | 'photo' | 'video';
  presetId: number;
  gradientId: string;
  customUrl?: string;
  customName?: string;
  customVideoMuted?: boolean;
}

export interface StudioConfig {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  reciterId: string;
  templateId: VideoTemplateId;
  background: BackgroundConfig;
  scrimOpacity: number; // 0.25 .. 0.85
  arabicSize: number; // logical px on 1080w canvas (48 .. 92)
  translationSize: number; // logical px on 1080w canvas (26 .. 44)
  showTranslation: boolean;
  showTransliteration: boolean;
  showReference: boolean;
  showArabic: boolean;
  languageMode: LanguageMode;
  highlightStyle: HighlightStyle;
  accountHandle: string;
  handlePosition: 'top' | 'bottom';
  socialPlatforms: SocialPlatformId[];
  autoMatchTheme: boolean;
  playbackRate: number; // 0.85 | 1 | 1.15 | 1.25
  quality: VideoQuality;
  aspectRatio: AspectRatioId;
  textPosition: TextPosition;
  textOffsetY: number; // -120 .. 120 logical px on 1080w canvas
  ambientSound: AmbientSoundId;
  ambientVolume: number; // 0.05 .. 0.35
  ayahPauseSec: number; // 0.3 | 0.5 | 1
  ayahRepeatCount: 1 | 2 | 3;
  showIntro: boolean;
  showOutro: boolean;
  outroText: string;
  transitionStyle: TransitionStyle;
  slowZoomBg: boolean;
  progressBarPosition?: ProgressBarPosition;
  showHook?: boolean;
  hookText?: string;
  showHikmahCard?: boolean;
  cornerOrnament?: boolean;
  splitLongAyah?: boolean;
  ambientEffect?: AmbientEffectId;
  bgMotion?: BgMotionId;
  audioSyncOffsetSec?: number; // -0.8 .. +0.8 fine-tune highlight timing per qari
  arabicFont?: ArabicFontId;
  frameStyleOverride?: FrameStyleOverride;
  bgFilter?: BgFilterId;
  safeRenderMode?: boolean;
  normalizeAudio?: boolean;
  quoteCardMode?: boolean;
  watermarkDataUrl?: string;
  watermarkOpacity?: number; // 0.25 .. 1
  watermarkSize?: number; // 48 .. 140 logical px on 1080w canvas
  watermarkCorner?: WatermarkCorner;
  highlightKeywords?: boolean;
  introOutroDurationSec?: number; // 1.5 | 2.1 | 3 | 4
  outroPreset?: 'custom' | 'doa' | 'simpan' | 'renungan' | 'lanjut';
}

export interface StylePreset {
  id: string;
  name: string;
  createdAt: string;
  templateId: VideoTemplateId;
  reciterId: string;
  background: {
    kind: 'preset' | 'gradient';
    presetId: number;
    gradientId: string;
  };
  scrimOpacity: number;
  arabicSize: number;
  translationSize: number;
  showTranslation: boolean;
  showTransliteration: boolean;
  showReference: boolean;
  showArabic: boolean;
  languageMode: LanguageMode;
  highlightStyle: HighlightStyle;
  accountHandle: string;
  handlePosition: 'top' | 'bottom';
  socialPlatforms: SocialPlatformId[];
  playbackRate: number;
  quality: VideoQuality;
  aspectRatio: AspectRatioId;
  textPosition: TextPosition;
  textOffsetY: number;
  ambientSound: AmbientSoundId;
  ambientVolume: number;
  ayahPauseSec: number;
  ayahRepeatCount: 1 | 2 | 3;
  showIntro: boolean;
  showOutro: boolean;
  outroText: string;
  transitionStyle: TransitionStyle;
  slowZoomBg: boolean;
  progressBarPosition?: ProgressBarPosition;
  cornerOrnament?: boolean;
  splitLongAyah?: boolean;
  showHook?: boolean;
  showHikmahCard?: boolean;
  ambientEffect?: AmbientEffectId;
  bgMotion?: BgMotionId;
  audioSyncOffsetSec?: number;
  arabicFont?: ArabicFontId;
  frameStyleOverride?: FrameStyleOverride;
  bgFilter?: BgFilterId;
  normalizeAudio?: boolean;
  quoteCardMode?: boolean;
  watermarkOpacity?: number;
  watermarkSize?: number;
  watermarkCorner?: WatermarkCorner;
  highlightKeywords?: boolean;
  introOutroDurationSec?: number;
  outroPreset?: 'custom' | 'doa' | 'simpan' | 'renungan' | 'lanjut';
}

export interface BookmarkedAyah {
  id: string; // `${surahNumber}:${ayahNumber}`
  surahNumber: number;
  ayahNumber: number;
  globalNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  surahMeaningId: string;
  revelationType: 'Makkiyah' | 'Madaniyah';
  juz: number;
  arabic: string;
  transliteration?: string;
  translationId: string;
  translationEn?: string;
  backdropIndex: number;
  savedAt: string;
}

export interface ReelAyah {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  globalNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  surahMeaningId: string;
  revelationType: 'Makkiyah' | 'Madaniyah';
  juz: number;
  arabic: string;
  transliteration?: string;
  translationId: string;
  translationEn?: string;
  tafsirShortId?: string;
  mood?: MoodId;
  backdropIndex: number;
}

export interface SurahMeta {
  number: number;
  nameLatin: string;
  nameArabic: string;
  meaningId: string;
  ayahCount: number;
  revelationType: 'Makkiyah' | 'Madaniyah';
}

export interface JuzEntry {
  juz: number;
  surahNumber: number;
  ayahNumber: number;
  label: string;
}

export interface Reciter {
  id: string;
  name: string;
  style: string;
  origin: string;
}

export interface RenderHistoryItem {
  id: string;
  createdAt: string;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  surahNameLatin: string;
  surahNameArabic: string;
  templateId: VideoTemplateId;
  reciterId: string;
  reciterName: string;
  accountHandle: string;
  caption: string;
  shortsTitle?: string;
  shortsCaption?: string;
  durationSec: number;
  mimeType: string;
  fileSizeBytes: number;
  thumbnailDataUrl: string;
  hasVideoBlob: boolean;
  uploadedPlatforms?: SocialPlatformId[];
  configSnapshot: Omit<StudioConfig, 'background'> & {
    background: Omit<BackgroundConfig, 'customUrl'>;
  };
}

export interface ScheduledContentItem {
  id: string;
  date: string; // YYYY-MM-DD
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  note?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  defaultReciterId: string;
  defaultAccountHandle: string;
  githubRepo: string;
  autoDownloadUpdate: boolean;
  lastCheckedUpdate: string | null;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string; // HH:mm
  lastReminderDate: string | null; // YYYY-MM-DD
  reciterSyncOffsets?: Record<string, number>;
  autoPickFullStack?: boolean;
}

export interface UpdateInfo {
  available: boolean;
  latestVersion: string;
  latestVersionCode: number;
  currentVersion: string;
  currentVersionCode: number;
  apkUrl: string;
  apkFileName?: string;
  apkSizeBytes?: number;
  releaseUrl: string;
  releaseNotes: string;
  publishedAt: string | null;
  source: 'github' | 'manifest';
  checkedAt: string;
  signingMode?: 'release' | 'debug' | 'unknown';
  certSha256?: string;
  error?: string;
}
