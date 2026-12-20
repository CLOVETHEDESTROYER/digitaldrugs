import { CHAKRA_COLORS, CHAKRA_HEIGHTS } from '../live/chakraJourney.ts';

const circle = Math.PI * 2;
const petals = [4, 6, 10, 12, 16, 2, 24];
const top = 150;
const height = 1190;

let loading: Promise<HTMLImageElement> | undefined;
let seated: HTMLCanvasElement | undefined;

export function loadChakraFigure() {
  if (!loading) {
    const image = new Image();
    image.src = './studio/Chakra/chakra-column.png';
    loading = image.decode().then(() => {
      // Mirror the unlabeled half so focus and captions can be animated independently.
      const art = document.createElement('canvas');
      art.width = 1024;
      art.height = height;
      const ctx = art.getContext('2d')!;
      ctx.drawImage(image, 0, top, 512, height, 0, 0, 512, height);
      ctx.translate(1024, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(image, 0, top, 512, height, 0, 0, 512, height);
      ctx.globalCompositeOperation = 'destination-in';
      for (const vertical of [false, true]) {
        const mask = ctx.createLinearGradient(0, 0, vertical ? 0 : 1024, vertical ? height : 0);
        mask.addColorStop(0, 'transparent');
        mask.addColorStop(.035, 'white');
        mask.addColorStop(.976, 'white');
        mask.addColorStop(1, 'transparent');
        ctx.fillStyle = mask;
        ctx.fillRect(0, 0, 1024, height);
      }
      // Feather the star field around the head without cutting into the crossed legs.
      const vignette = ctx.createRadialGradient(512, 710, 305, 512, 710, 725);
      vignette.addColorStop(0, 'white');
      vignette.addColorStop(.7, '#ffffff95');
      vignette.addColorStop(1, 'transparent');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, 1024, height);
      seated = art;
      return image;
    }).catch(() => {
      loading = undefined;
      throw new Error('The Chakra Journey artwork could not load. Rebuild the studio assets.');
    });
  }
  return loading;
}

type Activation = {
  time: number; motion: number; index: number; next: number; travel: number;
  active: boolean; toneAge?: number; together?: boolean; light?: boolean;
};

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, strength: number) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(.38, color + '65');
  light.addColorStop(1, color + '00');
  ctx.fillStyle = light;
  ctx.globalAlpha = strength;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function blossom(ctx: CanvasRenderingContext2D, index: number, clock: number, strength: number, open: number) {
  const color = CHAKRA_COLORS[index];
  const count = petals[index];
  ctx.save();
  ctx.rotate(clock * .095);
  ctx.strokeStyle = color;
  ctx.fillStyle = color + '35';
  ctx.lineWidth = 2.4;
  for (let layer = 0; layer < 2; layer++) {
    const length = (layer ? 72 : 103) + open * (layer ? 25 : 58);
    const spread = Math.min(42, 228 / count) * (.58 + open * .42);
    ctx.rotate(layer ? Math.PI / count - clock * .16 : 0);
    ctx.globalAlpha = strength * (layer ? .98 : .68);
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      ctx.rotate(circle / count);
      ctx.moveTo(0, -26);
      ctx.bezierCurveTo(-spread, -44, -spread, -length * .75, 0, -length);
      ctx.bezierCurveTo(spread, -length * .75, spread, -44, 0, -26);
    }
    ctx.fill();
    ctx.stroke();
  }
  ctx.setLineDash([1.5, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 76 + open * 33, 0, circle);
  ctx.stroke();
  ctx.restore();
}

export function chakraFigureY(i: number) {
  return (CHAKRA_HEIGHTS[i] * 1536 - top) / height;
}

