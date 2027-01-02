import { getCompletePassageForAyah, getCuratedMoodForAyah } from '../data/curatedReels';
import type { CaptionPlatform, MoodId, ReelAyah, RenderHistoryItem } from '../types/quran';

function toArabicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('');
}

const THEME_HOOKS: Partial<Record<MoodId, string>> = {
  ketenangan: 'Berhenti sejenak, tenangkan hatimu dengan ayat ini…',
  sabar: 'Kalau hari ini terasa berat, ingat janji Allah ini…',
  syukur: 'Sudahkah kita bersyukur atas nikmat kecil hari ini?',
  doa: 'Amalkan doa indah ini dengan penuh keyakinan…',
  rezeki: 'Rezekimu tidak akan pernah tertukar…',
  cahaya: 'Ketika hidup terasa gelap, kembalilah kepada cahaya-Nya…',
  orangtua: 'Jangan lupa selipkan doa ini untuk ayah & ibu hari ini…',
  keluarga: 'Resep keluarga sakinah yang penuh kasih sayang…',
  akhlak: 'Indahnya akhlak yang diajarkan langsung dalam Al-Qur’an…',
  ilmu: 'Satu pengingat penting agar terus semangat belajar…',
  akhirat: 'Dunia hanya singgah, mari renungkan ayat pengingat ini…',
  'pagi-petang': 'Bentengi harimu dengan zikir perlindungan ini…',
  harapan: 'Jangan pernah menyerah, pertolongan Allah itu dekat…',
  sholat: 'Ketika hati gelisah, perbaiki kembali salat kita…',
  sedekah: 'Harta yang dibagikan tidak pernah benar-benar berkurang…',
  jodoh: 'Untukmu yang sedang menanti pasangan terbaik…',
  malam: 'Dalam sunyi malam, doa paling lembut sedang didengar…',
  kejujuran: 'Pengingat menjaga lisan, amanah, dan kejujuran…',
  pemuda: 'Tetap teguh melangkah di jalan kebaikan…',
  alam: 'Luangkan sejenak untuk merenungi kebesaran Sang Pencipta…',
  motivasi: 'Bangkit lagi, Allah melihat setiap usahamu…',
  healing: 'Untuk hati yang sedang lelah, kecewa, atau merasa sendiri…',
  karir: 'Semangat menjemput rezeki halal & penuh keberkahan…',
  persahabatan: 'Pilih sahabat yang membawamu makin dekat kepada kebaikan…',
  maaf: 'Belajar berlapang dada & memaafkan agar hati tenang…',
  kesehatan: 'Doa & penguat hati bagi yang sedang diuji sakit…',
};

const THEME_HASHTAGS: Partial<Record<MoodId, string[]>> = {
  ketenangan: ['ketenanganhati', 'zikirharian', 'penenanghati'],
  sabar: ['sabar', 'pengingatdiri', 'tetapkuat'],
  syukur: ['syukur', 'alhamdulillah', 'nikmatallah'],
  doa: ['doaharian', 'doapilihan', 'taubat'],
  rezeki: ['rezekiberkah', 'tawakal', 'ikhtiar'],
  cahaya: ['hidayah', 'cahayaislam', 'tadabbur'],
  orangtua: ['doaorangtua', 'birrulwalidain', 'ayahibu'],
  keluarga: ['keluargasakinah', 'nasihatpernikahan', 'rumahtanggaislami'],
  akhlak: ['akhlakmulia', 'adabislam', 'kebaikan'],
  ilmu: ['semangatbelajar', 'ilmuislam', 'nasihatislami'],
  akhirat: ['muhasabah', 'pengingatakhirat', 'selfreminder'],
  'pagi-petang': ['zikirpagi', 'zikirpetang', 'doaperlindungan'],
  harapan: ['harapan', 'optimis', 'pertolonganallah'],
  sholat: ['sholat', 'jagasholat', 'khusyuk'],
  sedekah: ['sedekah', 'berbagi', 'infak'],
  jodoh: ['jodohhalal', 'penyejukhati', 'doajodoh'],
  malam: ['tahajud', 'qiyamullail', 'doamalam'],
  kejujuran: ['jujur', 'amanah', 'jagalisanku'],
  pemuda: ['hijrah', 'istikamah', 'pemudahijrah'],
  alam: ['tadabburalam', 'keagunganallah', 'ciptaanallah'],
  motivasi: ['motivasiislami', 'bangkitlagi', 'semangathidup'],
  healing: ['healingquran', 'obatgelisah', 'kuatkanhati'],
  karir: ['ikhtiarkerja', 'rezekihalal', 'etoskerja'],
  persahabatan: ['sahabathijrah', 'silaturahmi', 'persaudaraan'],
  maaf: ['memaafkan', 'ikhlas', 'lapangdada'],
  kesehatan: ['doakesembuhan', 'syafakallah', 'penguatjiwa'],
};

