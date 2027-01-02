import type {
  AmbientEffectId,
  AmbientSoundId,
  ArabicFontId,
  BgFilterId,
  BgMotionId,
  FrameStyleOverride,
  HighlightStyle,
  MomentPresetId,
  MoodId,
  ProgressBarPosition,
  TransitionStyle,
  VideoTemplateId,
} from '../types/quran';

export interface VideoTemplate {
  id: VideoTemplateId;
  name: string;
  description: string;
  themeTag: string;
  previewBg: string;
  textColor: string;
  arabicColor: string;
  accentColor: string;
  mutedColor: string;
  scrimColor: string; // RGB triplet like "4, 24, 22"
  defaultScrim: number;
  align: 'center' | 'right';
  frameStyle: 'none' | 'thin' | 'mihrab' | 'editorial';
  highlightBg: string;
  highlightText: string;
  isLightSurface: boolean;
}

export const VIDEO_TEMPLATES: VideoTemplate[] = [
  {
    id: 'malam-zamrud',
    name: 'Malam Zamrud',
    description: 'Gelap tenang dengan aksen emas lembut khas Reel Quran',
    themeTag: 'Ketenangan & Zikir',
    previewBg: 'linear-gradient(180deg, #032322 0%, #073935 100%)',
    textColor: '#F2EFE6',
    arabicColor: '#FCF9F2',
    accentColor: '#E5C670',
    mutedColor: 'rgba(242, 239, 230, 0.72)',
    scrimColor: '3, 24, 22',
    defaultScrim: 0.62,
    align: 'center',
    frameStyle: 'thin',
    highlightBg: 'rgba(229, 198, 112, 0.24)',
    highlightText: '#F4DA8C',
    isLightSurface: false,
  },
  {
    id: 'klasik-mihrab',
    name: 'Klasik Mihrab',
    description: 'Bingkai lengkung emas mihrab sesuai ikon resmi',
    themeTag: 'Doa & Harapan',
    previewBg: 'linear-gradient(180deg, #042826 0%, #0A4D47 100%)',
    textColor: '#F4F1E8',
    arabicColor: '#FFFDF8',
    accentColor: '#E8CA72',
    mutedColor: 'rgba(244, 241, 232, 0.74)',
    scrimColor: '4, 30, 28',
    defaultScrim: 0.68,
    align: 'center',
    frameStyle: 'mihrab',
    highlightBg: 'rgba(232, 202, 114, 0.26)',
    highlightText: '#FFE499',
    isLightSurface: false,
  },
  {
    id: 'safir-langit',
    name: 'Safir Langit',
    description: 'Biru malam dalam dengan aksen perak hangat untuk ayat perlindungan & langit',
    themeTag: 'Cahaya & Perlindungan',
    previewBg: 'linear-gradient(180deg, #081526 0%, #12314F 100%)',
    textColor: '#EEF3F8',
    arabicColor: '#FFFFFF',
    accentColor: '#B8D4F2',
    mutedColor: 'rgba(238, 243, 248, 0.72)',
    scrimColor: '7, 19, 34',
    defaultScrim: 0.64,
    align: 'center',
    frameStyle: 'mihrab',
    highlightBg: 'rgba(184, 212, 242, 0.24)',
    highlightText: '#E2F0FF',
    isLightSurface: false,
  },
  {
    id: 'marjan-hangat',
    name: 'Senja Marjan',
    description: 'Nuansa marun senja lembut dengan aksen emas mawar untuk tema keluarga & kasih',
    themeTag: 'Keluarga & Kasih',
    previewBg: 'linear-gradient(180deg, #241118 0%, #4A2430 100%)',
    textColor: '#F8ECEF',
    arabicColor: '#FFF9FA',
    accentColor: '#E6B29C',
    mutedColor: 'rgba(248, 236, 239, 0.72)',
    scrimColor: '30, 14, 20',
    defaultScrim: 0.64,
    align: 'center',
    frameStyle: 'editorial',
    highlightBg: 'rgba(230, 178, 156, 0.26)',
    highlightText: '#FFD9C8',
    isLightSurface: false,
  },
  {
    id: 'zaitun-teduh',
    name: 'Zaitun Teduh',
    description: 'Hijau zaitun damai dengan aksen gading untuk ayat syukur, rezeki & akhlak',
    themeTag: 'Syukur & Rezeki',
    previewBg: 'linear-gradient(180deg, #162119 0%, #2C4030 100%)',
    textColor: '#F2F3EA',
    arabicColor: '#FCFDF6',
    accentColor: '#D4CE96',
    mutedColor: 'rgba(242, 243, 234, 0.72)',
    scrimColor: '18, 28, 20',
    defaultScrim: 0.62,
    align: 'center',
    frameStyle: 'thin',
    highlightBg: 'rgba(212, 206, 150, 0.24)',
    highlightText: '#F0EBC0',
    isLightSurface: false,
  },
  {
    id: 'obsidian-perak',
    name: 'Obsidian Perak',
    description: 'Hitam arang kontras elegan untuk ayat muhasabah, pengingat & tauhid tegas',
    themeTag: 'Muhasabah & Akhirat',
    previewBg: 'linear-gradient(180deg, #0D0F12 0%, #20242B 100%)',
    textColor: '#F2F3F5',
    arabicColor: '#FFFFFF',
    accentColor: '#C8CED6',
    mutedColor: 'rgba(242, 243, 245, 0.68)',
    scrimColor: '10, 12, 16',
    defaultScrim: 0.68,
    align: 'center',
    frameStyle: 'editorial',
    highlightBg: 'rgba(200, 206, 214, 0.22)',
    highlightText: '#FFFFFF',
    isLightSurface: false,
  },
  {
    id: 'fajar-emas',
    name: 'Fajar Emas',
    description: 'Nuansa hangat saat subuh dan tadabbur pagi',
    themeTag: 'Ilmu & Semangat',
    previewBg: 'linear-gradient(180deg, #1E1C1A 0%, #3E3323 100%)',
    textColor: '#F7F1E5',
    arabicColor: '#FFF9ED',
    accentColor: '#DEB467',
    mutedColor: 'rgba(247, 241, 229, 0.72)',
    scrimColor: '20, 16, 12',
    defaultScrim: 0.58,
    align: 'center',
    frameStyle: 'editorial',
    highlightBg: 'rgba(222, 180, 103, 0.28)',
    highlightText: '#F7D48D',
    isLightSurface: false,
  },
  {
    id: 'sinema-gelap',
    name: 'Sinema Gelap',
    description: 'Bersih tanpa bingkai, fokus penuh pada foto atau video latar',
    themeTag: 'Sinematik Bebas',
    previewBg: 'linear-gradient(180deg, #0A0D0E 0%, #1B2123 100%)',
    textColor: '#F4F5F4',
    arabicColor: '#FFFFFF',
    accentColor: '#D6B978',
    mutedColor: 'rgba(244, 245, 244, 0.70)',
    scrimColor: '7, 10, 11',
    defaultScrim: 0.55,
    align: 'center',
    frameStyle: 'none',
    highlightBg: 'rgba(255, 255, 255, 0.16)',
    highlightText: '#FFE29B',
    isLightSurface: false,
  },
  {
    id: 'minimalis-putih',
    name: 'Minimalis Putih',
    description: 'Terang bersih dengan teks hijau gelap untuk feed estetik',
    themeTag: 'Bersih & Modern',
    previewBg: 'linear-gradient(180deg, #FAF8F4 0%, #EEE9DF 100%)',
    textColor: '#172824',
    arabicColor: '#0E2420',
    accentColor: '#9A7426',
    mutedColor: 'rgba(23, 40, 36, 0.65)',
    scrimColor: '246, 243, 236',
    defaultScrim: 0.82,
    align: 'center',
    frameStyle: 'thin',
    highlightBg: 'rgba(154, 116, 38, 0.16)',
    highlightText: '#7B5A12',
    isLightSurface: true,
  },
  {
    id: 'kertas-hangat',
    name: 'Kertas Hangat',
    description: 'Nuansa mushaf klasik yang lembut dan bersahabat di mata',
    themeTag: 'Kisah & Hikmah',
    previewBg: 'linear-gradient(180deg, #F1E9D9 0%, #E5DAC4 100%)',
    textColor: '#2B2218',
    arabicColor: '#1D150D',
    accentColor: '#8B5E22',
    mutedColor: 'rgba(43, 34, 24, 0.68)',
    scrimColor: '240, 232, 214',
    defaultScrim: 0.84,
    align: 'center',
    frameStyle: 'editorial',
    highlightBg: 'rgba(139, 94, 34, 0.18)',
    highlightText: '#6F4610',
    isLightSurface: true,
  },
  {
    id: 'hutan-embun',
    name: 'Hutan Embun',
    description: 'Hijau pinus berkabut lembut dengan aksen mint hangat untuk penyejuk hati',
    themeTag: 'Healing & Sabar',
    previewBg: 'linear-gradient(180deg, #091A16 0%, #1C453B 100%)',
    textColor: '#EAF4F0',
    arabicColor: '#F7FCFA',
    accentColor: '#9ED4BE',
    mutedColor: 'rgba(234, 244, 240, 0.72)',
    scrimColor: '9, 26, 22',
    defaultScrim: 0.60,
    align: 'center',
    frameStyle: 'thin',
    highlightBg: 'rgba(158, 212, 190, 0.24)',
    highlightText: '#D2F5E6',
    isLightSurface: false,
  },
  {
    id: 'samudra-dalam',
    name: 'Samudra Dalam',
    description: 'Biru laut tenang seperti telaga senja untuk doa, ikhlas & pemulihan jiwa',
    themeTag: 'Ikhlas & Pemulihan',
    previewBg: 'linear-gradient(180deg, #051622 0%, #124056 100%)',
    textColor: '#E8F3F7',
    arabicColor: '#F6FCFF',
    accentColor: '#8ED0E0',
    mutedColor: 'rgba(232, 243, 247, 0.72)',
    scrimColor: '5, 22, 34',
    defaultScrim: 0.60,
    align: 'center',
    frameStyle: 'mihrab',
    highlightBg: 'rgba(142, 208, 224, 0.24)',
    highlightText: '#C9F1FA',
    isLightSurface: false,
  },
  {
    id: 'senja-terakota',
    name: 'Senja Terakota',
    description: 'Amber tembaga hangat yang penuh daya dorong untuk motivasi & bangkit',
    themeTag: 'Motivasi & Hijrah',
    previewBg: 'linear-gradient(180deg, #24110E 0%, #5F2E21 100%)',
    textColor: '#F8EFE9',
    arabicColor: '#FFF9F5',
    accentColor: '#EBB07B',
    mutedColor: 'rgba(248, 239, 233, 0.72)',
    scrimColor: '34, 16, 12',
    defaultScrim: 0.58,
    align: 'center',
    frameStyle: 'editorial',
    highlightBg: 'rgba(235, 176, 123, 0.26)',
    highlightText: '#FFD9B3',
    isLightSurface: false,
  },
  {
    id: 'malam-lail',
    name: 'Malam Lail',
    description: 'Indigo gelap sunyi beraksen perak bulan khusus ayat tahajud & doa malam',
    themeTag: 'Tahajud & Sunyi',
    previewBg: 'linear-gradient(180deg, #08071B 0%, #221E52 100%)',
    textColor: '#EEEFF8',
    arabicColor: '#FFFFFF',
    accentColor: '#C5C8F5',
    mutedColor: 'rgba(238, 239, 248, 0.70)',
    scrimColor: '8, 7, 27',
    defaultScrim: 0.64,
    align: 'center',
    frameStyle: 'mihrab',
    highlightBg: 'rgba(197, 200, 245, 0.22)',
    highlightText: '#E4E6FF',
    isLightSurface: false,
  },
];