// Paths use the 1024 x 1190 seated artwork's centreline as x = 0.
// Draw one side twice so the energy channels follow the mirrored anatomy.
let channels: Path2D | undefined;
function illuminateBody(ctx: CanvasRenderingContext2D, clock: number, color: string, strength: number, light: boolean) {
  channels ??= new Path2D([
    'M0 584 C60 576 150 481 190 495 C240 522 214 688 270 751 S317 903 390 962',
    'M0 570 C52 575 151 552 185 518 C211 554 177 706 249 787 Q295 842 367 967',
    'M0 581 C100 633 184 605 196 531 M0 587 Q158 659 163 603',
    'M0 1040 C155 1019 272 922 386 969 C455 1006 348 1087 40 1126',
    'M0 1081 C130 1122 383 1062 413 1001',
    'M0 1020 C161 932 59 785 131 663 C161 587 99 519 57 460',
    'M0 997 C96 941 52 784 97 705 S101 588 39 457',
    'M0 437 Q69 422 59 364 C146 199 21 181 0 181',
  ].join(' '));
  ctx.save();
  ctx.lineCap = 'round';
  for (let side = 0; side < 2; side++) {
    ctx.scale(-1, 1);
    ctx.setLineDash([]);
    ctx.strokeStyle = color;
    ctx.globalAlpha = .26 * strength;
    ctx.lineWidth = 5;
    ctx.stroke(channels);
    // Align the leading edges of the dashes so the bright tip leaves a fading tail.
    for (const length of light ? [36, 6] : [83, 38, 15, 5]) {
      ctx.setLineDash([length, 237 - length]);
      ctx.lineDashOffset = length - clock * 144;
      ctx.strokeStyle = length < 10 ? '#fff1be' : color;
      ctx.lineWidth = length < 10 ? 5 : 3;
      ctx.globalAlpha = strength * Math.min(.92, 13 / length);
      ctx.stroke(channels);
    }
    glow(ctx, 382, 963, 84, color, strength * (.27 + .13 * Math.sin(clock * 2)));
  }
  ctx.restore();
}

function drawCurrent(ctx: CanvasRenderingContext2D, clock: number, focus: number, color: string, strength: number, light: boolean) {
  const start = chakraFigureY(0) * height, end = chakraFigureY(6) * height;
  ctx.save();
  const filament = ctx.createLinearGradient(0, end, 0, start);
  const centre = Math.max(0, Math.min(1, (focus - end) / (start - end)));
  filament.addColorStop(0, color + '55');
  filament.addColorStop(centre, '#fff6cf');
  filament.addColorStop(1, color + '55');
  ctx.strokeStyle = filament;
  ctx.globalAlpha = .75 * strength;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    const steps = light ? 48 : 96;
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const x = sign * Math.sin(p * circle * 3 - clock * 1.85) * Math.sin(Math.PI * p) * 39;
      ctx.lineTo(x, start + (end - start) * p);
    }
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();
}