const COMPACT_MOOD_TITLES: Partial<Record<MoodId, string>> = {
  ketenangan: 'Ketenangan Hati',
  sabar: 'Penguat Sabar',
  syukur: 'Indahnya Syukur',
  doa: 'Doa Pilihan',
  rezeki: 'Rezeki & Tawakal',
  cahaya: 'Cahaya Hidayah',
  orangtua: 'Doa Orang Tua',
  keluarga: 'Keluarga Sakinah',
  akhlak: 'Akhlak Mulia',
  ilmu: 'Cahaya Ilmu',
  akhirat: 'Pengingat Akhirat',
  'pagi-petang': 'Zikir Pelindung',
  harapan: 'Pertolongan Allah',
  sholat: 'Penjaga Salat',
  sedekah: 'Keutamaan Sedekah',
  jodoh: 'Doa Jodoh',
  malam: 'Doa Sunyi Malam',
  kejujuran: 'Jaga Amanah',
  pemuda: 'Istikamah',
  alam: 'Tadabbur Alam',
  motivasi: 'Bangkit Lagi',
  healing: 'Obat Hati',
  karir: 'Rezeki Halal',
  persahabatan: 'Sahabat Kebaikan',
  maaf: 'Lapang Dada',
  kesehatan: 'Doa Kesembuhan',
};

export const YOUTUBE_SHORTS_TITLE_LIMIT = 100;

export function getPlatformCaptionLimit(platform: CaptionPlatform): number {
  if (platform === 'shorts') return 5000;
  if (platform === 'whatsapp') return 4096;
  return 2200;
}

export function sanitizeSingleLineTitle(raw: string, maxLen = YOUTUBE_SHORTS_TITLE_LIMIT): string {
  const normalized = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (normalized.length <= maxLen) return normalized;
  const sliced = normalized.slice(0, maxLen).trim();
  const lastSpace = sliced.lastIndexOf(' ');
  const safe = lastSpace > Math.floor(maxLen * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  return safe.replace(/[\s·|—\-,.;:]+$/, '').trim();
}

export function getThemeHookSuggestion(mood?: MoodId): string {
  if (!mood || mood === 'pilihan') {
    return 'Berhenti sejenak, renungkan pesan indah ini…';
  }
  return THEME_HOOKS[mood] ?? 'Berhenti sejenak, renungkan pesan indah ini…';
}

export function getThemeHashtags(mood?: MoodId, platform: CaptionPlatform = 'instagram'): string[] {
  const moodTags = (mood && mood !== 'pilihan' ? THEME_HASHTAGS[mood] : undefined) ?? [
    'tadabburquran',
    'pengingatdiri',
  ];
  const base =
    platform === 'shorts'
      ? ['Shorts', 'Quran', 'Murottal', 'DakwahSingkat']
      : platform === 'tiktok'
        ? ['quran', 'murottal', 'ayatharian', 'fypislami']
        : ['ReelQuran', 'Murottal', 'AyatHarian', 'ReelsIslami'];
  return Array.from(new Set([...base, ...moodTags]));
}

function buildReferenceLabel(ayahs: ReelAyah[]): string {
  const first = ayahs[0];
  if (!first) return '';
  const sameSurah = ayahs.every((a) => a.surahNumber === first.surahNumber);
  const isContiguous =
    sameSurah &&
    ayahs.every((a, i) => i === 0 || a.ayahNumber === ayahs[i - 1].ayahNumber + 1);
  if (sameSurah) {
    if (isContiguous) {
      return `QS. ${first.surahNameLatin}: ${
        ayahs.length === 1
          ? first.ayahNumber
          : `${first.ayahNumber}–${ayahs[ayahs.length - 1].ayahNumber}`
      }`;
    }
    return `QS. ${first.surahNameLatin}: ${ayahs.map((a) => a.ayahNumber).join(', ')}`;
  }
  return Array.from(new Set(ayahs.map((a) => `${a.surahNameLatin} ${a.ayahNumber}`))).join(' · ');
}

function composeShortsTitle(params: {
  ref: string;
  surahNameLatin: string;
  reciterName: string;
  hookTitle?: string;
  partNumber?: number;
}): string {
  const { ref, surahNameLatin, reciterName, hookTitle, partNumber } = params;
  const partPrefix = partNumber && partNumber > 0 ? `Part ${partNumber} · ` : '';
  const cleanRef = sanitizeSingleLineTitle(ref, 60);
  const cleanQari = sanitizeSingleLineTitle(reciterName.replace(/\([^)]*\)/g, ''), 32);
  const cleanHook = hookTitle ? sanitizeSingleLineTitle(hookTitle, 38) : '';
  const surahTag = surahNameLatin.replace(/[^A-Za-z0-9]/g, '');
  const tagBoth = surahTag ? `#Shorts #${surahTag}` : '#Shorts';
  const tagCore = '#Shorts';

  const candidates = [
    cleanHook && cleanQari
      ? `${partPrefix}${cleanHook} · ${cleanRef} | ${cleanQari} ${tagBoth}`
      : '',
    cleanHook && cleanQari
      ? `${partPrefix}${cleanHook} · ${cleanRef} | ${cleanQari} ${tagCore}`
      : '',
    cleanQari ? `${partPrefix}${cleanRef} | ${cleanQari} ${tagBoth}` : '',
    cleanQari ? `${partPrefix}${cleanRef} | ${cleanQari} ${tagCore}` : '',
    cleanHook ? `${partPrefix}${cleanHook} · ${cleanRef} ${tagBoth}` : '',
    `${partPrefix}${cleanRef} ${tagBoth}`,
    `${partPrefix}${cleanRef} ${tagCore}`,
  ].filter(Boolean);

  for (const candidate of candidates) {
    const clean = candidate.replace(/\s+/g, ' ').trim();
    if (clean.length <= YOUTUBE_SHORTS_TITLE_LIMIT) {
      return clean;
    }
  }

  // Final hard guard: preserve #Shorts and never exceed 100 chars
  const suffix = ` ${tagCore}`;
  const head = sanitizeSingleLineTitle(
    `${partPrefix}${cleanRef}`,
    YOUTUBE_SHORTS_TITLE_LIMIT - suffix.length
  );
  return `${head}${suffix}`.slice(0, YOUTUBE_SHORTS_TITLE_LIMIT).trim();
}