export interface GradientBackground {
  id: string;
  label: string;
  stops: [string, string, string];
}

export const GRADIENT_BACKGROUNDS: GradientBackground[] = [
  { id: 'zamrud', label: 'Zamrud Resmi', stops: ['#021D1C', '#063C38', '#0A5A53'] },
  { id: 'safir', label: 'Safir Malam', stops: ['#061322', '#0D2642', '#174066'] },
  { id: 'marjan', label: 'Senja Marjan', stops: ['#1C0D12', '#3B1B26', '#5E2B39'] },
  { id: 'malam', label: 'Malam Tenang', stops: ['#08111A', '#0F2233', '#152C3D'] },
  { id: 'fajar', label: 'Fajar Lembut', stops: ['#1A1C24', '#38302E', '#6B523B'] },
  { id: 'pinus', label: 'Hutan Pinus', stops: ['#0C1612', '#172A22', '#213D31'] },
  { id: 'embun', label: 'Hutan Embun', stops: ['#091A16', '#16362F', '#245348'] },
  { id: 'samudra', label: 'Samudra Dalam', stops: ['#051622', '#0B2E40', '#144C63'] },
  { id: 'terakota', label: 'Senja Terakota', stops: ['#24110E', '#4A231B', '#733B2A'] },
  { id: 'lail', label: 'Malam Lail', stops: ['#08071B', '#16143A', '#27245C'] },
  { id: 'perkamen', label: 'Perkamen', stops: ['#F5EFE2', '#EDE4D2', '#E2D6BE'] },
  { id: 'batu', label: 'Abu Halus', stops: ['#1A1D1E', '#262B2C', '#141718'] },
];

