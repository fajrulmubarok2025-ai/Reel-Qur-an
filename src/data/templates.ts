import type { AmbientSoundId, MoodId, VideoTemplateId } from '../types/quran';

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
  reason: string;
}

const MOOD_THEME_RECOMMENDATIONS: Record<Exclude<MoodId, 'pilihan'>, SurahThemeRecommendation> = {
  ketenangan: {
    themeLabel: 'Ketenangan & Zikir Hati',
    templateId: 'hutan-embun',
    backdropId: 10,
    gradientId: 'embun',
    ambientSound: 'river',
    scrimOpacity: 0.60,
    reason: 'Hutan embun berkabut dan gemericik air menghadirkan rasa damai untuk ayat ketenangan hati.',
  },
  sabar: {
    themeLabel: 'Sabar & Kelapangan',
    templateId: 'malam-zamrud',
    backdropId: 3,
    gradientId: 'zamrud',
    ambientSound: 'rain',
    scrimOpacity: 0.62,
    reason: 'Kabut pegunungan dan hujan lembut memberi suasana teduh saat menguatkan hati dalam ujian.',
  },
  syukur: {
    themeLabel: 'Syukur & Nikmat',
    templateId: 'zaitun-teduh',
    backdropId: 4,
    gradientId: 'pinus',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    reason: 'Taman hijau dan desau hutan segar selaras dengan pesan syukur atas karunia Allah.',
  },
  doa: {
    themeLabel: 'Doa & Taubat',
    templateId: 'klasik-mihrab',
    backdropId: 0,
    gradientId: 'zamrud',
    ambientSound: 'rain',
    scrimOpacity: 0.64,
    reason: 'Mihrab emas klasik dan rintik hujan lembut membangun kekhusyukan doa dan istighfar.',
  },
  rezeki: {
    themeLabel: 'Rezeki & Tawakal',
    templateId: 'zaitun-teduh',
    backdropId: 7,
    gradientId: 'pinus',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    reason: 'Rimbun zaitun melambangkan keberkahan dan kelapangan rezeki yang terus bertumbuh.',
  },
  cahaya: {
    themeLabel: 'Cahaya & Petunjuk',
    templateId: 'safir-langit',
    backdropId: 5,
    gradientId: 'safir',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    reason: 'Bintang malam safir dan fajar tenang memancarkan kesan hidayah dan keagungan Ilahi.',
  },
  orangtua: {
    themeLabel: 'Birrul Walidain & Kasih',
    templateId: 'marjan-hangat',
    backdropId: 6,
    gradientId: 'marjan',
    ambientSound: 'rain',
    scrimOpacity: 0.64,
    reason: 'Lentera marjan hangat menyentuh sisi lembut bakti dan doa untuk ayah ibu.',
  },
  keluarga: {
    themeLabel: 'Keluarga & Sakinah',
    templateId: 'marjan-hangat',
    backdropId: 6,
    gradientId: 'marjan',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    reason: 'Nuansa hangat lentera senja menggambarkan rumah tangga yang penuh kasih dan tenteram.',
  },
  akhlak: {
    themeLabel: 'Akhlak Mulia',
    templateId: 'fajar-emas',
    backdropId: 2,
    gradientId: 'fajar',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    reason: 'Kisi zaitun dan nuansa emas hangat menampilkan kesejukan budi pekerti yang luhur.',
  },
  ilmu: {
    themeLabel: 'Ilmu & Semangat Belajar',
    templateId: 'fajar-emas',
    backdropId: 8,
    gradientId: 'fajar',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    reason: 'Sinar fajar pagi dan atmosfer tenang cocok untuk pengingat belajar dan berkarya.',
  },
  akhirat: {
    themeLabel: 'Muhasabah & Akhirat',
    templateId: 'obsidian-perak',
    backdropId: 9,
    gradientId: 'batu',
    ambientSound: 'ocean',
    scrimOpacity: 0.64,
    reason: 'Ombak malam dan kontras perak gelap menonjolkan ketegasan renungan waktu dan akhirat.',
  },
  'pagi-petang': {
    themeLabel: 'Zikir Pagi & Perlindungan',
    templateId: 'safir-langit',
    backdropId: 5,
    gradientId: 'safir',
    ambientSound: 'wind',
    scrimOpacity: 0.60,
    reason: 'Langit berbintang dan angin sejuk selaras dengan doa penjagaan pagi hingga petang.',
  },
  harapan: {
    themeLabel: 'Harapan & Optimisme',
    templateId: 'senja-terakota',
    backdropId: 11,
    gradientId: 'terakota',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    reason: 'Cahaya cakrawala lembah senja menghidupkan keyakinan akan pertolongan Allah.',
  },
  sholat: {
    themeLabel: 'Salat & Kekhusyukan',
    templateId: 'klasik-mihrab',
    backdropId: 0,
    gradientId: 'zamrud',
    ambientSound: 'night',
    scrimOpacity: 0.64,
    reason: 'Fajar masjid dan hening malam menemani pengingat menjaga salat dan sujud.',
  },
  sedekah: {
    themeLabel: 'Sedekah & Berbagi',
    templateId: 'zaitun-teduh',
    backdropId: 7,
    gradientId: 'pinus',
    ambientSound: 'river',
    scrimOpacity: 0.62,
    reason: 'Hijau teduh dan aliran air mengalir melambangkan pahala berbagi yang tak terputus.',
  },
  jodoh: {
    themeLabel: 'Jodoh & Penyejuk Hati',
    templateId: 'marjan-hangat',
    backdropId: 6,
    gradientId: 'marjan',
    ambientSound: 'wind',
    scrimOpacity: 0.62,
    reason: 'Palet senja marjan yang lembut serasi dengan doa pertemuan dan pasangan terbaik.',
  },
  malam: {
    themeLabel: 'Malam & Tahajud',
    templateId: 'malam-lail',
    backdropId: 13,
    gradientId: 'lail',
    ambientSound: 'night',
    scrimOpacity: 0.62,
    reason: 'Serambi bulan indigo dan sunyi malam diciptakan khusus untuk ayat qiyamul lail.',
  },
  kejujuran: {
    themeLabel: 'Jujur & Amanah',
    templateId: 'kertas-hangat',
    backdropId: 1,
    gradientId: 'perkamen',
    ambientSound: 'wind',
    scrimOpacity: 0.82,
    reason: 'Tampilan mushaf hangat menegaskan keteguhan prinsip, amanah, dan keadilan.',
  },
  pemuda: {
    themeLabel: 'Pemuda & Istikamah',
    templateId: 'senja-terakota',
    backdropId: 11,
    gradientId: 'terakota',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    reason: 'Nuansa lembah senja memberi energi keteguhan langkah bagi generasi yang berhijrah.',
  },
  alam: {
    themeLabel: 'Alam & Tadabbur Semesta',
    templateId: 'hutan-embun',
    backdropId: 10,
    gradientId: 'embun',
    ambientSound: 'forest',
    scrimOpacity: 0.58,
    reason: 'Hutan berkabut dan desau dedaunan mengajak merenungi tanda kebesaran Sang Pencipta.',
  },
  motivasi: {
    themeLabel: 'Motivasi & Bangkit',
    templateId: 'senja-terakota',
    backdropId: 11,
    gradientId: 'terakota',
    ambientSound: 'dawn',
    scrimOpacity: 0.56,
    reason: 'Lembah senja terakota dan fajar tenang menyalakan semangat untuk terus melangkah.',
  },
  healing: {
    themeLabel: 'Luka Hati & Pemulihan',
    templateId: 'samudra-dalam',
    backdropId: 12,
    gradientId: 'samudra',
    ambientSound: 'river',
    scrimOpacity: 0.58,
    reason: 'Tepi telaga biru hening dan gemericik air menenangkan jiwa yang sedang lelah atau kecewa.',
  },
  karir: {
    themeLabel: 'Ikhtiar & Kerja Halal',
    templateId: 'fajar-emas',
    backdropId: 8,
    gradientId: 'fajar',
    ambientSound: 'dawn',
    scrimOpacity: 0.58,
    reason: 'Sinar fajar emas memberi dorongan produktif dan optimisme saat menjemput rezeki.',
  },
  persahabatan: {
    themeLabel: 'Sahabat & Silaturahmi',
    templateId: 'marjan-hangat',
    backdropId: 2,
    gradientId: 'marjan',
    ambientSound: 'forest',
    scrimOpacity: 0.62,
    reason: 'Aksen hangat dan naungan zaitun selaras dengan indahnya persaudaraan karena Allah.',
  },
  maaf: {
    themeLabel: 'Memaafkan & Ikhlas',
    templateId: 'samudra-dalam',
    backdropId: 12,
    gradientId: 'samudra',
    ambientSound: 'ocean',
    scrimOpacity: 0.60,
    reason: 'Hamparan air telaga dan ombak ringan melambangkan hati yang lapang dan mudah memaafkan.',
  },
  kesehatan: {
    themeLabel: 'Kesembuhan & Kekuatan',
    templateId: 'hutan-embun',
    backdropId: 10,
    gradientId: 'embun',
    ambientSound: 'rain',
    scrimOpacity: 0.60,
    reason: 'Udara hutan embun dan hujan lembut menumbuhkan ketenangan serta harapan kesembuhan.',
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
      reason: 'Palet biru safir, bintang malam & angin lembut menggambarkan cahaya dan penjagaan Allah.',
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
      reason: 'Lembah senja keemasan dan fajar tenang menghidupkan semangat kemudahan, ilmu, dan bangkit.',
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
      reason: 'Serambi bulan indigo & sunyi malam selaras dengan kekhusyukan salat malam dan doa.',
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
      reason: 'Tampilan mushaf kertas hangat & senja gurun memberi kesan tenang untuk kisah dan hikmah.',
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
    reason: 'Bingkai lengkung emas zamrud & rintik hujan menonjolkan kekhusyukan iman, doa, dan zikir.',
  };
}

/**
 * Matches theme, template, backdrop, AND ambient sound using the specific ayah's mood
 * first (when curated or explicitly provided), falling back to the surah-level recommendation.
 */
export function getAyahThemeRecommendation(
  surahNumber: number,
  _ayahNumber?: number,
  explicitMood?: MoodId
): SurahThemeRecommendation {
  if (explicitMood && explicitMood !== 'pilihan') {
    return getThemeRecommendationForMood(explicitMood);
  }
  return getSurahThemeRecommendation(surahNumber);
}

export function getTemplateById(id: VideoTemplateId): VideoTemplate {
  return VIDEO_TEMPLATES.find((t) => t.id === id) ?? VIDEO_TEMPLATES[0];
}

export function getGradientById(id: string): GradientBackground {
  return GRADIENT_BACKGROUNDS.find((g) => g.id === id) ?? GRADIENT_BACKGROUNDS[0];
}
