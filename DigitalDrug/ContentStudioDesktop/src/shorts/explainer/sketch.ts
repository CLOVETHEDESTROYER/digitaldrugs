export const HAND_FONT = '"Caveat", "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const phase = (t: number, start: number, dur: number) => clamp01((t - start) / Math.max(0.0001, dur));
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOutCubic = (x: number) => {
  const v = clamp01(x);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
};
export const easeOutBack = (x: number) => {
  const v = clamp01(x);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
};

export function hash(n: number) {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number];

/** Strokes a hand-drawn polyline with 8 fps stop-motion "boil" and trim-path progress. */
export function sketchPath(
  ctx: CanvasRenderingContext2D,
  points: Pt[],
  o: { seed: number; amp?: number; progress?: number; time?: number; subdivide?: number },
) {
  const progress = o.progress ?? 1;
  if (progress <= 0 || points.length < 2) return;
  const amp = o.amp ?? 0;
  const boil = o.time !== undefined ? Math.floor(o.time * 8) : 0;
  const sub = Math.max(1, o.subdivide ?? 6);
  const pts: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    for (let k = 0; k < sub; k++) {
      const f = k / sub;
      const idx = pts.length;
      const jx = amp ? (hash(idx * 1.7 + o.seed + boil * 13.1) - 0.5) * 2 * amp : 0;
      const jy = amp ? (hash(idx * 2.3 + o.seed * 3 + boil * 7.7) - 0.5) * 2 * amp : 0;
      pts.push([x1 + (x2 - x1) * f + jx, y1 + (y2 - y1) * f + jy]);
    }
  }
  pts.push(points[points.length - 1]);
  const total = pts.length - 1;
  const upto = clamp01(progress) * total;
  const whole = Math.floor(upto);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= whole; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (whole < total) {
    const f = upto - whole;
    const [ax, ay] = pts[whole];
    const [bx, by] = pts[whole + 1];
    ctx.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f);
  }
  ctx.stroke();
}

/** Hand-drawn loop that overshoots its start, like a marker circling a word. */
export function sketchEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  o: { seed: number; progress: number; amp?: number; time?: number; turns?: number; start?: number },
) {
  const turns = o.turns ?? 1.12;
  const start = o.start ?? -2.2;
  const n = 56;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const a = start + f * turns * Math.PI * 2;
    const wob = 1 + (hash(i * 3.1 + o.seed) - 0.5) * 0.05 + f * 0.04;
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  sketchPath(ctx, pts, { seed: o.seed, amp: o.amp ?? 0, progress: o.progress, time: o.time, subdivide: 1 });
}

/** Curved hand-drawn arrow; the head appears once the shaft is nearly drawn. */
export function sketchArrow(
  ctx: CanvasRenderingContext2D,
  from: Pt,
  to: Pt,
  o: { seed: number; progress: number; bend?: number; head?: number; time?: number },
) {
  if (o.progress <= 0) return;
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const bend = o.bend ?? 0.22;
  const cx = mx - (dy / len) * len * bend, cy = my + (dx / len) * len * bend;
  const pts: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push([(1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2, (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2]);
  }
  sketchPath(ctx, pts, { seed: o.seed, amp: 0.8, progress: Math.min(1, o.progress / 0.85), time: o.time, subdivide: 1 });
  const headP = clamp01((o.progress - 0.85) / 0.15);
  if (headP > 0) {
    const ang = Math.atan2(y2 - cy, x2 - cx);
    const hl = (o.head ?? 22) * headP;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - Math.cos(ang + side * 0.5) * hl, y2 - Math.sin(ang + side * 0.5) * hl);
      ctx.stroke();
    }
  }
}

/** Writes text with a left-to-right reveal; shrinks to maxWidth when needed. Returns drawn width. */
export function handWrite(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  progress: number,
  align: 'left' | 'right' | 'center' = 'left',
  maxWidth = 0,
) {
  if (!text) return 0;
  ctx.save();
  ctx.font = `600 ${size}px ${HAND_FONT}`;
  let width = ctx.measureText(text).width;
  if (maxWidth && width > maxWidth) {
    const fitted = size * (maxWidth / width);
    ctx.font = `600 ${fitted}px ${HAND_FONT}`;
    width = ctx.measureText(text).width;
  }
  if (progress <= 0) { ctx.restore(); return width; }
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const left = align === 'left' ? x : align === 'right' ? x - width : x - width / 2;
  if (progress < 1) {
    ctx.beginPath();
    ctx.rect(left - 4, y - size, (width + 8) * clamp01(progress), size * 2);
    ctx.clip();
  }
  ctx.fillText(text, left, y);
  ctx.restore();
  return width;
}
