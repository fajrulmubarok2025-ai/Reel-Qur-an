import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { REEL_BACKDROPS } from '../data/backdrops';
import { getAudioUrl } from '../data/reciters';
import { getArabicFontFamily, getGradientById, getTemplateById } from '../data/templates';
import type {
  AspectRatioId,
  HighlightStyle,
  ReelAyah,
  SocialPlatformId,
  StudioConfig,
  VideoQuality,
} from '../types/quran';
import { createAmbientAudioBuffer, getEffectiveAmbientGain } from './ambientAudio';
import { getThemeHookSuggestion } from './captionBuilder';
import { getCachedAudioBlob, putCachedAudioBlob } from './mediaStore';

export function getCanvasDimensions(
  aspectRatio: AspectRatioId = '9:16',
  quality: VideoQuality = '720p'
): { width: number; height: number } {
  const baseW = quality === '1080p' ? 1080 : 720;
  if (aspectRatio === '1:1') return { width: baseW, height: baseW };
  if (aspectRatio === '4:5') return { width: baseW, height: Math.round((baseW * 5) / 4) };
  return { width: baseW, height: Math.round((baseW * 16) / 9) };
}

export function getPreviewDimensions(aspectRatio: AspectRatioId = '9:16'): {
  width: number;
  height: number;
} {
  if (aspectRatio === '1:1') return { width: 540, height: 540 };
  if (aspectRatio === '4:5') return { width: 540, height: 675 };
  return { width: 540, height: 960 };
}

export type RenderPhase = 'intro' | 'hook' | 'ayah' | 'hikmah' | 'outro';

export interface RenderFrameState {
  phase?: RenderPhase;
  ayah: ReelAyah;
  ayahIndex: number;
  totalAyahs: number;
  rangeLabel?: string;
  progress: number; // 0..1 inside this segment
  overallProgress?: number; // 0..1 across whole video
  segmentDurationSec?: number; // real duration in seconds so entrance animations never stretch on long ayahs
  fadeAlpha: number; // 0..1 transition opacity
  bgMedia?: HTMLImageElement | HTMLVideoElement | null;
  watermarkImg?: HTMLImageElement | null;
}

export interface AudioSpeechAnalysis {
  durationSec: number;
  speechStartSec: number;
  speechEndSec: number;
  /** Normalized 0..1 cumulative voiced-energy CDF across [speechStartSec, speechEndSec] */
  energyCdf: number[];
}

const speechAnalysisCache = new Map<string, AudioSpeechAnalysis>();

// Reuse one lazy AudioContext for preview speech analysis to stay under Android WebView's hardware context cap
let sharedDecodeCtx: AudioContext | null = null;
let decodeQueue: Promise<unknown> = Promise.resolve();

function getSharedDecodeContext(): AudioContext | null {
  try {
    if (sharedDecodeCtx && sharedDecodeCtx.state !== 'closed') {
      return sharedDecodeCtx;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedDecodeCtx = new AudioCtx();
    return sharedDecodeCtx;
  } catch {
    return null;
  }
}

export function analyzeAudioBuffer(buffer: AudioBuffer): AudioSpeechAnalysis {
  const durationSec = Math.max(0.05, buffer.duration);
  const sampleRate = buffer.sampleRate;
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
  const len = ch0.length;

  const windowSamples = Math.max(128, Math.floor(sampleRate * 0.02)); // 20ms frames
  const numWindows = Math.max(1, Math.floor(len / windowSamples));
  const rms = new Float32Array(numWindows);
  let peakRms = 0;

  for (let w = 0; w < numWindows; w++) {
    const start = w * windowSamples;
    const end = Math.min(len, start + windowSamples);
    let sumSq = 0;
    const step = ch1 ? 2 : 1; // light stride for speed on long ayahs
    let count = 0;
    for (let i = start; i < end; i += step) {
      const s = ch1 ? (ch0[i] + ch1[i]) * 0.5 : ch0[i];
      sumSq += s * s;
      count++;
    }
    const val = Math.sqrt(sumSq / Math.max(1, count));
    rms[w] = val;
    if (val > peakRms) peakRms = val;
  }

  // Adaptive speech onset/offset threshold (strips leading/trailing silence in EveryAyah MP3s)
  const threshold = Math.max(0.005, peakRms * 0.05);
  let firstActive = 0;
  let lastActive = numWindows - 1;
  let foundStart = false;
  for (let w = 0; w < numWindows; w++) {
    if (rms[w] >= threshold) {
      if (!foundStart) {
        firstActive = w;
        foundStart = true;
      }
      lastActive = w;
    }
  }

  if (!foundStart) {
    return { durationSec, speechStartSec: 0, speechEndSec: durationSec, energyCdf: [0, 1] };
  }

  // Small natural breath cushions so the first letter highlights right as speech begins
  const speechStartSec = Math.max(0, (firstActive * windowSamples) / sampleRate - 0.03);
  const speechEndSec = Math.min(
    durationSec,
    ((lastActive + 1) * windowSamples) / sampleRate + 0.06
  );

  const activeStartIdx = Math.max(0, Math.floor((speechStartSec * sampleRate) / windowSamples));
  const activeEndIdx = Math.min(
    numWindows - 1,
    Math.ceil((speechEndSec * sampleRate) / windowSamples)
  );
  const activeCount = Math.max(1, activeEndIdx - activeStartIdx + 1);

  // Build 96-bin voiced-energy CDF so internal waqf breaths naturally slow down highlight progression
  const bins = Math.min(96, Math.max(16, activeCount));
  const binEnergy = new Float32Array(bins);
  let avgEnergy = 0;

  for (let b = 0; b < bins; b++) {
    const s = activeStartIdx + Math.floor((b * activeCount) / bins);
    const e = Math.min(
      activeEndIdx + 1,
      activeStartIdx + Math.ceil(((b + 1) * activeCount) / bins)
    );
    let sum = 0;
    let cnt = 0;
    for (let k = s; k < e; k++) {
      // Softly compress amplitude so loud vowels don't dominate softer consonants
      sum += rms[k] >= threshold * 0.7 ? Math.pow(rms[k], 0.65) : rms[k] * 0.15;
      cnt++;
    }
    const val = cnt > 0 ? sum / cnt : 0;
    binEnergy[b] = val;
    avgEnergy += val;
  }
  avgEnergy /= bins;

  const energyCdf: number[] = [0];
  let acc = 0;
  for (let b = 0; b < bins; b++) {
    // Blend 72% voiced energy + 28% linear time so silent pauses slow (never freeze/break) progression
    const w = binEnergy[b] * 0.72 + avgEnergy * 0.28 + 1e-5;
    acc += w;
    energyCdf.push(acc);
  }
  const totalAcc = acc || 1;
  for (let i = 0; i < energyCdf.length; i++) {
    energyCdf[i] /= totalAcc;
  }

  return {
    durationSec,
    speechStartSec,
    speechEndSec: Math.max(speechStartSec + 0.15, speechEndSec),
    energyCdf,
  };
}

export async function analyzeAudioBlobCached(
  reciterId: string,
  surahNumber: number,
  ayahNumber: number,
  blob: Blob
): Promise<AudioSpeechAnalysis | null> {
  const key = `${reciterId}:${surahNumber}:${ayahNumber}`;
  const cached = speechAnalysisCache.get(key);
  if (cached) return cached;
  const run = async (): Promise<AudioSpeechAnalysis | null> => {
    try {
      const ctx = getSharedDecodeContext();
      if (!ctx) return null;
      const arrayBuf = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      const analysis = analyzeAudioBuffer(decoded);
      if (speechAnalysisCache.size > 160) {
        const firstKey = speechAnalysisCache.keys().next().value;
        if (firstKey) speechAnalysisCache.delete(firstKey);
      }
      speechAnalysisCache.set(key, analysis);
      return analysis;
    } catch {
      return null;
    }
  };

  const resultPromise = decodeQueue.then(run, run);
  decodeQueue = resultPromise.catch(() => null);
  return resultPromise;
}

export function mapAudioTimeToSyncedProgress(
  currentTimeSec: number,
  totalDurationSec: number,
  analysis?: AudioSpeechAnalysis | null,
  offsetSec = 0
): number {
  const safeOffset = Number.isFinite(offsetSec) ? Math.max(-0.8, Math.min(0.8, offsetSec)) : 0;
  // Positive offset nudges highlight slightly later; negative slightly earlier
  const t = currentTimeSec - safeOffset;
  if (!analysis || analysis.speechEndSec <= analysis.speechStartSec + 0.08) {
    return Math.max(0, Math.min(1, t / Math.max(0.1, totalDurationSec)));
  }

  if (t <= analysis.speechStartSec) return 0;
  if (t >= analysis.speechEndSec) return 1;

  const linear =
    (t - analysis.speechStartSec) /
    Math.max(0.1, analysis.speechEndSec - analysis.speechStartSec);
  const cdf = analysis.energyCdf;
  if (!cdf || cdf.length < 2) {
    return Math.max(0, Math.min(1, linear));
  }
  const scaled = linear * (cdf.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const v0 = cdf[Math.min(cdf.length - 1, Math.max(0, idx))];
  const v1 = cdf[Math.min(cdf.length - 1, Math.max(0, idx + 1))];
  return Math.max(0, Math.min(1, v0 + (v1 - v0) * frac));
}

interface TimelineSegment {
  phase: RenderPhase;
  ayah: ReelAyah;
  buffer: AudioBuffer | null;
  analysis?: AudioSpeechAnalysis | null;
  startSec: number;
  endSec: number;
  durationSec: number;
  rangeLabel?: string;
}

function stripArabicMarks(word: string): string {
  return word.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
}

/**
 * Estimates recitation duration weight of an Arabic word using Tajweed rules:
 * madd elongation, shaddah/ghunnah holds, tanwin, waqf breath marks, and short particles.
 */
function getArabicWordWeight(word: string, isLastWord: boolean): number {
  const base = stripArabicMarks(word);
  // Skip standalone pause markers so they attach mentally to adjacent words
  if (base.length === 0) return 0.6;

  let w = Math.max(1.4, base.length * 0.95);

  // Short connected particles are recited briskly
  if (base.length <= 2 && /^[وفبكلأإنلم][اوىن]?$/.test(base)) {
    w *= 0.78;
  }

  // Madd wajib / lazim / jaiz (alif madda آ or maddah sign ٓ)
  if (/[\u0622\u0653]/.test(word)) {
    w += 2.6;
  }

  // Dagger alif (superscript alef ٰ)
  const daggerCount = (word.match(/\u0670/g) || []).length;
  w += daggerCount * 1.15;

  // Natural madd letters (medial/final ا و ي ى without sukun right after)
  const longVowels = (word.match(/[اويى](?![\u0652])/g) || []).length;
  if (base.length >= 3 && longVowels > 0) {
    // Subtract 1 if leading alif/hamza/wasl
    const startIsAlif = /^[اأإآٱ]/.test(base) ? 1 : 0;
    w += Math.max(0, longVowels - startIsAlif) * 0.65;
  }

  // Shaddah (ّ) doubles consonant hold; ghunnah on نّ / مّ holds ~2 harakat longer
  const shaddahMatches = word.match(/.\u0651|\u0651./g) || [];
  for (const m of shaddahMatches) {
    w += /[نم]/.test(m) ? 1.35 : 0.72;
  }

  // Tanwin (ً ٍ ٌ) adds brief nasalization/vowel duration
  if (/[\u064B\u064C\u064D]/.test(word)) {
    w += 0.45;
  }

  // Qur'anic waqf pause signs (ۖ ۗ ۘ ۙ ۚ ۛ ۜ) carry an audible breath pause
  if (/[\u06D6-\u06DC]/.test(word)) {
    w += 1.45;
  }

  // End-of-ayah waqf elongation (mad arid lissukun)
  if (isLastWord) {
    w += 1.05;
  }

  return Math.max(1.2, w);
}

function getArabicWordWeights(words: string[]): number[] {
  return words.map((word, idx) => getArabicWordWeight(word, idx === words.length - 1));
}

export function estimateActiveWordIndex(
  arabicText: string,
  progress: number
): number {
  const words = arabicText.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return -1;
  if (progress <= 0) return 0;
  if (progress >= 1) return words.length - 1;

  const weights = getArabicWordWeights(words);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const target = progress * totalWeight;

  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (target <= acc) return i;
  }
  return words.length - 1;
}

function wrapLtrLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || maxLines <= 0) return [];

  const lines: string[] = [];
  let current = '';
  let truncated = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      if (lines.length >= maxLines) {
        truncated = true;
        break;
      }
      current = word;
    } else {
      current = test;
    }
  }

  if (!truncated && current) {
    lines.push(current);
  }

  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 0 && ctx.measureText(`${last}…`).width > maxWidth) {
      const spaceIdx = last.lastIndexOf(' ');
      last = spaceIdx > 0 ? last.slice(0, spaceIdx) : last.slice(0, -1);
    }
    lines[lines.length - 1] = `${last.replace(/[.,;:\s]+$/, '')}…`;
  }

  return lines.slice(0, maxLines);
}

interface ArabicWordToken {
  text: string;
  index: number;
  width: number;
}

