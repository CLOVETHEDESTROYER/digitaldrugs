import type {Rig} from './acting.ts';
import { cameraPose, type Shot } from './cinema.ts';

export type Layers = {
  rig?:Rig;
  background: HTMLImageElement;
  subject: HTMLImageElement;
  foreground?: HTMLImageElement;
};
const cache = new WeakMap<HTMLImageElement, Layers>();
export function getLayers(image: HTMLImageElement) {
  return cache.get(image);
}
export function attachLayers(image: HTMLImageElement, layers: Layers) {
  cache.set(image, layers);
}

// A pinhole camera looking at parallel planes. The subject is at unit distance.
// Lateral translation is divided by distance, dolly motion changes magnification.
export function planePose(
  camera: Shot['camera'],
  index: number,
  progress: number,
  movement: number,
  depth: number,
  plane: -1 | 0 | 1,
) {
  const base = cameraPose(camera, index, progress, movement);
  const d = 1 - plane * depth * 0.004;
  const dolly = 1 - 1 / base.zoom;
  const zoom = d / (d - dolly);
  const ratio = (1 - dolly) / (d - dolly);
  return { zoom, x: base.x * ratio, y: base.y * ratio };
}
export type Pose = ReturnType<typeof planePose>;
export function place(c: CanvasRenderingContext2D, p: Pose, w: number, h: number) {
  c.translate(w * p.x, h * p.y);
  c.scale(p.zoom, p.zoom);
}
export function drawPlane(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement,
  p: Pose,
  w: number,
  h: number,
) {
  c.save();
  place(c, p, w, h);
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const width = image.naturalWidth * scale,
    height = image.naturalHeight * scale;
  c.drawImage(image, (w - width) / 2, (h - height) / 2, width, height);
  c.restore();
}

// The mask is black for distant scenery, white for the subject, red for near objects.
// Extract color from the original illustration so the portrait is never redrawn.
export function splitPixels(source: Uint8ClampedArray, mask: Uint8ClampedArray) {
  if (source.length !== mask.length || !source.length) throw Error('Depth mask dimensions do not match.');
  const front = source.slice();
  let subjectCount = 0,
    frontCount = 0,
    backgroundCount = 0,
    invalid = 0;
  for (let i = 0; i < source.length; i += 4) {
    const r = mask[i],
      g = mask[i + 1],
      b = mask[i + 2];
    const white = Math.min(r, g, b),
      red = Math.max(0, r - Math.max(g, b));
    if (Math.max(g, b) - white > 48) invalid++;
    const alpha = (level: number) => Math.max(0, Math.min(255, ((level - 32) * 255) / 191));
    source[i + 3] = alpha(white);
    front[i + 3] = alpha(red);
    if (white > 160) subjectCount++;
    else if (red > 160) frontCount++;
    else if (Math.max(r, g, b) < 70) backgroundCount++;
  }
  const n = source.length / 4;
  if (subjectCount < n * 0.004 || backgroundCount < n * 0.04 || invalid > n * 0.1)
    throw Error('Unusable depth mask. Original artwork kept. Try a clearer subject.');
  return frontCount > n * 0.001 ? front : undefined;
}
export function cutLayers(image: HTMLImageElement, mask: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  const w = (canvas.width = image.naturalWidth),
    h = (canvas.height = image.naturalHeight);
  if (Math.abs(mask.naturalWidth / mask.naturalHeight / (w / h) - 1) > 0.05)
    throw Error('Mask aspect ratio changed. Original artwork kept.');
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(image, 0, 0);
  const source = c.getImageData(0, 0, w, h);
  c.drawImage(mask, 0, 0, w, h);
  const front = splitPixels(source.data, c.getImageData(0, 0, w, h).data);
  c.putImageData(source, 0, 0);
  const subject = canvas.toDataURL('image/png');
  if (!front) return { subject };
  source.data.set(front);
  c.putImageData(source, 0, 0);
  return { subject, foreground: canvas.toDataURL('image/png') };
}
