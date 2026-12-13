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
  active: boolean; toneAge?: number; together?: boolean;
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
    for (let i = 0; i < 48; i++) {
      const angle = i * 2.39996 + clock * .24;
      const r = 88 + (i % 11) * 15 + 32 * open;
      const px = r * Math.cos(angle), py = focusY + r * .55 * Math.sin(angle);
      ctx.fillStyle = i % 3 === 0 ? '#fff2c4' : color;
      ctx.globalAlpha = .53 + .32 * Math.sin(i + clock * 1.2);
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + (i % 4) * .8, 0, circle);
      ctx.fill();
    }
    if (motion && toneAge !== undefined) {
      for (const delay of [0, .65, 1.3]) {
        const p = (toneAge - delay) / 3.6;
        if (p < 0 || p > 1) continue;
        ctx.globalAlpha = (1 - p) ** 2 * motion;
        ctx.strokeStyle = color;
        ctx.lineWidth = 4.5 - 3 * p;
        ctx.beginPath();
        ctx.arc(0, node(index), 50 + 365 * p, 0, circle);
        ctx.stroke();
      }
    }
    glow(ctx, 0, focusY, 32 + 14 * open, '#fff4d5', .85);
    if (state.travel > 0 && motion > 0) glow(ctx, 0, focusY, 70, color, .75);
  }
  ctx.restore();
}