export interface SurahThemeRecommendation {
  themeLabel: string;
  templateId: VideoTemplateId;
  backdropId: number;
  gradientId: string;
  ambientSound: AmbientSoundId;
  scrimOpacity: number;
  transitionStyle: TransitionStyle;
  highlightStyle: HighlightStyle;
  cornerOrnament: boolean;
  progressBarPosition: ProgressBarPosition;
  ambientEffect: AmbientEffectId;
  bgMotion: BgMotionId;
  reciterId?: string;
  arabicFont?: ArabicFontId;
  frameStyleOverride?: FrameStyleOverride;
  bgFilter?: BgFilterId;
  playbackRate?: number;
  reason: string;
}

export const ARABIC_FONT_OPTIONS: { id: ArabicFontId; label: string; family: string }[] = [
  { id: 'amiri', label: 'Amiri', family: '"Amiri Quran", "Scheherazade New", serif' },
  { id: 'scheherazade', label: 'Scheherazade', family: '"Scheherazade New", "Amiri Quran", serif' },
  { id: 'naskh', label: 'Naskh', family: '"Noto Naskh Arabic", "Amiri Quran", serif' },
];

export function getArabicFontFamily(id?: ArabicFontId): string {
  return ARABIC_FONT_OPTIONS.find((f) => f.id === id)?.family ?? ARABIC_FONT_OPTIONS[0].family;
}

export const FRAME_STYLE_OPTIONS: { id: FrameStyleOverride; label: string }[] = [
  { id: 'auto', label: 'Otomatis' },
  { id: 'mihrab', label: 'Mihrab' },
  { id: 'geometric', label: 'Geometris' },
  { id: 'thin', label: 'Klasik' },
  { id: 'editorial', label: 'Garis' },
  { id: 'none', label: 'Tanpa' },
];

export const BG_FILTER_OPTIONS: { id: BgFilterId; label: string }[] = [
  { id: 'none', label: 'Asli' },
  { id: 'warm-gold', label: 'Hangat Emas' },
  { id: 'cool-night', label: 'Dingin Malam' },
  { id: 'calm-sepia', label: 'Sepia Tenang' },
  { id: 'mono-elegant', label: 'Monokrom' },
];

export interface MomentPreset {
  id: MomentPresetId;
  label: string;
  timeHint: string;
  moods: MoodId[];
  templateId: VideoTemplateId;
  backdropId: number;
  gradientId: string;
  reciterId: string;
  arabicFont: ArabicFontId;
  frameStyleOverride: FrameStyleOverride;
  bgFilter: BgFilterId;
  ambientEffect: AmbientEffectId;
  ambientSound: AmbientSoundId;
  playbackRate: number;
  scrimOpacity: number;
}

export const MOMENT_PRESETS: MomentPreset[] = [
  {
    id: 'subuh',
    label: 'Subuh',
    timeHint: '04:00–06:30',
    moods: ['cahaya', 'pagi-petang', 'doa', 'sholat'],
    templateId: 'safir-langit',
    backdropId: 5,
    gradientId: 'safir',
    reciterId: 'Alafasy_128kbps',
    arabicFont: 'amiri',
    frameStyleOverride: 'mihrab',
    bgFilter: 'cool-night',
    ambientEffect: 'god-rays',
    ambientSound: 'dawn',
    playbackRate: 1,
    scrimOpacity: 0.60,
  },
  {
    id: 'dhuha',
    label: 'Dhuha',
    timeHint: '07:00–11:00',
    moods: ['rezeki', 'motivasi', 'karir', 'syukur', 'ilmu'],
    templateId: 'fajar-emas',
    backdropId: 8,
    gradientId: 'fajar',
    reciterId: 'Yasser_Ad-Dussary_128kbps',
    arabicFont: 'scheherazade',
    frameStyleOverride: 'editorial',
    bgFilter: 'warm-gold',
    ambientEffect: 'god-rays',
    ambientSound: 'dawn',
    playbackRate: 1,
    scrimOpacity: 0.58,
  },
  {
    id: 'jumat',
    label: 'Jumat',
    timeHint: 'Berkah Jumat',
    moods: ['sedekah', 'doa', 'syukur', 'akhlak', 'keluarga'],
    templateId: 'klasik-mihrab',
    backdropId: 0,
    gradientId: 'zamrud',
    reciterId: 'Abdurrahmaan_As-Sudais_192kbps',
    arabicFont: 'amiri',
    frameStyleOverride: 'geometric',
    bgFilter: 'warm-gold',
    ambientEffect: 'dust',
    ambientSound: 'forest',
    playbackRate: 1,
    scrimOpacity: 0.64,
  },
  {
    id: 'malam',
    label: 'Malam',
    timeHint: '18:30–22:00',
    moods: ['ketenangan', 'sabar', 'healing', 'maaf', 'orangtua'],
    templateId: 'hutan-embun',
    backdropId: 10,
    gradientId: 'embun',
    reciterId: 'Minshawy_Murattal_128kbps',
    arabicFont: 'amiri',
    frameStyleOverride: 'thin',
    bgFilter: 'cool-night',
    ambientEffect: 'stars',
    ambientSound: 'rain',
    playbackRate: 0.95,
    scrimOpacity: 0.62,
  },
  {
    id: 'tidur',
    label: 'Sebelum Tidur',
    timeHint: '22:00–03:30',
    moods: ['malam', 'ketenangan', 'healing', 'akhirat'],
    templateId: 'malam-lail',
    backdropId: 13,
    gradientId: 'lail',
    reciterId: 'Husary_128kbps',
    arabicFont: 'naskh',
    frameStyleOverride: 'mihrab',
    bgFilter: 'cool-night',
    ambientEffect: 'moonlight',
    ambientSound: 'night',
    playbackRate: 0.9,
    scrimOpacity: 0.66,
  },
];

export function getMomentPresetForCurrentTime(date = new Date()): MomentPreset {
  if (date.getDay() === 5 && date.getHours() >= 6 && date.getHours() < 15) {
    return MOMENT_PRESETS.find((m) => m.id === 'jumat')!;
  }
  const h = date.getHours();
  if (h >= 4 && h < 7) return MOMENT_PRESETS.find((m) => m.id === 'subuh')!;
  if (h >= 7 && h < 16) return MOMENT_PRESETS.find((m) => m.id === 'dhuha')!;
  if (h >= 16 && h < 22) return MOMENT_PRESETS.find((m) => m.id === 'malam')!;
  return MOMENT_PRESETS.find((m) => m.id === 'tidur')!;
}