// Sample a short arc of each orbit analytically, so seeking, pausing and
// offline exports never depend on the preceding frame or the display rate.
function orbitTrails(ctx: CanvasRenderingContext2D, clock: number, color: string, strength: number, light: boolean) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < (light ? 8 : 17); i++) {
    const radius = 126 + i * 43 % 158;
    const angle = i * 2.39996 + clock * (.47 + i % 4 * .09);
    const depth = .5 + .5 * Math.sin(angle);
    ctx.save();
    ctx.rotate(.27 * Math.sin(i * 3.7 + clock * .35));
    const ry = radius * (.25 + (i % 3) * .073);
    ctx.strokeStyle = i % 3 ? color : '#ffd68e';
    for (let k = light ? 1 : 3; k >= 0; k--) {
      ctx.globalAlpha = strength * (.3 + .58 * depth) / (1 + k * 1.8);
      ctx.lineWidth = (2.8 + 2 * depth) / (1 + k * .62);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, ry, 0, angle - (k + 1) * .085, angle - k * .085);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff9da';
    ctx.beginPath();
    ctx.arc(radius * Math.cos(angle), ry * Math.sin(angle), 3 + 2 * depth, 0, circle);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawChakraFigure(ctx: CanvasRenderingContext2D, cx: number, y: number, width: number, state: Activation) {
  if (!seated) return;
  const { motion, index, next, toneAge, active } = state;
  const clock = state.time * motion;
  const breath = Math.sin(clock * 1.05);
  const attack = toneAge === undefined ? 0 : Math.min(1, toneAge / .75) * Math.exp(-toneAge / 3.2);
  const open = motion * (attack + .18 * (1 + breath));
  const color = CHAKRA_COLORS[index];
  const node = (i: number) => chakraFigureY(i) * height;
  ctx.save();
  ctx.translate(cx, y + height * width / 1024);
  ctx.scale(width / 1024 * (1 + .009 * breath * motion), width / 1024 * (1 + .006 * breath * motion));
  ctx.translate(0, -height);
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, 0, node(index), 570, color, active ? .19 + attack * .16 * motion : .07);
  for (let i = 0; i < 14; i++) {
    const phase = i / 14;
    ctx.beginPath();
    ctx.ellipse(0, 596, 310 + 133 * phase + 13 * motion * breath, 514 + 92 * phase,
      .24 * Math.sin(phase * circle + clock * .21), 0, circle);
    ctx.strokeStyle = i % 3 ? color : '#ffd99c';
    ctx.globalAlpha = .08 + .12 * (1 - phase);
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  // Dim resting symbols in the artwork while keeping the golden outline luminous.
  ctx.globalAlpha = .9;
  ctx.drawImage(seated, -512, 0);
  // A point of light carries the movement between centres without moving the body.
  const travel = motion > 0 ? state.travel : 0;
  const focusY = node(index) + (node(next) - node(index)) * travel;
  // Match the outgoing and incoming orbit colours at the handoff.
  const tint = travel > 0 ? '#' + [1, 3, 5].map(offset => {
    const a = parseInt(color.slice(offset, offset + 2), 16);
    const b = parseInt(CHAKRA_COLORS[next].slice(offset, offset + 2), 16);
    return Math.round(a + (b - a) * travel).toString(16).padStart(2, '0');
  }).join('') : color;
  const light = !!state.light;
  const intensity = motion * (active ? .72 + .28 * attack : state.together ? .8 : .25);
  if (intensity > 0) {
    illuminateBody(ctx, clock, tint, intensity, light);
    drawCurrent(ctx, clock, focusY, tint, intensity, light);
  }
  for (let i = 0; i < 7; i++) {
    const current = active && i === index;
    const lit = current ? 1 : state.together ? .68 : .1;
    if (!current && !state.together) {
      ctx.globalCompositeOperation = 'source-over';
      glow(ctx, 0, node(i), 98, '#040719', .82);
      ctx.globalCompositeOperation = 'screen';
    }
    const strength = current ? open : state.together ? .12 * (1 + breath) * motion : 0;
    glow(ctx, 0, node(i), 85 + 112 * strength, CHAKRA_COLORS[i], lit * .63);
    if (current || state.together) {
      ctx.save();
      ctx.translate(0, node(i));
      blossom(ctx, i, clock, lit, strength);
      ctx.restore();
    }
  }
  if (active) {
    if (motion > 0) {
      ctx.save();
      ctx.translate(0, focusY);
      orbitTrails(ctx, clock, tint, intensity, light);
      // A slow wave continues through long holds between audible cues.
      const phase = (clock / 5.6) % 1;
      // Fade the rings at the edges of the figure, before they reach the captions.
      const edge = ctx.createLinearGradient(0, -focusY - 48, 0, height - focusY + 48);
      edge.addColorStop(0, tint + '00');
      edge.addColorStop(.12, tint);
      edge.addColorStop(.88, tint);
      edge.addColorStop(1, tint + '00');
      const wave = (p: number, amplitude: number) => {
        const radius = 63 + 307 * (1 - (1 - p) ** 2);
        ctx.globalAlpha = amplitude * motion * Math.sin(Math.PI * p) * (1 - p);
        ctx.strokeStyle = edge;
        ctx.lineWidth = 6 - 3 * p;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, circle);
        ctx.stroke();
        ctx.globalAlpha *= .45;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 14, 0, circle);
        ctx.stroke();
      };
      wave(phase, .55);
      if (toneAge !== undefined) {
        for (const delay of [0, .65]) {
          const p = (toneAge - delay) / 3.6;
          if (p >= 0 && p <= 1) wave(p, 1);
        }
      }
      ctx.restore();
    }
    glow(ctx, 0, focusY, 32 + 14 * open, '#fff4d5', .85);
    if (state.travel > 0 && motion > 0) glow(ctx, 0, focusY, 70, tint, .75);
  }
  ctx.restore();
}
