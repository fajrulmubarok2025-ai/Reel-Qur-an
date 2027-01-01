import type { CaptionPlatform, MoodId, ReelAyah } from '../types/quran';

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
      ? ['Quran', 'Murottal', 'Shorts', 'DakwahSingkat']
      : platform === 'tiktok'
        ? ['quran', 'murottal', 'ayatharian', 'fypislami']
        : ['ReelQuran', 'Murottal', 'AyatHarian', 'ReelsIslami'];
  return Array.from(new Set([...base, ...moodTags]));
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
  const isContiguous =
    sameSurah &&
    ayahs.every((a, i) => i === 0 || a.ayahNumber === ayahs[i - 1].ayahNumber + 1);

  const ref = sameSurah
    ? isContiguous
      ? `QS. ${first.surahNameLatin}: ${
          ayahs.length === 1
            ? first.ayahNumber
            : `${first.ayahNumber}–${ayahs[ayahs.length - 1].ayahNumber}`
        }`
      : `QS. ${first.surahNameLatin}: ${ayahs.map((a) => a.ayahNumber).join(', ')}`
    : Array.from(new Set(ayahs.map((a) => `${a.surahNameLatin} ${a.ayahNumber}`))).join(' · ');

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
        ? '\nSimpan & bagikan jika bermanfaat.'
        : platform === 'tiktok'
          ? '\nSave & share buat pengingat bersama.'
          : '\nSimpan & bagikan kepada orang yang membutuhkan.';

  const hashtagList =
    platform === 'whatsapp'
      ? []
      : Array.from(
          new Set([
            surahTag,
            ...getThemeHashtags(resolvedMood, platform),
          ])
        ).slice(0, 8);

  const tags =
    hashtagList.length > 0
      ? `\n\n${hashtagList.map((t) => `#${platform === 'tiktok' ? t.toLowerCase() : t}`).join(' ')}`
      : '';

  const footer = `— ${ref}\nQari: ${reciterName}${handleLine}${ctaLine}${tags}`;
  const full = `${hookLine}${[arabicBlock, translationBlock, footer].filter(Boolean).join('\n\n')}`;

  // Keep safely inside Instagram's 2200-char caption limit without prematurely truncating short surahs
  if (full.length <= 2100) return full;
  const maxBody = Math.max(200, 2080 - footer.length - hookLine.length);
  const body = [arabicBlock, translationBlock].filter(Boolean).join('\n\n').slice(0, maxBody).trim();
  return `${hookLine}${body}…\n\n${footer}`;
}