export const AMBIENT_EFFECT_OPTIONS: { id: AmbientEffectId; label: string }[] = [
  { id: 'none', label: 'Mati' },
  { id: 'dust', label: 'Bokeh Emas' },
  { id: 'god-rays', label: 'Sinar Fajar' },
  { id: 'mist', label: 'Kabut' },
  { id: 'rain', label: 'Hujan' },
  { id: 'water-ripple', label: 'Riak Air' },
  { id: 'stars', label: 'Bintang' },
  { id: 'moonlight', label: 'Bulan' },
  { id: 'vignette-glow', label: 'Lentera' },
];

export const BG_MOTION_OPTIONS: { id: BgMotionId; label: string }[] = [
  { id: 'zoom-in', label: 'Zoom Masuk' },
  { id: 'zoom-out', label: 'Zoom Keluar' },
  { id: 'pan-slow', label: 'Geser Halus' },
  { id: 'none', label: 'Diam' },
];

export const TRANSITION_OPTIONS: { id: TransitionStyle; label: string }[] = [
  { id: 'slide-up', label: 'Geser Atas' },
  { id: 'fade', label: 'Fade Lembut' },
  { id: 'zoom-soft', label: 'Zoom Halus' },
  { id: 'none', label: 'Statis' },
];

const MOOD_THEME_RECOMMENDATIONS: Record<Exclude<MoodId, 'pilihan'>, SurahThemeRecommendation> = {
  ketenangan: {
    themeLabel: 'Ketenangan & Zikir Hati',
    templateId: 'hutan-embun',
    backdropId: 10,
    gradientId: 'embun',
    ambientSound: 'river',
    scrimOpacity: 0.60,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'mist',
    bgMotion: 'pan-slow',
    reason: 'Hutan embun berkabut lembut dan gemericik air menghadirkan rasa damai untuk ayat ketenangan hati.',
  },
  sabar: {
    themeLabel: 'Sabar & Kelapangan',
    templateId: 'malam-zamrud',
    backdropId: 3,
    gradientId: 'zamrud',
    ambientSound: 'rain',
    scrimOpacity: 0.62,
    transitionStyle: 'fade',
    highlightStyle: 'underline',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'rain',
    bgMotion: 'zoom-out',
    reason: 'Kabut pegunungan dan hujan lembut memberi suasana teduh saat menguatkan hati dalam ujian.',
  },
  syukur: {
    themeLabel: 'Syukur & Nikmat',
    templateId: 'zaitun-teduh',
    backdropId: 4,
    gradientId: 'pinus',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    transitionStyle: 'slide-up',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'dust',
    bgMotion: 'zoom-in',
    reason: 'Taman hijau, desau hutan segar, dan pendar cahaya emas selaras dengan pesan syukur atas karunia Allah.',
  },
  doa: {
    themeLabel: 'Doa & Taubat',
    templateId: 'klasik-mihrab',
    backdropId: 0,
    gradientId: 'zamrud',
    ambientSound: 'rain',
    scrimOpacity: 0.64,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'rain',
    bgMotion: 'zoom-in',
    reason: 'Mihrab emas klasik dan rintik hujan lembut membangun kekhusyukan doa dan istighfar.',
  },
  rezeki: {
    themeLabel: 'Rezeki & Tawakal',
    templateId: 'zaitun-teduh',
    backdropId: 7,
    gradientId: 'pinus',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    transitionStyle: 'slide-up',
    highlightStyle: 'bright',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'dust',
    bgMotion: 'pan-slow',
    reason: 'Rimbun zaitun melambangkan keberkahan dan kelapangan rezeki yang terus bertumbuh.',
  },
  cahaya: {
    themeLabel: 'Cahaya & Petunjuk',
    templateId: 'safir-langit',
    backdropId: 5,
    gradientId: 'safir',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    transitionStyle: 'zoom-soft',
    highlightStyle: 'bright',
    cornerOrnament: true,
    progressBarPosition: 'top',
    ambientEffect: 'god-rays',
    bgMotion: 'zoom-in',
    reason: 'Sinar cahaya fajar menembus langit safir memancarkan kesan hidayah dan keagungan Ilahi.',
  },
  orangtua: {
    themeLabel: 'Birrul Walidain & Kasih',
    templateId: 'marjan-hangat',
    backdropId: 6,
    gradientId: 'marjan',
    ambientSound: 'rain',
    scrimOpacity: 0.64,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'vignette-glow',
    bgMotion: 'zoom-out',
    reason: 'Lentera marjan hangat menyentuh sisi lembut bakti dan doa untuk ayah ibu.',
  },
  keluarga: {
    themeLabel: 'Keluarga & Sakinah',
    templateId: 'marjan-hangat',
    backdropId: 6,
    gradientId: 'marjan',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    transitionStyle: 'slide-up',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'dust',
    bgMotion: 'pan-slow',
    reason: 'Nuansa hangat lentera senja menggambarkan rumah tangga yang penuh kasih dan tenteram.',
  },
  akhlak: {
    themeLabel: 'Akhlak Mulia',
    templateId: 'fajar-emas',
    backdropId: 2,
    gradientId: 'fajar',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    transitionStyle: 'slide-up',
    highlightStyle: 'underline',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'dust',
    bgMotion: 'zoom-in',
    reason: 'Kisi zaitun dan nuansa emas hangat menampilkan kesejukan budi pekerti yang luhur.',
  },
  ilmu: {
    themeLabel: 'Ilmu & Semangat Belajar',
    templateId: 'fajar-emas',
    backdropId: 8,
    gradientId: 'fajar',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    transitionStyle: 'slide-up',
    highlightStyle: 'underline',
    cornerOrnament: false,
    progressBarPosition: 'top',
    ambientEffect: 'god-rays',
    bgMotion: 'zoom-in',
    reason: 'Sinar fajar pagi dan atmosfer tenang cocok untuk pengingat belajar dan berkarya.',
  },
  akhirat: {
    themeLabel: 'Muhasabah & Akhirat',
    templateId: 'obsidian-perak',
    backdropId: 9,
    gradientId: 'batu',
    ambientSound: 'ocean',
    scrimOpacity: 0.64,
    transitionStyle: 'zoom-soft',
    highlightStyle: 'bright',
    cornerOrnament: false,
    progressBarPosition: 'top',
    ambientEffect: 'vignette-glow',
    bgMotion: 'zoom-out',
    reason: 'Ombak malam dan kontras perak gelap menonjolkan ketegasan renungan waktu dan akhirat.',
  },
  'pagi-petang': {
    themeLabel: 'Zikir Pagi & Perlindungan',
    templateId: 'safir-langit',
    backdropId: 5,
    gradientId: 'safir',
    ambientSound: 'wind',
    scrimOpacity: 0.60,
    transitionStyle: 'fade',
    highlightStyle: 'bright',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'stars',
    bgMotion: 'pan-slow',
    reason: 'Langit berbintang dan angin sejuk selaras dengan doa penjagaan pagi hingga petang.',
  },
  harapan: {
    themeLabel: 'Harapan & Optimisme',
    templateId: 'senja-terakota',
    backdropId: 11,
    gradientId: 'terakota',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    transitionStyle: 'zoom-soft',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'top',
    ambientEffect: 'god-rays',
    bgMotion: 'zoom-in',
    reason: 'Sinar cakrawala lembah senja menghidupkan keyakinan akan pertolongan Allah.',
  },
  sholat: {
    themeLabel: 'Salat & Kekhusyukan',
    templateId: 'klasik-mihrab',
    backdropId: 0,
    gradientId: 'zamrud',
    ambientSound: 'night',
    scrimOpacity: 0.64,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'vignette-glow',
    bgMotion: 'zoom-in',
    reason: 'Fajar masjid dan hening malam menemani pengingat menjaga salat dan sujud.',
  },
  sedekah: {
    themeLabel: 'Sedekah & Berbagi',
    templateId: 'zaitun-teduh',
    backdropId: 7,
    gradientId: 'pinus',
    ambientSound: 'river',
    scrimOpacity: 0.62,
    transitionStyle: 'slide-up',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'water-ripple',
    bgMotion: 'pan-slow',
    reason: 'Hijau teduh dan riak air mengalir melambangkan pahala berbagi yang tak terputus.',
  },
  jodoh: {
    themeLabel: 'Jodoh & Penyejuk Hati',
    templateId: 'marjan-hangat',
    backdropId: 6,
    gradientId: 'marjan',
    ambientSound: 'wind',
    scrimOpacity: 0.62,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'stars',
    bgMotion: 'zoom-out',
    reason: 'Palet senja marjan yang lembut serasi dengan doa pertemuan dan pasangan terbaik.',
  },
  malam: {
    themeLabel: 'Malam & Tahajud',
    templateId: 'malam-lail',
    backdropId: 13,
    gradientId: 'lail',
    ambientSound: 'night',
    scrimOpacity: 0.62,
    transitionStyle: 'fade',
    highlightStyle: 'bright',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'moonlight',
    bgMotion: 'pan-slow',
    reason: 'Bulan sabit indigo, kerlip bintang, dan sunyi malam diciptakan khusus untuk ayat qiyamul lail.',
  },
  kejujuran: {
    themeLabel: 'Jujur & Amanah',
    templateId: 'kertas-hangat',
    backdropId: 1,
    gradientId: 'perkamen',
    ambientSound: 'wind',
    scrimOpacity: 0.82,
    transitionStyle: 'slide-up',
    highlightStyle: 'underline',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'none',
    bgMotion: 'zoom-out',
    reason: 'Tampilan mushaf hangat menegaskan keteguhan prinsip, amanah, dan keadilan.',
  },
  pemuda: {
    themeLabel: 'Pemuda & Istikamah',
    templateId: 'senja-terakota',
    backdropId: 11,
    gradientId: 'terakota',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    transitionStyle: 'zoom-soft',
    highlightStyle: 'underline',
    cornerOrnament: false,
    progressBarPosition: 'top',
    ambientEffect: 'dust',
    bgMotion: 'zoom-in',
    reason: 'Nuansa lembah senja memberi energi keteguhan langkah bagi generasi yang berhijrah.',
  },
  alam: {
    themeLabel: 'Alam & Tadabbur Semesta',
    templateId: 'hutan-embun',
    backdropId: 10,
    gradientId: 'embun',
    ambientSound: 'forest',
    scrimOpacity: 0.58,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: false,
    progressBarPosition: 'bottom',
    ambientEffect: 'mist',
    bgMotion: 'pan-slow',
    reason: 'Kabut hutan tipis dan desau dedaunan mengajak merenungi tanda kebesaran Sang Pencipta.',
  },
  motivasi: {
    themeLabel: 'Motivasi & Bangkit',
    templateId: 'senja-terakota',
    backdropId: 11,
    gradientId: 'terakota',
    ambientSound: 'dawn',
    scrimOpacity: 0.56,
    transitionStyle: 'zoom-soft',
    highlightStyle: 'bright',
    cornerOrnament: false,
    progressBarPosition: 'top',
    ambientEffect: 'god-rays',
    bgMotion: 'zoom-in',
    reason: 'Sinar fajar terakota menyalakan semangat untuk bangkit dan terus melangkah.',
  },
  healing: {
    themeLabel: 'Luka Hati & Pemulihan',
    templateId: 'samudra-dalam',
    backdropId: 12,
    gradientId: 'samudra',
    ambientSound: 'river',
    scrimOpacity: 0.58,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'water-ripple',
    bgMotion: 'zoom-out',
    reason: 'Riak air telaga biru hening dan gemericik lembut menenangkan jiwa yang sedang lelah atau kecewa.',
  },
  karir: {
    themeLabel: 'Ikhtiar & Kerja Halal',
    templateId: 'fajar-emas',
    backdropId: 8,
    gradientId: 'fajar',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    transitionStyle: 'slide-up',
    highlightStyle: 'underline',
    cornerOrnament: false,
    progressBarPosition: 'top',
    ambientEffect: 'god-rays',
    bgMotion: 'zoom-in',
    reason: 'Sinar fajar emas memberi dorongan produktif dan optimisme saat menjemput rezeki.',
  },
  persahabatan: {
    themeLabel: 'Sahabat & Silaturahmi',
    templateId: 'marjan-hangat',
    backdropId: 2,
    gradientId: 'marjan',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    transitionStyle: 'slide-up',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'dust',
    bgMotion: 'pan-slow',
    reason: 'Aksen hangat dan naungan zaitun selaras dengan indahnya persaudaraan karena Allah.',
  },
  maaf: {
    themeLabel: 'Memaafkan & Ikhlas',
    templateId: 'samudra-dalam',
    backdropId: 12,
    gradientId: 'samudra',
    ambientSound: 'ocean',
    scrimOpacity: 0.60,
    transitionStyle: 'fade',
    highlightStyle: 'bright',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'water-ripple',
    bgMotion: 'zoom-out',
    reason: 'Riak air telaga dan ombak ringan melambangkan hati yang lapang dan mudah memaafkan.',
  },
  kesehatan: {
    themeLabel: 'Kesembuhan & Kekuatan',
    templateId: 'hutan-embun',
    backdropId: 10,
    gradientId: 'embun',
    ambientSound: 'rain',
    scrimOpacity: 0.60,
    transitionStyle: 'fade',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'mist',
    bgMotion: 'zoom-in',
    reason: 'Kabut embun hutan menumbuhkan ketenangan serta harapan kesembuhan.',
  },
};

