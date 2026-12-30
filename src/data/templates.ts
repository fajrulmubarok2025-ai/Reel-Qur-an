import type { VideoTemplateId } from '../types/quran';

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
  { id: 'perkamen', label: 'Perkamen', stops: ['#F5EFE2', '#EDE4D2', '#E2D6BE'] },
  { id: 'batu', label: 'Abu Halus', stops: ['#1A1D1E', '#262B2C', '#141718'] },
];

export interface SurahThemeRecommendation {
  themeLabel: string;
  templateId: VideoTemplateId;
  backdropId: number;
  gradientId: string;
  scrimOpacity: number;
  reason: string;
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
      scrimOpacity: 0.64,
      reason: 'Nuansa marjan hangat & lentera senja selaras dengan pesan rahmat, keluarga, dan kelembutan kasih.',
    },
  },
  {
    surahs: [18, 24, 36, 48, 53, 87, 91, 93, 97, 112, 113, 114],
    rec: {
      themeLabel: 'Cahaya, Langit & Perlindungan',
      templateId: 'safir-langit',
      backdropId: 5,
      gradientId: 'safir',
      scrimOpacity: 0.60,
      reason: 'Palet biru safir & bintang malam menggambarkan cahaya, ketenangan, dan penjagaan Allah.',
    },
  },
  {
    surahs: [14, 15, 16, 23, 56, 65, 90, 92, 106, 108],
    rec: {
      themeLabel: 'Syukur, Rezeki & Kelapangan',
      templateId: 'zaitun-teduh',
      backdropId: 7,
      gradientId: 'pinus',
      scrimOpacity: 0.66,
      reason: 'Hijau zaitun & kebun fajar yang teduh cocok untuk tema nikmat, syukur, dan keberkahan rezeki.',
    },
  },
  {
    surahs: [39, 40, 41, 42, 49, 58, 60, 68, 94, 96, 103],
    rec: {
      themeLabel: 'Harapan, Ilmu & Akhlak',
      templateId: 'fajar-emas',
      backdropId: 8,
      gradientId: 'fajar',
      scrimOpacity: 0.58,
      reason: 'Sinar fajar keemasan menghidupkan pesan kemudahan, semangat ilmu, dan keluhuran budi.',
    },
  },
  {
    surahs: [29, 32, 44, 50, 57, 67, 73, 74, 75, 76, 78, 79, 80, 81, 82, 83, 84, 85, 86, 88, 89, 99, 100, 101, 102, 104, 107, 111],
    rec: {
      themeLabel: 'Muhasabah, Pengingat & Akhirat',
      templateId: 'obsidian-perak',
      backdropId: 9,
      gradientId: 'batu',
      scrimOpacity: 0.64,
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
      scrimOpacity: 0.84,
      reason: 'Tampilan mushaf kertas hangat & senja gurun memberi kesan tenang untuk kisah dan hikmah sejarah.',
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
    scrimOpacity: 0.64,
    reason: 'Bingkai lengkung emas zamrud menonjolkan kekhusyukan ayat-ayat iman, doa, dan zikir.',
  };
}

export function getTemplateById(id: VideoTemplateId): VideoTemplate {
  return VIDEO_TEMPLATES.find((t) => t.id === id) ?? VIDEO_TEMPLATES[0];
}

export function getGradientById(id: string): GradientBackground {
  return GRADIENT_BACKGROUNDS.find((g) => g.id === id) ?? GRADIENT_BACKGROUNDS[0];
}
