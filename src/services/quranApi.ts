import type { ReelAyah } from '../types/quran';
import { CURATED_REELS } from '../data/curatedReels';
import { getGlobalAyahNumber, getSurahMeta } from '../data/surahs';
import {
  getCachedSurah,
  getCachedTafsir,
  setCachedSurah,
  setCachedTafsir,
} from './storage';

interface EquranAyat {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
}

interface EquranResponse {
  data?: {
    nomor: number;
    namaLatin: string;
    nama: string;
    arti: string;
    tempatTurun: string;
    ayat: EquranAyat[];
  };
}

interface EquranTafsirResponse {
  data?: {
    tafsir?: { ayat: number; teks: string }[];
  };
}

interface AlQuranCloudSurahResponse {
  data?: Array<{
    number: number;
    englishName: string;
    ayahs: Array<{
      number: number;
      numberInSurah: number;
      text: string;
      juz: number;
    }>;
  }>;
}

interface AlQuranCloudSearchResponse {
  data?: {
    matches?: Array<{
      number: number;
      numberInSurah: number;
      text: string;
      surah: {
        number: number;
        englishName: string;
        name: string;
      };
    }>;
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 10000, signal?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

const BASMALAH_NORMALIZED = 'بسم الله الرحمن الرحيم';

function normalizeArabicForBasmalahCheck(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingBasmalahIfNeeded(
  surahNumber: number,
  ayahNumber: number,
  arabicText: string
): string {
  // Mushaf: Surah 1 (Al-Fatihah) ayah 1 IS the Basmalah; Surah 9 (At-Taubah) has none.
  // EveryAyah MP3 files for surahs 2..114 ayah 1 do NOT recite the Basmalah, so strip if prepended.
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) return arabicText;
  const trimmed = arabicText.trim();
  const words = trimmed.split(/\s+/);
  if (words.length <= 4) return arabicText;
  const firstFour = normalizeArabicForBasmalahCheck(words.slice(0, 4).join(' '));
  if (firstFour === BASMALAH_NORMALIZED) {
    return words.slice(4).join(' ').trim();
  }
  return arabicText;
}

function mergeCuratedMeta(surahNumber: number, ayahs: ReelAyah[]): ReelAyah[] {
  const curatedMap = new Map<number, ReelAyah>();
  for (const c of CURATED_REELS) {
    if (c.surahNumber === surahNumber) {
      curatedMap.set(c.ayahNumber, c);
    }
  }
  return ayahs.map((a) => {
    const cleanArabic = stripLeadingBasmalahIfNeeded(surahNumber, a.ayahNumber, a.arabic);
    const curated = curatedMap.get(a.ayahNumber);
    if (!curated) {
      return cleanArabic !== a.arabic ? { ...a, arabic: cleanArabic } : a;
    }
    return {
      ...a,
      arabic: cleanArabic,
      mood: a.mood ?? curated.mood,
      tafsirShortId: a.tafsirShortId || curated.tafsirShortId,
    };
  });
}

export async function fetchSurahReels(
  surahNumber: number,
  options?: { signal?: AbortSignal; forceRefresh?: boolean }
): Promise<{ ayahs: ReelAyah[]; fromCache: boolean }> {
  const safeNum = Math.max(1, Math.min(114, surahNumber));
  const cached = !options?.forceRefresh ? getCachedSurah(safeNum) : null;
  if (cached) {
    return { ayahs: mergeCuratedMeta(safeNum, cached), fromCache: true };
  }

  const meta = getSurahMeta(safeNum);

  // Primary: equran.id v2 (official Indonesian translation + Latin transliteration + Arabic)
  // Secondary parallel fetch: English Sahih International from alquran.cloud
  let equranData: EquranResponse['data'] | undefined;
  let enMap: Record<number, { text: string; juz: number; globalNumber: number }> = {};

  const eqPromise = fetchWithTimeout(`https://equran.id/api/v2/surat/${safeNum}`, 10000, options?.signal)
    .then((r) => (r.ok ? r.json() : null))
    .then((json: EquranResponse | null) => json?.data)
    .catch(() => undefined);

  const cloudPromise = fetchWithTimeout(
    `https://api.alquran.cloud/v1/surah/${safeNum}/editions/quran-uthmani,id.indonesian,en.sahih`,
    10000,
    options?.signal
  )
    .then((r) => (r.ok ? r.json() : null))
    .then((json: AlQuranCloudSurahResponse | null) => json?.data)
    .catch(() => undefined);

  const [eqRes, cloudRes] = await Promise.all([eqPromise, cloudPromise]);
  equranData = eqRes;

  const cloudArabic = cloudRes?.[0]?.ayahs;
  const cloudId = cloudRes?.[1]?.ayahs;
  const cloudEn = cloudRes?.[2]?.ayahs;

  if (cloudEn) {
    for (const a of cloudEn) {
      enMap[a.numberInSurah] = {
        text: a.text,
        juz: a.juz,
        globalNumber: a.number,
      };
    }
  }

  let ayahs: ReelAyah[] = [];

  if (equranData?.ayat && equranData.ayat.length > 0) {
    ayahs = equranData.ayat.map((item, idx) => {
      const enInfo = enMap[item.nomorAyat];
      return {
        id: `${safeNum}:${item.nomorAyat}`,
        surahNumber: safeNum,
        ayahNumber: item.nomorAyat,
        globalNumber: enInfo?.globalNumber ?? getGlobalAyahNumber(safeNum, item.nomorAyat),
        surahNameLatin: meta.nameLatin,
        surahNameArabic: meta.nameArabic,
        surahMeaningId: meta.meaningId,
        revelationType: meta.revelationType,
        juz: enInfo?.juz ?? 1,
        arabic: stripLeadingBasmalahIfNeeded(safeNum, item.nomorAyat, item.teksArab),
        transliteration: item.teksLatin,
        translationId: item.teksIndonesia,
        translationEn: enInfo?.text,
        backdropIndex: (safeNum + idx) % 5,
      };
    });
  } else if (cloudArabic && cloudArabic.length > 0) {
    ayahs = cloudArabic.map((item, idx) => {
      const idItem = cloudId?.[idx];
      const enItem = cloudEn?.[idx];
      return {
        id: `${safeNum}:${item.numberInSurah}`,
        surahNumber: safeNum,
        ayahNumber: item.numberInSurah,
        globalNumber: item.number ?? getGlobalAyahNumber(safeNum, item.numberInSurah),
        surahNameLatin: meta.nameLatin,
        surahNameArabic: meta.nameArabic,
        surahMeaningId: meta.meaningId,
        revelationType: meta.revelationType,
        juz: item.juz ?? 1,
        arabic: stripLeadingBasmalahIfNeeded(safeNum, item.numberInSurah, item.text),
        translationId: idItem?.text ?? '',
        translationEn: enItem?.text,
        backdropIndex: (safeNum + idx) % 5,
      };
    });
  }

  if (ayahs.length > 0) {
    const enriched = mergeCuratedMeta(safeNum, ayahs);
    setCachedSurah(safeNum, enriched);
    return { ayahs: enriched, fromCache: false };
  }

  throw new Error('Tidak dapat memuat ayat surah. Periksa koneksi internet Anda.');
}

export async function fetchAyahTafsir(
  surahNumber: number,
  ayahNumber: number,
  signal?: AbortSignal
): Promise<string> {
  const cached = getCachedTafsir(surahNumber);
  if (cached && cached[ayahNumber]) {
    return cached[ayahNumber];
  }

  const res = await fetchWithTimeout(
    `https://equran.id/api/v2/tafsir/${surahNumber}`,
    10000,
    signal
  );
  if (!res.ok) {
    throw new Error('Tafsir belum dapat dimuat saat ini.');
  }

  const json = (await res.json()) as EquranTafsirResponse;
  const list = json?.data?.tafsir ?? [];
  const map: Record<number, string> = {};
  for (const item of list) {
    map[item.ayat] = item.teks;
  }
  setCachedTafsir(surahNumber, map);

  return map[ayahNumber] ?? 'Tafsir lengkap untuk ayat ini belum tersedia.';
}

export async function fetchShortHikmahSummary(
  surahNumber: number,
  ayahNumber: number,
  signal?: AbortSignal
): Promise<string> {
  const full = await fetchAyahTafsir(surahNumber, ayahNumber, signal);
  const cleaned = full.replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.startsWith('Tafsir lengkap untuk ayat ini belum tersedia')) {
    return '';
  }
  const sentences = (cleaned.match(/[^.!?]+[.!?]*/g) ?? [cleaned])
    .map((s) => s.trim())
    .filter(Boolean);
  let summary = sentences[0] ?? cleaned;
  if (summary.length < 75 && sentences[1]) {
    summary = `${summary} ${sentences[1]}`;
  }
  if (summary.length > 165) {
    const cut = summary.slice(0, 162);
    const lastSpace = cut.lastIndexOf(' ');
    summary = `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\s]+$/, '')}…`;
  }
  return summary;
}

export interface SearchAyahHit {
  surahNumber: number;
  ayahNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  snippet: string;
}

export async function searchQuranText(
  query: string,
  signal?: AbortSignal
): Promise<SearchAyahHit[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const encoded = encodeURIComponent(trimmed);
  const res = await fetchWithTimeout(
    `https://api.alquran.cloud/v1/search/${encoded}/all/id.indonesian`,
    9000,
    signal
  );
  if (!res.ok) return [];

  const json = (await res.json()) as AlQuranCloudSearchResponse;
  const matches = json?.data?.matches ?? [];

  return matches.slice(0, 18).map((m) => {
    const meta = getSurahMeta(m.surah.number);
    return {
      surahNumber: m.surah.number,
      ayahNumber: m.numberInSurah,
      surahNameLatin: meta.nameLatin,
      surahNameArabic: meta.nameArabic,
      snippet: m.text,
    };
  });
}
