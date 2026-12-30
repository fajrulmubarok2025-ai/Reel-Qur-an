import type { CaptionPlatform, ReelAyah } from '../types/quran';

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

  const trText =
    languageMode === 'en'
      ? ayahs
          .map((a) => a.translationEn || a.translationId)
          .filter(Boolean)
          .join(' ')
      : ayahs
          .map((a) => a.translationId)
          .filter(Boolean)
          .join(' ');

  const trimmedTr = trText.length > 360 ? `${trText.slice(0, 357).trim()}...` : trText;
  const handle = accountHandle.trim();
  const handleLine = handle ? `\n\n${handle.startsWith('@') ? handle : `@${handle}`}` : '';

  const surahTag = first.surahNameLatin.replace(/[^A-Za-z0-9]/g, '');

  const tags =
    platform === 'whatsapp'
      ? ''
      : platform === 'shorts'
        ? `\n\n#Quran #${surahTag} #Murottal #Tadabbur #Shorts`
        : platform === 'tiktok'
          ? `\n\n#quran #${surahTag.toLowerCase()} #murottal #pengingatdiri #tadabbur #ayatquran`
          : `\n\n#ReelQuran #${surahTag} #Murottal #TadabburQuran #AyatHarian #ReelsIslami`;

  const arabicSnippet = ayahs.length === 1 ? `${first.arabic}\n\n` : '';

  return `${arabicSnippet}"${trimmedTr}"\n\n— ${ref}\nQari: ${reciterName}${handleLine}${tags}`;
}
