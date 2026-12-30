import type { CaptionPlatform, ReelAyah } from '../types/quran';

function toArabicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('');
}

export function buildAutoCaption(options: {
  ayahs: ReelAyah[];
  reciterName: string;
  accountHandle: string;
  platform: CaptionPlatform;
  languageMode: 'id' | 'en' | 'both';
}): string {
  const { ayahs, reciterName, accountHandle, platform, languageMode } = options;
  if (ayahs.length === 0) return '';

  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  const rangeLabel =
    first.ayahNumber === last.ayahNumber
      ? `${first.ayahNumber}`
      : `${first.ayahNumber}–${last.ayahNumber}`;
  const ref = `QS. ${first.surahNameLatin}: ${rangeLabel}`;

  // Include ALL selected ayahs in Arabic (not just 1-ayah clips!)
  const arabicBlock = ayahs
    .map((a) =>
      ayahs.length > 1 ? `${a.arabic} ﴿${toArabicDigits(a.ayahNumber)}﴾` : a.arabic
    )
    .join('\n')
    .trim();

  // Include full translation(s) matching the chosen languageMode
  const idParts = ayahs
    .map((a) => (ayahs.length > 1 ? `(${a.ayahNumber}) ${a.translationId}` : a.translationId))
    .filter(Boolean)
    .join(' ');
  const enParts = ayahs
    .map((a) =>
      a.translationEn
        ? ayahs.length > 1
          ? `(${a.ayahNumber}) ${a.translationEn}`
          : a.translationEn
        : ''
    )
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

  const tags =
    platform === 'whatsapp'
      ? ''
      : platform === 'shorts'
        ? `\n\n#Quran #${surahTag} #Murottal #Tadabbur #Shorts`
        : platform === 'tiktok'
          ? `\n\n#quran #${surahTag.toLowerCase()} #murottal #pengingatdiri #tadabbur #ayatquran`
          : `\n\n#ReelQuran #${surahTag} #Murottal #TadabburQuran #AyatHarian #ReelsIslami`;

  const footer = `— ${ref}\nQari: ${reciterName}${handleLine}${tags}`;
  const full = [arabicBlock, translationBlock, footer].filter(Boolean).join('\n\n');

  // Keep safely inside Instagram's 2200-char caption limit without prematurely truncating short surahs
  if (full.length <= 2100) return full;
  const maxBody = Math.max(200, 2080 - footer.length);
  const body = [arabicBlock, translationBlock].filter(Boolean).join('\n\n').slice(0, maxBody).trim();
  return `${body}…\n\n${footer}`;
}
