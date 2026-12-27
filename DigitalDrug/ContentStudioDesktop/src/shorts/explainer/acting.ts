import { speak, resting, validMouth, type Delivery, type MouthAnchor } from './voice.ts';
import { isFeeling } from './emotion.ts';
import { neutralFace, type Feeling } from './emotion.ts';
import { locks, scarf, windAmount, rigAnchors } from './wind.ts';
import type { Pose } from './depth.ts';
export type Acting = {
  lips?: boolean;
  inflection?: boolean;
  voice?: Delivery;
  hair?: boolean;
  cloth?: boolean;
  preparedWind?: boolean;
  breeze?: number;
  breathing: boolean;
  blinking: boolean;
  head: boolean;
  strength: number;
};
export const natural: Acting = {
  lips: true,
  inflection: true,
  hair: true,
  cloth: true,
  preparedWind: false,
  breeze: 70,
  breathing: true,
  blinking: true,
  head: true,
  strength: 65,
};
export function restoreActing(a?: Acting): Acting | undefined {
  if (!a || typeof a !== 'object') return;
  return {
    lips: a.lips === true,
    inflection: a.inflection === true,
    hair: a.hair === true,
    cloth: a.cloth === true,
    preparedWind: a.preparedWind === true,
    breeze:
      typeof a.breeze === 'number' && Number.isFinite(a.breeze) ? Math.min(100, Math.max(0, a.breeze)) : 70,
    breathing: a.breathing === true,
    blinking: a.blinking === true,
    head: a.head === true,
    strength: Number.isFinite(a.strength) ? Math.max(0, Math.min(100, a.strength)) : 65,
  };
}
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
export function actingPose(t: number, settings: Acting = natural) {
  const gain = settings.strength / 100;
  const voice = settings.inflection ? (settings.voice ?? resting) : resting;
  const phase = (t + 0.18 * Math.sin(0.65 * t)) % 5.6;
  const breath = settings.breathing
    ? gain * (phase < 2.2 ? ease(phase / 2.2) : 1 - ease((phase - 2.2) / 3.4))
    : 0;
  let blink = 0;
  if (settings.blinking && gain > 0)
    for (const start of [1.72, 5.48, 8.61, 8.98, 13.32, 17.25, 20.17]) {
      const dt = (t % 23.8) - start;
      if (dt >= 0 && dt < 0.25) blink = dt < 0.085 ? ease(dt / 0.085) : 1 - ease((dt - 0.112) / 0.138);
    }
  const tilt = settings.head ? gain * (0.064 * Math.sin(t * 1.12) + 0.032 * Math.sin(t * 0.52)) : 0;
  const nod = settings.head ? gain * (0.5 - 0.5 * Math.cos(t * 1.72)) ** 4 : 0;
  return {
    breath,
    blink,
    tilt,
    nod: nod + (settings.head ? gain * (voice.accent * 0.72 - voice.pitch * 0.42) : 0),
  };
}
type Ctx = CanvasRenderingContext2D;
export function portrait(c: Ctx, t: number, settings: Acting, face = neutralFace()) {
  const { breath, blink, tilt, nod } = actingPose(t, settings);
  c.save();
  c.lineCap = 'round';
  const path = (d: string, fill: string | CanvasGradient, stroke = '', width = 1) => {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  };
  const oval = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    c.fill();
  };
  const gradient = (x: number, y: number, a: string, b: string) => {
    const g = c.createLinearGradient(-x, -y, x, y);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const ink = '#25182e',
    gold = '#ffce82';
  c.translate(0, -22);
  c.scale(0.91, 0.91);
  const halo = c.createRadialGradient(0, -20, 40, 0, -20, 205);
  halo.addColorStop(0, '#ffba76b0');
  halo.addColorStop(1, '#ff896000');
  oval(0, -20, 205, 205, halo);
  for (const r of [150, 157]) {
    c.strokeStyle = '#efbd7966';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, -20, r, 0, 2 * Math.PI);
    c.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    oval(167 * Math.cos(a), 167 * Math.sin(a) - 20, i % 6 ? 1 : 3, i % 6 ? 1 : 3, gold);
  }
  const lift = breath * 8;
  const skin = gradient(72, 45, '#ffcf98', '#b75e51');
  path('M-44 92 Q-18 69 -27 16 L26 16 Q19 68 44 92 L0 129Z', skin);
  c.save();
  c.translate(0, -lift);
  const ripple = settings.cloth
    ? windAmount(settings) * (8 * Math.sin(t * 1.82) + 3 * Math.sin(t * 3.41))
    : 0;
  scarf(c, t, settings, { x: 81, y: 95, color: '#287e86' }, 172);
  path(
    'M-148 179 Q-143 102 -94 88 L-32 65 Q0 108 32 65 L94 88 Q143 102 148 179Z',
    gradient(96, 100, '#40989c', '#14234f'),
    gold,
    1.7,
  );
  path(
    'M-101 91 Q-43 ' + (120 + ripple) + ' 36 65 L69 76 Q-4 ' + (149 + ripple) + ' -101 91Z',
    '#72beb0',
    gold,
    2,
  );
  path(
    'M-62 77 Q-18 ' + (135 - ripple) + ' 86 86 L111 98 Q-10 ' + (167 - ripple) + ' -88 84Z',
    '#247581',
    gold,
    2,
  );
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    path(
      'M57 157 Q' + (94 + ripple * sign) + ' 142 101 114 M80 172 Q' + (119 + ripple * sign) + ' 150 117 122',
      '',
      '#79bdad',
      2,
    );
    c.restore();
  }
  path('M-53 94 Q0 185 53 94', '', gold, 1.6);
  path('M0 136L9 149L0 163L-9 149Z', '#ffac60', gold, 2);
  c.restore();
  c.translate(0, 31 - lift * 0.65 + nod * 5);
  c.rotate(tilt);
  c.translate(0, -31);
  for (const side of [-1, 1]) locks(c, t, settings, { x: side * 68, y: -107, color: ink }, 190, side);
  oval(0, -60, 88, 102, ink);
  oval(19, -140, 46, 39, gradient(4, 40, '#694464', ink));
  path('M-23 -134 Q21 -101 59 -136', '', gold, 4);
  for (const sign of [-1, 1]) {
    oval(sign * 69, -15, 14, 21, '#bf6953');
    oval(sign * 76, 13, 5, 9, gold);
  }
  path('M-70 -59 Q-70 -123 0 -126 Q70 -123 70 -59 L64 -7 Q59 27 17 46 Q0 53 -17 46 Q-59 27 -64 -7Z', skin);
  path(
    'M-73 -15 Q-108 -129 -15 -144 Q76 -165 78 -35 Q42 -62 25 -110 Q-2 -63 -73 -49Z',
    gradient(0, 85, '#593a60', ink),
  );
  for (let i = 0; i < 5; i++)
    path(
      'M' + (-77 + i * 3) + ' ' + (-50 - i * 8) + ' Q-32 ' + (-66 - i * 9) + ' 22 -124',
      '',
      '#b7888677',
      1.4,
    );
  const { hope, reflect, surprise, concern, calm } = face;
  const dy = nod * 4 + reflect * 3 - surprise * 2;
  const eyelid = Math.max(blink, calm * 0.78 + reflect * 0.38 + hope * 0.12);
  const gaze = reflect * 4 + calm * 2 - hope * 1.2;
  const speech = settings.voice ?? resting;
  const brow =
    -surprise * 9 +
    calm * 2 +
    reflect * 2 -
    (settings.inflection ? ((speech.pitch * 6 + speech.accent * 3) * settings.strength) / 100 : 0);
  c.translate(0, dy);
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(sign * 30, -28);
    c.scale(sign, 1);
    path(
      `M-17 ${-15 + brow - 9 * concern} Q-4 ${-26 + brow - 3 * hope} 18 ${-17 + brow + 5 * concern}`,
      '',
      ink,
      4,
    );
    const lid = 'M-16 1 Q0 ' + (9 - (24 + surprise * 10) * (1 - eyelid)) + ' 17 -1';
    const eye = new Path2D(lid + ' Q0 9 -16 1Z');
    c.save();
    c.clip(eye);
    oval(0, 0, 19, 12, '#fff0d6');
    oval(-1, gaze, 7, 8, '#533440');
    oval(-1, gaze, 4, 5, ink);
    oval(1, gaze - 2, 1.8, 1.8, 'white');
    c.restore();
    path(lid + ' L21 -4', '', ink, 2.8);
    oval(8, 17, 15, 6, '#d3615155');
    c.restore();
  }
  path('M-2 -22 L-6 -5 Q-2 -1 4 -4', '', '#9e534d', 1.7);
  if (settings.lips && settings.voice) speak(c, speech, 0, 16, 16, hope - concern + 0.26);
  else {
    const mouth = 16 + hope * 5 - surprise * 9;
    const corner = 13 - hope * 6 + concern * 9 + reflect * 3 + surprise * 4;
    path(
      `M${-mouth} ${corner} Q0 ${17 - surprise * 16} ${mouth} ${corner} Q0 ${30 + surprise * 4 + hope * 3} ${-mouth} ${corner}Z`,
      '#a44349',
    );
    path(
      `M${-mouth} ${corner} Q0 ${19 + hope * 6 - concern * 6 - surprise * 13} ${mouth} ${corner} Q0 ${19 + hope * 13 - concern * 6 + surprise * 10} ${-mouth} ${corner}Z`,
      surprise > hope ? '#50243a' : '#fff1dd',
      '#772f43',
      1.6,
    );
  }
  oval(0, -60, 3, 4, gold);
  c.restore();
}

