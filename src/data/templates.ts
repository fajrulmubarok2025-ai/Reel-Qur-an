import type { VideoTemplateId } from '../types/quran';

export interface VideoTemplate {
  id: VideoTemplateId;
  name: string;
  description: string;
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
    id: 'fajar-emas',
    name: 'Fajar Emas',
    description: 'Nuansa hangat saat subuh dan tadabbur pagi',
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
  { id: 'malam', label: 'Malam Tenang', stops: ['#08111A', '#0F2233', '#152C3D'] },
  { id: 'fajar', label: 'Fajar Lembut', stops: ['#1A1C24', '#38302E', '#6B523B'] },
  { id: 'pinus', label: 'Hutan Pinus', stops: ['#0C1612', '#172A22', '#213D31'] },
  { id: 'perkamen', label: 'Perkamen', stops: ['#F5EFE2', '#EDE4D2', '#E2D6BE'] },
  { id: 'batu', label: 'Abu Halus', stops: ['#1A1D1E', '#262B2C', '#141718'] },
];

export function getTemplateById(id: VideoTemplateId): VideoTemplate {
  return VIDEO_TEMPLATES.find((t) => t.id === id) ?? VIDEO_TEMPLATES[0];
}

export function getGradientById(id: string): GradientBackground {
  return GRADIENT_BACKGROUNDS.find((g) => g.id === id) ?? GRADIENT_BACKGROUNDS[0];
}
