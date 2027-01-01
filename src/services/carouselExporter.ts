import { REEL_BACKDROPS } from '../data/backdrops';
import type { ReelAyah, StudioConfig } from '../types/quran';
import { drawReelFrame, getCanvasDimensions } from './videoRenderer';

export interface CarouselSlide {
  index: number;
  label: string;
  fileName: string;
  blob: Blob;
  dataUrl: string;
  mimeType: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat file gambar slide.'));
      },
      mimeType,
      quality
    );
  });
}

export async function exportCarouselSlides(params: {
  ayahs: ReelAyah[];
  config: StudioConfig;
  format: 'jpg' | 'png';
}): Promise<CarouselSlide[]> {
  const { ayahs, config, format } = params;
  if (ayahs.length === 0) {
    throw new Error('Pilih minimal satu ayat untuk diekspor sebagai gambar.');
  }

  try {
    await document.fonts?.ready;
  } catch {
    // Proceed safely
  }

  let bgMedia: HTMLImageElement | null = null;
  if (config.background.kind === 'photo' && config.background.customUrl) {
    bgMedia = await loadImage(config.background.customUrl);
  } else if (config.background.kind === 'preset') {
    const preset =
      REEL_BACKDROPS[config.background.presetId % REEL_BACKDROPS.length] ?? REEL_BACKDROPS[0];
    bgMedia = await loadImage(preset.src);
  }

  const { width, height } = getCanvasDimensions(config.aspectRatio, config.quality);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tidak dapat menyiapkan kanvas gambar.');

  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';
  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  const sameSurah = ayahs.every((a) => a.surahNumber === first.surahNumber);
  const rangeLabel = sameSurah
    ? ayahs.length > 1
      ? `${first.ayahNumber}–${last.ayahNumber}`
      : `${first.ayahNumber}`
    : `${ayahs.length} ayat`;
  const slug = sameSurah
    ? `${first.surahNumber}-${first.ayahNumber}${ayahs.length > 1 ? `-${last.ayahNumber}` : ''}`
    : `pilihan-${ayahs.length}`;

  // Clean config for static slides (no active word highlight box frozen mid-word)
  const slideConfig: StudioConfig = {
    ...config,
    highlightStyle: 'none',
  };

  type SlideJob = {
    phase: 'intro' | 'ayah' | 'outro';
    ayah: ReelAyah;
    label: string;
  };
  const jobs: SlideJob[] = [];
  if (config.showIntro) {
    jobs.push({ phase: 'intro', ayah: first, label: 'Sampul Intro' });
  }
  ayahs.forEach((ayah) => {
    jobs.push({
      phase: 'ayah',
      ayah,
      label: `QS. ${ayah.surahNameLatin} : ${ayah.ayahNumber}`,
    });
  });
  if (config.showOutro) {
    jobs.push({ phase: 'outro', ayah: first, label: 'Slide Penutup' });
  }

  const slides: CarouselSlide[] = [];
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    drawReelFrame(ctx, width, height, slideConfig, {
      phase: job.phase,
      ayah: job.ayah,
      ayahIndex: i,
      totalAyahs: jobs.length,
      rangeLabel,
      progress: jobs.length > 1 ? i / (jobs.length - 1) : 1,
      overallProgress: jobs.length > 1 ? (i + 1) / jobs.length : 1,
      fadeAlpha: 1,
      bgMedia,
    });

    const blob = await canvasToBlob(canvas, mimeType, format === 'jpg' ? 0.92 : 1);
    const dataUrl = canvas.toDataURL(mimeType, format === 'jpg' ? 0.88 : undefined);
    slides.push({
      index: i + 1,
      label: job.label,
      fileName: `reel-quran-${slug}-slide-${String(i + 1).padStart(2, '0')}.${ext}`,
      blob,
      dataUrl,
      mimeType,
    });
  }

  return slides;
}

export async function exportCoverThumbnail(params: {
  ayahs: ReelAyah[];
  config: StudioConfig;
  format: 'jpg' | 'png';
  customSubtitle?: string;
}): Promise<CarouselSlide> {
  const { ayahs, config, format, customSubtitle } = params;
  if (ayahs.length === 0) {
    throw new Error('Pilih minimal satu ayat untuk membuat sampul.');
  }

  try {
    await document.fonts?.ready;
  } catch {
    // Proceed safely
  }

  let bgMedia: HTMLImageElement | null = null;
  if (config.background.kind === 'photo' && config.background.customUrl) {
    bgMedia = await loadImage(config.background.customUrl);
  } else if (config.background.kind === 'preset') {
    const preset =
      REEL_BACKDROPS[config.background.presetId % REEL_BACKDROPS.length] ?? REEL_BACKDROPS[0];
    bgMedia = await loadImage(preset.src);
  }

  const { width, height } = getCanvasDimensions(config.aspectRatio, config.quality);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tidak dapat menyiapkan kanvas sampul.');

  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  const sameSurah = ayahs.every((a) => a.surahNumber === first.surahNumber);
  const rangeLabel = sameSurah
    ? ayahs.length > 1
      ? `Ayat ${first.ayahNumber}–${last.ayahNumber}`
      : `Ayat ${first.ayahNumber}`
    : `${ayahs.length} Ayat Pilihan`;
  const slug = sameSurah
    ? `${first.surahNumber}-${first.ayahNumber}${ayahs.length > 1 ? `-${last.ayahNumber}` : ''}`
    : `pilihan-${ayahs.length}`;

  // Reuse clean intro layout with forced showIntro so grid thumbnail matches the video template
  const coverConfig: StudioConfig = {
    ...config,
    showIntro: true,
    highlightStyle: 'none',
    transitionStyle: 'none',
    slowZoomBg: false,
    ambientEffect: 'none',
    bgMotion: 'none',
  };

  drawReelFrame(ctx, width, height, coverConfig, {
    phase: 'intro',
    ayah: first,
    ayahIndex: 0,
    totalAyahs: 1,
    rangeLabel: customSubtitle?.trim() || rangeLabel,
    progress: 0,
    overallProgress: 0,
    fadeAlpha: 1,
    bgMedia,
  });

  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';
  const blob = await canvasToBlob(canvas, mimeType, format === 'jpg' ? 0.94 : 1);
  const dataUrl = canvas.toDataURL(mimeType, format === 'jpg' ? 0.9 : undefined);

  return {
    index: 0,
    label: `Cover Grid · ${sameSurah ? first.surahNameLatin : 'Ayat Pilihan'}`,
    fileName: `reel-quran-cover-${slug}.${ext}`,
    blob,
    dataUrl,
    mimeType,
  };
}
