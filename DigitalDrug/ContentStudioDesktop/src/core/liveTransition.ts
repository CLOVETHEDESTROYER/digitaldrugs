import { visualColors, type VisualDesign } from './visualDesign.ts';

export type LivePresentation = { scale: number; flow: boolean; energy: number };

// Progress is already eased by the session clock. Both endpoints must be
// pixel-identical to a plain frame, including when playback is paused.
export function transitionLook(blend: number, energy: number) {
  const envelope = 4 * blend * (1 - blend);
  const lift = Math.min(1, Math.max(0, energy));
  return { zoom: 1 + envelope * (.028 + .018 * lift), glow: envelope * (.08 + .055 * lift) };
}

export function blendVisuals(ctx: CanvasRenderingContext2D, from: HTMLCanvasElement, to: HTMLCanvasElement,
  blend: number, energy: number, fromColor: string, toColor: string) {
  const { width, height } = ctx.canvas;
  const { zoom, glow } = transitionLook(blend, energy);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.drawImage(from, -width / 2, -height / 2, width, height);
  ctx.globalAlpha = blend;
  ctx.drawImage(to, -width / 2, -height / 2, width, height);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(width,height) / 2);
  light.addColorStop(0, fromColor);
  light.addColorStop(.57, toColor);
  light.addColorStop(1, 'transparent');
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = glow;
  ctx.fillStyle = light;
  ctx.fillRect(-width / 2, -height / 2, width, height);
  ctx.restore();
}

export function transitionColors(from: string, to: string, design: VisualDesign): [string, string] {
  return [visualColors(from, design)[0], visualColors(to, design)[1]];
}