function wrapArabicWords(
  ctx: CanvasRenderingContext2D,
  arabicText: string,
  maxWidth: number,
  spaceWidth: number
): ArabicWordToken[][] {
  const rawWords = arabicText.trim().split(/\s+/).filter(Boolean);
  const lines: ArabicWordToken[][] = [];
  let currentLine: ArabicWordToken[] = [];
  let currentWidth = 0;

  rawWords.forEach((word, index) => {
    const w = ctx.measureText(word).width;
    const needed = currentLine.length === 0 ? w : w + spaceWidth;
    if (currentLine.length > 0 && currentWidth + needed > maxWidth) {
      lines.push(currentLine);
      currentLine = [{ text: word, index, width: w }];
      currentWidth = w;
    } else {
      currentLine.push({ text: word, index, width: w });
      currentWidth += needed;
    }
  });
  if (currentLine.length > 0) lines.push(currentLine);
  return lines;
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  canvasW: number,
  canvasH: number
) {
  const mediaW =
    media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth || media.width;
  const mediaH =
    media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight || media.height;
  if (!mediaW || !mediaH) return;

  const mediaRatio = mediaW / mediaH;
  const canvasRatio = canvasW / canvasH;
  let drawW = canvasW;
  let drawH = canvasH;
  let ox = 0;
  let oy = 0;

  if (mediaRatio > canvasRatio) {
    drawW = canvasH * mediaRatio;
    ox = (canvasW - drawW) / 2;
  } else {
    drawH = canvasW / mediaRatio;
    oy = (canvasH - drawH) / 2;
  }
  ctx.drawImage(media, ox, oy, drawW, drawH);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const HIGHLIGHT_KEYWORD_RE =
  /^(allah|tuhan|tuhanku|rabb|rahmat|rahmat-nya|ampun|ampunan|mengampuni|taubat|sabar|bersabar|syukur|bersyukur|tenang|tenteram|damai|ketenangan|ilmu|hikmah|cahaya|petunjuk|surga|firdaus|rezeki|karunia|nikmat|salat|shalat|sujud|iman|beriman|takwa|bertakwa|ikhlas|tawakal|doa|berdoa|wahyu)$/i;

function drawHighlightedTranslationLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  centerX: number,
  baselineY: number,
  normalColor: string,
  accentColor: string,
  enabled: boolean
) {
  if (!enabled) {
    ctx.textAlign = 'center';
    ctx.fillStyle = normalColor;
    ctx.fillText(line, centerX, baselineY);
    return;
  }
  const tokens = line.split(/(\s+)/);
  if (tokens.length <= 1) {
    const clean = line.replace(/^["“'(\[]+|["”').,:;!?\]—-]+$/g, '');
    ctx.textAlign = 'center';
    ctx.fillStyle = HIGHLIGHT_KEYWORD_RE.test(clean) ? accentColor : normalColor;
    ctx.fillText(line, centerX, baselineY);
    return;
  }

  ctx.save();
  // Single crisp offset shadow pass for the entire line (avoids invisible 0.01 alpha and per-word blur doubling)
  if (ctx.shadowBlur > 0) {
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.shadowColor = 'transparent';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillText(line, centerX, baselineY + 1.6);
  }

  // Use native prefix measurement (line.slice(0, charIdx)) for exact Canvas kerning
  const totalW = ctx.measureText(line).width;
  const lineStartX = centerX - totalW / 2;
  ctx.textAlign = 'left';
  let charIdx = 0;
  for (const tok of tokens) {
    if (!tok) continue;
    if (!/^\s+$/.test(tok)) {
      const clean = tok.replace(/^["“'(\[]+|["”').,:;!?\]—-]+$/g, '');
      const x = lineStartX + (charIdx === 0 ? 0 : ctx.measureText(line.slice(0, charIdx)).width);
      ctx.fillStyle = HIGHLIGHT_KEYWORD_RE.test(clean) ? accentColor : normalColor;
      ctx.fillText(tok, x, baselineY);
    }
    charIdx += tok.length;
  }
  ctx.restore();
}

function getOutroPresetSubtitle(preset?: StudioConfig['outroPreset']): string {
  if (preset === 'doa') return 'Aamiin yaa Rabbal ‘aalamiin';
  if (preset === 'renungan') return 'Renungkan hari ini, amalkan perlahan';
  if (preset === 'lanjut') return 'Simpan & nantikan kelanjutan ayat berikutnya';
  if (preset === 'simpan') return 'Simpan & bagikan kepada yang membutuhkan';
  return 'Simpan & bagikan kepada yang membutuhkan';
}

function getOutroPresetHeadline(
  preset: StudioConfig['outroPreset'],
  customText: string
): string {
  const clean = customText.trim();
  if (clean && (!preset || preset === 'custom')) return clean;
  if (preset === 'doa') return 'Ya Allah, berkahilah ilmu & langkah kami';
  if (preset === 'simpan') return 'Simpan sebagai pengingat hati';
  if (preset === 'renungan') return 'Semoga menenangkan hati hari ini';
  if (preset === 'lanjut') return 'Bersambung ke ayat berikutnya';
  return clean || 'Semoga bermanfaat';
}

function scheduleAmbientEnvelope(
  gainParam: AudioParam,
  baseGain: number,
  startAt: number,
  totalDurationSec: number,
  segments: TimelineSegment[],
  rate: number
) {
  try {
    const safeTotal = Math.max(0.5, totalDurationSec);
    const fadeIn = Math.min(0.65, safeTotal * 0.15);
    const fadeOut = Math.min(0.95, safeTotal * 0.2);
    const duckGain = Math.max(0.0001, baseGain * 0.42);
    const fullGain = Math.max(0.0001, baseGain);

    gainParam.cancelScheduledValues(startAt);
    gainParam.setValueAtTime(0.0001, startAt);
    gainParam.linearRampToValueAtTime(fullGain, startAt + fadeIn);

    // Collect strictly monotonic speech ducking windows inside [fadeIn, safeTotal - fadeOut]
    const minT = startAt + fadeIn + 0.05;
    const maxT = startAt + safeTotal - fadeOut - 0.05;
    let lastScheduled = startAt + fadeIn;

    for (const seg of segments) {
      if (seg.phase !== 'ayah' || !seg.buffer) continue;
      const speechStart =
        seg.startSec + (seg.analysis ? seg.analysis.speechStartSec / rate : 0);
      const speechEnd =
        seg.startSec + (seg.analysis ? seg.analysis.speechEndSec / rate : seg.durationSec);
      const wStart = startAt + speechStart;
      const wEnd = startAt + speechEnd;
      if (wEnd <= minT || wStart >= maxT) continue;

      const duckAt = Math.max(lastScheduled + 0.02, Math.min(maxT - 0.2, wStart));
      const riseAt = Math.max(duckAt + 0.18, Math.min(maxT, wEnd));
      if (duckAt > lastScheduled + 0.04) {
        gainParam.linearRampToValueAtTime(fullGain, duckAt - 0.02);
      }
      gainParam.linearRampToValueAtTime(duckGain, Math.min(riseAt, duckAt + 0.22));
      gainParam.setValueAtTime(duckGain, Math.max(duckAt + 0.22, riseAt - 0.18));
      gainParam.linearRampToValueAtTime(fullGain, Math.min(maxT + 0.02, riseAt + 0.24));
      lastScheduled = Math.min(maxT + 0.02, riseAt + 0.24);
    }

    const fadeOutStart = Math.max(lastScheduled + 0.02, startAt + safeTotal - fadeOut);
    if (fadeOutStart < startAt + safeTotal) {
      gainParam.setValueAtTime(fullGain, fadeOutStart);
      gainParam.linearRampToValueAtTime(0.0001, startAt + safeTotal);
    }
  } catch {
    gainParam.value = baseGain;
  }
}

export function drawReelFrame(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  config: StudioConfig,
  frame: RenderFrameState
) {
  const scale = canvasW / 1080;
  const tpl = getTemplateById(config.templateId);
  const { ayah } = frame;

  // 1. Background
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (config.background.kind === 'gradient') {
    const gradDef = getGradientById(config.background.gradientId);
    const grad = ctx.createLinearGradient(0, 0, 0, canvasH);
    grad.addColorStop(0, gradDef.stops[0]);
    grad.addColorStop(0.55, gradDef.stops[1]);
    grad.addColorStop(1, gradDef.stops[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else if (frame.bgMedia) {
    // Configurable gentle cinematic background motion (zoom-in, zoom-out, pan-slow, none)
    const isPhoto = !(frame.bgMedia instanceof HTMLVideoElement);
    const motion =
      config.slowZoomBg === false ? 'none' : config.bgMotion ?? 'zoom-in';
    if (isPhoto && motion !== 'none') {
      const globalT = Math.max(
        0,
        Math.min(
          1,
          typeof frame.overallProgress === 'number'
            ? frame.overallProgress
            : (frame.ayahIndex + frame.progress) / Math.max(1, frame.totalAyahs)
        )
      );
      if (motion === 'zoom-out') {
        const zoom = 1.075 - globalT * 0.065;
        ctx.translate(canvasW / 2, canvasH / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-canvasW / 2, -canvasH / 2);
      } else if (motion === 'pan-slow') {
        const zoom = 1.06;
        const shiftX = (globalT - 0.5) * canvasW * 0.036;
        const shiftY = Math.sin(globalT * Math.PI) * canvasH * 0.01;
        ctx.translate(canvasW / 2 + shiftX, canvasH / 2 + shiftY);
        ctx.scale(zoom, zoom);
        ctx.translate(-canvasW / 2, -canvasH / 2);
      } else {
        const zoom = 1.0 + globalT * 0.06;
        ctx.translate(canvasW / 2, canvasH / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-canvasW / 2, -canvasH / 2);
      }
    }
    drawCoverMedia(ctx, frame.bgMedia, canvasW, canvasH);
  } else {
    const backdrop =
      REEL_BACKDROPS[config.background.presetId % REEL_BACKDROPS.length] ?? REEL_BACKDROPS[0];
    const grad = ctx.createLinearGradient(0, 0, 0, canvasH);
    grad.addColorStop(0, backdrop.posterTint);
    grad.addColorStop(1, '#050C0B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }
  ctx.restore();

  // 1b. Optional lightweight background color filter (Android WebView safe — no heavy CSS blur/filter passes)
  const bgFilter = config.bgFilter ?? 'none';
  if (bgFilter !== 'none') {
    ctx.save();
    if (bgFilter === 'warm-gold') {
      ctx.fillStyle = 'rgba(186, 132, 48, 0.16)';
      ctx.fillRect(0, 0, canvasW, canvasH);
    } else if (bgFilter === 'cool-night') {
      ctx.fillStyle = 'rgba(18, 48, 92, 0.22)';
      ctx.fillRect(0, 0, canvasW, canvasH);
    } else if (bgFilter === 'calm-sepia') {
      ctx.fillStyle = 'rgba(112, 82, 48, 0.22)';
      ctx.fillRect(0, 0, canvasW, canvasH);
    } else if (bgFilter === 'mono-elegant') {
      ctx.fillStyle = 'rgba(20, 22, 26, 0.34)';
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
    ctx.restore();
  }

  // 2. Measured contrast scrim overlay + soft ambient vignette
  const scrimAlpha =
    config.background.kind === 'gradient'
      ? Math.min(0.45, config.scrimOpacity * 0.35)
      : config.scrimOpacity;
  const scrimGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
  scrimGrad.addColorStop(0, `rgba(${tpl.scrimColor}, ${Math.min(0.95, scrimAlpha + 0.14)})`);
  scrimGrad.addColorStop(0.45, `rgba(${tpl.scrimColor}, ${scrimAlpha})`);
  scrimGrad.addColorStop(1, `rgba(${tpl.scrimColor}, ${Math.min(0.96, scrimAlpha + 0.24)})`);
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Subtle center radial contrast veil over bright photo/video backdrops (keeps Basmalah & translations crisp)
  if (config.background.kind !== 'gradient' && !tpl.isLightSurface) {
    const centerVeil = ctx.createRadialGradient(
      canvasW * 0.5,
      canvasH * 0.49,
      canvasW * 0.08,
      canvasW * 0.5,
      canvasH * 0.49,
      canvasH * 0.48
    );
    centerVeil.addColorStop(0, `rgba(${tpl.scrimColor}, 0.28)`);
    centerVeil.addColorStop(0.65, `rgba(${tpl.scrimColor}, 0.12)`);
    centerVeil.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = centerVeil;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  // 2b. Subtle living atmospheric tone shift & breathing recitation aura across ayahs
  const globalClipT = Math.max(
    0,
    Math.min(
      1,
      typeof frame.overallProgress === 'number'
        ? frame.overallProgress
        : (frame.ayahIndex + frame.progress) / Math.max(1, frame.totalAyahs)
    )
  );
  const ayahPhase = (frame.ayahIndex * 0.37) % 1;
  const breathWave = 0.5 + 0.5 * Math.sin((globalClipT * 3.2 + frame.progress * 2.0 + ayahPhase) * Math.PI);

  if (tpl.isLightSurface) {
    // Gentle warm sunlit shift so light templates (kertas-hangat / fajar-emas) feel alive
    const sunX = canvasW * (0.25 + 0.5 * ((globalClipT + ayahPhase * 0.6) % 1));
    const sunY = canvasH * (0.18 + 0.22 * breathWave);
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 18 * scale, sunX, sunY, canvasW * 0.72);
    sunGrad.addColorStop(0, `rgba(196, 146, 56, ${(0.055 + breathWave * 0.032).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(196, 146, 56, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else {
    // Multi-ayah tonal evolution (shifts subtly every ayah so long reels never look static)
    const evoWave = 0.5 + 0.5 * Math.sin((globalClipT * 2 + ayahPhase) * Math.PI);
    const evoGrad = ctx.createRadialGradient(
      canvasW * (0.24 + 0.52 * ((globalClipT + ayahPhase * 0.45) % 1)),
      canvasH * (0.20 + 0.38 * evoWave),
      20 * scale,
      canvasW * 0.5,
      canvasH * 0.5,
      canvasH * 0.74
    );
    const tint =
      frame.ayahIndex % 3 === 1
        ? `rgba(104, 182, 174, ${(0.055 + evoWave * 0.035).toFixed(3)})`
        : frame.ayahIndex % 3 === 2
          ? `rgba(164, 146, 206, ${(0.048 + evoWave * 0.03).toFixed(3)})`
          : `rgba(229, 198, 112, ${(0.06 + evoWave * 0.038).toFixed(3)})`;
    evoGrad.addColorStop(0, tint);
    evoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = evoGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Delicate breathing volumetric halo centered behind Arabic recitation zone
    const auraGrad = ctx.createRadialGradient(
      canvasW * 0.5,
      canvasH * 0.45,
      20 * scale,
      canvasW * 0.5,
      canvasH * 0.45,
      canvasW * (0.48 + breathWave * 0.14)
    );
    auraGrad.addColorStop(0, `rgba(242, 214, 138, ${(0.042 + breathWave * 0.038).toFixed(3)})`);
    auraGrad.addColorStop(0.55, `rgba(229, 198, 112, ${(0.015 + breathWave * 0.015).toFixed(3)})`);
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  // Realistic layered cinematic atmospheric effects + subtle color grading matched to surah/ayah
  const ambientEffect = config.ambientEffect ?? (tpl.isLightSurface ? 'none' : 'dust');
  if (ambientEffect === 'none' && tpl.isLightSurface) {
    // Ultra-delicate sunlit parchment dust motes so 'none' light templates remain softly animated
    ctx.save();
    for (let p = 0; p < 12; p++) {
      const px = (((p * 79 + 13) % 90) + 5) / 100 * canvasW + Math.sin(globalClipT * Math.PI * 2.2 + p + ayahPhase * 6) * 16 * scale;
      const py = (((p * 43 + 17) % 100) / 100 - globalClipT * (0.1 + (p % 3) * 0.03) + 1) % 1 * canvasH;
      const r = (1.3 + (p % 3) * 1.0) * scale;
      const a = 0.045 + 0.065 * Math.pow(0.5 + 0.5 * Math.sin(globalClipT * Math.PI * 4 + p * 1.9), 2);
      ctx.fillStyle = `rgba(154, 116, 38, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (ambientEffect !== 'none') {
    const globalT = globalClipT;

    if (ambientEffect === 'dust') {
      // Warm volumetric bloom + 2-layer radial bokeh orbs & crisp floating golden motes
      ctx.save();
      if (!tpl.isLightSurface) {
        const halo = ctx.createRadialGradient(
          canvasW / 2,
          canvasH * 0.44,
          18 * scale,
          canvasW / 2,
          canvasH * 0.44,
          canvasW * 0.68
        );
        halo.addColorStop(0, 'rgba(235, 200, 110, 0.11)');
        halo.addColorStop(0.55, 'rgba(218, 178, 86, 0.035)');
        halo.addColorStop(1, 'rgba(229, 198, 112, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, canvasW, canvasH);
      }
      // Back bokeh layer (lightweight layered translucent circles — avoids per-frame gradient allocations on Mali/Exynos WebView)
      for (let b = 0; b < 8; b++) {
        const bx = (((b * 83 + 11) % 94) + 3) / 100 * canvasW + Math.sin(globalT * Math.PI * 2 + b) * 18 * scale;
        const by = (((b * 47 + 19) % 100) / 100 - globalT * (0.09 + (b % 3) * 0.025) + 1) % 1 * canvasH;
        const br = (22 + (b % 3) * 14) * scale;
        const ba = (tpl.isLightSurface ? 0.055 : 0.065) * (0.55 + 0.45 * Math.sin(globalT * Math.PI * 3 + b * 2.1));
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(176, 130, 48, ${(ba * 0.45).toFixed(3)})`
          : `rgba(248, 222, 146, ${(ba * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(176, 130, 48, ${(ba * 0.72).toFixed(3)})`
          : `rgba(248, 222, 146, ${(ba * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, br * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp micro dust sparkles
      for (let p = 0; p < 20; p++) {
        const seedX = ((p * 73 + 19) % 100) / 100;
        const seedY = ((p * 41 + 7) % 100) / 100;
        const radius = (1.4 + (p % 4) * 1.1) * scale;
        const driftY = (seedY - globalT * (0.18 + (p % 3) * 0.06) + 1) % 1;
        const driftX = seedX + Math.sin(globalT * Math.PI * 2.5 + p) * 0.02;
        const twinkle = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(globalT * Math.PI * 5 + p * 1.7), 2);
        const alpha = (tpl.isLightSurface ? 0.1 : 0.08 + (p % 3) * 0.04) * twinkle;
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(154, 116, 38, ${alpha.toFixed(3)})`
          : `rgba(252, 232, 168, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(driftX * canvasW, driftY * canvasH, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (ambientEffect === 'god-rays') {
      // Soft realistic volumetric sunlight shafts for fajar, ilmu, motivasi, harapan & cahaya
      ctx.save();
      if (!tpl.isLightSurface) {
        const bloom = ctx.createRadialGradient(
          canvasW * 0.72,
          canvasH * 0.06,
          12 * scale,
          canvasW * 0.62,
          canvasH * 0.24,
          canvasW * 0.95
        );
        bloom.addColorStop(0, 'rgba(255, 224, 152, 0.20)');
        bloom.addColorStop(0.45, 'rgba(235, 184, 96, 0.06)');
        bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, canvasW, canvasH);
        // Soft warm horizon rim wash so volumetric shafts feel grounded
        const horizonGlow = ctx.createLinearGradient(0, canvasH * 0.62, 0, canvasH);
        horizonGlow.addColorStop(0, 'rgba(255, 224, 152, 0)');
        horizonGlow.addColorStop(1, `rgba(226, 178, 88, ${(0.04 + breathWave * 0.035).toFixed(3)})`);
        ctx.fillStyle = horizonGlow;
        ctx.fillRect(0, canvasH * 0.62, canvasW, canvasH * 0.38);
      }
      const rayCount = 4;
      for (let i = 0; i < rayCount; i++) {
        const sway = Math.sin(globalT * Math.PI * 1.8 + i * 1.25 + ayahPhase * 3.1) * 32 * scale;
        const topX = canvasW * (0.22 + i * 0.23) + sway;
        const topW = (84 + (i % 2) * 52) * scale;
        const botX = topX - canvasW * 0.36;
        const botW = topW * 2.9;
        const pulse = 0.62 + 0.38 * Math.sin(globalT * Math.PI * 2.6 + i * 1.5);
        const alpha = (tpl.isLightSurface ? 0.048 : 0.068) * pulse;
        const rayGrad = ctx.createLinearGradient(topX, -20 * scale, botX, canvasH * 0.88);
        rayGrad.addColorStop(
          0,
          tpl.isLightSurface
            ? `rgba(196, 145, 52, ${(alpha * 1.15).toFixed(3)})`
            : `rgba(255, 234, 174, ${(alpha * 1.15).toFixed(3)})`
        );
        rayGrad.addColorStop(
          0.55,
          tpl.isLightSurface
            ? `rgba(196, 145, 52, ${(alpha * 0.42).toFixed(3)})`
            : `rgba(255, 226, 154, ${(alpha * 0.42).toFixed(3)})`
        );
        rayGrad.addColorStop(1, 'rgba(255, 228, 158, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(topX - topW / 2, -30 * scale);
        ctx.lineTo(topX + topW / 2, -30 * scale);
        ctx.lineTo(botX + botW / 2, canvasH * 0.94);
        ctx.lineTo(botX - botW / 2, canvasH * 0.94);
        ctx.closePath();
        ctx.fill();
      }
      // Sunlit dust drifting gently through the light beams
      for (let d = 0; d < 22; d++) {
        const dx = (((d * 61 + 23) % 92) + 4) / 100 * canvasW + Math.sin(globalT * Math.PI * 2 + d) * 14 * scale;
        const dy = (((d * 37 + 13) % 88) / 100 - globalT * 0.12 + 1) % 1 * canvasH * 0.86;
        const r = (1.3 + (d % 3) * 1.15) * scale;
        const a = (tpl.isLightSurface ? 0.08 : 0.18) * (0.35 + 0.65 * Math.sin(globalT * Math.PI * 4 + d * 1.3));
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(165, 118, 36, ${a.toFixed(3)})`
          : `rgba(255, 242, 202, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (ambientEffect === 'mist') {
      // Drifting translucent dew/fog ribbons for hutan, ketenangan, sabar & kesehatan
      ctx.save();
      if (!tpl.isLightSurface) {
        const sageTint = ctx.createLinearGradient(0, 0, 0, canvasH);
        sageTint.addColorStop(0, 'rgba(20, 62, 54, 0.06)');
        sageTint.addColorStop(0.65, 'rgba(130, 190, 174, 0.06)');
        sageTint.addColorStop(1, 'rgba(160, 212, 196, 0.14)');
        ctx.fillStyle = sageTint;
        ctx.fillRect(0, 0, canvasW, canvasH);
      }
      for (let m = 0; m < 6; m++) {
        const dir = m % 2 === 0 ? 1 : -1;
        const cx = ((0.15 + m * 0.18 + dir * globalT * (0.22 + (m % 3) * 0.06)) % 1.4 - 0.2) * canvasW;
        const cy = canvasH * (0.58 + (m % 3) * 0.14) + Math.sin(globalT * Math.PI * 2 + m) * 14 * scale;
        const rx = (280 + (m % 3) * 90) * scale;
        const ry = (110 + (m % 2) * 45) * scale;
        const alpha = tpl.isLightSurface ? 0.045 : 0.068;
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(80, 118, 106, ${(alpha * 0.55).toFixed(3)})`
          : `rgba(196, 232, 222, ${(alpha * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(80, 118, 106, ${(alpha * 0.72).toFixed(3)})`
          : `rgba(196, 232, 222, ${(alpha * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.58, ry * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle floating dew motes
      for (let p = 0; p < 14; p++) {
        const px = (((p * 79 + 17) % 94) + 3) / 100 * canvasW + Math.sin(globalT * Math.PI * 2 + p) * 20 * scale;
        const py = (((p * 43 + 29) % 100) / 100 + globalT * 0.06) % 1 * canvasH;
        const r = (1.6 + (p % 3) * 1.1) * scale;
        ctx.fillStyle = tpl.isLightSurface ? 'rgba(64, 104, 92, 0.12)' : 'rgba(218, 244, 236, 0.22)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (ambientEffect === 'rain') {
      // 2-layer parallax diagonal rain streaks + soft cool slate-teal mist at base
      ctx.save();
      if (!tpl.isLightSurface) {
        const mistWash = ctx.createLinearGradient(0, canvasH * 0.55, 0, canvasH);
        mistWash.addColorStop(0, 'rgba(180, 218, 230, 0)');
        mistWash.addColorStop(1, 'rgba(162, 212, 228, 0.12)');
        ctx.fillStyle = mistWash;
        ctx.fillRect(0, canvasH * 0.55, canvasW, canvasH * 0.45);
      }
      ctx.lineCap = 'round';
      // Far fine layer
      ctx.strokeStyle = tpl.isLightSurface
        ? 'rgba(40, 72, 68, 0.10)'
        : 'rgba(196, 228, 238, 0.12)';
      ctx.lineWidth = Math.max(0.8, 1.0 * scale);
      for (let r = 0; r < 24; r++) {
        const seedX = ((r * 67 + 13) % 100) / 100;
        const seedY = ((r * 29 + 11) % 100) / 100;
        const speed = 0.55 + (r % 4) * 0.1;
        const y = ((seedY + globalT * speed * 1.9) % 1.15 - 0.08) * canvasH;
        const x = ((seedX - globalT * 0.08 + 1) % 1) * canvasW;
        const len = (20 + (r % 3) * 12) * scale;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - len * 0.16, y + len);
        ctx.stroke();
      }
      // Near soft glinting drops
      ctx.strokeStyle = tpl.isLightSurface
        ? 'rgba(40, 72, 68, 0.18)'
        : 'rgba(220, 242, 248, 0.24)';
      ctx.lineWidth = Math.max(1.2, 1.8 * scale);
      for (let r = 0; r < 14; r++) {
        const seedX = ((r * 83 + 7) % 100) / 100;
        const seedY = ((r * 47 + 23) % 100) / 100;
        const speed = 0.85 + (r % 3) * 0.18;
        const y = ((seedY + globalT * speed * 2.2) % 1.18 - 0.09) * canvasH;
        const x = ((seedX - globalT * 0.13 + 1) % 1) * canvasW;
        const len = (36 + (r % 3) * 18) * scale;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - len * 0.16, y + len);
        ctx.stroke();
      }
      ctx.restore();
    } else if (ambientEffect === 'stars' || ambientEffect === 'moonlight') {
      ctx.save();
      if (ambientEffect === 'moonlight') {
        // Cool indigo atmospheric wash + luminous crescent moon halo in upper corner
        if (!tpl.isLightSurface) {
          const skyGrad = ctx.createRadialGradient(
            canvasW * 0.78,
            canvasH * 0.18,
            10 * scale,
            canvasW * 0.78,
            canvasH * 0.18,
            canvasW * 0.65
          );
          skyGrad.addColorStop(0, 'rgba(216, 224, 255, 0.22)');
          skyGrad.addColorStop(0.35, 'rgba(148, 164, 232, 0.09)');
          skyGrad.addColorStop(1, 'rgba(40, 46, 98, 0)');
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, canvasW, canvasH);
        }
        // Soft minimal crescent silhouette
        const mx = canvasW * 0.78;
        const my = canvasH * 0.18;
        const mr = 32 * scale;
        ctx.fillStyle = tpl.isLightSurface ? 'rgba(124, 108, 72, 0.22)' : 'rgba(240, 244, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgb(${tpl.scrimColor})`;
        ctx.beginPath();
        ctx.arc(mx - mr * 0.34, my - mr * 0.16, mr * 0.86, 0, Math.PI * 2);
        ctx.fill();
      }

      // Multi-tier starfield with subtle warmth variation & cross-glint
      const starCount = ambientEffect === 'moonlight' ? 32 : 34;
      for (let s = 0; s < starCount; s++) {
        const sx = (((s * 59 + 17) % 96) + 2) / 100 * canvasW;
        const sy = (((s * 37 + 9) % (ambientEffect === 'moonlight' ? 62 : 76)) + 3) / 100 * canvasH;
        const pulse =
          0.24 +
          0.76 *
            Math.pow(0.5 + 0.5 * Math.sin(globalT * Math.PI * (3 + (s % 4)) + s * 1.9), 2);
        const r = (1.1 + (s % 3) * 0.95) * scale;
        const warmTint = s % 4 === 0;
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(139, 94, 34, ${(pulse * 0.22).toFixed(3)})`
          : warmTint
            ? `rgba(255, 240, 206, ${(pulse * 0.62).toFixed(3)})`
            : `rgba(218, 232, 255, ${(pulse * 0.62).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        if (s % 5 === 0 && pulse > 0.68) {
          ctx.strokeStyle = tpl.isLightSurface
            ? `rgba(139, 94, 34, ${(pulse * 0.18).toFixed(3)})`
            : `rgba(244, 248, 255, ${(pulse * 0.48).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, 1.15 * scale);
          const arm = r * 3.4;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }

      // Single delicate shooting-star shimmer per clip
      const meteorT = (globalT * 1.15) % 1;
      if (meteorT > 0.22 && meteorT < 0.44 && !tpl.isLightSurface) {
        const mt = (meteorT - 0.22) / 0.22;
        const headX = canvasW * (0.18 + mt * 0.52);
        const headY = canvasH * (0.14 + mt * 0.16);
        const tailX = headX - 96 * scale;
        const tailY = headY - 30 * scale;
        const mAlpha = Math.sin(mt * Math.PI) * 0.65;
        const mg = ctx.createLinearGradient(headX, headY, tailX, tailY);
        mg.addColorStop(0, `rgba(255, 250, 232, ${mAlpha.toFixed(3)})`);
        mg.addColorStop(1, 'rgba(255, 250, 232, 0)');
        ctx.strokeStyle = mg;
        ctx.lineWidth = Math.max(1.2, 2.0 * scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
      ctx.restore();
    } else if (ambientEffect === 'water-ripple') {
      // Expanding concentric translucent light ripples + serene teal shimmer
      ctx.save();
      if (!tpl.isLightSurface) {
        const waterTint = ctx.createLinearGradient(0, canvasH * 0.48, 0, canvasH);
        waterTint.addColorStop(0, 'rgba(72, 168, 192, 0)');
        waterTint.addColorStop(1, 'rgba(90, 186, 206, 0.14)');
        ctx.fillStyle = waterTint;
        ctx.fillRect(0, canvasH * 0.48, canvasW, canvasH * 0.52);
      }
      const centerX = canvasW / 2;
      const centerY = canvasH * 0.78;
      for (let w = 0; w < 4; w++) {
        const phase = (globalT * 1.6 + w * 0.25) % 1;
        const rx = (46 + phase * canvasW * 0.46) * scale;
        const ry = rx * 0.28;
        const alpha = (1 - phase) * (tpl.isLightSurface ? 0.16 : 0.22);
        ctx.strokeStyle = tpl.isLightSurface
          ? `rgba(48, 108, 120, ${alpha.toFixed(3)})`
          : `rgba(176, 232, 244, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1, (2.2 - phase * 1.2) * scale);
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Gentle surface shimmer motes
      for (let p = 0; p < 12; p++) {
        const px = (((p * 71 + 13) % 88) + 6) / 100 * canvasW;
        const py = canvasH * (0.62 + ((p * 23) % 28) / 100);
        const tw = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(globalT * Math.PI * 5 + p * 1.9), 2);
        ctx.fillStyle = tpl.isLightSurface
          ? `rgba(48, 108, 120, ${(tw * 0.16).toFixed(3)})`
          : `rgba(216, 246, 255, ${(tw * 0.36).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(px, py, (4 + (p % 3) * 3) * scale, 1.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (ambientEffect === 'vignette-glow') {
      // Breathing lantern-like warm halo + soft edge vignette + subtle rising warm embers
      ctx.save();
      const breath = 0.5 + 0.5 * Math.sin(globalT * Math.PI * 4);
      const centerGlow = ctx.createRadialGradient(
        canvasW / 2,
        canvasH * 0.46,
        28 * scale,
        canvasW / 2,
        canvasH * 0.46,
        canvasW * (0.6 + breath * 0.12)
      );
      centerGlow.addColorStop(
        0,
        tpl.isLightSurface
          ? `rgba(168, 118, 42, ${(0.05 + breath * 0.04).toFixed(3)})`
          : `rgba(235, 194, 106, ${(0.08 + breath * 0.07).toFixed(3)})`
      );
      centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, canvasW, canvasH);

      const edgeVig = ctx.createRadialGradient(
        canvasW / 2,
        canvasH / 2,
        canvasW * 0.32,
        canvasW / 2,
        canvasH / 2,
        canvasH * 0.68
      );
      edgeVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      edgeVig.addColorStop(
        1,
        tpl.isLightSurface
          ? `rgba(34, 26, 16, ${(0.14 + breath * 0.06).toFixed(3)})`
          : `rgba(0, 0, 0, ${(0.32 + breath * 0.14).toFixed(3)})`
      );
      ctx.fillStyle = edgeVig;
      ctx.fillRect(0, 0, canvasW, canvasH);

      if (!tpl.isLightSurface) {
        for (let e = 0; e < 12; e++) {
          const ex = (((e * 89 + 11) % 90) + 5) / 100 * canvasW + Math.sin(globalT * Math.PI * 3 + e) * 16 * scale;
          const ey = (((e * 47 + 29) % 100) / 100 - globalT * (0.24 + (e % 3) * 0.06) + 1) % 1 * canvasH;
          const er = (1.6 + (e % 3) * 1.1) * scale;
          const ea = (0.14 + 0.24 * Math.sin(globalT * Math.PI * 4 + e)) * (ey / canvasH);
          ctx.fillStyle = `rgba(255, 206, 128, ${Math.max(0.04, ea).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(ex, ey, er, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // 3. Template Frame Ornaments (proportioned cleanly across 9:16, 4:5, and 1:1)
  const isCompactH = canvasH / canvasW < 1.35;
  const hasBottomFooter =
    config.handlePosition !== 'top' &&
    (config.accountHandle.trim().length > 0 || (config.socialPlatforms?.length ?? 0) > 0);
  const frameBottomMargin = hasBottomFooter ? (isCompactH ? 114 : 132) : isCompactH ? 64 : 94;
  const frameTopMargin = isCompactH ? 58 : 118;

  const effectiveFrame =
    config.frameStyleOverride && config.frameStyleOverride !== 'auto'
      ? config.frameStyleOverride
      : tpl.frameStyle;

  ctx.save();
  if (effectiveFrame === 'thin') {
    const pad = (isCompactH ? 44 : 64) * scale;
    const bottomPad = (hasBottomFooter ? (isCompactH ? 114 : 132) : isCompactH ? 44 : 64) * scale;
    ctx.strokeStyle = tpl.isLightSurface ? 'rgba(154,116,38,0.28)' : 'rgba(229,198,112,0.32)';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.strokeRect(pad, pad, canvasW - pad * 2, canvasH - pad - bottomPad);
  } else if (effectiveFrame === 'editorial') {
    const padX = 76 * scale;
    const topLineY = frameTopMargin * scale;
    const bottomLineY =
      canvasH - (hasBottomFooter ? (isCompactH ? 116 : 134) : isCompactH ? 62 : 118) * scale;
    ctx.strokeStyle = tpl.isLightSurface ? 'rgba(139,94,34,0.35)' : 'rgba(222,180,103,0.38)';
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(padX, topLineY);
    ctx.lineTo(canvasW - padX, topLineY);
    ctx.moveTo(padX, bottomLineY);
    ctx.lineTo(canvasW - padX, bottomLineY);
    ctx.stroke();
  } else if (effectiveFrame === 'geometric') {
    const pad = (isCompactH ? 42 : 60) * scale;
    const innerPad = pad + 14 * scale;
    const bottomPad = (hasBottomFooter ? (isCompactH ? 114 : 132) : isCompactH ? 42 : 60) * scale;
    const innerBottom = bottomPad + 14 * scale;
    ctx.strokeStyle = tpl.accentColor;
    ctx.globalAlpha = 0.44;
    ctx.lineWidth = Math.max(1.5, 2.4 * scale);
    ctx.strokeRect(pad, pad, canvasW - pad * 2, canvasH - pad - bottomPad);
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.strokeRect(innerPad, innerPad, canvasW - innerPad * 2, canvasH - innerPad - innerBottom);
    const dm = 9 * scale;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = tpl.accentColor;
    for (const [cx, cy] of [
      [canvasW / 2, pad],
      [canvasW / 2, canvasH - bottomPad],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - dm);
      ctx.lineTo(cx + dm, cy);
      ctx.lineTo(cx, cy + dm);
      ctx.lineTo(cx - dm, cy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (effectiveFrame === 'mihrab') {
    // Signature Islamic pointed arch inspired by the official Reel Quran icon
    const padX = (isCompactH ? 56 : 74) * scale;
    const archBottom = canvasH - frameBottomMargin * scale;
    const apexY = (isCompactH ? 54 : 128) * scale;
    const archHeight = Math.max(200 * scale, archBottom - apexY);
    const archShoulderY = apexY + Math.min(262 * scale, archHeight * 0.24);
    const ctrlY = apexY + (archShoulderY - apexY) * 0.36;
    ctx.strokeStyle = tpl.accentColor;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = Math.max(2, 5 * scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(padX, archBottom);
    ctx.lineTo(padX, archShoulderY);
    ctx.quadraticCurveTo(padX, ctrlY, canvasW / 2, apexY);
    ctx.quadraticCurveTo(canvasW - padX, ctrlY, canvasW - padX, archShoulderY);
    ctx.lineTo(canvasW - padX, archBottom);
    ctx.closePath();
    ctx.stroke();

    // Subtle top apex diamond finial for architectural balance (replaces sharp L-corner brackets)
    const fin = 8 * scale;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = tpl.accentColor;
    ctx.beginPath();
    ctx.moveTo(canvasW / 2, apexY - fin * 1.15);
    ctx.lineTo(canvasW / 2 + fin * 0.85, apexY);
    ctx.lineTo(canvasW / 2, apexY + fin * 1.15);
    ctx.lineTo(canvasW / 2 - fin * 0.85, apexY);
    ctx.closePath();
    ctx.fill();
  }
  // Travelling subtle gold specular gleam gliding gently along the frame border
  if (effectiveFrame !== 'none' && !config.safeRenderMode) {
    const sweepT = (frame.progress * 1.15 + ayahPhase) % 1;
    const sweepCenterX = canvasW * (-0.15 + sweepT * 1.3);
    const sweepHalf = 130 * scale;
    const padX = (effectiveFrame === 'editorial' ? 76 : effectiveFrame === 'mihrab' ? (isCompactH ? 56 : 74) : isCompactH ? 44 : 64) * scale;
    const topY = (effectiveFrame === 'editorial' ? frameTopMargin : effectiveFrame === 'mihrab' ? (isCompactH ? 54 : 128) : isCompactH ? 44 : 64) * scale;
    const botY = canvasH - (hasBottomFooter ? (isCompactH ? 114 : 132) : isCompactH ? 44 : 64) * scale;
    const gleamAlpha = Math.sin(Math.min(1, Math.max(0, sweepT)) * Math.PI) * (tpl.isLightSurface ? 0.35 : 0.62);
    if (gleamAlpha > 0.04 && effectiveFrame !== 'mihrab') {
      const gleamGrad = ctx.createLinearGradient(sweepCenterX - sweepHalf, 0, sweepCenterX + sweepHalf, 0);
      gleamGrad.addColorStop(0, 'rgba(255, 240, 190, 0)');
      gleamGrad.addColorStop(0.5, tpl.isLightSurface ? `rgba(182, 134, 46, ${gleamAlpha.toFixed(3)})` : `rgba(255, 244, 206, ${gleamAlpha.toFixed(3)})`);
      gleamGrad.addColorStop(1, 'rgba(255, 240, 190, 0)');
      ctx.strokeStyle = gleamGrad;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.beginPath();
      ctx.moveTo(Math.max(padX, sweepCenterX - sweepHalf), topY);
      ctx.lineTo(Math.min(canvasW - padX, sweepCenterX + sweepHalf), topY);
      ctx.moveTo(Math.max(padX, canvasW - sweepCenterX - sweepHalf), botY);
      ctx.lineTo(Math.min(canvasW - padX, canvasW - sweepCenterX + sweepHalf), botY);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Optional delicate Islamic geometric corner ornaments (skipped on curved mihrab arches to avoid colliding shapes)
  if (config.cornerOrnament !== false && effectiveFrame !== 'none' && effectiveFrame !== 'mihrab') {
    drawCornerOrnaments(ctx, canvasW, canvasH, scale, tpl, hasBottomFooter, isCompactH);
  }

  // Optional PNG Logo Watermark
  if (frame.watermarkImg) {
    const wmSize = Math.max(36, Math.min(160, config.watermarkSize ?? 84)) * scale;
    const wmAlpha = Math.max(0.15, Math.min(1, config.watermarkOpacity ?? 0.78));
    const marginX = 64 * scale;
    const marginTop = (isCompactH ? 56 : 112) * scale;
    const marginBot = (hasBottomFooter ? (isCompactH ? 130 : 165) : isCompactH ? 56 : 112) * scale;
    const ratio =
      frame.watermarkImg.naturalWidth > 0 && frame.watermarkImg.naturalHeight > 0
        ? frame.watermarkImg.naturalWidth / frame.watermarkImg.naturalHeight
        : 1;
    const drawW = ratio >= 1 ? wmSize : wmSize * ratio;
    const drawH = ratio >= 1 ? wmSize / ratio : wmSize;
    const corner = config.watermarkCorner ?? 'top-right';
    const x = corner.endsWith('left') ? marginX : canvasW - marginX - drawW;
    const y = corner.startsWith('top') ? marginTop : canvasH - marginBot - drawH;
    ctx.save();
    ctx.globalAlpha = wmAlpha;
    ctx.drawImage(frame.watermarkImg, x, y, drawW, drawH);
    ctx.restore();
  }

  // 4. Account Handle & Social Media Bar (anchored at very bottom or top safe area)
  const handleClean = config.accountHandle.trim();
  const handleText = handleClean
    ? handleClean.startsWith('@')
      ? handleClean
      : `@${handleClean}`
    : '';
  const platforms: SocialPlatformId[] = Array.isArray(config.socialPlatforms)
    ? config.socialPlatforms
    : [];

  if (handleText || platforms.length > 0) {
    drawSocialFooterBar(ctx, canvasW, canvasH, scale, tpl, {
      handleText,
      platforms,
      position: config.handlePosition,
    });
  }

  // 5. Animated content group (configurable transition style between ayahs)
  ctx.save();
  const safeAlpha = Math.max(0, Math.min(1, frame.fadeAlpha));
  const easeAlpha = safeAlpha * safeAlpha * (3 - 2 * safeAlpha);
  const tStyle = config.transitionStyle ?? 'slide-up';
  if (tStyle === 'none') {
    ctx.globalAlpha = 1;
  } else if (tStyle === 'fade') {
    ctx.globalAlpha = easeAlpha;
  } else if (tStyle === 'zoom-soft') {
    const zScale = 0.96 + easeAlpha * 0.04;
    ctx.globalAlpha = easeAlpha;
    ctx.translate(canvasW / 2, canvasH / 2);
    ctx.scale(zScale, zScale);
    ctx.translate(-canvasW / 2, -canvasH / 2);
  } else {
    const glideOffsetY = (1 - easeAlpha) * 26 * scale;
    ctx.globalAlpha = easeAlpha;
    ctx.translate(0, glideOffsetY);
  }
  if (!tpl.isLightSurface && !config.safeRenderMode) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 8 * scale;
    ctx.shadowOffsetY = 2 * scale;
  }

  const phase = frame.phase ?? 'ayah';
  if (phase === 'intro' || phase === 'outro' || phase === 'hook' || phase === 'hikmah') {
    drawIntroOutroContent(ctx, canvasW, canvasH, scale, tpl, config, frame, phase);
    ctx.restore();

    const totalProgress =
      typeof frame.overallProgress === 'number'
        ? frame.overallProgress
        : phase === 'outro'
          ? 1
          : 0.04;
    drawVideoProgressBar(ctx, canvasW, canvasH, scale, tpl, config, totalProgress);
    return;
  }

  const contentMaxW = canvasW - (isCompactH ? 180 : 204) * scale;
  const visualChunk = getVisualAyahChunk(
    ayah,
    frame.progress,
    config.splitLongAyah !== false
  );
  const displayArabic = visualChunk.arabic;
  const displayTranslationId = visualChunk.translationId;
  const displayTranslationEn = visualChunk.translationEn;
  const activeWordIdx =
    config.highlightStyle === 'none'
      ? -1
      : estimateActiveWordIndex(displayArabic, visualChunk.chunkProgress);

  const hasTopHandle =
    config.handlePosition === 'top' &&
    (config.accountHandle.trim().length > 0 || (config.socialPlatforms?.length ?? 0) > 0);
  const safeTopY = (hasTopHandle ? 136 : isCompactH ? 92 : 204) * scale;
  const safeBottomY =
    canvasH - (hasBottomFooter ? (isCompactH ? 152 : 210) : isCompactH ? 92 : 150) * scale;
  const safeSpanH = Math.max(160 * scale, safeBottomY - safeTopY);

  // Measure with automatic vertical fit scaling so Arabic & FULL translations never truncate prematurely
  const arabicFontFamily = getArabicFontFamily(config.arabicFont);
  const isQuoteCard = Boolean(config.quoteCardMode);
  const shouldShowArabic = Boolean(config.showArabic) && displayArabic.trim().length > 0;
  const baseArabicUnscaled = isQuoteCard
    ? shouldShowArabic
      ? Math.min(56, Math.max(40, config.arabicSize * 0.82))
      : 0
    : config.arabicSize;
  const baseArabicPx =
    (displayArabic.length > 220
      ? baseArabicUnscaled * 0.72
      : displayArabic.length > 130
        ? baseArabicUnscaled * 0.84
        : baseArabicUnscaled) * scale;
  const baseTransPx = Math.max(18, config.translationSize - 4) * scale;
  const baseTrPx =
    (isQuoteCard
      ? shouldShowArabic
        ? Math.max(32, config.translationSize * 1.14)
        : Math.max(36, config.translationSize * 1.26)
      : config.translationSize) * scale;

  const refHeight = config.showReference ? 70 * scale : 0;
  const quoteMarkHeight =
    isQuoteCard && config.showTranslation ? 38 * scale : 0;

  let fitScale = 1;
  let adaptiveArabicPx = baseArabicPx;
  let arabicLineH = adaptiveArabicPx * 1.88;
  let arabicLines: ArabicWordToken[][] = [];
  let arabicSpaceW = 0;

  let transPx = baseTransPx;
  let transLineH = transPx * 1.5;
  let transLines: string[] = [];

  let trPx = baseTrPx;
  let trLineH = trPx * (isQuoteCard ? 1.48 : 1.52);
  let trIdLines: string[] = [];
  let trEnLines: string[] = [];

  let dividerHeight = 0;
  let transHeight = 0;
  let trIdHeight = 0;
  let trEnHeight = 0;
  let totalH = 0;

  for (let attempt = 0; attempt < 9; attempt++) {
    adaptiveArabicPx = baseArabicPx * fitScale;
    arabicLineH = adaptiveArabicPx * 1.88;
    arabicLines = [];
    arabicSpaceW = 0;

    if (shouldShowArabic) {
      ctx.font = `400 ${adaptiveArabicPx}px ${arabicFontFamily}`;
      arabicSpaceW = Math.max(12 * scale, ctx.measureText(' ').width * 1.32);
      arabicLines = wrapArabicWords(ctx, displayArabic, contentMaxW, arabicSpaceW);
      if (arabicLines.length === 0) {
        const w = ctx.measureText(displayArabic.trim()).width;
        arabicLines = [[{ text: displayArabic.trim(), index: 0, width: w }]];
      }
    }

    transPx = Math.max(16 * scale, baseTransPx * fitScale);
    transLineH = transPx * 1.48;
    transLines = [];
    if (config.showTransliteration && visualChunk.transliteration) {
      ctx.font = `italic 400 ${transPx}px "Plus Jakarta Sans", sans-serif`;
      transLines = wrapLtrLines(
        ctx,
        visualChunk.transliteration,
        contentMaxW,
        attempt >= 5 ? 8 : 6
      );
    }

    trPx = Math.max(18 * scale, baseTrPx * fitScale);
    trLineH = trPx * (isQuoteCard ? 1.46 : 1.5);
    trIdLines = [];
    trEnLines = [];
    if (config.showTranslation) {
      ctx.font = `400 ${trPx}px "Plus Jakarta Sans", sans-serif`;
      if (config.languageMode === 'id' || config.languageMode === 'both') {
        trIdLines = wrapLtrLines(ctx, displayTranslationId, contentMaxW, 12);
      }
      if ((config.languageMode === 'en' || config.languageMode === 'both') && displayTranslationEn) {
        ctx.font = `400 ${trPx * 0.94}px "Plus Jakarta Sans", sans-serif`;
        trEnLines = wrapLtrLines(ctx, displayTranslationEn, contentMaxW, 10);
      }
    }

    const arabicHeight = arabicLines.length * arabicLineH;
    dividerHeight =
      arabicLines.length > 0 && (transLines.length > 0 || trIdLines.length > 0 || trEnLines.length > 0)
        ? (isCompactH ? 46 : 60) * scale * Math.max(0.76, fitScale)
        : 0;
    transHeight =
      transLines.length > 0 ? transLines.length * transLineH + 20 * scale * fitScale : 0;
    trIdHeight = trIdLines.length > 0 ? trIdLines.length * trLineH : 0;
    trEnHeight =
      trEnLines.length > 0
        ? trEnLines.length * trLineH + (trIdLines.length > 0 ? 18 * scale * fitScale : 0)
        : 0;

    totalH =
      refHeight +
      arabicHeight +
      dividerHeight +
      transHeight +
      quoteMarkHeight +
      trIdHeight +
      trEnHeight;

    if (totalH <= safeSpanH || fitScale <= 0.54) {
      break;
    }
    fitScale *= Math.max(0.84, Math.min(0.93, safeSpanH / Math.max(1, totalH)));
  }

  const availableH = Math.max(totalH, safeSpanH);

  let anchorY = safeTopY + (availableH - totalH) / 2;
  if (config.textPosition === 'top') {
    anchorY = safeTopY + availableH * 0.08;
  } else if (config.textPosition === 'bottom') {
    anchorY = safeBottomY - totalH - availableH * 0.06;
  }
  const offsetPx = Math.max(-140, Math.min(140, config.textOffsetY || 0)) * scale;
  const maxCursorY = Math.max(safeTopY, safeBottomY - totalH);
  let cursorY = Math.max(safeTopY, Math.min(maxCursorY, anchorY + offsetPx));

  // Smooth staggered micro-entrance in REAL SECONDS (completes in <= 0.42s even on 40-second ayahs!)
  const baseGroupAlpha = ctx.globalAlpha;
  const segDur = Math.max(0.8, frame.segmentDurationSec ?? 6);
  const elapsedInSeg = frame.progress * segDur;
  const useStagger =
    tStyle !== 'none' &&
    (frame.fadeAlpha < 0.99 || (frame.progress > 0.001 && elapsedInSeg < 0.48));
  const stageEase = (startSec: number, endSec: number) => {
    if (!useStagger) return 1;
    const raw = Math.max(0, Math.min(1, (elapsedInSeg - startSec) / Math.max(0.05, endSec - startSec)));
    return 1 - Math.pow(1 - raw, 3);
  };
  const refIn = stageEase(0.0, 0.22);
  const arabIn = stageEase(0.03, 0.28);
  const divIn = stageEase(0.08, 0.36);
  const trIn = stageEase(0.10, 0.42);

  // Reference Header
  if (config.showReference) {
    ctx.save();
    ctx.globalAlpha = baseGroupAlpha * (0.52 + 0.48 * refIn);
    ctx.translate(0, (1 - refIn) * 8 * scale);
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = tpl.accentColor;
    ctx.font = `600 ${30 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `QS. ${ayah.surahNameLatin}  ·  ${ayah.surahNumber}:${ayah.ayahNumber}`,
      canvasW / 2,
      cursorY + 26 * scale
    );
    ctx.restore();
    cursorY += refHeight;
  }

  // Arabic Text with Estimated Word Highlighting (RTL word-by-word)
  if (shouldShowArabic && arabicLines.length > 0) {
    ctx.save();
    ctx.globalAlpha = baseGroupAlpha * (0.55 + 0.45 * arabIn);
    ctx.translate(0, (1 - arabIn) * 10 * scale);
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = `400 ${adaptiveArabicPx}px ${arabicFontFamily}`;

    for (const line of arabicLines) {
      const lineTotalW =
        line.reduce((acc, tok) => acc + tok.width, 0) +
        Math.max(0, line.length - 1) * arabicSpaceW;
      let rightX = canvasW / 2 + lineTotalW / 2;
      const baselineY = cursorY + adaptiveArabicPx * 1.15;

      for (const tok of line) {
        const isActive = tok.index === activeWordIdx;
        const wordLeft = rightX - tok.width;

        if (isActive) {
          drawWordHighlight(
            ctx,
            config.highlightStyle,
            wordLeft,
            baselineY,
            tok.width,
            adaptiveArabicPx,
            scale,
            tpl.highlightBg,
            tpl.accentColor
          );
        }

        ctx.fillStyle =
          isActive && config.highlightStyle !== 'none' ? tpl.highlightText : tpl.arabicColor;
        ctx.fillText(tok.text, rightX, baselineY);
        rightX -= tok.width + arabicSpaceW;
      }

      cursorY += arabicLineH;
    }
    ctx.restore();
  }

  // Ornamental Divider with animated expanding arms & pulsing diamond crest
  if (dividerHeight > 0) {
    ctx.save();
    ctx.direction = 'ltr';
    const midY = cursorY + dividerHeight / 2;
    const armOuter = (18 + 62 * divIn) * scale;
    const armInner = 14 * scale;
    ctx.strokeStyle = tpl.accentColor;
    ctx.fillStyle = tpl.accentColor;
    ctx.shadowBlur = 0;
    ctx.globalAlpha = baseGroupAlpha * (0.52 * divIn);
    ctx.lineWidth = Math.max(1.2, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(canvasW / 2 - armOuter, midY);
    ctx.lineTo(canvasW / 2 - armInner, midY);
    ctx.moveTo(canvasW / 2 + armInner, midY);
    ctx.lineTo(canvasW / 2 + armOuter, midY);
    ctx.stroke();

    // Gently breathing center diamond motif
    const diamondScale = (0.7 + 0.3 * divIn) * (0.94 + 0.08 * breathWave);
    ctx.globalAlpha = baseGroupAlpha * (0.88 * Math.max(0.25, divIn));
    const d = 5.8 * scale * diamondScale;
    ctx.beginPath();
    ctx.moveTo(canvasW / 2, midY - d);
    ctx.lineTo(canvasW / 2 + d, midY);
    ctx.lineTo(canvasW / 2, midY + d);
    ctx.lineTo(canvasW / 2 - d, midY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    cursorY += dividerHeight;
  }

  // Transliteration & Translations share crisp glide-in right after Arabic (never dim ghosts!)
  ctx.save();
  ctx.globalAlpha = baseGroupAlpha * (0.50 + 0.50 * trIn);
  ctx.translate(0, (1 - trIn) * 10 * scale);

  // Transliteration
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  if (transLines.length > 0) {
    ctx.fillStyle = tpl.accentColor;
    ctx.font = `italic 400 ${transPx}px "Plus Jakarta Sans", sans-serif`;
    for (const line of transLines) {
      ctx.fillText(line, canvasW / 2, cursorY + transPx);
      cursorY += transLineH;
    }
    cursorY += 20 * scale * fitScale;
  }

  // Subtle decorative quote mark in Quote Card mode (Arabic stays visible whenever showArabic is ON)
  if (quoteMarkHeight > 0 && (trIdLines.length > 0 || trEnLines.length > 0)) {
    ctx.save();
    ctx.fillStyle = tpl.accentColor;
    ctx.globalAlpha = ctx.globalAlpha * 0.65;
    ctx.font = `700 ${52 * scale}px "Fraunces", Georgia, serif`;
    ctx.fillText('“', canvasW / 2, cursorY + 34 * scale);
    ctx.restore();
    cursorY += quoteMarkHeight;
  }

  // Indonesian Translation (with optional gentle gold highlight on key sacred/thematic words)
  if (trIdLines.length > 0) {
    ctx.font = `400 ${trPx}px "Plus Jakarta Sans", sans-serif`;
    const useKeywordAccent = config.highlightKeywords !== false;
    for (const line of trIdLines) {
      drawHighlightedTranslationLine(
        ctx,
        line,
        canvasW / 2,
        cursorY + trPx,
        tpl.textColor,
        tpl.accentColor,
        useKeywordAccent
      );
      cursorY += trLineH;
    }
  }

  // English Translation
  if (trEnLines.length > 0) {
    if (trIdLines.length > 0) cursorY += 18 * scale * fitScale;
    ctx.fillStyle = tpl.isLightSurface ? tpl.mutedColor : 'rgba(244, 241, 232, 0.84)';
    ctx.font = `400 ${trPx * 0.94}px "Plus Jakarta Sans", sans-serif`;
    for (const line of trEnLines) {
      ctx.fillText(line, canvasW / 2, cursorY + trPx);
      cursorY += trLineH;
    }
  }

  ctx.restore();
  ctx.restore();

  // 6. Subtle configurable progress bar (bottom, top, or hidden)
  const totalProgress =
    typeof frame.overallProgress === 'number'
      ? frame.overallProgress
      : (frame.ayahIndex + frame.progress) / Math.max(1, frame.totalAyahs);
  drawVideoProgressBar(ctx, canvasW, canvasH, scale, tpl, config, totalProgress);
}

function drawVideoProgressBar(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scale: number,
  tpl: ReturnType<typeof getTemplateById>,
  config: StudioConfig,
  totalProgress: number
) {
  const pos = config.progressBarPosition ?? 'bottom';
  if (pos === 'none') return;
  const clamped = Math.max(0, Math.min(1, totalProgress));
  ctx.save();
  ctx.fillStyle = tpl.isLightSurface ? 'rgba(23,40,36,0.14)' : 'rgba(255,255,255,0.18)';
  if (pos === 'top') {
    const h = Math.max(3, 5.5 * scale);
    const fillW = canvasW * clamped;
    ctx.fillRect(0, 0, canvasW, h);
    ctx.fillStyle = tpl.accentColor;
    ctx.fillRect(0, 0, fillW, h);
    if (clamped > 0.01 && clamped < 0.995) {
      ctx.fillStyle = tpl.isLightSurface ? 'rgba(182,134,46,0.45)' : 'rgba(255,244,206,0.72)';
      ctx.beginPath();
      ctx.arc(fillW, h / 2, h * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const barY = canvasH - 22 * scale;
    const barW = canvasW - 180 * scale;
    const barX = 90 * scale;
    const h = Math.max(2.5, 4.5 * scale);
    const fillW = barW * clamped;
    ctx.fillRect(barX, barY, barW, h);
    ctx.fillStyle = tpl.accentColor;
    ctx.fillRect(barX, barY, fillW, h);
    if (clamped > 0.01 && clamped < 0.995) {
      ctx.fillStyle = tpl.isLightSurface ? 'rgba(182,134,46,0.45)' : 'rgba(255,244,206,0.72)';
      ctx.beginPath();
      ctx.arc(barX + fillW, barY + h / 2, h * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCornerOrnaments(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scale: number,
  tpl: ReturnType<typeof getTemplateById>,
  hasBottomFooter: boolean,
  isCompactH: boolean
) {
  const padX = (isCompactH ? 38 : 54) * scale;
  const topY = (isCompactH ? 38 : 66) * scale;
  const bottomY = canvasH - (hasBottomFooter ? (isCompactH ? 114 : 134) : isCompactH ? 42 : 66) * scale;
  const arm = (isCompactH ? 34 : 44) * scale;
  const inner = 8 * scale;

  ctx.save();
  ctx.strokeStyle = tpl.accentColor;
  ctx.fillStyle = tpl.accentColor;
  ctx.globalAlpha = tpl.isLightSurface ? 0.42 : 0.48;
  ctx.lineWidth = Math.max(1.4, 2.2 * scale);

  const corners: Array<{ x: number; y: number; sx: number; sy: number }> = [
    { x: padX, y: topY, sx: 1, sy: 1 },
    { x: canvasW - padX, y: topY, sx: -1, sy: 1 },
    { x: padX, y: bottomY, sx: 1, sy: -1 },
    { x: canvasW - padX, y: bottomY, sx: -1, sy: -1 },
  ];

  for (const c of corners) {
    // Outer L-bracket
    ctx.beginPath();
    ctx.moveTo(c.x, c.y + c.sy * arm);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(c.x + c.sx * arm, c.y);
    ctx.stroke();

    // Inner stepped diamond accent
    ctx.beginPath();
    ctx.moveTo(c.x + c.sx * inner, c.y + c.sy * (arm * 0.56));
    ctx.lineTo(c.x + c.sx * inner, c.y + c.sy * inner);
    ctx.lineTo(c.x + c.sx * (arm * 0.56), c.y + c.sy * inner);
    ctx.stroke();

    // Tiny corner diamond star
    const dx = c.x + c.sx * (inner * 2.1);
    const dy = c.y + c.sy * (inner * 2.1);
    const r = 3.2 * scale;
    ctx.beginPath();
    ctx.moveTo(dx, dy - r);
    ctx.lineTo(dx + r, dy);
    ctx.lineTo(dx, dy + r);
    ctx.lineTo(dx - r, dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function splitTextByWords(text: string, chunks: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (chunks <= 1 || words.length <= 6) return [text.trim()];
  const out: string[] = [];
  const per = Math.ceil(words.length / chunks);
  for (let i = 0; i < words.length; i += per) {
    out.push(words.slice(i, i + per).join(' '));
  }
  return out;
}

function splitTranslationByRatios(text: string, weights: number[]): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const chunks = weights.length;
  if (chunks <= 1 || words.length <= 6) return [text.trim()];
  const totalW = Math.max(0.001, weights.reduce((a, b) => a + b, 0));

  const splitIndices: number[] = [];
  let prevIdx = 0;
  let cumW = 0;
  for (let c = 0; c < chunks - 1; c++) {
    cumW += weights[c];
    const targetIdx = Math.round((cumW / totalW) * words.length);
    const remainingChunks = chunks - 1 - c;
    const minIdx = prevIdx + 2;
    const maxIdx = Math.max(minIdx, words.length - remainingChunks * 2);
    const clampedTarget = Math.max(minIdx, Math.min(maxIdx, targetIdx));
    const windowLow = Math.max(minIdx, clampedTarget - Math.max(4, Math.round(words.length * 0.24)));
    const windowHigh = Math.min(maxIdx, clampedTarget + Math.max(4, Math.round(words.length * 0.24)));

    // Strongly prefer natural sentence/clause punctuation breaks so phrases like "reach old | age" never cut
    let bestIdx = clampedTarget;
    let bestScore = -1e9;
    for (let i = windowLow; i <= windowHigh; i++) {
      const prevWord = words[i - 1] ?? '';
      const distPenalty = Math.abs(i - clampedTarget) * 0.7;
      let bonus = 0;
      if (/[.!?]["”')\]]*$/.test(prevWord)) bonus = 14;
      else if (/[;:]["”')\]]*$/.test(prevWord)) bonus = 9.5;
      else if (/[,]["”')\]]*$/.test(prevWord)) bonus = 5.5;
      else if (/^(dan|serta|lalu|kemudian|maka|jika|apabila|tetapi|sedangkan|and|then|but|or|whether|when|so|for)$/i.test(words[i] ?? '')) {
        bonus = 3;
      }
      const score = bonus - distPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    splitIndices.push(bestIdx);
    prevIdx = bestIdx;
  }

  const out: string[] = [];
  let start = 0;
  for (const idx of splitIndices) {
    out.push(words.slice(start, idx).join(' '));
    start = idx;
  }
  out.push(words.slice(start).join(' '));
  return out;
}

function getVisualAyahChunk(
  ayah: ReelAyah,
  progress: number,
  enabled: boolean
): {
  arabic: string;
  translationId: string;
  translationEn?: string;
  transliteration?: string;
  chunkProgress: number;
  chunkCount: number;
} {
  if (!enabled || ayah.arabic.length <= 175) {
    return {
      arabic: ayah.arabic,
      translationId: ayah.translationId,
      translationEn: ayah.translationEn,
      transliteration: ayah.transliteration,
      chunkProgress: progress,
      chunkCount: 1,
    };
  }

  // Split Arabic preferably on Qur'anic pause/waqf marks (no regex lookbehind for older Android WebView compatibility)
  const rawWaqfParts: string[] = [];
  let waqfBuf: string[] = [];
  for (const token of ayah.arabic.split(/\s+/)) {
    const trimmedToken = token.trim();
    if (!trimmedToken) continue;
    waqfBuf.push(trimmedToken);
    if (/[\u06D6-\u06DB]$/.test(trimmedToken)) {
      rawWaqfParts.push(waqfBuf.join(' '));
      waqfBuf = [];
    }
  }
  if (waqfBuf.length > 0) {
    rawWaqfParts.push(waqfBuf.join(' '));
  }

  let arabicChunks: string[] = [];
  if (rawWaqfParts.length >= 2 && rawWaqfParts.length <= 3) {
    arabicChunks = rawWaqfParts;
  } else if (rawWaqfParts.length > 3) {
    const mid = Math.ceil(rawWaqfParts.length / 2);
    arabicChunks = [
      rawWaqfParts.slice(0, mid).join(' '),
      rawWaqfParts.slice(mid).join(' '),
    ];
  } else {
    const count = ayah.arabic.length > 320 ? 3 : 2;
    arabicChunks = splitTextByWords(ayah.arabic, count);
  }

  const chunkCount = arabicChunks.length;
  const clampedP = Math.max(0, Math.min(0.999, progress));
  // Use the EXACT same Tajweed phonetic weights as estimateActiveWordIndex so chunk flips match spoken words
  const weights = arabicChunks.map((c, chunkIdx) => {
    const cWords = c.trim().split(/\s+/).filter(Boolean);
    const ws = cWords.map((word, wi) =>
      getArabicWordWeight(word, chunkIdx === chunkCount - 1 && wi === cWords.length - 1)
    );
    return Math.max(2, ws.reduce((a, b) => a + b, 0));
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  const target = clampedP * totalW;

  let acc = 0;
  let activeIdx = chunkCount - 1;
  let chunkStart = 0;
  let chunkLen = weights[chunkCount - 1];
  for (let i = 0; i < chunkCount; i++) {
    if (target <= acc + weights[i]) {
      activeIdx = i;
      chunkStart = acc;
      chunkLen = weights[i];
      break;
    }
    acc += weights[i];
  }
  const chunkProgress = Math.max(0, Math.min(1, (target - chunkStart) / Math.max(1, chunkLen)));

  // Split translations proportionally to the Arabic waqf weights & snap cleanly to punctuation boundaries
  const idChunks = splitTranslationByRatios(ayah.translationId, weights);
  const enChunks = ayah.translationEn ? splitTranslationByRatios(ayah.translationEn, weights) : [];
  const trChunks = ayah.transliteration ? splitTranslationByRatios(ayah.transliteration, weights) : [];

  return {
    arabic: arabicChunks[activeIdx],
    translationId: idChunks[Math.min(activeIdx, idChunks.length - 1)] ?? ayah.translationId,
    translationEn: enChunks.length > 0 ? enChunks[Math.min(activeIdx, enChunks.length - 1)] : undefined,
    transliteration: trChunks.length > 0 ? trChunks[Math.min(activeIdx, trChunks.length - 1)] : undefined,
    chunkProgress,
    chunkCount,
  };
}

function drawIntroOutroContent(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scale: number,
  tpl: ReturnType<typeof getTemplateById>,
  config: StudioConfig,
  frame: RenderFrameState,
  phase: 'intro' | 'hook' | 'hikmah' | 'outro'
) {
  const { ayah } = frame;
  const centerX = canvasW / 2;
  const isCompactH = canvasH / canvasW < 1.35;
  const centerY = canvasH * (isCompactH ? 0.47 : 0.48);
  const spreadScale = isCompactH ? 0.78 : 1;
  const rangeStr = frame.rangeLabel || `${ayah.ayahNumber}`;
  const handleClean = config.accountHandle.trim();
  const handleText = handleClean
    ? handleClean.startsWith('@')
      ? handleClean
      : `@${handleClean}`
    : '';

  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const dividerReveal = Math.max(0.28, Math.min(1, frame.progress * 2.8));
  const easedReveal = 1 - Math.pow(1 - dividerReveal, 2);

  const drawCrestDivider = (y: number, halfW: number) => {
    ctx.save();
    const animHalfW = halfW * easedReveal;
    const prevAlpha = ctx.globalAlpha;
    ctx.strokeStyle = tpl.accentColor;
    ctx.fillStyle = tpl.accentColor;
    ctx.shadowBlur = 0;
    ctx.globalAlpha = prevAlpha * 0.55;
    ctx.lineWidth = Math.max(1.2, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(centerX - animHalfW, y);
    ctx.lineTo(centerX - 16 * scale, y);
    ctx.moveTo(centerX + 16 * scale, y);
    ctx.lineTo(centerX + animHalfW, y);
    ctx.stroke();

    ctx.globalAlpha = prevAlpha * 0.9;
    const d = 6 * scale * Math.min(1, dividerReveal * 1.25);
    ctx.beginPath();
    ctx.moveTo(centerX, y - d);
    ctx.lineTo(centerX + d, y);
    ctx.lineTo(centerX, y + d);
    ctx.lineTo(centerX - d, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  if (phase === 'intro') {
    // Surah badge
    ctx.fillStyle = tpl.accentColor;
    ctx.font = `600 ${26 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(`QS. ${ayah.surahNumber} · ${ayah.revelationType.toUpperCase()}`, centerX, centerY - 176 * spreadScale * scale);

    // Surah Arabic Name
    ctx.direction = 'rtl';
    ctx.fillStyle = tpl.arabicColor;
    ctx.font = `400 ${(isCompactH ? 76 : 86) * scale}px "Amiri Quran", "Scheherazade New", serif`;
    ctx.fillText(`سورة ${ayah.surahNameArabic}`, centerX, centerY - 82 * spreadScale * scale);

    // Surah Latin Name & range
    ctx.direction = 'ltr';
    ctx.fillStyle = tpl.textColor;
    ctx.font = `700 ${(isCompactH ? 42 : 48) * scale}px "Fraunces", Georgia, serif`;
    ctx.fillText(ayah.surahNameLatin, centerX, centerY + 12 * spreadScale * scale);

    ctx.fillStyle = tpl.isLightSurface ? tpl.mutedColor : 'rgba(244, 241, 232, 0.86)';
    ctx.font = `500 ${28 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(`${ayah.surahMeaningId} · Ayat ${rangeStr}`, centerX, centerY + 66 * spreadScale * scale);

    drawCrestDivider(centerY + 122 * spreadScale * scale, 110 * scale);

    // Respect Mushaf convention: omit Basmalah for Surah 9 (At-Taubah) and avoid duplicating Al-Fatihah 1
    const omitBasmalah = ayah.surahNumber === 9 || (ayah.surahNumber === 1 && ayah.ayahNumber === 1);
    if (!omitBasmalah) {
      ctx.direction = 'rtl';
      ctx.fillStyle = tpl.accentColor;
      ctx.font = `400 ${(isCompactH ? 44 : 52) * scale}px "Amiri Quran", "Scheherazade New", serif`;
      ctx.fillText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', centerX, centerY + 196 * spreadScale * scale);
    }
    return;
  }

  if (phase === 'hook') {
    const hookMsg = (config.hookText || '').trim() || getThemeHookSuggestion(ayah.mood);
    ctx.fillStyle = tpl.accentColor;
    ctx.font = `600 ${26 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(`QS. ${ayah.surahNameLatin} · ${ayah.surahNumber}:${rangeStr}`, centerX, centerY - 128 * spreadScale * scale);
    drawCrestDivider(centerY - 76 * spreadScale * scale, 90 * scale);

    ctx.fillStyle = tpl.arabicColor;
    ctx.font = `600 ${(isCompactH ? 44 : 52) * scale}px "Fraunces", Georgia, serif`;
    const hookLines = wrapLtrLines(ctx, hookMsg, canvasW - 210 * scale, 4);
    const hLineH = (isCompactH ? 60 : 68) * scale;
    let hy = centerY - ((hookLines.length - 1) * hLineH) / 2 + 12 * scale;
    for (const line of hookLines) {
      ctx.fillText(line, centerX, hy);
      hy += hLineH;
    }
    return;
  }

  if (phase === 'hikmah') {
    const hikmahMsg =
      (ayah.tafsirShortId || '').trim() ||
      'Renungkan pesan ayat ini dan terapkan dalam langkah hidup hari ini.';
    ctx.fillStyle = tpl.accentColor;
    ctx.font = `600 ${26 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('HIKMAH & RENUNGAN', centerX, centerY - 144 * spreadScale * scale);
    drawCrestDivider(centerY - 94 * spreadScale * scale, 96 * scale);

    ctx.fillStyle = tpl.textColor;
    ctx.font = `500 ${(isCompactH ? 34 : 38) * scale}px "Plus Jakarta Sans", sans-serif`;
    const hLines = wrapLtrLines(ctx, `"${hikmahMsg}"`, canvasW - 210 * scale, 5);
    const hLineH = (isCompactH ? 50 : 58) * scale;
    let hy = centerY - ((hLines.length - 1) * hLineH) / 2 + 4 * scale;
    for (const line of hLines) {
      ctx.fillText(line, centerX, hy);
      hy += hLineH;
    }

    ctx.fillStyle = tpl.mutedColor;
    ctx.font = `600 ${24 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `— Renungan QS. ${ayah.surahNameLatin}: ${rangeStr}`,
      centerX,
      hy + 42 * scale
    );
    return;
  }

  // Outro card
  drawCrestDivider(centerY - 130 * spreadScale * scale, 100 * scale);

  const outroMsg = getOutroPresetHeadline(config.outroPreset, config.outroText);
  ctx.fillStyle = tpl.arabicColor;
  ctx.font = `600 ${54 * scale}px "Fraunces", Georgia, serif`;
  const outroLines = wrapLtrLines(ctx, outroMsg, canvasW - 210 * scale, 3);
  const lineH = 70 * scale;
  let y = centerY - ((outroLines.length - 1) * lineH) / 2 - 20 * scale;
  for (const line of outroLines) {
    ctx.fillText(line, centerX, y);
    y += lineH;
  }

  ctx.fillStyle = tpl.accentColor;
  ctx.font = `600 ${30 * scale}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    `QS. ${ayah.surahNameLatin} · ${ayah.surahNumber}:${rangeStr}`,
    centerX,
    y + 24 * scale
  );

  ctx.fillStyle = tpl.mutedColor;
  ctx.font = `400 ${26 * scale}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(getOutroPresetSubtitle(config.outroPreset), centerX, y + 72 * scale);

  if (handleText) {
    ctx.fillStyle = tpl.textColor;
    ctx.font = `600 ${32 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(handleText, centerX, y + 132 * scale);
  }
}

function drawSocialIcon(
  ctx: CanvasRenderingContext2D,
  id: SocialPlatformId,
  cx: number,
  cy: number,
  size: number,
  fgColor: string,
  cutColor: string
) {
  ctx.save();
  const r = size / 2;
  ctx.strokeStyle = fgColor;
  ctx.fillStyle = fgColor;
  ctx.lineWidth = Math.max(1.2, size * 0.095);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (id === 'instagram') {
    const s = size * 0.88;
    drawRoundedRect(ctx, cx - s / 2, cy - s / 2, s, s, s * 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + s * 0.25, cy - s * 0.25, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'facebook') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cutColor;
    ctx.font = `700 ${size * 0.72}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('f', cx + size * 0.03, cy + size * 0.06);
  } else if (id === 'tiktok') {
    const s = size * 0.84;
    ctx.lineWidth = Math.max(1.4, size * 0.12);
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.08, cy - s * 0.36);
    ctx.lineTo(cx + s * 0.08, cy + s * 0.18);
    ctx.arc(cx - s * 0.1, cy + s * 0.18, s * 0.18, 0, Math.PI * 1.45, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.08, cy - s * 0.36);
    ctx.quadraticCurveTo(cx + s * 0.12, cy - s * 0.12, cx + s * 0.34, cy - s * 0.12);
    ctx.stroke();
  } else if (id === 'youtube') {
    const w = size * 0.98;
    const h = size * 0.68;
    drawRoundedRect(ctx, cx - w / 2, cy - h / 2, w, h, h * 0.28);
    ctx.fill();
    ctx.fillStyle = cutColor;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.12, cy - h * 0.22);
    ctx.lineTo(cx + w * 0.20, cy);
    ctx.lineTo(cx - w * 0.12, cy + h * 0.22);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'whatsapp') {
    const rr = r * 0.82;
    ctx.beginPath();
    ctx.arc(cx, cy - rr * 0.06, rr, 0.28 * Math.PI, 2.08 * Math.PI);
    ctx.lineTo(cx - rr * 0.82, cy + rr * 0.94);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - rr * 0.06, rr * 0.30, 0.25 * Math.PI, 1.3 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSocialFooterBar(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scale: number,
  tpl: ReturnType<typeof getTemplateById>,
  opts: { handleText: string; platforms: SocialPlatformId[]; position: 'top' | 'bottom' }
) {
  ctx.save();
  ctx.direction = 'ltr';
  const fontPx = 24 * scale;
  ctx.font = `600 ${fontPx}px "Plus Jakarta Sans", sans-serif`;

  const iconSize = 26 * scale;
  const iconGap = 14 * scale;
  const iconsTotalW =
    opts.platforms.length > 0
      ? opts.platforms.length * iconSize + (opts.platforms.length - 1) * iconGap
      : 0;
  const handleW = opts.handleText ? ctx.measureText(opts.handleText).width : 0;
  const sepW = iconsTotalW > 0 && handleW > 0 ? 28 * scale : 0;

  const contentW = iconsTotalW + sepW + handleW;
  const padX = 28 * scale;
  const pillW = Math.min(canvasW - 120 * scale, contentW + padX * 2);
  const pillH = 54 * scale;
  const pillX = (canvasW - pillW) / 2;
  const centerY =
    opts.position === 'top' ? 66 * scale : canvasH - 72 * scale;
  const pillY = centerY - pillH / 2;

  // Sleek translucent pill backdrop for maximum readability at bottom edge
  const pillBg = tpl.isLightSurface
    ? 'rgba(255, 252, 245, 0.80)'
    : 'rgba(4, 14, 13, 0.56)';
  const pillBorder = tpl.isLightSurface
    ? 'rgba(139, 94, 34, 0.30)'
    : 'rgba(232, 202, 114, 0.30)';
  const iconCutColor = tpl.isLightSurface ? '#FFFDF8' : '#081413';

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = pillBg;
  ctx.fill();
  ctx.lineWidth = Math.max(1, 1.8 * scale);
  ctx.strokeStyle = pillBorder;
  ctx.stroke();

  let cursorX = (canvasW - contentW) / 2;

  if (opts.platforms.length > 0) {
    for (let i = 0; i < opts.platforms.length; i++) {
      const cx = cursorX + iconSize / 2;
      drawSocialIcon(ctx, opts.platforms[i], cx, centerY, iconSize, tpl.accentColor, iconCutColor);
      cursorX += iconSize + (i < opts.platforms.length - 1 ? iconGap : 0);
    }
  }

  if (sepW > 0) {
    ctx.fillStyle = tpl.mutedColor;
    ctx.beginPath();
    ctx.arc(cursorX + sepW / 2, centerY, 2.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    cursorX += sepW;
  }

  if (opts.handleText) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = tpl.isLightSurface ? tpl.textColor : '#F7F3EA';
    ctx.fillText(opts.handleText, cursorX, centerY + 1 * scale);
  }

  ctx.restore();
}

function drawWordHighlight(
  ctx: CanvasRenderingContext2D,
  style: HighlightStyle,
  left: number,
  baselineY: number,
  width: number,
  fontSize: number,
  scale: number,
  highlightBg: string,
  accentColor: string
) {
  if (style === 'gold') {
    ctx.save();
    ctx.shadowBlur = 0;
    const padX = 18 * scale;
    const boxX = left - padX;
    const boxY = baselineY - fontSize * 1.12;
    const boxW = width + padX * 2;
    const boxH = fontSize * 1.62;
    const pillGrad = ctx.createRadialGradient(
      boxX + boxW / 2,
      boxY + boxH / 2,
      Math.max(4, boxW * 0.1),
      boxX + boxW / 2,
      boxY + boxH / 2,
      Math.max(boxW * 0.7, boxH * 0.65)
    );
    pillGrad.addColorStop(0, highlightBg);
    pillGrad.addColorStop(1, 'rgba(229, 198, 112, 0.04)');
    ctx.fillStyle = pillGrad;
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 20 * scale);
    ctx.fill();
    ctx.restore();
  } else if (style === 'underline') {
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.fillStyle = accentColor;
    drawRoundedRect(
      ctx,
      left - 6 * scale,
      baselineY + fontSize * 0.36,
      width + 12 * scale,
      Math.max(3, 5 * scale),
      5 * scale
    );
    ctx.fill();
    ctx.restore();
  }
}

function sampleTimelineFrame(
  segments: TimelineSegment[],
  elapsed: number,
  totalDurationSec: number,
  rate = 1,
  syncOffsetSec = 0
) {
  let activeIdx = 0;
  for (let i = 0; i < segments.length; i++) {
    if (elapsed >= segments[i].startSec - 0.1) {
      activeIdx = i;
    }
  }
  const seg = segments[activeIdx];
  let progress: number;
  if (seg.phase === 'ayah' && seg.buffer) {
    // Map timeline time back to source AudioBuffer time so silence-trimming & voiced-energy CDF stay exact
    const sourceTimeSec = (elapsed - seg.startSec) * Math.max(0.5, rate);
    progress = mapAudioTimeToSyncedProgress(
      sourceTimeSec,
      seg.buffer.duration,
      seg.analysis,
      syncOffsetSec
    );
  } else {
    progress = Math.max(
      0,
      Math.min(1, (elapsed - seg.startSec) / Math.max(0.1, seg.durationSec))
    );
  }
  const overallProgress = Math.max(0, Math.min(1, elapsed / Math.max(0.1, totalDurationSec)));
  let fadeAlpha = 1;
  if (seg.phase === 'intro' || seg.phase === 'outro') {
    const into = Math.min(1, Math.max(0, (elapsed - seg.startSec) / 0.45));
    const outOf = Math.min(1, Math.max(0, (seg.endSec - elapsed) / 0.4));
    fadeAlpha = Math.max(0.12, Math.min(into, outOf));
  } else if (elapsed < seg.startSec) {
    fadeAlpha = Math.max(0.25, 1 - (seg.startSec - elapsed) / 0.28);
  } else if (seg.endSec - elapsed < 0.2 && activeIdx < segments.length - 1) {
    fadeAlpha = Math.max(0.35, (seg.endSec - elapsed) / 0.2);
  }
  return { activeIdx, seg, progress, overallProgress, fadeAlpha };
}

export async function fetchAndCacheAudioBlob(
  reciterId: string,
  surahNumber: number,
  ayahNumber: number,
  signal?: AbortSignal
): Promise<Blob> {
  const cacheId = surahNumber * 1000 + ayahNumber;
  const cached = await getCachedAudioBlob(reciterId, cacheId);
  if (cached) return cached;

  const url = getAudioUrl(reciterId, surahNumber, ayahNumber);
  const res = await fetch(url, { signal, mode: 'cors' });
  if (!res.ok) {
    throw new Error(`Gagal mengunduh audio QS. ${surahNumber}:${ayahNumber}`);
  }
  const blob = await res.blob();
  await putCachedAudioBlob(reciterId, cacheId, blob);
  return blob;
}

function pickSupportedMimeType(): string {
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadVideoElement(src: string, muted: boolean): Promise<HTMLVideoElement | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.muted = muted;
    video.playsInline = true;
    video.preload = 'auto';
    const onReady = () => {
      video.removeEventListener('loadeddata', onReady);
      resolve(video);
    };
    const onErr = () => resolve(null);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('error', onErr);
    video.src = src;
  });
}

async function pickWebCodecsVideoConfig(
  width: number,
  height: number,
  bitrate: number,
  fps: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  const codecs = ['avc1.420028', 'avc1.4d0028', 'avc1.640028', 'avc1.42001f'];
  for (const codec of codecs) {
    const cfg: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate,
      framerate: fps,
      latencyMode: 'quality',
    };
    try {
      const check = await VideoEncoder.isConfigSupported(cfg);
      if (check.supported) {
        return check.config ?? cfg;
      }
    } catch {
      // Try next codec profile
    }
  }
  return null;
}

async function pickWebCodecsAudioConfig(): Promise<{
  config: AudioEncoderConfig;
  muxCodec: 'aac' | 'opus';
} | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    return null;
  }
  const sampleRate = 48000;
  const numberOfChannels = 2;
  const aacCfg: AudioEncoderConfig = {
    codec: 'mp4a.40.2',
    sampleRate,
    numberOfChannels,
    bitrate: 128_000,
  };
  try {
    const check = await AudioEncoder.isConfigSupported(aacCfg);
    if (check.supported) {
      return { config: check.config ?? aacCfg, muxCodec: 'aac' };
    }
  } catch {
    // AAC unsupported on this WebView
  }
  return null;
}

/**
 * Primary path: Deterministic offline WebCodecs H.264/AAC MP4 via mp4-muxer.
 * Produces a constant-30fps, fast-start MP4 with exact duration metadata so
 * Instagram Reels, TikTok, YouTube Shorts, and WhatsApp never truncate the clip.
 */
async function renderWithWebCodecsMp4(params: {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  config: StudioConfig;
  bgMedia: HTMLImageElement | null;
  watermarkImg?: HTMLImageElement | null;
  segments: TimelineSegment[];
  totalDurationSec: number;
  rate: number;
  signal?: AbortSignal;
  onProgress?: (p: RenderProgress) => void;
}): Promise<Blob | null> {
  const { canvas, ctx, config, bgMedia, watermarkImg, segments, totalDurationSec, rate, signal, onProgress } =
    params;

  const isSafe = Boolean(config.safeRenderMode);
  const fps = isSafe ? 24 : 30;
  const bitrate = isSafe
    ? 1_900_000
    : config.quality === '1080p'
      ? 5_000_000
      : 2_800_000;
  const videoCfg = await pickWebCodecsVideoConfig(canvas.width, canvas.height, bitrate, fps);
  const audioChoice = await pickWebCodecsAudioConfig();

  if (!videoCfg || !audioChoice) {
    return null;
  }

  const sampleRate = audioChoice.config.sampleRate;
  const numberOfChannels = audioChoice.config.numberOfChannels;
  const totalSamples = Math.max(sampleRate, Math.ceil(totalDurationSec * sampleRate));

  onProgress?.({ stage: 'recording', label: 'Menyusun trek audio jernih...', percent: 36 });

  // Mix all Qari segments accurately into one gapless stereo PCM buffer (plus optional calm nature ambience)
  const offlineCtx = new OfflineAudioContext(numberOfChannels, totalSamples, sampleRate);
  for (const seg of segments) {
    if (!seg.buffer) continue;
    const src = offlineCtx.createBufferSource();
    src.buffer = seg.buffer;
    src.playbackRate.value = rate;
    if (config.normalizeAudio !== false) {
      // Per-segment peak leveling so quiet/loud reciters always stay consistent
      let peak = 0;
      const ch0 = seg.buffer.getChannelData(0);
      for (let s = 0; s < ch0.length; s += 8) {
        const v = Math.abs(ch0[s]);
        if (v > peak) peak = v;
      }
      const normGain = offlineCtx.createGain();
      normGain.gain.value = peak > 0.02 ? Math.min(2.2, Math.max(0.55, 0.86 / peak)) : 1;
      src.connect(normGain);
      normGain.connect(offlineCtx.destination);
    } else {
      src.connect(offlineCtx.destination);
    }
    src.start(seg.startSec);
  }
  const ambGainVal = getEffectiveAmbientGain(config.ambientSound, config.ambientVolume);
  if (config.ambientSound !== 'none' && ambGainVal > 0) {
    const ambBuffer = createAmbientAudioBuffer(offlineCtx, config.ambientSound, totalDurationSec);
    if (ambBuffer) {
      const ambSrc = offlineCtx.createBufferSource();
      ambSrc.buffer = ambBuffer;
      const ambGain = offlineCtx.createGain();
      scheduleAmbientEnvelope(ambGain.gain, ambGainVal, 0, totalDurationSec, segments, rate);
      ambSrc.connect(ambGain);
      ambGain.connect(offlineCtx.destination);
      ambSrc.start(0);
    }
  }
  const mixedAudio = await offlineCtx.startRendering();
  if (signal?.aborted) throw new Error('Pembuatan video dibatalkan.');

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: canvas.width,
      height: canvas.height,
      frameRate: fps,
    },
    audio: {
      codec: audioChoice.muxCodec,
      numberOfChannels,
      sampleRate,
    },
    fastStart: 'in-memory',
  });

  let fatalError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        muxer.addVideoChunk(chunk, meta);
      } catch (e) {
        fatalError = e instanceof Error ? e : new Error('Gagal menulis frame video.');
      }
    },
    error: (err) => {
      fatalError = err instanceof Error ? err : new Error('Encoder video gagal.');
    },
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => {
      try {
        muxer.addAudioChunk(chunk, meta);
      } catch (e) {
        fatalError = e instanceof Error ? e : new Error('Gagal menulis audio.');
      }
    },
    error: (err) => {
      fatalError = err instanceof Error ? err : new Error('Encoder audio gagal.');
    },
  });

  try {
    videoEncoder.configure(videoCfg);
    audioEncoder.configure(audioChoice.config);

    // 1. Encode full video timeline at EXACT constant 30fps
    const totalFrames = Math.max(1, Math.ceil(totalDurationSec * fps));
    const frameDurationUs = Math.round(1_000_000 / fps);

    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) throw new Error('Pembuatan video dibatalkan.');
      if (fatalError) throw fatalError;

      const elapsed = i / fps;
      const { activeIdx, seg, progress, overallProgress, fadeAlpha } = sampleTimelineFrame(
        segments,
        elapsed,
        totalDurationSec,
        rate,
        config.audioSyncOffsetSec ?? 0
      );

      drawReelFrame(ctx, canvas.width, canvas.height, config, {
        phase: seg.phase,
        ayah: seg.ayah,
        ayahIndex: activeIdx,
        totalAyahs: segments.length,
        rangeLabel: seg.rangeLabel,
        progress,
        overallProgress,
        segmentDurationSec: Math.max(0.5, seg.endSec - seg.startSec),
        fadeAlpha,
        bgMedia,
        watermarkImg,
      });

      const frame = new VideoFrame(canvas, {
        timestamp: i * frameDurationUs,
        duration: frameDurationUs,
      });
      try {
        videoEncoder.encode(frame, { keyFrame: i % fps === 0 });
      } finally {
        frame.close();
      }

      // Prevent memory spikes and GPU stalls on Android WebView
      while (videoEncoder.encodeQueueSize > 4) {
        if (fatalError) throw fatalError;
        await new Promise((r) => window.setTimeout(r, 8));
      }

      if (i % 2 === 0 || i === totalFrames - 1) {
        const pct = 38 + Math.round(((i + 1) / totalFrames) * 44);
        onProgress?.({
          stage: 'recording',
          label: `Menyusun video MP4 (${i + 1}/${totalFrames} frame)...`,
          percent: pct,
        });
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }

    await videoEncoder.flush();
    if (fatalError) throw fatalError;

    // 2. Encode complete continuous stereo PCM buffer into AAC
    onProgress?.({ stage: 'finalizing', label: 'Menyelesaikan audio & MP4...', percent: 86 });
    const leftCh = mixedAudio.getChannelData(0);
    const rightCh = numberOfChannels > 1 ? mixedAudio.getChannelData(1) : leftCh;
    const chunkSize = 1024;
    let offset = 0;

    while (offset < mixedAudio.length) {
      if (signal?.aborted) throw new Error('Pembuatan video dibatalkan.');
      if (fatalError) throw fatalError;

      const frames = Math.min(chunkSize, mixedAudio.length - offset);
      const planar = new Float32Array(frames * numberOfChannels);
      planar.set(leftCh.subarray(offset, offset + frames), 0);
      if (numberOfChannels > 1) {
        planar.set(rightCh.subarray(offset, offset + frames), frames);
      }

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate,
        numberOfFrames: frames,
        numberOfChannels,
        timestamp: Math.round((offset / sampleRate) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();

      offset += frames;
      while (audioEncoder.encodeQueueSize > 16) {
        if (fatalError) throw fatalError;
        await new Promise((r) => window.setTimeout(r, 4));
      }
    }

    await audioEncoder.flush();
    if (fatalError) throw fatalError;

    muxer.finalize();
    if (target.buffer.byteLength < 1024) {
      return null;
    }

    onProgress?.({ stage: 'finalizing', label: 'Video MP4 siap dibagikan', percent: 99 });
    return new Blob([target.buffer], { type: 'video/mp4' });
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('dibatalkan')) {
      throw err;
    }
    // Let caller gracefully fall back to MediaRecorder if hardware WebCodecs fails
    return null;
  } finally {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // Ignore
    }
    try {
      if (audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {
      // Ignore
    }
  }
}

export interface RenderProgress {
  stage: 'preparing' | 'audio' | 'recording' | 'finalizing';
  label: string;
  percent: number; // 0..100
}

export interface RenderResult {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  thumbnailDataUrl: string;
}

export async function renderReelVideo(params: {
  ayahs: ReelAyah[];
  config: StudioConfig;
  signal?: AbortSignal;
  maxDurationSec?: number;
  onProgress?: (p: RenderProgress) => void;
}): Promise<RenderResult> {
  const { ayahs, config, signal, maxDurationSec, onProgress } = params;
  if (ayahs.length === 0) {
    throw new Error('Pilih minimal satu ayat untuk dibuat menjadi video.');
  }

  onProgress?.({ stage: 'preparing', label: 'Menyiapkan huruf Arab & latar...', percent: 5 });
  try {
    const arabicFontFamily = getArabicFontFamily(config.arabicFont);
    const loadPromises: Promise<unknown>[] = [];
    if (document.fonts?.load) {
      loadPromises.push(
        document.fonts.load(`400 56px ${arabicFontFamily}`).catch(() => {}),
        document.fonts.load('400 32px "Plus Jakarta Sans"').catch(() => {}),
        document.fonts.load('600 32px "Plus Jakarta Sans"').catch(() => {})
      );
    }
    if (document.fonts?.ready) {
      loadPromises.push(document.fonts.ready);
    }
    await Promise.race([
      Promise.allSettled(loadPromises),
      new Promise((resolve) => window.setTimeout(resolve, 2500)),
    ]);
  } catch {
    // Continue safely
  }

  // Load background media (photo, video, or preset)
  let bgMedia: HTMLImageElement | HTMLVideoElement | null = null;
  if (config.background.kind === 'photo' && config.background.customUrl) {
    bgMedia = await loadImageElement(config.background.customUrl);
  } else if (config.background.kind === 'video' && config.background.customUrl) {
    bgMedia = await loadVideoElement(
      config.background.customUrl,
      config.background.customVideoMuted !== false
    );
  } else if (config.background.kind === 'preset') {
    const preset =
      REEL_BACKDROPS[config.background.presetId % REEL_BACKDROPS.length] ?? REEL_BACKDROPS[0];
    bgMedia = await loadImageElement(preset.src);
  }

  let watermarkImg: HTMLImageElement | null = null;
  if (config.watermarkDataUrl) {
    try {
      watermarkImg = await loadImageElement(config.watermarkDataUrl);
    } catch {
      watermarkImg = null;
    }
  }

  if (signal?.aborted) throw new Error('Pembuatan video dibatalkan.');

  // Download & decode real Qari audio buffers (cached in IndexedDB for offline reuse!)
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }

  const buffers: AudioBuffer[] = [];
  const analyses: AudioSpeechAnalysis[] = [];
  try {
    for (let i = 0; i < ayahs.length; i++) {
      if (signal?.aborted) {
        throw new Error('Pembuatan video dibatalkan.');
      }
      const ayah = ayahs[i];
      onProgress?.({
        stage: 'audio',
        label: `Mengunduh suara qari (${i + 1}/${ayahs.length})...`,
        percent: 10 + Math.round((i / ayahs.length) * 24),
      });
      const blob = await fetchAndCacheAudioBlob(
        config.reciterId,
        ayah.surahNumber,
        ayah.ayahNumber,
        signal
      );
      const arrayBuf = await blob.arrayBuffer();
      const decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));
      buffers.push(decoded);
      analyses.push(analyzeAudioBuffer(decoded));
    }
  } catch (err) {
    void audioCtx.close().catch(() => {});
    throw err;
  }

  // Calculate timeline with optional intro, calm pause, ayah repeat count, and optional outro
  const gapSec =
    typeof config.ayahPauseSec === 'number' && config.ayahPauseSec >= 0
      ? Math.min(2, config.ayahPauseSec)
      : 0.5;
  const repeatCount =
    config.ayahRepeatCount === 2 || config.ayahRepeatCount === 3 ? config.ayahRepeatCount : 1;
  const cardDurSec =
    typeof config.introOutroDurationSec === 'number' &&
    Number.isFinite(config.introOutroDurationSec)
      ? Math.max(1.2, Math.min(4.5, config.introOutroDurationSec))
      : 2.1;
  const introSec = config.showIntro ? cardDurSec : 0;
  const hookSec = config.showHook ? cardDurSec : 0;
  const hikmahSource = ayahs.find((a) => (a.tafsirShortId || '').trim().length > 0) ?? ayahs[0];
  const hikmahSec =
    config.showHikmahCard && Boolean((hikmahSource?.tafsirShortId || '').trim())
      ? cardDurSec + 0.8
      : 0;
  const outroSec = config.showOutro ? cardDurSec : 0;
  const leadInSec = 0.25;
  const tailOutSec = 0.45;
  const rate = Math.max(0.75, Math.min(1.5, config.playbackRate || 1));
  const rangeLabel =
    ayahs.length > 1
      ? `${ayahs[0].ayahNumber}–${ayahs[ayahs.length - 1].ayahNumber}`
      : `${ayahs[0].ayahNumber}`;

  const segments: TimelineSegment[] = [];
  let cursor = leadInSec;

  if (introSec > 0) {
    segments.push({
      phase: 'intro',
      ayah: ayahs[0],
      buffer: null,
      startSec: cursor,
      endSec: cursor + introSec,
      durationSec: introSec,
      rangeLabel,
    });
    cursor += introSec + 0.2;
  }

  if (hookSec > 0) {
    segments.push({
      phase: 'hook',
      ayah: ayahs[0],
      buffer: null,
      startSec: cursor,
      endSec: cursor + hookSec,
      durationSec: hookSec,
      rangeLabel,
    });
    cursor += hookSec + 0.2;
  }

  for (let i = 0; i < ayahs.length; i++) {
    const dur = buffers[i].duration / rate;
    for (let r = 0; r < repeatCount; r++) {
      segments.push({
        phase: 'ayah',
        ayah: ayahs[i],
        buffer: buffers[i],
        analysis: analyses[i],
        startSec: cursor,
        endSec: cursor + dur,
        durationSec: dur,
        rangeLabel,
      });
      cursor += dur + gapSec;
    }
  }

  if (hikmahSec > 0 && hikmahSource) {
    segments.push({
      phase: 'hikmah',
      ayah: hikmahSource,
      buffer: null,
      startSec: cursor,
      endSec: cursor + hikmahSec,
      durationSec: hikmahSec,
      rangeLabel,
    });
    cursor += hikmahSec + 0.2;
  }

  if (outroSec > 0) {
    segments.push({
      phase: 'outro',
      ayah: ayahs[0],
      buffer: null,
      startSec: cursor,
      endSec: cursor + outroSec,
      durationSec: outroSec,
      rangeLabel,
    });
    cursor += outroSec + 0.2;
  }

  const rawTotalDurationSec = Math.max(
    1,
    cursor - (outroSec > 0 || hikmahSec > 0 ? 0.2 : gapSec) + tailOutSec
  );
  const totalDurationSec =
    typeof maxDurationSec === 'number' && maxDurationSec > 0
      ? Math.min(rawTotalDurationSec, Math.max(2, maxDurationSec))
      : rawTotalDurationSec;

  // Prepare offscreen canvas at target aspect ratio & resolution (safeRenderMode forces 720p for Android stability)
  const effectiveQuality: VideoQuality = config.safeRenderMode ? '720p' : config.quality;
  const { width: canvasW, height: canvasH } = getCanvasDimensions(
    config.aspectRatio,
    effectiveQuality
  );
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    void audioCtx.close();
    throw new Error('Tidak dapat menyiapkan kanvas video.');
  }

  // Capture crisp 540px HD cover thumbnail from the middle of the first Ayah segment (never Intro/fade)
  drawReelFrame(ctx, canvasW, canvasH, config, {
    phase: 'ayah',
    ayah: ayahs[0],
    ayahIndex: 0,
    totalAyahs: ayahs.length,
    rangeLabel,
    progress: 0.52,
    overallProgress: 0.25,
    fadeAlpha: 1,
    bgMedia,
    watermarkImg,
  });

  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 540;
  thumbCanvas.height = Math.round(540 * (canvasH / canvasW));
  const tCtx = thumbCanvas.getContext('2d');
  tCtx?.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.84);

  // Use deterministic WebCodecs + mp4-muxer for photo/gradient backgrounds (fixes IG 3s truncation!)
  if (!(bgMedia instanceof HTMLVideoElement)) {
    try {
      const mp4Blob = await renderWithWebCodecsMp4({
        canvas,
        ctx,
        config,
        bgMedia,
        watermarkImg,
        segments,
        totalDurationSec,
        rate,
        signal,
        onProgress,
      });
      if (mp4Blob) {
        void audioCtx.close();
        return {
          blob: mp4Blob,
          mimeType: 'video/mp4',
          durationSec: Math.round(totalDurationSec * 10) / 10,
          thumbnailDataUrl,
        };
      }
    } catch (err) {
      if (!config.safeRenderMode) {
        void audioCtx.close();
        throw err;
      }
      // In Android Safe Mode, gracefully fall back to MediaRecorder if WebCodecs fails
    }
  }

  // Hardened fallback: single-pass MediaRecorder (no 250ms fragmentation!)
  if (typeof MediaRecorder === 'undefined') {
    void audioCtx.close();
    throw new Error('Perangkat/browser ini belum mendukung perekaman video otomatis.');
  }

  const audioDest = audioCtx.createMediaStreamDestination();
  const canvasStream = canvas.captureStream(30);
  const videoTrack = canvasStream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack | undefined;
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const mimeType = pickSupportedMimeType();
  const recorderOptions: MediaRecorderOptions = mimeType
    ? {
        mimeType,
        videoBitsPerSecond: config.quality === '1080p' ? 5_000_000 : 2_800_000,
        audioBitsPerSecond: 128_000,
      }
    : {
        videoBitsPerSecond: 2_800_000,
        audioBitsPerSecond: 128_000,
      };

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  // Optional: mix unmuted background video audio gently so it never drowns out the Qari
  let bgVideoGain: GainNode | null = null;
  let bgVideoSource: MediaElementAudioSourceNode | null = null;
  if (bgMedia instanceof HTMLVideoElement) {
    bgMedia.currentTime = 0;
    const includeBgAudio = config.background.customVideoMuted === false;
    if (includeBgAudio) {
      try {
        bgMedia.muted = false;
        bgVideoSource = audioCtx.createMediaElementSource(bgMedia);
        bgVideoGain = audioCtx.createGain();
        bgVideoGain.gain.value = 0.25;
        bgVideoSource.connect(bgVideoGain);
        bgVideoGain.connect(audioDest);
      } catch {
        bgMedia.muted = true;
      }
    } else {
      bgMedia.muted = true;
    }
    await bgMedia.play().catch(() => {});
  }

  // Schedule all ayah audio buffers precisely on the AudioContext timeline
  const audioStartCtxTime = audioCtx.currentTime + 0.08;
  const wallStartMs = performance.now() + 80;
  const activeSources: AudioBufferSourceNode[] = [];
  for (const seg of segments) {
    if (!seg.buffer) continue;
    const src = audioCtx.createBufferSource();
    src.buffer = seg.buffer;
    src.playbackRate.value = rate;
    src.connect(audioDest);
    src.start(audioStartCtxTime + seg.startSec);
    activeSources.push(src);
  }

  // Optional calm ambient nature bed underneath Qari voice
  const ambGainValFallback = getEffectiveAmbientGain(config.ambientSound, config.ambientVolume);
  if (config.ambientSound !== 'none' && ambGainValFallback > 0) {
    const ambBuffer = createAmbientAudioBuffer(audioCtx, config.ambientSound, totalDurationSec + 0.5);
    if (ambBuffer) {
      const ambSrc = audioCtx.createBufferSource();
      ambSrc.buffer = ambBuffer;
      const ambGain = audioCtx.createGain();
      scheduleAmbientEnvelope(
        ambGain.gain,
        ambGainValFallback,
        audioStartCtxTime,
        totalDurationSec,
        segments,
        rate
      );
      ambSrc.connect(ambGain);
      ambGain.connect(audioDest);
      ambSrc.start(audioStartCtxTime);
      activeSources.push(ambSrc);
    }
  }

  onProgress?.({ stage: 'recording', label: 'Merekam video 9:16...', percent: 38 });
  const finalMime = recorder.mimeType || mimeType || 'video/webm';

  const resultBlob = await new Promise<Blob>((resolve, reject) => {
    let rafId = 0;
    let finished = false;
    let stopRequested = false;

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      for (const s of activeSources) {
        try {
          s.stop();
        } catch {
          // Ignore
        }
      }
      if (bgVideoSource) {
        try {
          bgVideoSource.disconnect();
        } catch {
          // Ignore
        }
      }
      if (bgVideoGain) {
        try {
          bgVideoGain.disconnect();
        } catch {
          // Ignore
        }
      }
      if (bgMedia instanceof HTMLVideoElement) {
        bgMedia.pause();
      }
      combinedStream.getTracks().forEach((t) => t.stop());
      void audioCtx.close();
    };

    const onAbort = () => {
      if (finished) return;
      finished = true;
      try {
        recorder.stop();
      } catch {
        // Ignore
      }
      cleanup();
      reject(new Error('Pembuatan video dibatalkan.'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    recorder.onstop = () => {
      signal?.removeEventListener('abort', onAbort);
      if (finished) return;
      finished = true;
      onProgress?.({ stage: 'finalizing', label: 'Menyelesaikan file video...', percent: 98 });
      const blob = new Blob(chunks, { type: finalMime });
      cleanup();
      resolve(blob);
    };

    recorder.onerror = () => {
      signal?.removeEventListener('abort', onAbort);
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error('Terjadi kesalahan saat merekam video.'));
    };

    // Single-pass start (NO timeslice fragmentation) for clean container metadata
    recorder.start();

    const tick = () => {
      if (finished) return;
      const elapsedCtx = audioCtx.currentTime - audioStartCtxTime;
      const elapsedWall = (performance.now() - wallStartMs) / 1000;
      const elapsed = Math.max(0, Math.max(elapsedCtx, elapsedWall));

      const { activeIdx, seg, progress, overallProgress, fadeAlpha } = sampleTimelineFrame(
        segments,
        elapsed,
        totalDurationSec,
        rate,
        config.audioSyncOffsetSec ?? 0
      );
      drawReelFrame(ctx, canvasW, canvasH, config, {
        phase: seg.phase,
        ayah: seg.ayah,
        ayahIndex: activeIdx,
        totalAyahs: segments.length,
        rangeLabel: seg.rangeLabel,
        progress,
        overallProgress,
        segmentDurationSec: Math.max(0.5, seg.endSec - seg.startSec),
        fadeAlpha,
        bgMedia,
        watermarkImg,
      });

      if (typeof videoTrack?.requestFrame === 'function') {
        try {
          videoTrack.requestFrame();
        } catch {
          // Ignore
        }
      }

      const pct = 38 + Math.min(58, Math.round((elapsed / totalDurationSec) * 58));
      onProgress?.({
        stage: 'recording',
        label: `Merekam ayat ${activeIdx + 1}/${segments.length} (${Math.min(
          Math.ceil(elapsed),
          Math.ceil(totalDurationSec)
        )}d / ${Math.ceil(totalDurationSec)}d)`,
        percent: pct,
      });

      if (elapsed >= totalDurationSec + 0.15 && !stopRequested) {
        stopRequested = true;
        try {
          recorder.stop();
        } catch {
          // Ignore
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });

  return {
    blob: resultBlob,
    mimeType: finalMime,
    durationSec: Math.round(totalDurationSec * 10) / 10,
    thumbnailDataUrl,
  };
}

/**
 * Exports a crisp 1-click Cover / Thumbnail PNG matching the active template, frame,
 * font, color filter, and backdrop for Reels / TikTok / YouTube Shorts uploads.
 */
export async function renderCoverPngDataUrl(params: {
  ayah: ReelAyah;
  config: StudioConfig;
  rangeLabel?: string;
}): Promise<string> {
  const { ayah, config, rangeLabel } = params;
  try {
    await document.fonts?.ready;
  } catch {
    // Continue safely
  }
  const { width, height } = getCanvasDimensions(config.aspectRatio, config.quality);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kanvas sampul tidak tersedia.');

  let bgMedia: HTMLImageElement | null = null;
  if (config.background.kind === 'photo' && config.background.customUrl) {
    bgMedia = await loadImageElement(config.background.customUrl).catch(() => null);
  } else if (config.background.kind === 'preset') {
    const preset =
      REEL_BACKDROPS[config.background.presetId % REEL_BACKDROPS.length] ?? REEL_BACKDROPS[0];
    bgMedia = await loadImageElement(preset.src).catch(() => null);
  }

  let watermarkImg: HTMLImageElement | null = null;
  if (config.watermarkDataUrl) {
    watermarkImg = await loadImageElement(config.watermarkDataUrl).catch(() => null);
  }

  drawReelFrame(ctx, width, height, { ...config, progressBarPosition: 'none' }, {
    phase: 'ayah',
    ayah,
    ayahIndex: 0,
    totalAyahs: 1,
    rangeLabel,
    progress: 0.25,
    overallProgress: 0.35,
    fadeAlpha: 1,
    bgMedia,
    watermarkImg,
  });

  return canvas.toDataURL('image/png');
}

