import type { neutralFace } from './emotion.ts';
import { portrait, type Acting } from './acting.ts';
import { place, type Pose } from './depth.ts';
import type { SpokenScene } from './sync.ts';
import type { ExplainerScene } from './script.ts';
import type { ShortProject } from '../model.ts';

export const looks = {
  auto: [
    'Illustrated story',
    'What will you open today?',
    'A little light|First, light a candle.',
    'The key|Find the key you have carried all along.',
    'A new beginning|Open the door to a new beginning.',
  ],
  storyteller: [
    'Quiet storyteller',
    'When did you last pause?',
    'Arrive|Let your shoulders soften.',
    'Breathe|Take a quiet moment for yourself.',
    'Begin again|Carry this stillness into your day.',
  ],
  hours: [
    'Golden hours',
    'A day in small promises',
    '6:00|I can begin slowly.',
    '9:00|I give one thing my full attention.',
    '12:00|I leave room for a little joy.',
    '3:00|I let my shoulders drop.',
    '6:00|I bring my attention home.',
    '9:00|I have done enough today.',
  ],
  lanterns: [
    'Lantern wishes',
    'What would you set down?',
    'Name one thing|Give that worry a name.',
    'Fold it gently|Imagine folding it into a lantern.',
    'Release|Let the wind carry it away.',
  ],
  roofs: [
    'Moonlit city',
    'A moment above the noise',
    'Dusk|One window stays bright above the street.',
    'Stillness|Outside, the moon climbs quietly.',
    'Perspective|Even a busy city has space to breathe.',
  ],
  tide: [
    'Midnight crossing',
    'What do you want to carry?',
    'The shore|Some thoughts follow us onto the water.',
    'The crossing|Watch the ripples move past the boat.',
    'The horizon|Choose one thought to take home.',
  ],
  aura: [
    'Ripple body',
    'Return to the present',
    'Notice|Feel the ground beneath your feet.',
    'Soften|Let your hands rest open.',
    'Expand|Notice the space all around you.',
  ],
  gates: [
    'Three moon gates',
    'Which window draws you in?',
    'Choose|Pause and pick a window.',
    'I · Rest|Give yourself a quiet hour.',
    'II · Courage|Try one small unfamiliar thing.',
    'III · Connection|Call someone you miss.',
  ],
} as const;
export type Look = keyof typeof looks;
export function reelLook(script: string): Look | undefined {
  const key = /^\/\/ reel: (\w+)\s*$/m.exec(script)?.[1];
  return key && Object.hasOwn(looks, key) ? (key as Look) : undefined;
}
export function styledScript(script: string, look: Look | '') {
  const body = script.replace(/^\/\/ reel: \w+[ \t]*\r?\n?/m, '');
  return look ? '// reel: ' + look + '\n' + body : body;
}
export function reelScript(look: Look) {
  return styledScript(
    looks[look]
      .slice(2)
      .map((row) => {
        const [note, text] = row.split('|');
        return '> ' + note + ' | ' + (look === 'hours' ? '2s | cut' : '5s | fade') + '\n' + text;
      })
      .join('\n\n'),
    look,
  );
}

const tau = 2 * Math.PI;
const gold = '#ffd589',
  ivory = '#fff5da';
