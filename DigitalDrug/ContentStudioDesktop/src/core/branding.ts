import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Group } from 'three';
let mark: HTMLImageElement, model: Group;
export async function loadBrandAssets() {
  mark = new Image(); mark.src = './studio/Brand/zenwave-triangle.png';
  const [, gltf] = await Promise.all([mark.decode(), new GLTFLoader().loadAsync('./studio/Brand/zenwave-signal.glb')]);
  model = gltf.scene;
}
export function brandMark() {
  return mark;
}
export function cloneBrandModel() {
  if (!model) throw new Error('The ZenWave 3D brand model is not loaded.');
  return model.clone(true);
}
export function drawBrand(ctx: CanvasRenderingContext2D, w: number, h: number, baseline = .94) {
  const scale = w / 720, icon = 44 * scale, textWidth = 148 * scale;
  ctx.save(); ctx.globalAlpha = .9; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e5e3f5'; ctx.font = `${17 * scale}px sans-serif`;
  const x = (w - icon - textWidth - 10 * scale) / 2, y = h * baseline;
  if (mark?.complete && mark.naturalWidth) ctx.drawImage(mark, x, y - icon / 2, icon, icon);
  ctx.fillText('Z E N W A V E', x + icon + 10 * scale, y, textWidth); ctx.restore();
}
