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
  | 'pagi-petang';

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
  | 'obsidian-perak';

export type HighlightStyle = 'gold' | 'underline' | 'bright' | 'none';

export type VideoQuality = '720p' | '1080p';

export type CaptionPlatform = 'instagram' | 'tiktok' | 'shorts' | 'whatsapp';

export type SocialPlatformId = 'instagram' | 'tiktok' | 'facebook' | 'youtube' | 'whatsapp';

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
  ayahPauseSec: number; // 0.3 | 0.5 | 1
  ayahRepeatCount: 1 | 2 | 3;
  showIntro: boolean;
  showOutro: boolean;
  outroText: string;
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
  ayahPauseSec: number;
  ayahRepeatCount: 1 | 2 | 3;
  showIntro: boolean;
  showOutro: boolean;
  outroText: string;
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
  durationSec: number;
  mimeType: string;
  fileSizeBytes: number;
  thumbnailDataUrl: string;
  hasVideoBlob: boolean;
  configSnapshot: Omit<StudioConfig, 'background'> & {
    background: Omit<BackgroundConfig, 'customUrl'>;
  };
}

export interface AppSettings {
  theme: ThemeMode;
  defaultReciterId: string;
  defaultAccountHandle: string;
  githubRepo: string;
  autoDownloadUpdate: boolean;
  lastCheckedUpdate: string | null;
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
  error?: string;
}
