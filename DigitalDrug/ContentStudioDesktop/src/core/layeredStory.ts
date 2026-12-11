import { storyAt, type StoryScene } from './storyTimeline.ts';
import type { Recording } from './model.ts';

const PALETTES = {
  river: ['#071e2c', '#245166', '#417c82', '#91d4cf', '#d9c99f'],
  temple: ['#211b35', '#57475c', '#a27666', '#e0b383', '#f6d8a0'],
  forest: ['#071f29', '#174b4c', '#307267', '#9bc6a0', '#def0c1'],
  cosmos: ['#10152e', '#303163', '#696b9b', '#8bd4d2', '#f1d9ae'],
};
const noise = (n: number) => (Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;
const seed = (n: number) => Math.abs(noise(n));

function drawLandscape(ctx: CanvasRenderingContext2D, scene: StoryScene, time: number) {
  const width = ctx.canvas.width, height = ctx.canvas.height, w = 1080, h = height / width * w;
  const p = Math.max(0, Math.min(1, (time - scene.start) / (scene.end - scene.start)));
  const ease = p * p * (3 - 2 * p), strength = scene.pace === 'calm' ? .4 : 1;
  const pan = scene.motion === 'pan-left' ? 70 * (ease - .5) : scene.motion === 'pan-right' ? -70 * (ease - .5) : 14 * Math.sin(p * Math.PI);
  const zoom = scene.motion === 'push-in' ? .1 * ease * strength : .025 * ease * strength;
  const [sky, far, mid, light, gold] = PALETTES[scene.theme];
  ctx.save(); ctx.scale(width / w, width / w);
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, sky); gradient.addColorStop(1, far);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
  const layer = (depth: number, draw: () => void) => {
    ctx.save(); ctx.translate(w / 2 - pan * depth * strength, h / 2);
    ctx.scale(1.13 + zoom * depth, 1.13 + zoom * depth);
    ctx.translate(-w / 2, -h / 2); draw(); ctx.restore();
  };
  layer(.25, () => {
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(233,240,230,${.2 + seed(i + 1) * .6})`;
      ctx.beginPath(); ctx.arc(seed(i + 8) * w, seed(i + 93) * h * .67, 1 + seed(i) * 2, 0, Math.PI * 2); ctx.fill();
    }
    const x = w * .72, y = h * .25;
    const glow = ctx.createRadialGradient(x, y, 5, x, y, w * .35);
    glow.addColorStop(0, light + '66'); glow.addColorStop(1, light + '00');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h * .8);
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(x, y, scene.theme === 'cosmos' ? 72 : 36, 0, Math.PI * 2); ctx.fill();
  });
  layer(.6, () => {
    ctx.fillStyle = far;
    ctx.beginPath(); ctx.moveTo(-120, h);
    for (let i = -2; i <= 14; i++) ctx.lineTo(i * 100, h * (.56 - seed(i + 20) * .15));
    ctx.lineTo(w + 120, h); ctx.closePath(); ctx.fill();
    if (scene.theme === 'temple') {
      // A stepped ziggurat; repeated blocks make its depth and scale legible.
      for (let tier = 0; tier < 5; tier++) {
        const tw = 660 - tier * 105, th = h * .044, tx = w / 2 - tw / 2, ty = h * .64 - tier * th;
        ctx.fillStyle = tier % 2 ? mid : '#8c685f'; ctx.fillRect(tx, ty, tw, th);
        ctx.fillStyle = gold + '66'; ctx.fillRect(tx, ty, tw, 4);
        ctx.fillStyle = sky + '44';
        for (let x = tx + 30; x < tx + tw; x += 60) ctx.fillRect(x, ty + 7, 2, th - 10);
      }
      ctx.fillStyle = gold; ctx.fillRect(w / 2 - 14, h * .43, 28, h * .21);
    } else if (scene.theme === 'forest') {
      for (let i = 0; i < 16; i++) {
        const x = i * 83 - 70, top = h * (.23 + seed(i + 1) * .2);
        ctx.fillStyle = mid; ctx.fillRect(x, top, 17 + seed(i) * 20, h - top);
        ctx.beginPath(); ctx.moveTo(x - 80, top + h * .22); ctx.lineTo(x + 10, top - h * .06); ctx.lineTo(x + 110, top + h * .22); ctx.fill();
      }
    } else if (scene.theme === 'cosmos') {
      ctx.save(); ctx.translate(w * .47, h * .52); ctx.rotate(-.35);
      for (let i = 0; i < 8; i++) {
        ctx.strokeStyle = light + (i % 2 ? '22' : '44'); ctx.lineWidth = 2 + i;
        ctx.beginPath(); ctx.ellipse(0, 0, 110 + i * 45, 35 + i * 13, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    if (scene.theme === 'river' || scene.theme === 'temple') {
      ctx.fillStyle = mid; ctx.beginPath(); ctx.moveTo(w * .55, h * .64);
      ctx.bezierCurveTo(w * .9, h * .76, w * .18, h * .82, w * .6, h * 1.15);
      ctx.lineTo(w * .05, h * 1.15); ctx.bezierCurveTo(-w * .12, h * .8, w * .72, h * .76, w * .5, h * .64); ctx.fill();
      for (let i = 0; i < 25; i++) {
        const y = h * (.67 + i * .018), x = w * (.43 + .12 * Math.sin(i * .7 + time * .08));
        ctx.strokeStyle = light + '44'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 + i * 3, y); ctx.stroke();
      }
    }
  });
  layer(1, () => {
    if (scene.theme !== 'cosmos') {
      ctx.fillStyle = sky;
      ctx.beginPath(); ctx.moveTo(-100, h * 1.1); ctx.lineTo(-100, h * .81);
      ctx.quadraticCurveTo(w * .2, h * .69, w * .35, h * 1.1); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w + 100, h * .72); ctx.quadraticCurveTo(w * .82, h * .72, w * .72, h * 1.1); ctx.lineTo(w + 100, h * 1.1); ctx.fill();
      ctx.strokeStyle = mid; ctx.lineWidth = 4;
      for (let i = 0; i < 30; i++) {
        const x = i < 15 ? i * 18 : w - (i - 15) * 14;
        const y = h * (.89 + seed(i + 55) * .16), sway = 10 * Math.sin(time * .25 + i);
        ctx.beginPath(); ctx.moveTo(x, h * 1.1); ctx.quadraticCurveTo(x + sway, y, x + sway - 15, y - 35 - seed(i) * 80); ctx.stroke();
      }
    }
    for (let i = 0; i < 24; i++) {
      const x = seed(i + 500) * w + Math.sin(time * .1 + i) * 12;
      const y = h * (.25 + seed(i + 600) * .64);
      ctx.fillStyle = light + '66'; ctx.beginPath(); ctx.arc(x, y, 1 + seed(i + 3) * 2, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
}

const surfaces = new WeakMap<CanvasRenderingContext2D, HTMLCanvasElement>();
export function drawStoryLayers(ctx: CanvasRenderingContext2D, recording: Recording | null | undefined, time: number, enabled = true) {
  const moment = storyAt(recording, time, enabled);
  if (!moment) return false;
  let surface = surfaces.get(ctx);
  if (!surface) { surface = document.createElement('canvas'); surfaces.set(ctx, surface); }
  if (surface.width !== ctx.canvas.width || surface.height !== ctx.canvas.height) { surface.width = ctx.canvas.width; surface.height = ctx.canvas.height; }
  const layer = surface.getContext('2d', { alpha: false })!;
  ctx.save();
  if (moment.previous) { drawLandscape(layer, moment.previous, moment.previous.end); ctx.drawImage(surface, 0, 0); }
  ctx.globalAlpha = moment.blend;
  drawLandscape(layer, moment.scene, time); ctx.drawImage(surface, 0, 0);
  ctx.restore(); return true;
}