export type RigIds = {
  mouth?: MouthAnchor;
  poses?: Partial<Record<Feeling, string>>;
  head: string;
  body: string;
  eyes: string;
  x: number;
  y: number;
  size: number;
};
export type Rig = {
  mouth?: MouthAnchor;
  poses?: Partial<Record<Feeling, HTMLImageElement>>;
  head: HTMLImageElement;
  body: HTMLImageElement;
  eyes: HTMLImageElement;
  x: number;
  y: number;
  size: number;
};
export function validRig(r: RigIds | undefined, valid: (s: string) => boolean) {
  return (
    r &&
    (!r.mouth || validMouth(r.mouth)) &&
    valid(r.head) &&
    valid(r.body) &&
    valid(r.eyes) &&
    (!r.poses || Object.entries(r.poses).every(([m, id]) => isFeeling(m) && valid(id))) &&
    [r.x, r.y, r.size].every((v) => Number.isFinite(v) && v > 0 && v <= 1)
  );
}
export function rigPixels(subject: ImageData, mask: ImageData, closed: ImageData) {
  const { width: w, height: h } = subject;
  const body = new ImageData(w, h);
  body.data.set(subject.data);
  let x0 = w,
    y0 = h,
    x1 = 0,
    y1 = 0,
    eyes = 0,
    head = 0,
    torso = 0;
  for (let i = 0; i < mask.data.length; i += 4) {
    const r = mask.data[i],
      g = mask.data[i + 1],
      b = mask.data[i + 2];
    const eye = r > 150 && g < 105 && b < 105;
    const inside = eye || Math.min(r, g, b) > 130;
    const alpha = subject.data[i + 3];
    if (!inside) subject.data[i + 3] = 0;
    else body.data[i + 3] = 0;
    closed.data[i + 3] = eye ? alpha : 0;
    if (alpha < 128) continue;
    if (!inside) {
      torso++;
      continue;
    }
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    head++;
    if (eye) eyes++;
  }
  if (
    head < 0.002 * w * h ||
    torso < head * 0.1 ||
    eyes < head * 0.001 ||
    eyes > head * 0.25 ||
    head < (x1 - x0) * (y1 - y0) * 0.25
  )
    throw Error('Could not isolate a face and eyes. Try a closer, front-facing portrait.');
  // Carry collar pixels behind the jaw to cover the joint during a tilt.
  const overlap = Math.ceil((y1 - y0) * 0.04);
  for (let x = x0; x <= x1; x++) {
    for (let y = Math.min(h - 2, y1); y >= y0; y--) {
      const i = 4 * (y * w + x);
      if (subject.data[i + 3] < 128 || body.data[i + 4 * w + 3] < 128) continue;
      for (let j = 0; j < overlap && y - j >= y0; j++) {
        if (!subject.data[i - j * 4 * w + 3]) break;
        body.data.copyWithin(i - j * 4 * w, i + 4 * w, i + 4 * w + 4);
      }
      break;
    }
  }
  return { body, x: (x0 + x1) / (2 * w), y: y1 / h, size: (y1 - y0) / h };
}
export function prepareRig(subject: HTMLImageElement, mask: HTMLImageElement, closed: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  const w = (canvas.width = subject.naturalWidth),
    h = (canvas.height = subject.naturalHeight);
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  function pixels(image: HTMLImageElement) {
    if (Math.abs(image.naturalWidth / image.naturalHeight / (w / h) - 1) > 0.04)
      throw Error('Character framing changed. Original scene kept.');
    c.clearRect(0, 0, w, h);
    c.drawImage(image, 0, 0, w, h);
    return c.getImageData(0, 0, w, h);
  }
  const head = pixels(subject),
    eyes = pixels(closed);
  const { body, ...anchor } = rigPixels(head, pixels(mask), eyes);
  function png(data: ImageData) {
    c.putImageData(data, 0, 0);
    return canvas.toDataURL('image/png');
  }
  return { ...anchor, head: png(head), eyes: png(eyes), body: png(body) };
}
export function drawRig(
  c: Ctx,
  rig: Rig,
  p: Pose,
  w: number,
  h: number,
  t: number,
  settings: Acting,
  face = neutralFace(),
) {
  const { breath, tilt, nod, blink } = actingPose(t, settings);
  const scale = Math.max(w / rig.body.naturalWidth, h / rig.body.naturalHeight);
  const width = rig.body.naturalWidth * scale,
    height = rig.body.naturalHeight * scale;
  const x = width * rig.x,
    y = height * rig.y,
    size = height * rig.size;
  c.save();
  c.translate(w * p.x, h * p.y);
  c.scale(p.zoom, p.zoom);
  c.translate((w - width) / 2, (h - height) / 2);
  // Lift the seated upper body with each breath and pivot the head at the collar.
  const lift = breath * size * 0.026;
  c.translate(0, -lift);
  const anchors = settings.preparedWind && (settings.hair || settings.cloth) ? rigAnchors(rig) : undefined;
  if (anchors?.cloth)
    scarf(
      c,
      t,
      settings,
      { ...anchors.cloth, x: anchors.cloth.x * width, y: anchors.cloth.y * height },
      size,
    );
  c.drawImage(rig.body, 0, 0, width, height);
  c.translate(x, y + size * (0.018 * nod + 0.009 * breath));
  c.rotate(tilt * 0.44);
  c.translate(-x, -y);
  if (anchors)
    for (const root of anchors.hair)
      locks(
        c,
        t,
        settings,
        { ...root, x: root.x * width, y: root.y * height },
        size,
        root.x < rig.x ? -1 : 1,
      );
  c.drawImage(rig.head, 0, 0, width, height);
  for (const mood of Object.keys(face) as Feeling[]) {
    const pose = rig.poses?.[mood];
    if (pose && face[mood] > 0) {
      c.globalAlpha = face[mood];
      c.drawImage(pose, 0, 0, width, height);
    }
  }
  if (blink > 0) {
    c.globalAlpha = blink;
    c.drawImage(rig.eyes, 0, 0, width, height);
  }
  if (settings.lips && settings.voice && rig.mouth && settings.voice.open > 0.015) {
    const { left, right, y } = rig.mouth;
    c.globalAlpha = Math.min(1, settings.voice.open * 7);
    speak(
      c,
      settings.voice,
      (width * (left + right)) / 2,
      height * y,
      (width * (right - left)) / 2,
      face.hope - face.concern,
    );
  }
  c.restore();
}
