import type { LanguageMode, ReelAyah } from '../types/quran';

function formatSrtTime(sec: number): string {
  const safe = Math.max(0, sec);
  const totalMs = Math.round(safe * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return (
    `${String(hours).padStart(2, '0')}:` +
    `${String(minutes).padStart(2, '0')}:` +
    `${String(seconds).padStart(2, '0')},` +
    `${String(ms).padStart(3, '0')}`
  );
}

/**
 * Generates a standard UTF-8 SubRip (.srt) subtitle file for CapCut / VN / Premiere.
 * Uses exact segment timing when provided, or estimates proportionally by text length.
 */
export function buildSrtContent(options: {
  ayahs: ReelAyah[];
  languageMode: LanguageMode;
  totalDurationSec?: number;
  segments?: Array<{ startSec: number; endSec: number }>;
}): string {
  const { ayahs, languageMode, totalDurationSec, segments } = options;
  if (ayahs.length === 0) return '';

  const fallbackTotal =
    totalDurationSec && totalDurationSec > 1
      ? totalDurationSec
      : ayahs.reduce((sum, a) => sum + Math.max(4, Math.min(18, a.arabic.length * 0.085)), 0);

  const weights = ayahs.map((a) => Math.max(12, a.arabic.length));
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = 0;

  const blocks: string[] = [];
  for (let i = 0; i < ayahs.length; i++) {
    const ayah = ayahs[i];
    const seg = segments?.[i];
    const startSec = seg ? seg.startSec : cursor;
    const endSec = seg
      ? Math.max(startSec + 0.5, seg.endSec)
      : i === ayahs.length - 1
        ? fallbackTotal
        : cursor + (weights[i] / totalW) * fallbackTotal;
    cursor = endSec;

    const lines: string[] = [];
    if (languageMode === 'en' && ayah.translationEn) {
      lines.push(ayah.translationEn.trim());
    } else if (languageMode === 'both') {
      if (ayah.translationId) lines.push(ayah.translationId.trim());
      if (ayah.translationEn) lines.push(ayah.translationEn.trim());
    } else {
      lines.push((ayah.translationId || ayah.translationEn || ayah.arabic).trim());
    }
    lines.push(`(QS. ${ayah.surahNameLatin}: ${ayah.ayahNumber})`);

    blocks.push(`${i + 1}\n${formatSrtTime(startSec)} --> ${formatSrtTime(endSec)}\n${lines.join('\n')}`);
  }
  return `${blocks.join('\n\n')}\n`;
}

export function downloadSrtFile(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.srt') ? fileName : `${fileName}.srt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
