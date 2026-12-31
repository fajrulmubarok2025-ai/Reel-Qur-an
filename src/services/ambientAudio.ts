import type { AmbientSoundId } from '../types/quran';

export interface AmbientSoundOption {
  id: AmbientSoundId;
  label: string;
  short: string;
}

export const AMBIENT_SOUND_OPTIONS: AmbientSoundOption[] = [
  { id: 'none', label: 'Tanpa Suara Latar', short: 'Mati' },
  { id: 'rain', label: 'Hujan Lembut', short: 'Hujan' },
  { id: 'river', label: 'Gemericik Air', short: 'Sungai' },
  { id: 'ocean', label: 'Ombak Ringan', short: 'Ombak' },
  { id: 'forest', label: 'Rimbun Hutan', short: 'Hutan' },
  { id: 'wind', label: 'Angin Senja', short: 'Angin' },
  { id: 'night', label: 'Sunyi Malam', short: 'Malam' },
  { id: 'dawn', label: 'Fajar Tenang', short: 'Fajar' },
];

export function getAmbientSoundLabel(id: AmbientSoundId): string {
  return AMBIENT_SOUND_OPTIONS.find((o) => o.id === id)?.label ?? 'Tanpa Suara Latar';
}

/**
 * Generates a seamless, gentle stereo nature ambient buffer using deterministic
 * Web Audio synthesis (zero external downloads, 100% offline, no AI).
 * Keeps level very calm so it never competes with Qari recitation.
 */
export function createAmbientAudioBuffer(
  ctx: BaseAudioContext,
  soundId: AmbientSoundId,
  durationSec: number
): AudioBuffer | null {
  if (soundId === 'none') return null;

  const sampleRate = ctx.sampleRate;
  const clampedDur = Math.max(4, Math.min(durationSec, 180));
  const length = Math.ceil(clampedDur * sampleRate);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  const fadeSamples = Math.min(Math.floor(sampleRate * 1.2), Math.floor(length / 4));

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    // Seeded pseudo-random noise per channel for rich natural stereo width
    let seed = 1337 + ch * 7919 + soundId.length * 101;
    const nextNoise = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };

    if (soundId === 'rain') {
      // Warm pink-filtered rain texture with subtle soft shimmer
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const white = nextNoise();
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        const pink = (b0 + b1 + b2 + b3 + b4 + white * 0.18) * 0.11;
        lp += 0.19 * (pink - lp);
        const swell = 0.88 + 0.12 * Math.sin((i / sampleRate) * 0.42 + ch * 1.3);
        data[i] = lp * swell;
      }
    } else if (soundId === 'wind') {
      // Deep gentle night breeze slowly drifting between stereo sides
      let lp1 = 0;
      let lp2 = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const white = nextNoise();
        const mod = 0.55 + 0.45 * Math.sin(t * 0.24 + ch * 1.8) * Math.cos(t * 0.09);
        const cutoff = 0.015 + mod * 0.032;
        lp1 += cutoff * (white - lp1);
        lp2 += cutoff * (lp1 - lp2);
        data[i] = lp2 * (1.25 + mod * 0.75);
      }
    } else if (soundId === 'ocean') {
      // Calm rhythmic shoreline waves (~8.5s wave cycle)
      let lp1 = 0;
      let lp2 = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const white = nextNoise();
        const waveCycle = Math.pow(0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 8.5) + ch * 0.4), 1.8);
        const alpha = 0.025 + waveCycle * 0.09;
        lp1 += alpha * (white - lp1);
        lp2 += (alpha * 0.85) * (lp1 - lp2);
        data[i] = lp2 * (0.28 + waveCycle * 1.35);
      }
    } else if (soundId === 'river') {
      // Soothing flowing brook / courtyard fountain ripple texture
      let lp1 = 0;
      let hpPrev = 0;
      let lp2 = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const white = nextNoise();
        lp1 += 0.22 * (white - lp1);
        const band = lp1 - hpPrev;
        hpPrev += 0.045 * (lp1 - hpPrev);
        const ripple =
          0.62 +
          0.22 * Math.sin(t * 3.7 + ch * 1.4) +
          0.16 * Math.sin(t * 7.1 + Math.sin(t * 0.9) * 2.0);
        lp2 += 0.14 * (band * ripple - lp2);
        data[i] = lp2 * 1.5;
      }
    } else if (soundId === 'forest') {
      // Airy leaf rustle with warm drifting canopy breeze
      let lp1 = 0;
      let hp = 0;
      let breeze = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const white = nextNoise();
        const sway = 0.5 + 0.5 * Math.sin(t * 0.31 + ch * 2.1);
        lp1 += (0.04 + sway * 0.08) * (white - lp1);
        hp += 0.018 * (lp1 - hp);
        const rustle = lp1 - hp;
        breeze += 0.008 * (white - breeze);
        data[i] = rustle * (0.65 + sway * 0.85) + breeze * 0.9;
      }
    } else if (soundId === 'night') {
      // Quiet midnight ambience: ultra-soft velvet breeze + gentle distant harmonic shimmer
      let lp1 = 0;
      let lp2 = 0;
      const chirpFreq = ch === 0 ? 3920 : 4080;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const white = nextNoise();
        lp1 += 0.012 * (white - lp1);
        lp2 += 0.018 * (lp1 - lp2);
        // Very subtle rhythmic distant evening cricket warmth
        const pulse = Math.pow(Math.max(0, Math.sin(t * 2.2 + ch * 0.9)), 6);
        const gate = 0.5 + 0.5 * Math.sin(t * 0.35 + ch * 1.7);
        const cricket = Math.sin(2 * Math.PI * chirpFreq * t) * pulse * gate * 0.014;
        data[i] = lp2 * 1.15 + cricket;
      }
    } else if (soundId === 'dawn') {
      // Subtle serene dawn pad drone (pure soft fifth interval) blended with delicate morning air
      let lp = 0;
      const f1 = 174.61; // F3 warm gentle tone
      const f2 = 261.63; // C4 soft fifth
      const f3 = 349.23; // F4 faint airy octave
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const white = nextNoise();
        lp += 0.03 * (white - lp);
        const breath = 0.65 + 0.35 * Math.sin(t * 0.22 + ch * 0.7);
        const pad =
          (Math.sin(2 * Math.PI * f1 * t) * 0.055 +
            Math.sin(2 * Math.PI * f2 * t + ch * 0.3) * 0.032 +
            Math.sin(2 * Math.PI * f3 * t + ch * 0.8) * 0.012) *
          breath;
        data[i] = pad + lp * 0.28;
      }
    }

    // Smooth fade-in & fade-out at clip boundaries
    for (let i = 0; i < fadeSamples; i++) {
      const gain = i / fadeSamples;
      data[i] *= gain;
      data[length - 1 - i] *= gain;
    }
  }

  return buffer;
}

/**
 * Normalizes UI volume (0.05..0.35) to a gentle real audio gain that always stays beneath Qari voice.
 */
export function getEffectiveAmbientGain(soundId: AmbientSoundId, uiVolume: number): number {
  if (soundId === 'none') return 0;
  const clamped = Math.max(0.05, Math.min(0.35, Number.isFinite(uiVolume) ? uiVolume : 0.16));
  // Multiply by a subtle ceiling so even at max slider the Qari remains crystal-clear
  return clamped * 0.85;
}
