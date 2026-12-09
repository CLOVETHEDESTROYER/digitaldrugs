import type { Backdrop } from './script.ts';
import { mulberry32 } from './sketch.ts';

export const BACKDROP_STYLE: Record<Backdrop, { ink: string; light: boolean; label: string }> = {
  charcoal: { ink: '#efe6d2', light: false, label: 'Charcoal paper' },
  kraft: { ink: '#2a1c0f', light: true, label: 'Kraft paper' },
  chalkboard: { ink: '#e8efe4', light: false, label: 'Chalkboard' },
  blueprint: { ink: '#d7e7ff', light: false, label: 'Blueprint navy' },
};

const cache = new Map<string, HTMLCanvasElement>();
const SEEDS: Record<Backdrop, number> = { charcoal: 11, kraft: 23, chalkboard: 37, blueprint: 53 };

/** Deterministic, cached procedural paper textures (identical in preview and export). */
export function backdropCanvas(kind: Backdrop, w: number, h: number): HTMLCanvasElement {
  const key = `${kind}:${w}x${h}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size >= 8) cache.delete(cache.keys().next().value!);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const rand = mulberry32(SEEDS[kind] * 7919 + w * 3 + h);
  const s = Math.min(w / 1080, h / 1920);

  const base = ctx.createLinearGradient(0, 0, w * 0.3, h);
  if (kind === 'charcoal') { base.addColorStop(0, '#22201e'); base.addColorStop(1, '#141312'); }
  else if (kind === 'kraft') { base.addColorStop(0, '#b8915f'); base.addColorStop(1, '#987248'); }
  else if (kind === 'chalkboard') { base.addColorStop(0, '#1e2724'); base.addColorStop(1, '#141a18'); }
  else { base.addColorStop(0, '#0d1d38'); base.addColorStop(1, '#071225'); }
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  if (kind === 'charcoal' || kind === 'kraft') {
    // Soft mottling
    for (let i = 0; i < 26; i++) {
      const x = rand() * w, y = rand() * h, r = (120 + rand() * 380) * s;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const light = rand() > 0.5;
      g.addColorStop(0, light ? 'rgba(255,240,215,0.05)' : 'rgba(0,0,0,0.07)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  if (kind === 'kraft') {
    // Paper fibres
    ctx.lineWidth = Math.max(0.6, 1 * s);
    for (let i = 0; i < 900; i++) {
      const x = rand() * w, y = rand() * h, a = rand() * Math.PI, l = (6 + rand() * 22) * s;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(70,45,20,0.10)' : 'rgba(255,235,200,0.10)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
  }
  if (kind === 'chalkboard') {
    // Eraser smudges
    for (let i = 0; i < 34; i++) {
      ctx.save();
      ctx.translate(rand() * w, rand() * h);
      ctx.rotate(rand() * Math.PI);
      ctx.fillStyle = `rgba(230,240,230,${0.012 + rand() * 0.025})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, (140 + rand() * 300) * s, (30 + rand() * 70) * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (kind === 'blueprint') {
    const minor = 40 * s, major = 200 * s;
    ctx.lineWidth = Math.max(0.5, 1 * s);
    ctx.strokeStyle = 'rgba(140,180,255,0.06)';
    for (let x = 0; x < w; x += minor) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += minor) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(140,180,255,0.12)';
    for (let x = 0; x < w; x += major) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += major) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(220,235,255,${0.15 + rand() * 0.35})`;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, (0.8 + rand() * 1.6) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Film/paper grain
  const amp = kind === 'kraft' ? 16 : kind === 'charcoal' ? 12 : kind === 'chalkboard' ? 9 : 6;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amp;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  const vignette = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.25, w / 2, h * 0.46, Math.hypot(w, h) * 0.62);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, kind === 'kraft' ? 'rgba(40,22,8,0.45)' : 'rgba(0,0,0,0.6)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  cache.set(key, canvas);
  return canvas;
}
