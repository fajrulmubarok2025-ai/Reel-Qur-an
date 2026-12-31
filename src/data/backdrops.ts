import type { MoodId, SocialPlatformId } from '../types/quran';

export interface ReelBackdrop {
  id: number;
  src: string;
  label: string;
  themeHint: string;
  fallbackGradient: string;
  posterTint: string;
}

export const REEL_BACKDROPS: ReelBackdrop[] = [
  {
    id: 0,
    src: '/src/assets/images/reel_dawn_mosque_1798630061482.jpg',
    label: 'Fajar Masjid',
    themeHint: 'Iman & Doa',
    fallbackGradient: 'linear-gradient(180deg, #0D2229 0%, #0F1D1B 55%, #09100F 100%)',
    posterTint: '#0D2229',
  },
  {
    id: 1,
    src: '/src/assets/images/reel_desert_dusk_1798630059597.jpg',
    label: 'Senja Gurun',
    themeHint: 'Kisah & Hikmah',
    fallbackGradient: 'linear-gradient(180deg, #1E2530 0%, #171819 58%, #0A0D0E 100%)',
    posterTint: '#181E27',
  },
  {
    id: 2,
    src: '/src/assets/images/reel_olive_mashrabiya_1798630062249.jpg',
    label: 'Kisi Zaitun',
    themeHint: 'Ketenangan',
    fallbackGradient: 'linear-gradient(180deg, #16211A 0%, #111815 58%, #090E0C 100%)',
    posterTint: '#141D17',
  },
  {
    id: 3,
    src: '/src/assets/images/reel_mountain_mist_1798630061682.jpg',
    label: 'Kabut Gunung',
    themeHint: 'Sabar & Tadabbur',
    fallbackGradient: 'linear-gradient(180deg, #1E292E 0%, #111B19 58%, #080E0D 100%)',
    posterTint: '#162223',
  },
  {
    id: 4,
    src: '/src/assets/images/reel_garden_rain_1798630062179.jpg',
    label: 'Hujan Taman',
    themeHint: 'Rahmat & Syukur',
    fallbackGradient: 'linear-gradient(180deg, #0E1F1A 0%, #0D1715 58%, #070C0B 100%)',
    posterTint: '#0E1C18',
  },
  {
    id: 5,
    src: '/src/assets/images/reel_night_stars_1798640741184.jpg',
    label: 'Bintang Malam',
    themeHint: 'Cahaya & Perlindungan',
    fallbackGradient: 'linear-gradient(180deg, #061224 0%, #0D2038 58%, #050912 100%)',
    posterTint: '#08172B',
  },
  {
    id: 6,
    src: '/src/assets/images/reel_marjan_lantern_1798640742697.jpg',
    label: 'Lentera Senja',
    themeHint: 'Keluarga & Kasih',
    fallbackGradient: 'linear-gradient(180deg, #241118 0%, #44212C 58%, #150A0E 100%)',
    posterTint: '#2B141C',
  },
  {
    id: 7,
    src: '/src/assets/images/reel_olive_grove_1798640742967.jpg',
    label: 'Rimbun Zaitun',
    themeHint: 'Syukur & Rezeki',
    fallbackGradient: 'linear-gradient(180deg, #17231A 0%, #2B3D2F 58%, #0D140F 100%)',
    posterTint: '#1B281E',
  },
  {
    id: 8,
    src: '/src/assets/images/reel_golden_sunrise_1798640742570.jpg',
    label: 'Sinar Fajar',
    themeHint: 'Harapan & Ilmu',
    fallbackGradient: 'linear-gradient(180deg, #1B1D1F 0%, #3E3323 58%, #14120E 100%)',
    posterTint: '#26221B',
  },
  {
    id: 9,
    src: '/src/assets/images/reel_obsidian_ocean_1798640743278.jpg',
    label: 'Ombak Malam',
    themeHint: 'Muhasabah & Akhirat',
    fallbackGradient: 'linear-gradient(180deg, #0D1014 0%, #1B2027 58%, #07090C 100%)',
    posterTint: '#11151B',
  },
];

export const SOCIAL_PLATFORM_OPTIONS: { id: SocialPlatformId; label: string; short: string }[] = [
  { id: 'instagram', label: 'Instagram', short: 'IG' },
  { id: 'tiktok', label: 'TikTok', short: 'TikTok' },
  { id: 'facebook', label: 'Facebook', short: 'FB' },
  { id: 'youtube', label: 'YouTube', short: 'YT' },
  { id: 'whatsapp', label: 'WhatsApp', short: 'WA' },
];

export const MOOD_OPTIONS: { id: MoodId; label: string; description: string }[] = [
  { id: 'pilihan', label: 'Pilihan', description: 'Ayat-ayat utama untuk tadabbur harian' },
  { id: 'ketenangan', label: 'Ketenangan', description: 'Ayat penguat hati yang gelisah' },
  { id: 'sabar', label: 'Sabar', description: 'Penghiburan saat diuji kesulitan' },
  { id: 'syukur', label: 'Syukur', description: 'Pengingat nikmat & kelapangan' },
  { id: 'doa', label: 'Doa & Taubat', description: 'Doa pilihan & keluasan rahmat' },
  { id: 'rezeki', label: 'Rezeki', description: 'Tawakal & janji kecukupan' },
  { id: 'cahaya', label: 'Cahaya', description: 'Petunjuk hidup & keagungan Ilahi' },
  { id: 'orangtua', label: 'Orang Tua', description: 'Berbakti & doa untuk ayah ibu' },
  { id: 'keluarga', label: 'Keluarga & Cinta', description: 'Sakinah, pasangan & keturunan' },
  { id: 'akhlak', label: 'Akhlak', description: 'Memaafkan, jujur & berbuat baik' },
  { id: 'ilmu', label: 'Ilmu & Semangat', description: 'Belajar, berkarya & terus melangkah' },
  { id: 'akhirat', label: 'Muhasabah', description: 'Pengingat waktu, amal & akhirat' },
  { id: 'pagi-petang', label: 'Pagi & Perlindungan', description: 'Zikir penjagaan & tawakal' },
  { id: 'harapan', label: 'Harapan & Optimis', description: 'Jangan putus asa & yakin pertolongan Allah' },
  { id: 'sholat', label: 'Salat & Khusyuk', description: 'Mendirikan salat, sujud & penguat jiwa' },
  { id: 'sedekah', label: 'Sedekah & Berbagi', description: 'Infak, keberkahan harta & kepedulian' },
  { id: 'jodoh', label: 'Jodoh & Pertemuan', description: 'Pasangan, ketetapan & penyejuk hati' },
  { id: 'malam', label: 'Malam & Tahajud', description: 'Sunyi malam, qiyamul lail & kemuliaan' },
  { id: 'kejujuran', label: 'Jujur & Amanah', description: 'Menjaga lisan, keadilan & menepati janji' },
  { id: 'pemuda', label: 'Hijrah & Pemuda', description: 'Berani berubah baik & menjaga istikamah' },
  { id: 'alam', label: 'Alam & Tadabbur', description: 'Tanda kebesaran Allah di langit & bumi' },
];
