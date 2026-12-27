import type { QuantumTimeline, QuantumSettings } from '../quantum.ts';
import type { ShortProject } from '../model.ts';
import { BRAND_THEMES, drawShortsBrand } from '../brandTheme.ts';

export function numberRows(sequence: string) {
  const groups = sequence.split(' ');
  if (sequence.length <= 10) return [sequence];
  if (groups.length === 1)
    return [
      sequence.slice(0, Math.ceil(sequence.length / 2)),
      sequence.slice(Math.ceil(sequence.length / 2)),
    ];
  let split = 1;
  for (let i = 2; i < groups.length; i++) {
    const gap = (n: number) =>
      Math.abs(groups.slice(0, n).join(' ').length - groups.slice(n).join(' ').length);
    if (gap(i) < gap(split)) split = i;
  }
  return [groups.slice(0, split).join(' '), groups.slice(split).join(' ')];
}
export function drawGuide(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  project: ShortProject,
  settings: QuantumSettings,
  timeline: QuantumTimeline,
  color: string,
  body: boolean,
  side = false,
) {
  const theme = BRAND_THEMES[project.theme],
    u = Math.min(w, h),
    portrait = w < h,
    compact = body && !side;
  const x = w * (side ? 0.66 : 0.463),
    width = side ? w * 0.38 : w * 0.745;
  const phase = timeline.phases.find((p) => t >= p.start && t < p.end) ?? timeline.phases.at(-1)!;
  const cue = phase.digits?.find((d) => t >= d.start && t < d.end);
  const seq = timeline.sequence,
    digits = seq.replaceAll(' ', '');
  const rows = numberRows(seq);
  const practice = phase.kind === 'read' || phase.kind === 'repeat';
  const progress = Math.max(0, Math.min(1, (t - phase.start) / (phase.end - phase.start)));
  const rounds = timeline.phases.filter((p) => p.kind === 'read');
  const round = rounds.filter((p) => p.start <= t).length;
  const label = phase.kind === 'repeat' ? 'YOUR TURN' : phase.digits?.length ? 'FOLLOW' : 'LISTEN';
  const y = h * (side ? 0.399 : 0.421),
    radius = Math.min(h * 0.107, width * 0.232);
  const font = theme.sansFont;
  c.save();
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  const text = (value: string, cy: number, size: number, ink: string, weight = 500, family = font) => {
    c.font = weight + ' ' + size + 'px ' + family;
    c.fillStyle = ink;
    c.fillText(value, x, cy, width);
  };
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0.12, '#040716c9');
  shade.addColorStop(0.28, '#04071615');
  shade.addColorStop(0.48, '#04071618');
  shade.addColorStop(0.61, '#040716db');
  shade.addColorStop(0.8, '#040716ab');
  shade.addColorStop(1, '#04071600');
  c.fillStyle = shade;
  // LIVE centers the guide inside adjustable margins. Shade the full output.
  c.fillRect(-w, 0, 3 * w, h);
  text(project.title, h * 0.157, u * (portrait ? 0.065 : 0.049), theme.ink, 500, theme.serifFont);
  if (!compact) {
    const halo = c.createRadialGradient(x, y, 0, x, y, radius * 1.4);
    halo.addColorStop(0, '#060a1ef5');
    halo.addColorStop(0.66, '#05091cda');
    halo.addColorStop(1, '#05091c00');
    c.fillStyle = halo;
    c.fillRect(x - radius * 1.4, y - radius * 1.4, radius * 2.8, radius * 2.8);
    const n = digits.length || 1,
      tau = 2 * Math.PI;
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (tau * i) / n;
      c.beginPath();
      c.arc(x, y, radius, a + 0.026, a + tau / n - 0.026);
      c.strokeStyle = i === cue?.index ? color : 'rgba(213,228,255,.34)';
      c.lineWidth = radius * (i === cue?.index ? 0.042 : 0.011);
      c.stroke();
    }
    const angle = -Math.PI / 2 + tau * progress;
    c.beginPath();
    c.arc(x, y, radius * 1.085, -Math.PI / 2, angle);
    c.strokeStyle = color;
    c.lineWidth = radius * 0.014;
    c.stroke();
    c.shadowBlur = radius * 0.17;
    c.shadowColor = color;
    c.fillStyle = color;
    c.beginPath();
    c.arc(x + radius * 1.085 * Math.cos(angle), y + radius * 1.085 * Math.sin(angle), radius * 0.036, 0, tau);
    c.fill();
    if (cue) {
      const pulse = Math.sin((Math.PI * (t - cue.start)) / (cue.end - cue.start));
      text(digits[cue.index], y, radius * (1.15 + 0.09 * pulse), theme.ink, 500);
    } else {
      const center =
        phase.kind === 'ground'
          ? 'Exhale'
          : phase.kind === 'intention'
            ? 'Focus'
            : phase.kind === 'read'
              ? 'Listen'
              : 'Pause';
      if(project.captions)text(center, y, radius * 0.43, theme.ink, 500, theme.serifFont);
    }
    c.shadowBlur = 0;
  }
  const codeY = h * (compact ? 0.608 : side ? 0.59 : 0.602);
  const cell = Math.min(
    width / Math.max(1, ...rows.map((row) => row.length)),
    h * (rows.length > 1 ? 0.045 : 0.069),
    u * 0.111,
  );
  let index = 0;
  if (phase.kind !== 'ground')
    rows.forEach((row, r) => {
      const cy = codeY + (r - (rows.length - 1) / 2) * cell * 1.3;
      c.font = '600 ' + cell * 1.17 + 'px ' + font;
      for (let i = 0; i < row.length; i++) {
        if (row[i] === ' ') continue;
        const lit = index === cue?.index;
        const cx = x + (i - (row.length - 1) / 2) * cell;
        if (lit) {
          c.fillStyle = color;
          c.shadowColor = color;
          c.shadowBlur = cell * 0.37;
          c.beginPath();
          c.roundRect(cx - cell * 0.465, cy - cell * 0.617, cell * 0.93, cell * 1.234, cell * 0.21);
          c.fill();
          c.shadowBlur = 0;
        }
        c.fillStyle = lit ? '#071122' : theme.ink;
        c.fillText(row[i], cx, cy, cell * 0.9);
        index++;
      }
    });
  if (project.captions) {
    if (practice) {
      text(
        label + '   ·   ' + round + ' / ' + rounds.length,
        h * 0.693,
        u * (portrait ? 0.038 : 0.03),
        color,
        600,
      );
    } else {
      const lines: string[] = [];
      let size = u * (portrait ? 0.043 : 0.033);
      do {
        lines.length = 0;
        c.font = '500 ' + size + 'px ' + font;
        for (const word of phase.text.split(/\s+/)) {
          const last = lines.at(-1);
          if (last && c.measureText(last + ' ' + word).width <= width) lines[lines.length - 1] += ' ' + word;
          else lines.push(word);
        }
        if (lines.length * size * 1.18 <= h * 0.083) break;
        size *= 0.91;
      } while (size > 3);
      lines.forEach((line, i) =>
        text(
          line,
          h * (phase.kind === 'ground' ? 0.599 : 0.697) + (i - (lines.length - 1) / 2) * size * 1.18,
          size,
          theme.ink,
        ),
      );
    }
  }
  text(
    settings.presetId === 'gateway-55515'
      ? 'Monroe Institute · Gateway Workbook (1977) · p. 14'
      : 'Number repetition for reflection',
    h * 0.765,
    u * (portrait ? 0.026 : 0.021),
    theme.mutedInk,
  );
  drawShortsBrand(c, w, h, theme, {
    enabled: project.branding,
    handle: project.handle,
    position: 'top-right',
  });
  c.restore();
}
