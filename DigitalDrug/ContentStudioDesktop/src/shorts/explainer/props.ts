import type { BrandTheme } from '../brandTheme.ts';
import { hexToRgba } from '../proceduralGeometry.ts';
import { parseAccentMarkup } from '../typography.ts';
import type { ExplainerScene } from './script.ts';
import {
  clamp01, easeInOutCubic, easeOutBack, easeOutCubic, handWrite, hash, phase,
  sketchArrow, sketchEllipse, sketchPath,
} from './sketch.ts';

export type PropContext = {
  w: number; h: number; s: number; cx: number; cy: number;
  t: number; dur: number; time: number; level: number;
  theme: BrandTheme; ink: string; light: boolean;
};

type Pt = [number, number];
const PAPER = '#c39b68';
const PAPER_EDGE = '#6f4d2c';
const PIN = '#d9b66b';
const lerp = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

function line(ctx: CanvasRenderingContext2D, a: Pt, b: Pt) {
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}

function woodGradient(ctx: CanvasRenderingContext2D, y0: number, y1: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#7a4f2c'); g.addColorStop(1, '#4b2e18');
  return g;
}

// ---------- Paper cutout figure ----------
function limb(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, width: number, s: number) {
  ctx.lineCap = 'round';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowOffsetX = 9 * s; ctx.shadowOffsetY = 11 * s; ctx.shadowBlur = 5 * s;
  ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = width + 7 * s; line(ctx, a, b);
  ctx.restore();
  ctx.strokeStyle = PAPER; ctx.lineWidth = width; line(ctx, a, b);
  ctx.strokeStyle = 'rgba(255,236,200,0.16)'; ctx.lineWidth = width * 0.22;
  line(ctx, [a[0] - width * 0.18, a[1] - width * 0.18], [b[0] - width * 0.18, b[1] - width * 0.18]);
}

