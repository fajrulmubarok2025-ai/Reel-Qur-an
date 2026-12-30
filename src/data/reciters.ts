import type { Reciter } from '../types/quran';

export const RECITERS: Reciter[] = [
  {
    id: 'Alafasy_128kbps',
    name: 'Mishary Rashid Alafasy',
    style: 'Murattal',
    origin: 'Kuwait',
  },
  {
    id: 'Husary_128kbps',
    name: 'Mahmoud Khalil Al-Husary',
    style: 'Tartil Klasik',
    origin: 'Mesir',
  },
  {
    id: 'Abdul_Basit_Murattal_192kbps',
    name: 'Abdul Basit Abdus Samad',
    style: 'Murattal',
    origin: 'Mesir',
  },
  {
    id: 'Abdurrahmaan_As-Sudais_192kbps',
    name: 'Abdurrahman As-Sudais',
    style: 'Imam Haram',
    origin: 'Arab Saudi',
  },
  {
    id: 'Minshawy_Murattal_128kbps',
    name: 'Muhammad Siddiq Al-Minshawi',
    style: 'Murattal Syahdu',
    origin: 'Mesir',
  },
  {
    id: 'Yasser_Ad-Dussary_128kbps',
    name: 'Yasser Al-Dosari',
    style: 'Murattal',
    origin: 'Arab Saudi',
  },
];

// Uses EveryAyah.com which returns Access-Control-Allow-Origin: * so Web Audio decodeAudioData
// and MediaRecorder video export work reliably without CORS failures.
export function getAudioUrl(
  reciterId: string,
  surahNumber: number,
  ayahNumber: number
): string {
  const safeReciter = RECITERS.some((r) => r.id === reciterId)
    ? reciterId
    : RECITERS[0].id;
  const sss = String(Math.max(1, Math.min(114, Math.floor(surahNumber)))).padStart(3, '0');
  const aaa = String(Math.max(1, Math.floor(ayahNumber))).padStart(3, '0');
  return `https://everyayah.com/data/${safeReciter}/${sss}${aaa}.mp3`;
}

export function getReciterById(id: string): Reciter {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}