type Ctx = CanvasRenderingContext2D;
function disc(c: Ctx, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = fill;
  c.fill();
}
function glow(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function moon(c: Ctx, x: number, y: number, r: number) {
  glow(c, x, y, r * 2.3, '#ffc96566');
  disc(c, x, y, r, ivory);
  for (let i = 1; i < 85; i++) {
    const d = r * 0.87 * Math.sqrt(i / 85);
    disc(
      c,
      x + d * Math.cos(i * 2.4),
      y + d * Math.sin(i * 2.4),
      r * (0.02 + 0.09 * Math.sin(i) ** 2),
      '#c0843622',
    );
  }
}
function label(c: Ctx, text: string, x: number, y: number, size: number, width: number, color = ivory) {
  c.fillStyle = color;
  c.font = '600 ' + size + 'px Georgia, serif';
  c.fillText(text, x, y, width);
}
const body =
  'M0 -158 C-35 -158 -32 -109 -16 -98 L-17 -89 Q-58 -82 -59 -63 L-70 34 Q-66 47 -58 35 L-39 -44 Q-29 -14 -38 14 L-23 150 Q-17 163 -9 152 L0 37 L9 152 Q17 163 23 150 L38 14 Q29 -14 39 -44 L58 35 Q66 47 70 34 L59 -63 Q58 -82 17 -89 L16 -98 C32 -109 35 -158 0 -158Z';

export function illustrationFor(text: string) {
  const line = text.toLowerCase();
  if (/\b(key|keys|unlock|opportunity)\b/.test(line)) return 'key';
  if (/\b(door|doorway|threshold|open|beginning)\b/.test(line)) return 'door';
  if (/\b(candle|light|flame|spark|hope)\b/.test(line)) return 'candle';
  if (/\b(time|minute|hour|patience|wait|hourglass)\b/.test(line)) return 'hourglass';
  if (/\b(letter|write|words|message|journal)\b/.test(line)) return 'letter';
  if (/\b(boat|sea|water|river|tide|ocean|sail)\b/.test(line)) return 'tide';
  if (/\b(city|home|moon|street|rooftop)\b/.test(line)) return 'roofs';
  if (/\b(release|lantern|float|letting go)\b/.test(line)) return 'lanterns';
  return 'aura';
}

function symbol(c: Ctx, kind: string, p: number, t: number) {
  c.save();
  c.translate(0, 6 * Math.sin(t * 1.2));
  glow(c, 0, 0, 219, '#ca80375a');
  c.strokeStyle = gold;
  c.lineWidth = 2;
  for (let i = 0; i < 80; i++) {
    c.rotate(tau / 80);
    c.fillStyle = gold + '82';
    c.fillRect(-0.8, 153, 1.6, i % 5 === 0 ? 22 : 6);
  }
  c.shadowColor = gold;
  c.shadowBlur = 6;
  const line = (d: string) => c.stroke(new Path2D(d));
  if (kind === 'key') {
    c.rotate(-0.7 + 0.34 * Math.sin(t));
    c.lineWidth = 6;
    for (const x of [-23, 23]) {
      c.beginPath();
      c.arc(x, -61, 33, 0, tau);
      c.stroke();
    }
    line('M0 -28V112M0 58H36V78H19M0 101H32');
    disc(c, 0, -61, 7, ivory);
  } else if (kind === 'door') {
    const arch = new Path2D('M-67 110V-55 A67 67 0 0 1 67 -55V110Z');
    c.fillStyle = ivory;
    c.fill(arch);
    c.stroke(arch);
    c.save();
    c.translate(-67, 0);
    c.transform(1 - 0.88 * p, -0.19 * p, 0, 1, 0, 0);
    c.translate(67, 0);
    c.fillStyle = '#151027';
    c.fill(arch);
    c.stroke(arch);
    disc(c, 42, 24, 6, gold);
    c.restore();
    glow(c, 0, 85, 150, '#ffcf7755');
  } else if (kind === 'hourglass') {
    line('M-81 -112H81M-81 112H81M-60 -104 C-60 -17 52 -22 60 104H-60C-60 0 60 -13 60 -104Z');
    c.fillStyle = gold;
    c.fill(new Path2D('M-38 ' + (-76 + 60 * p) + 'H38L0 0Z'));
    c.fill(new Path2D('M-52 98H52L0 ' + (94 - 65 * p) + 'Z'));
    for (let j = 0; j < 15; j++) disc(c, 0, (j * 7 + t * 64) % 90, 1.4, ivory);
  } else if (kind === 'letter') {
    c.rotate(-0.1);
    c.fillStyle = '#ffe5ad';
    c.fillRect(-100, -110, 200, 220);
    c.shadowBlur = 0;
    c.strokeStyle = '#493222';
    for (let i = 0; i < 7; i++) {
      const length = Math.min(152, Math.max(0, 152 * (8 * p - i)));
      c.beginPath();
      for (let x = 0; x < length; x += 2)
        c.lineTo(x - 76, -78 + i * 21 + 3 * Math.sin(x * 0.42 + i) + Math.cos(x));
      c.stroke();
    }
    disc(c, 49, 73, 19, '#943121');
    label(c, '✦', 49, 73, 19, 25);
  } else {
    c.fillStyle = ivory;
    c.fillRect(-31, -14, 62, 118);
    line('M-63 104H63M0 -14V-40');
    glow(c, 0, -63, 91 + 7 * Math.sin(t * 8), '#ffba37bd');
    c.beginPath();
    c.moveTo(0, -32);
    c.bezierCurveTo(-43, -42, 4, -80, 8 * Math.sin(t * 4), -111);
    c.quadraticCurveTo(39, -49, 0, -32);
    c.fill();
  }
  c.restore();
}

export function drawReel(
  c: Ctx,
  look: Look,
  s: SpokenScene,
  w: number,
  h: number,
  t: number,
  level: number,
  bg?: HTMLCanvasElement,
  planes?: { far: Pose; subject: Pose; near: Pose },
  acting?: Acting,
  face?: ReturnType<typeof neutralFace>,
) {
  const unit = Math.min(w / 540, h / 780),
    cx = w * (w < h ? 0.465 : 0.5);
  c.save();
  if (planes) {
    c.save();
    place(c, planes.far, w, h);
  }
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#040612');
  sky.addColorStop(0.55, look === 'roofs' ? '#236583' : look === 'hours' ? '#382311' : '#191638');
  sky.addColorStop(1, '#02040c');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  if (bg) {
    c.globalAlpha = 0.29;
    c.drawImage(bg, 0, 0, w, h);
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 210; i++)
    disc(
      c,
      w * ((i * 0.618034) % 1),
      h * ((i * 0.37431) % 1),
      unit * (0.85 + 0.65 * Math.sin(i + t)),
      ivory + '94',
    );
  if (planes) {
    c.restore();
    c.save();
    place(c, planes.near, w, h);
    for (let i = 0; i < 16; i++) {
      const x = w * (i % 2 === 0 ? 0.025 + 0.22 * ((i * 0.618) % 1) : 0.975 - 0.22 * ((i * 0.618) % 1));
      const y = h * (0.18 + 0.6 * ((i * 0.414) % 1) + 0.022 * Math.sin(t * 0.45 + i));
      glow(c, x, y, unit * (6 + (i % 5) * 3), '#ffd68945');
    }
    c.restore();
    place(c, planes.subject, w, h);
  }
  c.translate(cx, h * 0.47);
  c.scale(unit, unit);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const idx = s.index,
    p = Math.min(1, Math.max(0, (t - s.start) / s.duration));
  c.strokeStyle = gold;
  c.lineWidth = 1.3;
  if (look === 'auto') {
    const art = illustrationFor(s.note + ' ' + s.caption);
    if (art === 'roofs' || art === 'lanterns' || art === 'aura' || art === 'tide') look = art;
    else {
      symbol(c, art, p, t);
      c.restore();
      return;
    }
  }
  if (look === 'storyteller')
    portrait(c, t, acting ?? { breathing: false, blinking: false, head: false, strength: 0 }, face);
  else if (look === 'hours') {
    label(c, s.note, 0, -111, 87, 410);
    c.translate(0, 65);
    glow(c, 0, 0, 235, '#e79a304f');
    c.rotate(t * 0.065);
    for (let i = 0; i < 120; i++) {
      c.rotate(tau / 120);
      c.globalAlpha = 0.25 + 0.5 * Math.sin(i + t) ** 2;
      c.beginPath();
      c.moveTo(0, 114);
      c.lineTo(0, 158 + 45 * Math.sin((i * tau * (idx + 3)) / 120) ** 2);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12);
      c.beginPath();
      c.ellipse(0, 39, 17 + (idx % 4) * 5, 70, 0, 0, tau);
      c.stroke();
    }
    moon(c, 0, 0, 37);
  } else if (look === 'gates') {
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate((i - 1) * 141, 0);
      const lit = idx === 0 || i === (idx - 1) % 3;
      c.globalAlpha = lit ? 1 : 0.38;
      c.beginPath();
      c.arc(0, -60, 61, Math.PI, tau);
      c.lineTo(61, 82);
      c.lineTo(-61, 82);
      c.closePath();
      c.stroke();
      c.save();
      c.clip();
      moon(c, 0, 24 - 69 * (lit ? p : 0), 28);
      if (i !== 1) disc(c, i === 0 ? 13 : -13, 18 - 69 * (lit ? p : 0), 25, '#151731');
      for (let j = 0; j < 3; j++) {
        c.fillStyle = ['#425685', '#273054', '#080e22'][j];
        c.beginPath();
        c.moveTo(-70, 87);
        for (let x = -70; x <= 70; x += 5)
          c.lineTo(x, 33 + j * 19 + 16 * Math.sin(x * 0.038 + i + j * 3 + t * 0.1));
        c.lineTo(70, 87);
        c.fill();
      }
      c.restore();
      label(c, ['I', 'II', 'III'][i], 0, 114, 22, 100, gold);
      c.restore();
    }
  } else if (look === 'aura') {
    const figure = new Path2D(body);
    c.lineJoin = 'round';
    for (let i = 19; i >= 0; i--) {
      const r = (i + t * 0.85) % 20;
      c.lineWidth = 2 + r * 17;
      c.strokeStyle = '#100d25';
      c.stroke(figure);
      c.lineWidth = 1 + r * 17;
      c.globalAlpha = 1 - r / 20;
      c.strokeStyle = idx % 2 ? '#65ffed' : '#ff98e5';
      c.stroke(figure);
      c.globalAlpha = 1;
    }
    c.fillStyle = '#261444';
    c.fill(figure);
    for (let j = 0; j < 7; j++) disc(c, 0, -128 + j * 25, 3.2, gold);
    glow(c, 0, -50 + 64 * Math.sin(t * 0.8), 60 + level * 38, '#ffc183ee');
  } else if (look === 'lanterns') {
    for (let i = 0; i < 11; i++) {
      c.save();
      const k = i < 3 ? 1 : 0.33;
      c.translate(
        190 * Math.sin(i * 4.4) + 12 * Math.sin(t + i),
        ((((i * 139 + 460 - t * 17) % 460) + 460) % 460) - 230,
      );
      c.scale(k, k);
      c.rotate(0.1 * Math.sin(t + i));
      glow(c, 0, 0, 97, '#ffad3966');
      c.strokeStyle = gold;
      c.fillStyle = '#c36b2944';
      c.beginPath();
      c.roundRect(-35, -46, 70, 92, 26);
      c.fill();
      c.stroke();
      for (let j = -4; j <= 4; j++) {
        c.beginPath();
        c.ellipse(0, 0, Math.abs(j) * 8 + 1, 46, 0, 0, tau);
        c.stroke();
      }
      c.fillStyle = gold;
      c.fillRect(-19, -49, 38, 6);
      c.fillRect(-19, 43, 38, 6);
      c.fillRect(-1, 48, 2, 23);
      glow(c, 0, 0, 34, '#fff9bc');
      c.restore();
    }
  } else {
    const mx = 98 * Math.cos(idx * 2.3 + t * 0.13);
    moon(c, mx, -77 - 44 * p, look === 'roofs' ? 90 : 51);
    if (look === 'roofs') {
      for (let j = 0; j < 3; j++)
        for (let i = -9; i <= 9; i++) {
          const x = i * 78 - 38 - t * (j + 1) * 2,
            y = 54 + j * 61 + 44 * Math.sin(i * 13 + j * 4);
          c.fillStyle = ['#224365', '#112441', '#070e20'][j];
          c.fillRect(x, y, 80, 520);
          c.beginPath();
          c.moveTo(x - 6, y);
          c.lineTo(x + 39, y - 37);
          c.lineTo(x + 84, y);
          c.fill();
          for (let k = 0; k < 8; k++) {
            c.fillStyle = Math.cos(k + i * 5 + j) > 0.2 ? gold : '#122138';
            c.fillRect(x + 12 + (k % 4) * 16, y + 11 + Math.floor(k / 4) * 24, 7, 13);
          }
        }
    } else {
      for (let i = 0; i < 42; i++) {
        c.strokeStyle = i % 3 ? '#73b7ec66' : '#f8cb8999';
        c.beginPath();
        for (let x = -620; x <= 620; x += 10) c.lineTo(x, 28 + i * 7 + 5 * Math.sin(x * 0.025 + t + i * 0.5));
        c.stroke();
      }
      c.translate(78 * Math.sin(t * 0.24), 41 + 4 * Math.sin(2 * t));
      c.rotate(0.048 * Math.sin(t));
      c.strokeStyle = gold;
      c.fillStyle = '#10122b';
      c.lineWidth = 2;
      const hull = new Path2D(
        'M-90 -12 Q0 6 90 -12 L55 23 H-55Z M0 -14 V-135 L-68 -14Z M10 -103 L64 -14 H10Z',
      );
      // Seated traveler with a pivoting oar.
      c.save();
      c.translate(-46, -6);
      c.rotate(0.08 * Math.sin(2 * t));
      c.fillStyle = '#100b21';
      c.beginPath();
      c.arc(0, -33, 8, 0, tau);
      c.fill();
      c.stroke();
      const coat = new Path2D('M-12 0L-7 -24Q0 -29 7 -24L15 0Z');
      c.fill(coat);
      c.stroke(coat);
      c.translate(6, -13);
      c.rotate(0.38 * Math.sin(2 * t));
      c.beginPath();
      c.moveTo(8, -8);
      c.lineTo(-40, 41);
      c.stroke();
      c.restore();
      c.fill(hull);
      c.stroke(hull);
    }
  }
  c.restore();
}

