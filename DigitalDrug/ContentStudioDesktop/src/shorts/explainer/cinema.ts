import { moods, type Mood } from './emotion.ts';
import { natural, restoreActing, type Acting } from './acting.ts';
import type { ExplainerScene } from './script.ts';

export const cameras = {
  auto: 'Cinematic sequence',
  still: 'Locked camera',
  push: 'Slow push in',
  pull: 'Pull back',
  left: 'Pan left',
  right: 'Pan right',
  rise: 'Rising reveal',
};
export const effects = {
  auto: 'Match scene text',
  off: 'None',
  fog: 'Drifting mist',
  rain: 'Rain',
  embers: 'Embers',
  fireflies: 'Fireflies',
  rays: 'Sunbeams',
};
type Camera = keyof typeof cameras;
type Effect = keyof typeof effects;
export type Shot = { mood?: Mood; camera: Camera; effect: Effect };
export type Cinema = Shot & {
  acting?: Acting;
  enabled: boolean;
  depth: number;
  movement: number;
  intensity: number;
  shots: Record<number, Partial<Shot>>;
};
export const cinematic: Cinema = {
  acting: natural,
  mood: 'auto',
  enabled: true,
  camera: 'auto',
  effect: 'auto',
  depth: 65,
  movement: 55,
  intensity: 55,
  shots: {},
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function restoreCinema(input: unknown): Cinema | undefined {
  if (!input || typeof input !== 'object') return;
  const v = input as Cinema;
  const shots: Cinema['shots'] = {};
  for (let i = 0; i < 24; i++) {
    const s = v.shots?.[i];
    if (!s) continue;
    const shot: Partial<Shot> = {};
    if (Object.hasOwn(cameras, s.camera ?? '')) shot.camera = s.camera;
    if (Object.hasOwn(effects, s.effect ?? '')) shot.effect = s.effect;
    if (Object.hasOwn(moods, s.mood ?? '')) shot.mood = s.mood;
    if (shot.camera || shot.effect || shot.mood) shots[i] = shot;
  }
  const range = (v: number) => (Number.isFinite(v) ? Math.round(100 * clamp(v / 100)) : 55);
  return {
    acting: restoreActing(v.acting),
    mood: Object.hasOwn(moods, v.mood ?? '') ? v.mood : 'neutral',
    enabled: v.enabled !== false,
    camera: Object.hasOwn(cameras, v.camera) ? v.camera : 'auto',
    effect: Object.hasOwn(effects, v.effect) ? v.effect : 'off',
    depth: range(v.depth ?? 0),
    movement: range(v.movement),
    intensity: range(v.intensity),
    shots,
  };
}
export function sceneEffect(scene: ExplainerScene): Effect {
  const text = scene.note + ' ' + scene.caption;
  if (/\b(rain(?:s|y|ing|fall|drops?)?|storm\w*|downpour|shower)\b/i.test(text)) return 'rain';
  if (/\b(candles?|flames?|fire|embers?|hearth|lanterns?)\b/i.test(text)) return 'embers';
  if (/\b(sun\w*|dawn|light|golden|doors?|morning)\b/i.test(text)) return 'rays';
  if (/\b(mist\w*|fog\w*|lake|ocean|river|water|clouds?)\b/i.test(text)) return 'fog';
  if (/\b(night|stars?|moon\w*|fireflies|forest|garden|magic|keys?)\b/i.test(text)) return 'fireflies';
  return 'off';
}
// Positions are normalized to the viewport. Translation never exceeds the extra crop.
export function cameraPose(camera: Camera, index: number, progress: number, movement: number) {
  const sequence: Camera[] = ['push', 'right', 'rise', 'pull', 'left'];
  const mode = camera === 'auto' ? sequence[index % sequence.length] : camera;
  const t = clamp(progress),
    u = t * t * (3 - 2 * t),
    amount = clamp(movement / 100);
  const crop =
    amount * (mode === 'still' ? 0 : mode === 'push' ? 0.24 * u : mode === 'pull' ? 0.24 * (1 - u) : 0.22);
  const x = mode === 'right' ? u : mode === 'left' ? 1 - u : 0.5;
  const y = mode === 'rise' ? u : 0.5;
  return { zoom: 1 + crop, x: -crop * (0.07 + 0.86 * x), y: -crop * (0.07 + 0.86 * y) };
}
type Ctx = CanvasRenderingContext2D;
const fract = (v: number) => v - Math.floor(v);
// Absolute time and deterministic seeds make scrubbing independent of prior frames.
export function atmosphere(c: Ctx, effect: Effect, time: number, w: number, h: number, strength: number) {
  if (!strength || effect === 'off') return;
  const alpha = clamp(strength / 100),
    unit = Math.min(w, h) / 540;
  c.save();
  c.globalCompositeOperation = 'screen';
  if (effect === 'fog') {
    for (let i = 0; i < 7; i++) {
      c.save();
      c.translate(
        w * (0.5 + 0.54 * Math.sin(time * 0.14 + i * 2.4)),
        h * (0.58 + 0.12 * Math.cos(i * 4 + time * 0.19)),
      );
      c.scale(0.72 * w, 0.12 * h);
      const mist = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      mist.addColorStop(0, '#c1dbed');
      mist.addColorStop(1, '#c1dbed00');
      c.globalAlpha = alpha * 0.29;
      c.fillStyle = mist;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
  } else if (effect === 'rays') {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate(0.83 * w, -0.11 * h);
      c.rotate(0.09 + i * 0.095 + 0.055 * Math.sin(0.37 * time + i * 0.3));
      const length = h * (0.64 + 0.31 * fract(i * 0.618)),
        width = w * (0.04 + 0.1 * fract(i * 0.382));
      const beam = c.createLinearGradient(0, 0, 0, length);
      beam.addColorStop(0, '#ffdf9c');
      beam.addColorStop(1, '#ffe6ad00');
      c.fillStyle = beam;
      for (let j = 1; j <= 6; j++) {
        c.globalAlpha = alpha * (0.041 + 0.017 * Math.cos(i + time * 0.72));
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo((-width * j) / 6, length);
        c.lineTo((width * j) / 6, length);
        c.fill();
      }
      c.restore();
    }
  } else {
    const rain = effect === 'rain',
      spark = effect === 'embers';
    for (let i = 0; i < (rain ? 130 : spark ? 46 : 24); i++) {
      const a = fract(0.31 + i * 0.61803399),
        b = fract(i * 0.41421356 + 0.13),
        depth = fract(0.8 + i * 0.754877);
      if (rain) {
        const y = fract(b + time * (0.56 + 0.48 * depth));
        const x = fract(a - 0.18 * y),
          len = unit * (7 + depth * 22);
        c.strokeStyle = '#cde5ff';
        c.globalAlpha = alpha * (0.16 + 0.52 * depth);
        c.lineWidth = unit * (0.5 + depth);
        c.beginPath();
        c.moveTo(x * w, y * h);
        c.lineTo(x * w - (len * 0.18 * w) / h, y * h + len);
        c.stroke();
        continue;
      }
      const drift = time * (0.4 + 0.45 * depth) + i;
      const y = spark ? 1 - fract(b + time * (0.055 + 0.1 * depth)) : 0.23 + 0.5 * b + 0.06 * Math.cos(drift);
      const x = a + 0.037 * Math.sin(drift) + 0.018 * Math.sin(drift * 2.3);
      const radius = unit * (0.6 + depth * 1.6);
      const glow = radius * (spark ? 6 : 11);
      c.globalAlpha = alpha * (0.52 + 0.46 * Math.sin(drift * 2.7)) * Math.min(1, y * 6, (1 - y) * 6);
      const halo = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, glow);
      halo.addColorStop(0, '#fffbc2');
      halo.addColorStop(0.12, spark ? '#ffad4e' : '#deff83');
      halo.addColorStop(0.35, spark ? '#ff641348' : '#cfff652b');
      halo.addColorStop(1, '#ffe98e00');
      c.fillStyle = halo;
      c.fillRect(x * w - glow, y * h - glow, 2 * glow, 2 * glow);
    }
  }
  c.restore();
}