export function getThemeRecommendationForMood(mood: MoodId): SurahThemeRecommendation {
  if (mood === 'pilihan') {
    return MOOD_THEME_RECOMMENDATIONS.ketenangan;
  }
  return MOOD_THEME_RECOMMENDATIONS[mood] ?? MOOD_THEME_RECOMMENDATIONS.ketenangan;
}

const SURAH_THEME_GROUPS: Array<{
  surahs: number[];
  rec: SurahThemeRecommendation;
}> = [
  {
    surahs: [1, 19, 25, 30, 31, 46, 55, 66],
    rec: {
      themeLabel: 'Rahmat, Keluarga & Kasih Sayang',
      templateId: 'marjan-hangat',
      backdropId: 6,
      gradientId: 'marjan',
      ambientSound: 'forest',
      scrimOpacity: 0.64,
      transitionStyle: 'fade',
      highlightStyle: 'gold',
      cornerOrnament: true,
      progressBarPosition: 'bottom',
      ambientEffect: 'dust',
      bgMotion: 'pan-slow',
      reason: 'Nuansa marjan hangat, lentera senja & suara hutan selaras dengan pesan rahmat dan keluarga.',
    },
  },
  {
    surahs: [18, 24, 36, 48, 53, 87, 91, 93, 97, 112, 113, 114],
    rec: {
      themeLabel: 'Cahaya, Langit & Perlindungan',
      templateId: 'safir-langit',
      backdropId: 5,
      gradientId: 'safir',
      ambientSound: 'wind',
      scrimOpacity: 0.60,
      transitionStyle: 'zoom-soft',
      highlightStyle: 'bright',
      cornerOrnament: true,
      progressBarPosition: 'top',
      ambientEffect: 'stars',
      bgMotion: 'zoom-in',
      reason: 'Palet biru safir, kerlip bintang & angin lembut menggambarkan cahaya dan penjagaan Allah.',
    },
  },
  {
    surahs: [14, 15, 16, 23, 56, 62, 65, 90, 92, 106, 108],
    rec: {
      themeLabel: 'Syukur, Rezeki & Kelapangan',
      templateId: 'zaitun-teduh',
      backdropId: 7,
      gradientId: 'pinus',
      ambientSound: 'forest',
      scrimOpacity: 0.66,
      transitionStyle: 'slide-up',
      highlightStyle: 'gold',
      cornerOrnament: true,
      progressBarPosition: 'bottom',
      ambientEffect: 'dust',
      bgMotion: 'pan-slow',
      reason: 'Hijau zaitun, kebun fajar & desau hutan cocok untuk tema nikmat, syukur, dan keberkahan.',
    },
  },
  {
    surahs: [39, 40, 41, 42, 49, 58, 60, 68, 94, 95, 96, 103],
    rec: {
      themeLabel: 'Motivasi, Ilmu & Akhlak',
      templateId: 'senja-terakota',
      backdropId: 11,
      gradientId: 'terakota',
      ambientSound: 'dawn',
      scrimOpacity: 0.58,
      transitionStyle: 'zoom-soft',
      highlightStyle: 'underline',
      cornerOrnament: false,
      progressBarPosition: 'top',
      ambientEffect: 'god-rays',
      bgMotion: 'zoom-in',
      reason: 'Sinar fajar keemasan menghidupkan semangat kemudahan, ilmu, dan bangkit.',
    },
  },
  {
    surahs: [73, 74, 75, 76],
    rec: {
      themeLabel: 'Malam, Tahajud & Kekhusyukan',
      templateId: 'malam-lail',
      backdropId: 13,
      gradientId: 'lail',
      ambientSound: 'night',
      scrimOpacity: 0.62,
      transitionStyle: 'fade',
      highlightStyle: 'bright',
      cornerOrnament: true,
      progressBarPosition: 'bottom',
      ambientEffect: 'moonlight',
      bgMotion: 'zoom-out',
      reason: 'Bulan sabit indigo, bintang lembut & sunyi malam selaras dengan kekhusyukan salat malam.',
    },
  },
  {
    surahs: [29, 32, 44, 50, 57, 64, 67, 78, 79, 80, 81, 82, 83, 84, 85, 86, 88, 89, 99, 100, 101, 102, 104, 107, 111],
    rec: {
      themeLabel: 'Muhasabah, Pengingat & Akhirat',
      templateId: 'obsidian-perak',
      backdropId: 9,
      gradientId: 'batu',
      ambientSound: 'ocean',
      scrimOpacity: 0.64,
      transitionStyle: 'zoom-soft',
      highlightStyle: 'bright',
      cornerOrnament: false,
      progressBarPosition: 'top',
      ambientEffect: 'vignette-glow',
      bgMotion: 'zoom-out',
      reason: 'Ombak malam & kontras arang perak menonjolkan ketegasan pengingat dan renungan akhirat.',
    },
  },
  {
    surahs: [10, 11, 12, 17, 20, 21, 22, 26, 27, 28, 34, 37, 38, 43, 45, 71, 72, 105],
    rec: {
      themeLabel: 'Kisah Para Nabi & Hikmah',
      templateId: 'kertas-hangat',
      backdropId: 1,
      gradientId: 'perkamen',
      ambientSound: 'wind',
      scrimOpacity: 0.84,
      transitionStyle: 'slide-up',
      highlightStyle: 'underline',
      cornerOrnament: true,
      progressBarPosition: 'bottom',
      ambientEffect: 'dust',
      bgMotion: 'pan-slow',
      reason: 'Tampilan mushaf kertas hangat, butiran cahaya lembut & senja gurun memberi kesan tenang untuk kisah dan hikmah.',
    },
  },
];

