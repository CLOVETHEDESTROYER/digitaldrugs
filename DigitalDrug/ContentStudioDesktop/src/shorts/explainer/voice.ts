import type { SpokenScene } from './sync.ts';
export type Delivery = { open: number; round: number; spread: number; pitch: number; accent: number };
export const resting: Delivery = { open: 0, round: 0, spread: 0, pitch: 0, accent: 0 };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const hz = 50;
export type Track = { frames: Delivery[]; exact: boolean; matched: boolean };

// Normalized autocorrelation at ~4 kHz. Prefer the first strong peak to
// avoid mistaking a multiple of the period for the fundamental.
function fundamental(x: Float32Array, rate: number, scores: Float32Array) {
  const min = Math.max(2, Math.floor(rate / 420)),
    max = Math.floor(rate / 72);
  let peak = 0;
  for (let lag = min - 1; lag <= max + 1; lag++) {
    let cross = 0,
      a = 0,
      b = 0;
    for (let j = lag; j < x.length; j++) {
      const u = x[j],
        v = x[j - lag];
      cross += u * v;
      a += u * u;
      b += v * v;
    }
    scores[lag] = cross / Math.sqrt(a * b + 1e-18);
    if (lag >= min && lag <= max) peak = Math.max(peak, scores[lag]);
  }
  if (peak < 0.57) return 0;
  for (let i = min; i <= max; i++) {
    const l = scores[i - 1],
      m = scores[i],
      r = scores[i + 1];
    if (m >= peak * 0.91 && m > l && m >= r) return rate / (i + (0.5 * (l - r)) / (l - 2 * m + r));
  }
  return 0;
}
export function analyzeVoice(channels: Float32Array[], rate: number) {
  const step = Math.max(1, Math.round(rate / 4000)),
    sr = rate / step;
  const size = Math.max(4, Math.round(sr * 0.04)),
    window = new Float32Array(size);
  const scores = new Float32Array(Math.floor(sr / 72) + 3);
  const count = Math.ceil((channels[0].length * hz) / rate);
  const levels: number[] = [],
    tones: number[] = [],
    hiss: number[] = [];
  // Pick the strongest channel per window, including out-of-phase stereo.
  for (let i = 0; i < count; i++) {
    const start = Math.round((i * rate) / hz) - Math.floor(size / 2) * step;
    let power = -1,
      channel = channels[0];
    for (const ch of channels) {
      let energy = 0;
      for (let j = Math.max(0, start); j < Math.min(ch.length, start + size * step); j++)
        energy += ch[j] * ch[j];
      if (energy > power) {
        power = energy;
        channel = ch;
      }
    }
    const rms = Math.sqrt(power / (size * step));
    levels.push(rms);
    if (rms < 0.0001) {
      tones.push(0);
      hiss.push(0);
      continue;
    }
    let mean = 0,
      high = 0;
    for (let j = 0; j < size; j++) {
      let sum = 0;
      for (let k = 0; k < step; k++) sum += channel[start + j * step + k] ?? 0;
      window[j] = sum / step;
      mean += window[j];
      if (j) high += (window[j] - window[j - 1]) ** 2;
    }
    for (let j = 0; j < size; j++) window[j] -= mean / size;
    tones.push(fundamental(window, sr, scores));
    hiss.push(clamp(Math.sqrt(high / size) / rms - 0.55));
  }
  const sorted = levels.slice().sort((a, b) => a - b);
  const ref = Math.max(0.0005, sorted[Math.floor(0.95 * count)] || sorted[count - 1] || 0);
  const gate = Math.max(0.0001, ref * 0.042);
  const voiced = tones.filter((v, i) => v && levels[i] > gate).sort((a, b) => a - b);
  const median = voiced[voiced.length >> 1] || 155;
  const frames: Delivery[] = [];
  for (let i = 0; i < count; i++) {
    const loud = clamp((levels[i] - gate) / ref);
    let pitch = 0,
      energy = 0,
      weight = 0;
    for (let j = Math.max(0, i - 5); j <= Math.min(count - 1, i + 4); j++) {
      energy += levels[j] / 10;
      if (tones[j] && levels[j] > gate) {
        const rel = Math.log2(tones[j] / median);
        if (Math.abs(rel) < 0.91) {
          pitch += rel;
          weight++;
        }
      }
    }
    frames.push({
      open: Math.sqrt(loud) * (1 - 0.63 * hiss[i]),
      spread: hiss[i] * Math.sqrt(loud),
      round: 0,
      pitch: weight ? Math.max(-1, Math.min(1, (2 * pitch) / weight)) : 0,
      accent: clamp(energy / ref - 0.27) * 1.35,
    });
  }
  return frames;
}
export function delivery(s: SpokenScene, t: number): Delivery {
  const track = s.voice;
  if (!track || t < s.start || t >= s.end) return resting;
  const pos = (t + 0.025) * hz,
    i = Math.floor(pos),
    f = pos - i;
  const a = track.frames[i] ?? resting,
    b = track.frames[i + 1] ?? resting;
  const mix = (k: keyof Delivery) => a[k] * (1 - f) + b[k] * f;
  let open = mix('open'),
    round = 0,
    spread = mix('spread');
  const wordIndex = s.highlights?.findIndex((w) => t >= w.start && t < w.end) ?? -1;
  if (track.exact && wordIndex < 0) open = spread = 0;
  if (track.matched && wordIndex >= 0 && open > 0) {
    const span = s.highlights![wordIndex];
    const text =
      s.caption
        .trim()
        .split(/\s+/)
        [wordIndex]?.toLowerCase()
        .replace(/[^a-z]/g, '') ?? '';
    const progress = (t - span.start) / (span.end - span.start);
    const confidence = track.exact ? 1 : 0.6;
    const phoneme = text[Math.floor(progress * text.length)] ?? '';
    if (
      (/^[bmp]/.test(text) && t - span.start < Math.min(0.075, (span.end - span.start) * 0.22)) ||
      (/[bmp]$/.test(text) && span.end - t < 0.05)
    )
      open *= 1 - confidence;
    const vowel = /[aeiou]/.test(phoneme) ? phoneme : text.match(/[aeiou]/)?.[0];
    const shape = confidence * Math.min(1, open * 3) * Math.sin(Math.PI * progress) ** 0.5;
    if (vowel === 'o' || vowel === 'u' || phoneme === 'w') round = shape;
    if (vowel === 'e' || vowel === 'i') spread = Math.max(spread, shape);
  }
  return { open, round, spread, pitch: mix('pitch'), accent: mix('accent') };
}
export type MouthAnchor = { left: number; right: number; y: number };
export function validMouth(m: MouthAnchor) {
  return (
    Number.isFinite(m.left) &&
    Number.isFinite(m.right) &&
    Number.isFinite(m.y) &&
    m.left >= 0 &&
    m.right <= 1 &&
    m.right - m.left > 0.005 &&
    m.y > 0 &&
    m.y < 1
  );
}
// Draw lips around a fixed oral cavity. Teeth remain attached to the upper jaw.
export function speak(
  c: CanvasRenderingContext2D,
  v: Delivery,
  x: number,
  y: number,
  half: number,
  smile: number,
) {
  const h = v.open * 15;
  const width = 16 + v.spread * 3.4 - v.round * 6 + smile * 2;
  const corner = -smile * 5;
  const top = -h * 0.28,
    bottom = h * 0.82;
  c.save();
  c.translate(x, y);
  c.scale(half / 16, half / 16);
  function outline(upper: number, lower: number) {
    const p = new Path2D();
    p.moveTo(-width, corner);
    p.bezierCurveTo(-width * 0.52, upper, -width * 0.29, upper, width * 0.02, upper + 0.6);
    p.bezierCurveTo(width * 0.42, upper, width * 0.62, upper, width, corner);
    p.bezierCurveTo(width * 0.53, lower * 1.32, -width * 0.53, lower * 1.32, -width, corner);
    return p;
  }
  c.fillStyle = '#9b424a';
  c.fill(outline(top - 3.4, bottom + 3.5));
  const opening = outline(top, bottom);
  c.fillStyle = '#451c30';
  c.fill(opening);
  c.strokeStyle = '#692c3b';
  c.lineWidth = 1.2;
  c.stroke(opening);
  c.clip(opening);
  c.fillStyle = '#d87679';
  c.beginPath();
  c.ellipse(0, bottom + 1, 8, 4, 0, 0, 2 * Math.PI);
  c.fill();
  c.fillStyle = '#ffe7cf';
  c.beginPath();
  c.roundRect(-width * 0.69, -9, width * 1.38, 9 + 1.6 * v.spread, 2);
  c.fill();
  c.restore();
}