export function reelText(
  c: Ctx,
  look: Look,
  s: SpokenScene,
  w: number,
  h: number,
  t: number,
  project: ShortProject,
  total: number,
) {
  c.save();
  const u = Math.min(w / 540, h / 780),
    x = w * (w < h ? 0.465 : 0.5);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = 'black';
  c.shadowBlur = 10 * u;
  const shade = c.createLinearGradient(0, h * 0.59, 0, h * 0.85);
  shade.addColorStop(0, 'transparent');
  shade.addColorStop(0.52, '#030511de');
  shade.addColorStop(1, '#03051194');
  c.fillStyle = shade;
  c.fillRect(0, h * 0.59, w, h * 0.41);
  const title = look === 'hours' || !s.note || !s.index ? project.hookText : s.note;
  label(c, title.replaceAll('*', ''), x, h * 0.178, 26 * u, w * 0.76, ivory);
  if (project.captions && s.caption) {
    const words = s.caption.trim().split(/\s+/);
    const duration = Math.max(0.1, Math.min(s.duration, total - s.start));
    const timed = s.highlights;
    const spoken = timed?.findIndex((word) => t >= word.start && t < word.end);
    const audible = !s.speech || s.speech.some((span) => t >= span.start && t < span.end);
    const active =
      spoken ?? Math.min(words.length - 1, Math.floor((Math.max(0, t - s.start) / duration) * words.length));
    // Balance short pages to keep the last word from appearing alone.
    const capacity = look === 'hours' ? 12 : 8;
    const pages = Math.ceil(words.length / capacity);
    const cursor =
      active >= 0 ? active : Math.max(0, (timed?.filter((word) => word.start <= t).length ?? 1) - 1);
    const current = Math.floor((cursor * pages) / words.length);
    const start = Math.ceil((current * words.length) / pages);
    const page = words.slice(start, Math.ceil(((current + 1) * words.length) / pages));
    const size = 27 * u;
    const font = (on: boolean) =>
      (on ? 'italic bold ' : '500 ') +
      size +
      'px ' +
      (on || look === 'hours' ? 'Georgia,serif' : 'Arial,sans-serif');
    c.font = font(true);
    const lines: string[][] = [[]];
    for (const word of page) {
      const line = lines[lines.length - 1];
      if (line.length && c.measureText([...line, word].join(' ').replaceAll('*', '')).width > w * 0.7)
        lines.push([word]);
      else line.push(word);
    }
    const last = lines.at(-1)!;
    if (lines.length > 1 && last.length === 1 && lines.at(-2)!.length > 2) last.unshift(lines.at(-2)!.pop()!);
    let n = start;
    const spacing = Math.min(size * 1.22, (h * 0.155) / lines.length);
    lines.forEach((line, i) => {
      const parts = line.map((word) => {
        const on = timed ? audible && n === active : word.includes('*') || n === active;
        n++;
        c.font = font(on);
        const text = word.replaceAll('*', '');
        return { text, on, width: c.measureText(text).width };
      });
      const width = parts.reduce((sum, v) => sum + v.width + u * 7, -u * 7);
      c.save();
      c.translate(x, h * 0.677 + (i - (lines.length - 1) / 2) * spacing);
      c.scale(Math.min(1, (w * 0.74) / Math.max(1, width)), Math.min(1, spacing / (size * 1.2)));
      let left = -width / 2;
      for (const part of parts) {
        c.font = font(part.on);
        c.fillStyle = part.on ? gold : ivory;
        c.fillText(part.text, left + part.width / 2, 0);
        left += part.width + 7 * u;
      }
      c.restore();
    });
  }
  if (project.branding) label(c, project.handle, x, h * 0.758, 14 * u, w * 0.65, gold);
  c.restore();
}