export function getSurahThemeRecommendation(surahNumber: number): SurahThemeRecommendation {
  const match = SURAH_THEME_GROUPS.find((g) => g.surahs.includes(surahNumber));
  if (match) return match.rec;

  // Default signature emerald mihrab for foundational/comprehensive surahs (Al-Baqarah, Ali Imran, Ar-Ra'd, etc.)
  return {
    themeLabel: 'Iman, Doa & Ketenangan',
    templateId: 'klasik-mihrab',
    backdropId: 0,
    gradientId: 'zamrud',
    ambientSound: 'rain',
    scrimOpacity: 0.64,
    transitionStyle: 'slide-up',
    highlightStyle: 'gold',
    cornerOrnament: true,
    progressBarPosition: 'bottom',
    ambientEffect: 'rain',
    bgMotion: 'zoom-in',
    reason: 'Bingkai lengkung emas zamrud & rintik hujan menonjolkan kekhusyukan iman, doa, dan zikir.',
  };
}

function refineEffectByTranslationKeywords(
  base: SurahThemeRecommendation,
  translationText?: string
): SurahThemeRecommendation {
  const txt = (translationText || '').toLowerCase();
  if (!txt || txt.length < 8) return base;

  // Deterministic keyword rules so visuals, sound, motion, frame & qari match the real content of the ayah (zero AI)
  if (/\b(hujan|awan|petir|guntur|kilat|tetes|mendung)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'rain',
      ambientSound: 'rain',
      bgMotion: 'zoom-in',
      transitionStyle: 'fade',
      bgFilter: 'cool-night',
      reason: 'Efek rintik hujan & nuansa sejuk disesuaikan otomatis dengan isi ayat tentang hujan/awan.',
    };
  }
  if (/\b(sungai|laut|samudra|ombak|gelombang|telaga|mata air|air yang mengalir|air)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'water-ripple',
      ambientSound: /\b(laut|samudra|ombak|gelombang)\b/.test(txt) ? 'ocean' : 'river',
      bgMotion: 'pan-slow',
      transitionStyle: 'fade',
      bgFilter: 'cool-night',
      reason: 'Efek riak air & suara alam disesuaikan otomatis dengan isi ayat tentang air/laut/sungai.',
    };
  }
  if (/\b(malam|rembulan|bulan|tahajud|qiyamul|gulita|gelap gulita)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'moonlight',
      ambientSound: 'night',
      bgMotion: 'zoom-out',
      transitionStyle: 'fade',
      bgFilter: 'cool-night',
      frameStyleOverride: 'thin',
      reason: 'Efek bulan sabit & hening malam disesuaikan otomatis dengan isi ayat.',
    };
  }
  if (/\b(bintang|langit|cakrawala|planet|orbit|gugusan)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'stars',
      ambientSound: base.ambientSound === 'none' ? 'wind' : base.ambientSound,
      bgMotion: 'zoom-out',
      transitionStyle: 'zoom-soft',
      bgFilter: 'cool-night',
      reason: 'Efek bintang berkelip disesuaikan otomatis dengan isi ayat tentang langit/bintang.',
    };
  }
  if (/\b(ilmu|belajar|bacalah|membaca|pena|hikmah|pewahyuan|wahyu|akal|berpikir|memahami|pengajaran|mengajarkan|tahu|mengetahui)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'god-rays',
      ambientSound: 'dawn',
      bgMotion: 'zoom-in',
      transitionStyle: 'fade',
      highlightStyle: 'gold',
      arabicFont: 'naskh',
      frameStyleOverride: 'geometric',
      bgFilter: 'warm-gold',
      reciterId: 'Husary_128kbps',
      reason: 'Sinar cahaya lembut, khat Naskh & bingkai geometris disesuaikan otomatis untuk ayat ilmu & wahyu.',
    };
  }
  if (/\b(fajar|subuh|matahari|cahaya|sinar|terang benderang|petunjuk|nur|pagi|bangkit)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'god-rays',
      ambientSound: 'dawn',
      bgMotion: 'zoom-in',
      transitionStyle: 'slide-up',
      bgFilter: 'warm-gold',
      reason: 'Efek sinar fajar disesuaikan otomatis dengan isi ayat tentang cahaya/pagi/petunjuk.',
    };
  }
  if (/\b(neraka|kiamat|kubur|hisab|azab|siksa|api yang menyala|demi masa|merugi|sakarat)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'vignette-glow',
      ambientSound: 'ocean',
      bgMotion: 'zoom-out',
      transitionStyle: 'zoom-soft',
      bgFilter: 'mono-elegant',
      frameStyleOverride: 'editorial',
      reciterId: 'Abdul_Basit_Murattal_192kbps',
      reason: 'Efek lentera & bayangan tegas disesuaikan otomatis untuk pengingat akhirat.',
    };
  }
  if (/\b(taman|kebun|hutan|pohon|gunung|angin|embun|lembah|surga|bunga|buah|firdaus)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'mist',
      ambientSound: 'forest',
      bgMotion: 'pan-slow',
      transitionStyle: 'fade',
      bgFilter: 'calm-sepia',
      reason: 'Efek kabut lembut & hutan disesuaikan otomatis dengan isi ayat tentang alam/surga.',
    };
  }
  if (/\b(hati|tenang|tenteram|zikir|mengingat allah|damai|ketenangan|sejuk|penawar)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'vignette-glow',
      ambientSound: 'river',
      bgMotion: 'zoom-out',
      transitionStyle: 'fade',
      bgFilter: 'calm-sepia',
      frameStyleOverride: 'thin',
      reciterId: 'Minshawy_Murattal_128kbps',
      reason: 'Cahaya lentera hangat & alunan sungai disesuaikan otomatis untuk ayat ketenangan hati.',
    };
  }
  if (/\b(sabar|ujian|cobaan|kesulitan|kemudahan|lapang|duka|sedih|jangan takut|bersedih|beban)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'mist',
      ambientSound: 'rain',
      bgMotion: 'pan-slow',
      transitionStyle: 'zoom-soft',
      bgFilter: 'cool-night',
      frameStyleOverride: 'thin',
      reciterId: 'Minshawy_Murattal_128kbps',
      reason: 'Kabut lembut & rintik hujan disesuaikan otomatis untuk ayat kesabaran dan penghiburan.',
    };
  }
  if (/\b(salat|shalat|sujud|rukuk|masjid|kiblat|berpuasa|puasa|ibadah|tahmid|tasbih)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'vignette-glow',
      ambientSound: 'night',
      bgMotion: 'zoom-in',
      transitionStyle: 'slide-up',
      bgFilter: 'mono-elegant',
      frameStyleOverride: 'mihrab',
      reason: 'Bingkai mihrab & cahaya hening disesuaikan otomatis untuk ayat ibadah dan kekhusyukan.',
    };
  }
  if (/\b(ibu|ayah|orang tua|anak|keluarga|pasangan|suami|istri|kasih sayang|menyayangi|berbakti)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'dust',
      ambientSound: 'dawn',
      bgMotion: 'zoom-in',
      transitionStyle: 'fade',
      bgFilter: 'warm-gold',
      frameStyleOverride: 'mihrab',
      reason: 'Butiran cahaya hangat keemasan disesuaikan otomatis untuk ayat keluarga & kasih sayang.',
    };
  }
  if (/\b(syukur|bersyukur|nikmat|rezeki|karunia|nafkah|sedekah|berkah|keberkahan|melimpah)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'god-rays',
      ambientSound: 'forest',
      bgMotion: 'zoom-out',
      transitionStyle: 'slide-up',
      bgFilter: 'warm-gold',
      frameStyleOverride: 'geometric',
      reason: 'Sinar hangat & nuansa alam segar disesuaikan otomatis untuk ayat syukur dan rezeki.',
    };
  }
  if (/\b(doa|berdoa|memohon|ampun|taubat|ampunan|rahmat|mengabulkan|lindungi|tawakal|berserah|ya tuhanku|ya rabb)\b/.test(txt)) {
    return {
      ...base,
      ambientEffect: 'dust',
      ambientSound: 'rain',
      bgMotion: 'zoom-in',
      transitionStyle: 'slide-up',
      bgFilter: 'warm-gold',
      frameStyleOverride: 'mihrab',
      reason: 'Partikel cahaya hangat & hujan tenang disesuaikan otomatis untuk ayat doa dan taubat.',
    };
  }
  return base;
}