function pin(ctx: CanvasRenderingContext2D, p: Pt, s: number) {
  ctx.fillStyle = PIN; ctx.strokeStyle = '#7b5d22'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.arc(p[0], p[1], 7 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

export function drawCutoutFigure(ctx: CanvasRenderingContext2D, ox: number, oy: number, k: number, s: number, time: number) {
  const u = k * s;
  const by = Math.sin(time * 1.6) * 3 * u;
  const P = (x: number, y: number, breathe = false): Pt => [ox + x * u, oy + y * u + (breathe ? by : 0)];
  const head = P(-25, -205, true), shoulder = P(-30, -125, true), hip = P(-70, 115);
  const knee = P(105, -25), foot = P(125, 150), elbow = P(40, -40, true), hand = P(92, 15);
  limb(ctx, knee, foot, 62 * u, s);
  limb(ctx, hip, knee, 80 * u, s);
  limb(ctx, hip, shoulder, 118 * u, s);
  limb(ctx, shoulder, head, 40 * u, s);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowOffsetX = 9 * s; ctx.shadowOffsetY = 11 * s; ctx.shadowBlur = 5 * s;
  ctx.fillStyle = PAPER_EDGE; ctx.beginPath(); ctx.arc(head[0], head[1], 66 * u, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(head[0], head[1], 62 * u, 0, Math.PI * 2); ctx.fill();
  limb(ctx, shoulder, elbow, 44 * u, s);
  limb(ctx, elbow, hand, 40 * u, s);
  for (const p of [hip, knee, shoulder, elbow]) pin(ctx, p, s);
  return { core: lerp(shoulder, hip, 0.3), head, headR: 62 * u };
}

function drawCore(ctx: CanvasRenderingContext2D, p: Pt, s: number, time: number, color: string, strength: number, level: number) {
  if (strength <= 0.01) return;
  const pulse = 1 + 0.08 * Math.sin(time * 3.2) + level * 0.3;
  const r = 90 * s * strength * pulse;
  const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
  g.addColorStop(0, hexToRgba('#fff4d6', 0.95 * strength));
  g.addColorStop(0.25, hexToRgba(color, 0.75 * strength));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2.5 * s;
  for (let k = 0; k < 3; k++) {
    const f = (time * 0.6 + k / 3) % 1;
    ctx.strokeStyle = hexToRgba(color, (1 - f) * 0.6 * strength);
    ctx.beginPath(); ctx.arc(p[0], p[1], (30 + f * 150) * s, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---------- Props ----------
function drawFork(ctx: CanvasRenderingContext2D, c: PropContext) {
  const { s, cx, cy, t, time, theme, w } = c;
  const enter = easeOutBack(phase(t, 0, 0.75));
  ctx.save();
  ctx.globalAlpha = clamp01(t / 0.3);
  ctx.translate(0, (1 - enter) * 140 * s);
  const bx = cx - 170 * s, by = cy + 170 * s, bw = 340 * s, bh = 96 * s;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowOffsetY = 14 * s; ctx.shadowBlur = 18 * s;
  ctx.fillStyle = woodGradient(ctx, by, by + bh);
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10 * s); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(30,16,6,0.35)'; ctx.lineWidth = 1.4 * s;
  for (let i = 0; i < 6; i++) {
    const yy = by + 14 * s + i * 13 * s;
    ctx.beginPath(); ctx.moveTo(bx + 12 * s, yy);
    ctx.bezierCurveTo(bx + bw * 0.35, yy + (hash(i) - 0.5) * 10 * s, bx + bw * 0.65, yy + (hash(i + 9) - 0.5) * 10 * s, bx + bw - 12 * s, yy);
    ctx.stroke();
  }
  const strike = t > 0.8 ? Math.exp(-(t - 0.8) * 0.5) : 0;
  const vib = Math.sin(time * 70) * 3.2 * s * strike;
  const tines = (dx: number) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx, by); ctx.lineTo(cx + dx, cy + 40 * s); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 48 * s + vib + dx, cy - 280 * s);
    ctx.lineTo(cx - 48 * s + dx, cy + 10 * s);
    ctx.quadraticCurveTo(cx - 48 * s + dx, cy + 58 * s, cx + dx, cy + 58 * s);
    ctx.quadraticCurveTo(cx + 48 * s + dx, cy + 58 * s, cx + 48 * s + dx, cy + 10 * s);
    ctx.lineTo(cx + 48 * s - vib + dx, cy - 280 * s);
    ctx.stroke();
  };
  const brass = ctx.createLinearGradient(cx - 70 * s, 0, cx + 70 * s, 0);
  brass.addColorStop(0, '#8a6a2c'); brass.addColorStop(0.45, '#f0d38a'); brass.addColorStop(1, '#7a5a22');
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowOffsetX = 8 * s; ctx.shadowOffsetY = 10 * s; ctx.shadowBlur = 10 * s;
  ctx.strokeStyle = brass; ctx.lineWidth = 26 * s; tines(0);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,244,210,0.5)'; ctx.lineWidth = 5 * s; tines(-6 * s);
  ctx.restore();

  if (strike > 0.02) {
    ctx.lineWidth = 3 * s;
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
      const p = (time * 0.9 + k / 3) % 1;
      ctx.strokeStyle = hexToRgba(theme.accent, (1 - p) * 0.65 * Math.min(1, strike * 1.5));
      ctx.beginPath();
      const a0 = side < 0 ? Math.PI * 0.72 : -Math.PI * 0.28;
      ctx.arc(cx + side * 48 * s, cy - 240 * s, (40 + p * 190) * s, a0, a0 + Math.PI * 0.56);
      ctx.stroke();
    }
  }
  const wp = easeInOutCubic(phase(t, 1.0, 1.6));
  if (wp > 0) {
    const sx = cx + 80 * s, sy = cy - 170 * s;
    const ex = Math.min(w * 0.95, cx + 430 * s), ey = cy - 500 * s;
    const dx = ex - sx, dy = ey - sy, L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L;
    const n = 160, upto = Math.floor(n * wp);
    ctx.save();
    ctx.strokeStyle = theme.accent; ctx.lineWidth = 5 * s; ctx.shadowColor = theme.accent; ctx.shadowBlur = 18 * s;
    ctx.beginPath();
    for (let i = 0; i <= upto; i++) {
      const f = i / n;
      const off = Math.sin((f * L) / (55 * s) * Math.PI * 2 - time * 6) * 20 * s * Math.min(1, f * 4);
      const x = sx + dx * f + nx * off, y = sy + dy * f + ny * off;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

const LEVELS: [number, string][] = [[20, 'shame'], [100, 'fear'], [200, 'courage'], [350, 'acceptance'], [500, 'love'], [600, 'peace'], [700, 'clarity']];

function drawScale(ctx: CanvasRenderingContext2D, c: PropContext, scene: ExplainerScene) {
  const { s, cx, cy, t, time, theme, ink } = c;
  const top = cy - 340 * s, bottom = cy + 260 * s;
  const tubeTop = top + 40 * s, tubeBottom = bottom - 80 * s, bulbY = bottom - 52 * s;
  const yOf = (v: number) => tubeBottom - (v / 720) * (tubeBottom - tubeTop);
  const enter = easeOutCubic(phase(t, 0, 0.7));
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(0, (1 - enter) * 80 * s);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowOffsetX = 10 * s; ctx.shadowOffsetY = 14 * s; ctx.shadowBlur = 16 * s;
  ctx.fillStyle = woodGradient(ctx, top, bottom);
  ctx.beginPath(); ctx.roundRect(cx - 70 * s, top, 140 * s, bottom - top, 24 * s); ctx.fill();
  ctx.restore();
  for (const [rx, ry] of [[-48, top + 20 * s], [48, top + 20 * s], [-48, bottom - 20 * s], [48, bottom - 20 * s]]) pin(ctx, [cx + rx * s, ry], s);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.roundRect(cx - 15 * s, tubeTop, 30 * s, tubeBottom - tubeTop + 20 * s, 15 * s); ctx.fill(); ctx.stroke();
  const val = 20 + (scene.value - 20) * easeOutCubic(phase(t, 0.6, 2.2));
  const my = yOf(val);
  ctx.save();
  ctx.shadowColor = '#ff5a2c'; ctx.shadowBlur = 16 * s + c.level * 20 * s;
  const merc = ctx.createLinearGradient(0, bulbY, 0, my);
  merc.addColorStop(0, '#e02a1f'); merc.addColorStop(1, '#ff8a3a');
  ctx.fillStyle = merc;
  ctx.beginPath(); ctx.roundRect(cx - 9 * s, my, 18 * s, bulbY - my, 9 * s); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, bulbY, 34 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(245,232,205,0.75)'; ctx.lineWidth = 2.5 * s;
  for (const [v] of LEVELS) { const y = yOf(v); line(ctx, [cx - 50 * s, y], [cx - 22 * s, y]); }
  ctx.restore();

  const size = 40 * s;
  let nearest = LEVELS[0];
  for (const lv of LEVELS) if (Math.abs(lv[0] - scene.value) < Math.abs(nearest[0] - scene.value)) nearest = lv;
  LEVELS.forEach(([v, word], i) => {
    const y = yOf(v);
    const p = phase(t, 0.3 + i * 0.12, 0.4);
    handWrite(ctx, String(v), cx - 95 * s, y, size * 0.9, ink, p, 'right');
    const ww = handWrite(ctx, word, cx + 95 * s, y, size, ink, p, 'left');
    if (word === 'fear') {
      ctx.strokeStyle = '#ff4d3d'; ctx.lineWidth = 4 * s;
      sketchEllipse(ctx, cx + 95 * s + ww / 2, y, ww / 2 + 24 * s, 34 * s, { seed: 3, progress: phase(t, 2.6, 0.8), amp: 1.5 * s, time });
    }
    if (word === nearest[1] && word !== 'fear') {
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 5 * s;
      sketchPath(ctx, [[cx + 90 * s, y + 26 * s], [cx + 100 * s + ww, y + 22 * s]], { seed: 9, amp: 1.5 * s, progress: phase(t, 3.3, 0.6), time });
    }
  });
}

function drawFigure(ctx: CanvasRenderingContext2D, c: PropContext) {
  const { s, cx, cy, t, time, theme, ink } = c;
  const enter = easeOutBack(phase(t, 0, 0.8));
  ctx.save();
  ctx.globalAlpha = clamp01(t / 0.3);
  ctx.translate((1 - enter) * -220 * s, 0);
  const fig = drawCutoutFigure(ctx, cx - 20 * s, cy + 40 * s, 1.15, s, time);
  ctx.restore();
  drawCore(ctx, [fig.core[0] + (1 - enter) * -220 * s, fig.core[1]], s, time, theme.accent, easeOutCubic(phase(t, 0.8, 1)), c.level);
  ctx.strokeStyle = ink; ctx.lineWidth = 3.5 * s;
  sketchArrow(ctx, [cx + 260 * s, cy - 300 * s], [fig.core[0] + 40 * s, fig.core[1] - 30 * s], { seed: 5, progress: phase(t, 1.5, 0.8), time, head: 24 * s });
}

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi'];
function drawChecklist(ctx: CanvasRenderingContext2D, c: PropContext, scene: ExplainerScene) {
  const { s, w, cy, t, time, theme, ink } = c;
  const items = scene.items.slice(0, 5);
  const n = items.length;
  if (!n) return;
  const x0 = w * 0.12, size = 54 * s, gap = 108 * s, bs = 44 * s;
  const y0 = cy - ((n - 1) * gap) / 2 - 20 * s;
  const span = Math.max(0.5, Math.min(1.2, (c.dur - 1.6) / n));
  items.forEach((item, i) => {
    const st = 0.35 + i * span;
    const y = y0 + i * gap;
    const writeDur = Math.min(0.9, span * 0.8);
    ctx.strokeStyle = ink; ctx.lineWidth = 3 * s;
    sketchPath(ctx, [[x0, y - bs / 2], [x0 + bs, y - bs / 2], [x0 + bs, y + bs / 2], [x0, y + bs / 2], [x0, y - bs / 2]],
      { seed: i * 7 + 1, amp: 1.3 * s, progress: phase(t, st - 0.2, 0.35), time });
    const last = i === n - 1;
    handWrite(ctx, `${ROMAN[i]}. ${item}`, x0 + bs + 30 * s, y, size, last ? theme.accent : ink, easeOutCubic(phase(t, st, writeDur)), 'left', w * 0.72);
    const tick = phase(t, st + writeDur + 0.05, 0.3);
    if (tick > 0) {
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 5 * s;
      sketchPath(ctx, [[x0 + 8 * s, y], [x0 + bs * 0.42, y + bs * 0.32], [x0 + bs + 12 * s, y - bs * 0.6]], { seed: i * 3 + 2, amp: 1 * s, progress: tick, time });
    }
  });
}

function drawMagnifier(ctx: CanvasRenderingContext2D, c: PropContext) {
  const { s, cx, cy, t, time, theme } = c;
  ctx.save();
  ctx.globalAlpha = clamp01(t / 0.35);
  const fig = drawCutoutFigure(ctx, cx - 10 * s, cy + 60 * s, 1.1, s, time);
  ctx.restore();
  const move = easeInOutCubic(phase(t, 0.4, 1.8));
  const target: Pt = [fig.head[0] + Math.sin(time * 0.9) * 10 * s, fig.head[1] + Math.cos(time * 0.7) * 8 * s];
  const [lx, ly] = lerp([cx + 280 * s, cy + 300 * s], target, move);
  const R = 150 * s;

  ctx.save();
  ctx.beginPath(); ctx.arc(lx, ly, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#0b1530'; ctx.fillRect(lx - R, ly - R, R * 2, R * 2);
  ctx.strokeStyle = 'rgba(120,170,255,0.18)'; ctx.lineWidth = 1 * s;
  const grid = 26 * s;
  for (let x = lx - R - ((lx - R) % grid); x < lx + R; x += grid) line(ctx, [x, ly - R], [x, ly + R]);
  for (let y = ly - R - ((ly - R) % grid); y < ly + R; y += grid) line(ctx, [lx - R, y], [lx + R, y]);
  ctx.strokeStyle = 'rgba(140,200,255,0.75)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.arc(fig.head[0], fig.head[1], fig.headR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,190,255,0.3)';
  for (const k of [0.45, 0.75, 1.3]) { ctx.beginPath(); ctx.arc(fig.head[0], fig.head[1], fig.headR * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.strokeStyle = '#ff5fb8'; ctx.shadowColor = '#ff5fb8'; ctx.shadowBlur = 10 * s; ctx.lineWidth = 2.5 * s;
  const reveal = phase(t, 1.6, 2.2);
  for (let strand = 0; strand < 6; strand++) {
    const pts: Pt[] = [];
    let x = fig.head[0] + (hash(strand * 4.1) - 0.5) * fig.headR, y = fig.head[1] + (hash(strand * 7.3) - 0.5) * fig.headR;
    let ang = hash(strand * 9.7) * Math.PI * 2;
    for (let i = 0; i < 30; i++) {
      ang += (hash(strand * 100 + i) - 0.5) * 1.4;
      x += Math.cos(ang) * 9 * s; y += Math.sin(ang) * 9 * s;
      const dx = x - fig.head[0], dy = y - fig.head[1], d = Math.hypot(dx, dy), max = fig.headR * 0.82;
      if (d > max) { x = fig.head[0] + (dx / d) * max; y = fig.head[1] + (dy / d) * max; ang += Math.PI * 0.7; }
      pts.push([x, y]);
    }
    sketchPath(ctx, pts, { seed: strand, progress: reveal, subdivide: 1 });
  }
  ctx.restore();

  ctx.save();
  ctx.lineCap = 'round';
  const ha = Math.PI / 4;
  const hx = lx + Math.cos(ha) * R, hy = ly + Math.sin(ha) * R;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowOffsetX = 8 * s; ctx.shadowOffsetY = 10 * s; ctx.shadowBlur = 10 * s;
  ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 30 * s;
  line(ctx, [hx + Math.cos(ha) * 30 * s, hy + Math.sin(ha) * 30 * s], [hx + Math.cos(ha) * 200 * s, hy + Math.sin(ha) * 200 * s]);
  const rim = ctx.createLinearGradient(lx - R, ly - R, lx + R, ly + R);
  rim.addColorStop(0, '#f0d38a'); rim.addColorStop(0.5, '#8a6a2c'); rim.addColorStop(1, '#d8b56a');
  ctx.strokeStyle = rim; ctx.lineWidth = 16 * s;
  ctx.beginPath(); ctx.arc(lx, ly, R, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = PIN; ctx.lineWidth = 18 * s;
  line(ctx, [hx + Math.cos(ha) * 8 * s, hy + Math.sin(ha) * 8 * s], [hx + Math.cos(ha) * 34 * s, hy + Math.sin(ha) * 34 * s]);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.arc(lx, ly, R * 0.78, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
  ctx.restore();
  void theme;
}

function drawOscilloscope(ctx: CanvasRenderingContext2D, c: PropContext) {
  const { s, cx, cy, t, time, theme, dur } = c;
  const R = 300 * s;
  const enter = easeOutBack(phase(t, 0, 0.7));
  const coherence = easeInOutCubic(phase(t, 0.8, Math.max(1.5, dur * 0.55)));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(enter, enter);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowOffsetY = 16 * s; ctx.shadowBlur = 24 * s;
  const face = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  face.addColorStop(0, '#11264b'); face.addColorStop(1, '#060f1f');
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const metal = ctx.createLinearGradient(-R, -R, R, R);
  metal.addColorStop(0, '#d7dce6'); metal.addColorStop(0.5, '#6b7280'); metal.addColorStop(1, '#c4cad6');
  ctx.strokeStyle = metal; ctx.lineWidth = 16 * s;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,230,255,0.5)'; ctx.lineWidth = 2 * s;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, l = i % 5 === 0 ? 22 : 12;
    line(ctx, [Math.cos(a) * (R - 12 * s), Math.sin(a) * (R - 12 * s)], [Math.cos(a) * (R - (12 + l) * s), Math.sin(a) * (R - (12 + l) * s)]);
  }
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R - 36 * s, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = 'rgba(140,180,255,0.15)'; ctx.lineWidth = 1.5 * s;
  for (const k of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.arc(0, 0, R * k, 0, Math.PI * 2); ctx.stroke(); }
  line(ctx, [-R, 0], [R, 0]); line(ctx, [0, -R], [0, R]);
  const A = 90 * s * (0.6 + 0.4 * coherence) * (1 + c.level * 0.4);
  const wave = (k: number) => {
    ctx.beginPath();
    for (let x = -R; x <= R; x += 4 * s) {
      const off = (1 - coherence) * (k + 1) * 0.9;
      const amp = A * (1 + (1 - coherence) * (k - 1) * 0.25);
      const jitter = k >= 0 ? (1 - coherence) * Math.sin(x * 0.07 * (k + 1) / s + time * 5) * 20 * s : 0;
      const y = Math.sin((x / R) * Math.PI * 3 - time * 3.2 + (k >= 0 ? off : 0)) * amp + jitter;
      if (x === -R) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2 * s;
  for (let k = 0; k < 3; k++) wave(k);
  ctx.strokeStyle = theme.accent; ctx.lineWidth = 5 * s; ctx.shadowColor = theme.accent; ctx.shadowBlur = 18 * s;
  wave(-1);
  ctx.restore();
  ctx.restore();
  ctx.lineWidth = 3 * s;
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const p = (time * 0.7 + k / 3) % 1;
    ctx.strokeStyle = hexToRgba(theme.accent, (1 - p) * 0.55 * coherence);
    const a0 = side < 0 ? Math.PI * 0.8 : -Math.PI * 0.2;
    ctx.beginPath(); ctx.arc(cx, cy, R + (20 + p * 120) * s, a0, a0 + Math.PI * 0.4); ctx.stroke();
  }
}

function drawWave(ctx: CanvasRenderingContext2D, c: PropContext) {
  const { s, w, cy, t, time, theme, dur, ink } = c;
  const x0 = w * 0.08, width = w * 0.84;
  const coherence = easeInOutCubic(phase(t, 1.0, Math.max(1.5, dur * 0.6)));
  const draw = easeOutCubic(phase(t, 0.1, 1.2));
  const layer = (seed: number, shift: number, color: string, lw: number, glow: boolean) => {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    if (glow) { ctx.shadowColor = color; ctx.shadowBlur = 18 * s; }
    ctx.beginPath();
    const end = x0 + width * draw;
    for (let x = x0; x <= end; x += 4 * s) {
      const xn = (x - x0) / s;
      const chaos = Math.sin(xn * 0.021 + time * 2.3 + seed) * 0.45 + Math.sin(xn * 0.057 - time * 3.1 + seed * 2) * 0.3 + Math.sin(xn * 0.113 + time * 4.7 + seed * 3) * 0.25;
      const clean = Math.sin(((x - x0) / width) * Math.PI * 6 - time * 3 + shift * (1 - coherence));
      const y = cy + (chaos * (1 - coherence) + clean * coherence) * 120 * s * (1 + c.level * 0.4);
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  };
  layer(7, 2.1, 'rgba(255,255,255,0.22)', 2 * s, false);
  layer(3, 1.2, hexToRgba(theme.zenCyan, 0.5), 3 * s, false);
  layer(0, 0, theme.accent, 5 * s, true);
  handWrite(ctx, 'noise', x0, cy - 210 * s, 46 * s, ink, phase(t, 0.4, 0.6) * (1 - coherence));
  handWrite(ctx, 'signal', x0 + width, cy - 210 * s, 46 * s, theme.accent, coherence, 'right');
}

function drawStatement(ctx: CanvasRenderingContext2D, c: PropContext, scene: ExplainerScene) {
  const { w, s, cx, cy, t, theme, time } = c;
  const enter = easeOutCubic(phase(t, 0, 0.55));
  const cardW = Math.min(w * 0.84, 920 * s);
  const size = 66 * s;
  const baseFont = `500 ${size}px ${theme.serifFont}`;
  const accentFont = `italic 600 ${size}px ${theme.serifFont}`;
  const words: { text: string; accent: boolean }[] = [];
  for (const span of parseAccentMarkup(scene.caption || scene.note)) {
    for (const word of span.text.trim().split(/\s+/)) if (word) words.push({ text: word, accent: span.accent });
  }
  const maxW = cardW - 110 * s;
  const lines: { text: string; accent: boolean; width: number; index: number }[][] = [];
  let current: typeof lines[number] = [];
  let lw = 0;
  ctx.save();
  words.forEach((word, index) => {
    ctx.font = word.accent ? accentFont : baseFont;
    const width = ctx.measureText(word.text).width;
    const space = ctx.measureText(' ').width;
    if (current.length && lw + space + width > maxW) { lines.push(current); current = []; lw = 0; }
    lw += (current.length ? space : 0) + width;
    current.push({ ...word, width, index });
  });
  if (current.length) lines.push(current);
  ctx.restore();
  const shown = lines.slice(0, 6);
  const lineH = size * 1.25;
  const cardH = shown.length * lineH + 140 * s;

  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(cx, cy - 10 * s);
  ctx.rotate(-0.025);
  const sc = 1.06 - 0.06 * enter;
  ctx.scale(sc, sc);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowOffsetX = 10 * s; ctx.shadowOffsetY = 16 * s; ctx.shadowBlur = 22 * s;
  ctx.fillStyle = '#f2e8d4';
  ctx.beginPath(); ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 6 * s); ctx.fill();
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (cardW / 2 - 50 * s), -cardH / 2);
    ctx.rotate(side * 0.5);
    ctx.fillStyle = 'rgba(236,224,184,0.8)';
    ctx.fillRect(-75 * s, -22 * s, 150 * s, 44 * s);
    ctx.restore();
  }
  ctx.textBaseline = 'middle';
  const accentInk = '#b0412e';
  const underlines: [number, number, number][] = [];
  shown.forEach((ln, li) => {
    ctx.font = baseFont;
    const space = ctx.measureText(' ').width;
    const total = ln.reduce((sum, wd, i) => sum + wd.width + (i ? space : 0), 0);
    let x = -total / 2;
    const y = -cardH / 2 + 70 * s + lineH * (li + 0.5);
    for (const wd of ln) {
      ctx.font = wd.accent ? accentFont : baseFont;
      ctx.globalAlpha = enter * phase(t, 0.35 + wd.index * 0.07, 0.25);
      ctx.fillStyle = wd.accent ? accentInk : '#231a10';
      ctx.fillText(wd.text, x, y);
      if (wd.accent) underlines.push([x, y + size * 0.48, wd.width]);
      x += wd.width + space;
    }
  });
  ctx.globalAlpha = enter;
  ctx.strokeStyle = accentInk; ctx.lineWidth = 4 * s;
  const up = phase(t, 0.35 + words.length * 0.07 + 0.2, 0.5);
  underlines.forEach(([x, y, width], i) => sketchPath(ctx, [[x - 4 * s, y], [x + width + 6 * s, y - 3 * s]], { seed: i + 20, amp: 1.2 * s, progress: up, time }));
  ctx.restore();
}

export function drawExplainerProp(ctx: CanvasRenderingContext2D, scene: ExplainerScene, c: PropContext) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (scene.prop) {
    case 'fork': drawFork(ctx, c); break;
    case 'scale': drawScale(ctx, c, scene); break;
    case 'figure': drawFigure(ctx, c); break;
    case 'checklist': drawChecklist(ctx, c, scene); break;
    case 'magnifier': drawMagnifier(ctx, c); break;
    case 'oscilloscope': drawOscilloscope(ctx, c); break;
    case 'wave': drawWave(ctx, c); break;
    case 'statement': drawStatement(ctx, c, scene); break;
  }
  ctx.restore();
}