export function buildYouTubeShortsTitle(options: {
  ayahs: ReelAyah[];
  reciterName: string;
  mood?: MoodId;
  partNumber?: number;
}): string {
  const { ayahs, reciterName, mood, partNumber } = options;
  if (ayahs.length === 0) return 'Reel Quran #Shorts';
  const first = ayahs[0];
  const sameSurah = ayahs.every((a) => a.surahNumber === first.surahNumber);
  const ref = buildReferenceLabel(ayahs);
  const passage = sameSurah ? getCompletePassageForAyah(first.surahNumber, first.ayahNumber) : null;
  const resolvedMood = mood ?? passage?.mood ?? first.mood ?? getCuratedMoodForAyah(first.surahNumber, first.ayahNumber);
  const hookTitle =
    passage?.title && passage.title.length <= 36
      ? passage.title
      : resolvedMood
        ? COMPACT_MOOD_TITLES[resolvedMood]
        : undefined;

  return composeShortsTitle({
    ref,
    surahNameLatin: first.surahNameLatin,
    reciterName,
    hookTitle,
    partNumber,
  });
}

export function buildYouTubeShortsTitleFromMeta(params: {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  surahNameLatin: string;
  reciterName: string;
  mood?: MoodId;
  partNumber?: number;
}): string {
  const { surahNumber, startAyah, endAyah, surahNameLatin, reciterName, mood, partNumber } = params;
  const ref =
    startAyah === endAyah
      ? `QS. ${surahNameLatin}: ${startAyah}`
      : `QS. ${surahNameLatin}: ${startAyah}–${endAyah}`;
  const passage = getCompletePassageForAyah(surahNumber, startAyah);
  const resolvedMood = mood ?? passage?.mood ?? getCuratedMoodForAyah(surahNumber, startAyah);
  const hookTitle =
    passage?.title && passage.title.length <= 36
      ? passage.title
      : resolvedMood
        ? COMPACT_MOOD_TITLES[resolvedMood]
        : undefined;

  return composeShortsTitle({
    ref,
    surahNameLatin,
    reciterName,
    hookTitle,
    partNumber,
  });
}