function pickSmartReciterAndStyle(
  rec: SurahThemeRecommendation,
  mood?: MoodId,
  translationText?: string
): SurahThemeRecommendation {
  const len = (translationText || '').length;
  // Deterministic pairing of qari vocal mood, Arabic calligraphy, frame & gentle color grade
  let reciterId = rec.reciterId ?? 'Alafasy_128kbps';
  let arabicFont: ArabicFontId = rec.arabicFont ?? 'amiri';
  let frameStyleOverride: FrameStyleOverride = rec.frameStyleOverride ?? 'auto';
  let bgFilter: BgFilterId = rec.bgFilter ?? 'none';
  let playbackRate = rec.playbackRate ?? 1;

  const hasKeywordReciter = Boolean(rec.reciterId);
  const hasKeywordFont = Boolean(rec.arabicFont);
  const hasKeywordFrame = Boolean(rec.frameStyleOverride && rec.frameStyleOverride !== 'auto');
  const hasKeywordFilter = Boolean(rec.bgFilter && rec.bgFilter !== 'none');

  if (mood === 'healing' || mood === 'malam' || mood === 'kesehatan' || mood === 'maaf' || mood === 'sabar') {
    if (!hasKeywordReciter) reciterId = 'Minshawy_Murattal_128kbps';
    if (!hasKeywordFont) arabicFont = 'amiri';
    if (!hasKeywordFrame) frameStyleOverride = 'thin';
    if (!hasKeywordFilter) bgFilter = 'cool-night';
    playbackRate = len > 240 ? 1 : 0.95;
  } else if (mood === 'motivasi' || mood === 'karir' || mood === 'pemuda' || mood === 'harapan') {
    if (!hasKeywordReciter) reciterId = 'Yasser_Ad-Dussary_128kbps';
    if (!hasKeywordFont) arabicFont = 'scheherazade';
    if (!hasKeywordFrame) frameStyleOverride = 'editorial';
    if (!hasKeywordFilter) bgFilter = 'warm-gold';
    playbackRate = 1.05;
  } else if (mood === 'akhirat' || mood === 'sholat' || mood === 'pagi-petang') {
    if (!hasKeywordReciter) reciterId = 'Abdul_Basit_Murattal_192kbps';
    if (!hasKeywordFont) arabicFont = 'amiri';
    if (!hasKeywordFrame) frameStyleOverride = 'mihrab';
    if (!hasKeywordFilter) bgFilter = 'mono-elegant';
    playbackRate = 1;
  } else if (mood === 'kejujuran' || mood === 'ilmu' || mood === 'akhlak') {
    if (!hasKeywordReciter) reciterId = 'Husary_128kbps';
    if (!hasKeywordFont) arabicFont = 'naskh';
    if (!hasKeywordFrame) frameStyleOverride = 'geometric';
    if (!hasKeywordFilter) bgFilter = 'calm-sepia';
    playbackRate = 1;
  } else if (mood === 'doa' || mood === 'orangtua' || mood === 'keluarga' || mood === 'jodoh') {
    if (!hasKeywordReciter) reciterId = 'Alafasy_128kbps';
    if (!hasKeywordFont) arabicFont = 'amiri';
    if (!hasKeywordFrame) frameStyleOverride = 'mihrab';
    if (!hasKeywordFilter) bgFilter = 'warm-gold';
    playbackRate = 0.95;
  } else if (rec.templateId === 'obsidian-perak') {
    if (!hasKeywordReciter) reciterId = 'Abdurrahmaan_As-Sudais_192kbps';
    if (!hasKeywordFont) arabicFont = 'naskh';
    if (!hasKeywordFrame) frameStyleOverride = 'editorial';
    if (!hasKeywordFilter) bgFilter = 'mono-elegant';
  } else if (rec.templateId === 'malam-lail' || rec.templateId === 'samudra-dalam') {
    if (!hasKeywordReciter) reciterId = 'Minshawy_Murattal_128kbps';
    if (!hasKeywordFont) arabicFont = 'amiri';
    if (!hasKeywordFrame) frameStyleOverride = 'mihrab';
    if (!hasKeywordFilter) bgFilter = 'cool-night';
  } else if (rec.templateId === 'kertas-hangat' || rec.templateId === 'fajar-emas') {
    if (!hasKeywordReciter) reciterId = 'Husary_128kbps';
    if (!hasKeywordFont) arabicFont = 'naskh';
    if (!hasKeywordFrame) frameStyleOverride = 'geometric';
    if (!hasKeywordFilter) bgFilter = 'calm-sepia';
  } else if (rec.templateId === 'senja-terakota') {
    if (!hasKeywordReciter) reciterId = 'Yasser_Ad-Dussary_128kbps';
    if (!hasKeywordFont) arabicFont = 'scheherazade';
    if (!hasKeywordFrame) frameStyleOverride = 'editorial';
    if (!hasKeywordFilter) bgFilter = 'warm-gold';
  } else if (rec.templateId === 'klasik-mihrab' || rec.templateId === 'marjan-hangat') {
    if (!hasKeywordReciter) reciterId = 'Alafasy_128kbps';
    if (!hasKeywordFont) arabicFont = 'amiri';
    if (!hasKeywordFrame) frameStyleOverride = 'mihrab';
    if (!hasKeywordFilter) bgFilter = 'warm-gold';
  }

  return {
    ...rec,
    reciterId,
    arabicFont,
    frameStyleOverride,
    bgFilter,
    playbackRate,
  };
}

/**
 * Matches theme, template, backdrop, ambient sound, realistic effect, qari, font,
 * frame & color filter using the ayah's mood first, falling back to surah theme group,
 * then refining via actual Indonesian translation keywords (100% deterministic, zero AI).
 */
export function getAyahThemeRecommendation(
  surahNumber: number,
  _ayahNumber?: number,
  explicitMood?: MoodId,
  translationText?: string
): SurahThemeRecommendation {
  const base =
    explicitMood && explicitMood !== 'pilihan'
      ? getThemeRecommendationForMood(explicitMood)
      : getSurahThemeRecommendation(surahNumber);
  const refined = refineEffectByTranslationKeywords(base, translationText);
  return pickSmartReciterAndStyle(refined, explicitMood, translationText);
}

export function getTemplateById(id: VideoTemplateId): VideoTemplate {
  return VIDEO_TEMPLATES.find((t) => t.id === id) ?? VIDEO_TEMPLATES[0];
}

export function getGradientById(id: string): GradientBackground {
  return GRADIENT_BACKGROUNDS.find((g) => g.id === id) ?? GRADIENT_BACKGROUNDS[0];
}
