import type { PreparedAudio } from '../core/audio.ts';
import type { BrandTheme } from './brandTheme.ts';
import { hexToRgba } from './proceduralGeometry.ts';

export type AtmosphereId = 'none' | 'aurora' | 'embers' | 'film-grain' | 'spectrum';

export const ATMOSPHERE_OPTIONS: { id: AtmosphereId; title: string }[] = [
  { id: 'none', title: 'Atmosphere: Off' },
  { id: 'aurora', title: 'Aurora Light Veil' },
  { id: 'embers', title: 'Rising Golden Embers' },
  { id: 'spectrum', title: 'Live Audio Spectrum Bars' },
  { id: 'film-grain', title: 'Cinematic Light Leak & Grain' },
];

/** Computes 16-band energy profile directly from the stereo audio buffer around `time`. */
export function computeSpectrumBands(audio: PreparedAudio | null, time: number, bands = 16): number[] {
  const out = new Array<number>(bands).fill(0);
  if (!audio) return out;
  const offset = Math.max(0, Math.floor(time * audio.rate));
  const left = audio.background[0];
  const right = audio.background[1];
  const windowSize = 512;
  const chunk = Math.max(4, Math.floor(windowSize / bands));
  for (let b = 0; b < bands; b++) {
    let sum = 0;
    let count = 0;
    const base = offset + b * chunk;
    for (let i = 0; i < chunk; i++) {
      const idx = base + i;
      if (idx >= left.length) break;
      const s = Math.max(Math.abs(left[idx]), Math.abs(right[idx]));
      sum += s * s;
      count++;
    }
    out[b] = count ? Math.min(1, Math.sqrt(sum / count) * 3.8) : 0;
  }
  return out;
}

export function drawAtmosphereOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  audio: PreparedAudio | null,
  theme: BrandTheme,
  atmosphere: AtmosphereId,
) {
  if (!atmosphere || atmosphere === 'none') return;
  const scale = Math.min(w / 1080, h / 1080);

  if (atmosphere === 'aurora') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const yBase = h * (0.22 + i * 0.24) + Math.sin(time * (0.35 + i * 0.12) + i) * 65 * scale;
      const grad = ctx.createLinearGradient(0, yBase - 140 * scale, w, yBase + 140 * scale);
      const colA = i % 2 === 0 ? theme.zenCyan : theme.zenViolet;
      const colB = i === 1 ? theme.accent : theme.zenCyan;
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.3, hexToRgba(colA, 0.16));
      grad.addColorStop(0.65, hexToRgba(colB, 0.18));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, yBase - 110 * scale);
      for (let x = 0; x <= w; x += Math.max(24, w / 24)) {
        const wave = Math.sin((x / w) * Math.PI * 2.5 + time * (0.6 + i * 0.18) + i * 1.4) * 55 * scale;
        ctx.lineTo(x, yBase + wave - 90 * scale);
      }
      ctx.lineTo(w, yBase + 110 * scale);
      ctx.lineTo(0, yBase + 110 * scale);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (atmosphere === 'embers') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const count = 42;
    for (let i = 0; i < count; i++) {
      const seedA = (i * 0.6180339) % 1;
      const seedB = (i * 0.381966) % 1;
      const speed = 0.045 + (i % 5) * 0.015;
      const progress = ((seedB + time * speed) % 1 + 1) % 1;
      const x = (seedA + Math.sin(time * 0.8 + i) * 0.035) * w;
      const y = (1 - progress) * h;
      const fade = Math.sin(progress * Math.PI);
      const r = (2.5 + (i % 4) * 2.1) * scale;
      const col = i % 3 === 0 ? theme.zenCyan : theme.accent;
      ctx.globalAlpha = fade * 0.68;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 12 * scale;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (atmosphere === 'spectrum') {
    const bands = computeSpectrumBands(audio, time, 24);
    const barW = (w * 0.72) / bands.length;
    const startX = (w - barW * bands.length) / 2;
    const baseY = h * 0.905;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < bands.length; i++) {
      const dist = Math.abs(i - (bands.length - 1) / 2) / (bands.length / 2);
      const env = 0.35 + 0.65 * Math.cos(dist * Math.PI * 0.5);
      const wave = 0.2 + 0.8 * Math.abs(Math.sin(time * 3.8 + i * 0.45));
      const energy = Math.max(bands[i], wave * 0.25);
      const barH = Math.max(6 * scale, energy * env * 84 * scale);
      const x = startX + i * barW + barW * 0.22;
      const bw = Math.max(3 * scale, barW * 0.56);
      const col = i % 2 === 0 ? theme.zenCyan : theme.accent;
      ctx.fillStyle = hexToRgba(col, 0.78);
      ctx.shadowColor = col;
      ctx.shadowBlur = 10 * scale;
      ctx.beginPath();
      ctx.roundRect(x, baseY - barH, bw, barH, 999);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // film-grain: warm cinematic light leak + subtle moving grain speckles
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const leakX = w * (0.15 + 0.7 * (0.5 + 0.5 * Math.sin(time * 0.28)));
  const leakY = h * (0.18 + 0.14 * Math.cos(time * 0.21));
  const leak = ctx.createRadialGradient(leakX, leakY, 0, leakX, leakY, Math.max(w, h) * 0.45);
  leak.addColorStop(0, hexToRgba(theme.accent, 0.18));
  leak.addColorStop(0.5, hexToRgba(theme.zenViolet, 0.08));
  leak.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leak;
  ctx.fillRect(0, 0, w, h);

  // Subtle deterministic cinema grain speckles
  ctx.globalCompositeOperation = 'source-over';
  const frameSeed = Math.floor(time * 24);
  for (let i = 0; i < 110; i++) {
    const s = Math.sin((i + frameSeed * 31) * 12.9898) * 43758.5453;
    const f = s - Math.floor(s);
    const s2 = Math.sin((i * 3.7 + frameSeed * 17) * 78.233) * 43758.5453;
    const f2 = s2 - Math.floor(s2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(f * w, f2 * h, 2.5 * scale, 2.5 * scale);
  }
  ctx.restore();
}
