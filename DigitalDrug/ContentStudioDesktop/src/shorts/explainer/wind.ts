import type { Acting, Rig } from './acting.ts';
type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };
type Anchor = Point & { color: string };

// Sample a traveling wave along an inextensible chain. Absolute time makes
// the free end lag behind the root without relying on render frame rate.
export function strand(t: number, wind: number, length: number, phase: number, cloth: boolean, side = 1) {
  const nodes: Point[] = [{ x: 0, y: 0 }];
  const n = 20;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const delayed = t - u * (cloth ? 1.05 : 0.62);
    const gust =
      0.65 * Math.sin(delayed * 1.82) +
      0.26 * Math.sin(delayed * 3.41 + phase) +
      0.09 * Math.sin(delayed * 5.8 + phase);
    const rest = cloth
      ? 1.31 - 0.43 * u + 0.24 * Math.sin(7 * u + phase)
      : side * (0.94 * Math.exp(-u * 5) + 0.28 * Math.sin(7 * u + phase));
    const angle = rest + wind * u * (cloth ? 0.85 : 0.64) * gust;
    const prev = nodes[i];
    nodes.push({ x: prev.x + (length / n) * Math.sin(angle), y: prev.y + (length / n) * Math.cos(angle) });
  }
  return nodes;
}
function ribbon(c: Ctx, points: Point[], width: number, color: string, cloth: boolean) {
  const left: Point[] = [],
    right: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)];
    const u = i / (points.length - 1);
    const r =
      (width * (cloth ? 0.65 + 0.35 * Math.sin(u * 3.4) : 1 - u * u)) / Math.hypot(b.x - a.x, b.y - a.y);
    const dx = (b.y - a.y) * r,
      dy = (a.x - b.x) * r;
    left.push({ x: p.x + dx, y: p.y + dy });
    right.push({ x: p.x - dx, y: p.y - dy });
  }
  c.beginPath();
  for (const p of [...left, ...right.reverse()]) c.lineTo(p.x, p.y);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.beginPath();
  for (const p of left) c.lineTo(p.x, p.y);
  if (cloth) {
    c.lineTo(right[0].x, right[0].y);
    for (const p of right) c.lineTo(p.x, p.y);
    c.moveTo(points[0].x, points[0].y);
    for (const p of points) c.lineTo(p.x, p.y);
  }
  c.lineWidth = width * (cloth ? 0.09 : 0.15);
  c.strokeStyle = cloth ? '#ffd595cc' : '#ffc58b66';
  c.stroke();
}
export function windAmount(s: Acting) {
  return ((s.breeze ?? 0) * s.strength) / 10000;
}
export function locks(c: Ctx, t: number, s: Acting, root: Anchor, size: number, side: number) {
  if (!s.hair) return;
  c.save();
  c.translate(root.x, root.y);
  for (let i = 0; i < 3; i++) {
    const points = strand(t, windAmount(s), size * (0.61 + 0.105 * i), i * 0.85 + side * 0.35, false, side);
    ribbon(c, points, size * [0.009, 0.027, 0.005][i], root.color, false);
  }
  c.restore();
}
export function scarf(c: Ctx, t: number, s: Acting, root: Anchor, size: number) {
  if (!s.cloth) return;
  c.save();
  c.translate(root.x, root.y);
  for (let i = 0; i < 2; i++) {
    c.globalAlpha = i ? 0.98 : 0.72;
    ribbon(
      c,
      strand(t, windAmount(s), size * (i ? 0.73 : 0.84), i * 2.5, true),
      size * (i ? 0.071 : 0.047),
      root.color,
      true,
    );
  }
  c.restore();
}

const anchors = new WeakMap<Rig, { hair: Anchor[]; cloth?: Anchor }>();
// Locate visible edges of the isolated artwork once. Work at thumbnail size
// so preview, exports and long batches use the same anchors at low cost.
export function rigAnchors(rig: Rig) {
  const prior = anchors.get(rig);
  if (prior) return prior;
  const canvas = document.createElement('canvas');
  const h = (canvas.height = 320),
    w = (canvas.width = Math.max(1, Math.round((h * rig.head.naturalWidth) / rig.head.naturalHeight)));
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  function read(image: HTMLImageElement) {
    c.clearRect(0, 0, w, h);
    c.drawImage(image, 0, 0, w, h);
    return c.getImageData(0, 0, w, h).data;
  }
  const head = read(rig.head),
    body = read(rig.body);
  function edge(pixels: Uint8ClampedArray, y: number, side: number) {
    const center = Math.round(rig.x * w);
    for (let x = side < 0 ? 0 : w - 1; side * (x - center) > 0; x -= side) {
      const i = 4 * (y * w + x);
      if (pixels[i + 3] < 185) continue;
      const inner = x - side * 2;
      const j = 4 * (y * w + inner);
      if (inner < 0 || inner >= w || pixels[j + 3] < 180) continue;
      return {
        x: inner / w,
        y: y / h,
        color: 'rgb(' + pixels[j] + ',' + pixels[j + 1] + ',' + pixels[j + 2] + ')',
      };
    }
  }
  const hair: Anchor[] = [];
  for (const side of [-1, 1]) {
    const p = edge(head, Math.round((rig.y - 0.68 * rig.size) * h), side);
    if (p) hair.push(p);
  }
  let cloth: Anchor | undefined;
  for (
    let y = Math.round((rig.y + 0.08 * rig.size) * h);
    y < Math.min(h, (rig.y + 0.56 * rig.size) * h);
    y++
  ) {
    const p = edge(body, y, 1);
    if (p && (p.x - rig.x) * w > 0.37 * rig.size * h) {
      cloth = p;
      break;
    }
  }
  const result = { hair, cloth };
  anchors.set(rig, result);
  return result;
}