export function getYouTubeDescriptionFromHistory(item: RenderHistoryItem): string {
  if (item.shortsCaption && item.shortsCaption.trim()) {
    return item.shortsCaption;
  }
  const base = (item.caption || '').trim();
  if (!base) {
    return `${buildYouTubeShortsTitleFromMeta({
      surahNumber: item.surahNumber,
      startAyah: item.startAyah,
      endAyah: item.endAyah,
      surahNameLatin: item.surahNameLatin,
      reciterName: item.reciterName,
    })}\n\nQari: ${item.reciterName}\nSimpan & bagikan jika bermanfaat.\n\n#Shorts #Quran #Murottal #DakwahSingkat`;
  }
  // Convert legacy Instagram caption cleanly for YouTube Shorts description
  const updated = base
    .replace(/#ReelsIslami\b/gi, '#Shorts')
    .replace(/#ReelQuran\b/gi, '#Quran')
    .replace(/Simpan & bagikan kepada orang yang membutuhkan\./gi, 'Simpan & bagikan jika bermanfaat.');
  return /#Shorts\b/i.test(updated) ? updated : `${updated} #Shorts`;
}

export function buildAutoCaption(options: {
  ayahs: ReelAyah[];
  reciterName: string;
  accountHandle: string;
  platform: CaptionPlatform;
  languageMode: 'id' | 'en' | 'both';
  mood?: MoodId;
  partNumber?: number;
}): string {
  const { ayahs, reciterName, accountHandle, platform, languageMode, mood, partNumber } = options;
  if (ayahs.length === 0) return '';

  const first = ayahs[0];
  const resolvedMood = mood ?? first.mood;
  const sameSurah = ayahs.every((a) => a.surahNumber === first.surahNumber);

  const ref = buildReferenceLabel(ayahs);

  const partTag = partNumber && partNumber > 0 ? `Part ${partNumber} · ` : '';
  const hookLine =
    platform === 'whatsapp'
      ? partTag
        ? `${partTag}${ref}\n\n`
        : ''
      : `${partTag}${getThemeHookSuggestion(resolvedMood)}\n\n`;

  // Include ALL selected ayahs in Arabic (with clear markers when multiple ayahs)
  const arabicBlock = ayahs
    .map((a) => {
      if (ayahs.length === 1) return a.arabic;
      if (!sameSurah) return `${a.arabic} ﴿${a.surahNameLatin} ${toArabicDigits(a.ayahNumber)}﴾`;
      return `${a.arabic} ﴿${toArabicDigits(a.ayahNumber)}﴾`;
    })
    .join('\n')
    .trim();

  // Include full translation(s) matching the chosen languageMode
  const labelFor = (a: ReelAyah) =>
    ayahs.length === 1
      ? ''
      : sameSurah
        ? `(${a.ayahNumber}) `
        : `(QS. ${a.surahNameLatin}:${a.ayahNumber}) `;

  const idParts = ayahs
    .map((a) => (a.translationId ? `${labelFor(a)}${a.translationId}` : ''))
    .filter(Boolean)
    .join(' ');
  const enParts = ayahs
    .map((a) => (a.translationEn ? `${labelFor(a)}${a.translationEn}` : ''))
    .filter(Boolean)
    .join(' ');

  let translationBlock = '';
  if (languageMode === 'en') {
    translationBlock = enParts ? `"${enParts}"` : idParts ? `"${idParts}"` : '';
  } else if (languageMode === 'both') {
    const blocks: string[] = [];
    if (idParts) blocks.push(`"${idParts}"`);
    if (enParts) blocks.push(`"${enParts}"`);
    translationBlock = blocks.join('\n\n');
  } else {
    translationBlock = idParts ? `"${idParts}"` : enParts ? `"${enParts}"` : '';
  }

  const handle = accountHandle.trim();
  const handleLine = handle ? `\n${handle.startsWith('@') ? handle : `@${handle}`}` : '';

  const surahTag = first.surahNameLatin.replace(/[^A-Za-z0-9]/g, '');
  const ctaLine =
    platform === 'whatsapp'
      ? ''
      : platform === 'shorts'
        ? '\n\nSimpan & bagikan jika bermanfaat.'
        : platform === 'tiktok'
          ? '\nSave & share buat pengingat bersama.'
          : '\nSimpan & bagikan kepada orang yang membutuhkan.';

  const hashtagList =
    platform === 'whatsapp'
      ? []
      : platform === 'shorts'
        ? Array.from(
            new Set([
              'Shorts',
              surahTag,
              ...getThemeHashtags(resolvedMood, platform),
            ].filter(Boolean))
          ).slice(0, 8)
        : Array.from(
            new Set([
              surahTag,
              ...getThemeHashtags(resolvedMood, platform),
            ].filter(Boolean))
          ).slice(0, 8);

  const tags =
    hashtagList.length > 0
      ? `\n\n${hashtagList.map((t) => `#${platform === 'tiktok' ? t.toLowerCase() : t}`).join(' ')}`
      : '';

  const footer = `— ${ref}\nQari: ${reciterName}${handleLine}${ctaLine}${tags}`;
  const full = `${hookLine}${[arabicBlock, translationBlock, footer].filter(Boolean).join('\n\n')}`;

  // Respect platform character limits (YouTube description 5000, IG/TikTok 2200, WA 4096)
  const softLimit = Math.max(500, getPlatformCaptionLimit(platform) - 100);
  if (full.length <= softLimit) return full;
  const maxBody = Math.max(200, softLimit - 20 - footer.length - hookLine.length);
  const body = [arabicBlock, translationBlock].filter(Boolean).join('\n\n').slice(0, maxBody).trim();
  return `${hookLine}${body}…\n\n${footer}`;
}
