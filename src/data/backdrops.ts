import type { MoodId } from '../types/quran';

export interface ReelBackdrop {
  id: number;
  src: string;
  label: string;
  fallbackGradient: string;
  posterTint: string;
}

export const REEL_BACKDROPS: ReelBackdrop[] = [
  {
    id: 0,
    src: '/src/assets/images/reel_dawn_mosque_1798630061482.jpg',
    label: 'Fajar Masjid',
    fallbackGradient: 'linear-gradient(180deg, #0D2229 0%, #0F1D1B 55%, #09100F 100%)',
    posterTint: '#0D2229',
  },
  {
    id: 1,
    src: '/src/assets/images/reel_desert_dusk_1798630059597.jpg',
    label: 'Senja Gurun',
    fallbackGradient: 'linear-gradient(180deg, #1E2530 0%, #171819 58%, #0A0D0E 100%)',
    posterTint: '#181E27',
  },
  {
    id: 2,
    src: '/src/assets/images/reel_olive_mashrabiya_1798630062249.jpg',
    label: 'Kisi Zaitun',
    fallbackGradient: 'linear-gradient(180deg, #16211A 0%, #111815 58%, #090E0C 100%)',
    posterTint: '#141D17',
  },
  {
    id: 3,
    src: '/src/assets/images/reel_mountain_mist_1798630061682.jpg',
    label: 'Kabut Pegunungan',
    fallbackGradient: 'linear-gradient(180deg, #1E292E 0%, #111B19 58%, #080E0D 100%)',
    posterTint: '#162223',
  },
  {
    id: 4,
    src: '/src/assets/images/reel_garden_rain_1798630062179.jpg',
    label: 'Hujan Taman',
    fallbackGradient: 'linear-gradient(180deg, #0E1F1A 0%, #0D1715 58%, #070C0B 100%)',
    posterTint: '#0E1C18',
  },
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
];
