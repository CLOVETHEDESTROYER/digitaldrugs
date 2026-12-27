import {drawGuide} from './numberGuide.ts';
import { BRAND_THEMES, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
import type { ShortProject } from '../model.ts';
import { defaultQuantum, quantumPreset, type QuantumSettings, type QuantumTimeline } from '../quantum.ts';

const POSES: Partial<Record<QuantumSettings['focus'], [number, number]>> = {
  head: [0, -1.49], shoulders: [-.57, -.92], chest: [0, -.63], hands: [-.88, .26], feet: [.32, 1.55],
};

function drawBody(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, focus: QuantumSettings['focus'], color: string, time: number) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.lineWidth = .027; ctx.strokeStyle = color; ctx.fillStyle = '#101927'; ctx.shadowColor = color; ctx.shadowBlur = .21;
  ctx.beginPath(); ctx.ellipse(0, -1.49, .26, .32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-.11, -1.16); ctx.quadraticCurveTo(-.16, -1.02, -.61, -.93);
  ctx.quadraticCurveTo(-.72, -.84, -.79, -.53); ctx.lineTo(-.99, .24); ctx.quadraticCurveTo(-.94, .43, -.82, .33);
  ctx.lineTo(-.52, -.45); ctx.quadraticCurveTo(-.36, -.32, -.43, .03); ctx.lineTo(-.49, 1.45);
  ctx.quadraticCurveTo(-.52, 1.65, -.22, 1.57); ctx.lineTo(0, .28);
  ctx.lineTo(.22, 1.57); ctx.quadraticCurveTo(.52, 1.65, .49, 1.45);
  ctx.lineTo(.43, .03); ctx.quadraticCurveTo(.36, -.32, .52, -.45);
  ctx.lineTo(.82, .33); ctx.quadraticCurveTo(.94, .43, .99, .24); ctx.lineTo(.79, -.53);
  ctx.quadraticCurveTo(.72, -.84, .61, -.93); ctx.quadraticCurveTo(.16, -1.02, .11, -1.16);
  ctx.quadraticCurveTo(0, -1.09, -.11, -1.16); ctx.closePath(); ctx.fill(); ctx.stroke();
  const point = POSES[focus];
  if (point) {
    const radius = .29 + .042 * Math.sin(time * 1.45);
    const halo = ctx.createRadialGradient(...point, 0, ...point, radius);
    halo.addColorStop(0, color + 'dd'); halo.addColorStop(1, color + '00');
    ctx.fillStyle = halo; ctx.fillRect(point[0] - radius, point[1] - radius, radius * 2, radius * 2);
  }
  ctx.restore();
}

export function digitRows(sequence: string) {
  const groups = sequence.split(' ');
  if (sequence.length <= 12 || groups.length === 1) return [sequence];
  let divider = 1;
  for (let i = 2; i < groups.length; i++) {
    const imbalance = (at: number) => Math.abs(groups.slice(0, at).join(' ').length - groups.slice(at).join(' ').length);
    if (imbalance(i) < imbalance(divider)) divider = i;
  }
  return [groups.slice(0, divider).join(' '), groups.slice(divider).join(' ')];
}

export function renderQuantumCode(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, project: ShortProject, timeline: QuantumTimeline, backdrop: HTMLCanvasElement | null) {
  const settings = project.quantum ?? defaultQuantum();
  const theme = BRAND_THEMES[project.theme];
  const color = quantumPreset(settings.presetId)?.color ?? theme.accent;
  const scale = Math.min(w / 1080, h / 1080);
  // Keep the reading surface away from the right-side controls and the description area.
  const cx = w * .47, textWidth = w * .74;
  const phase = timeline.phases.find(p => time >= p.start && time < p.end) ?? timeline.phases.at(-1)!;
  const read = phase.kind === 'read' || phase.kind === 'repeat';
  const digit = phase.digits?.find(cue => time >= cue.start && time < cue.end)?.index;
  ctx.save();
  drawThemeBackdrop(ctx, w, h, theme, color + '36');
  if (backdrop) {
    ctx.globalAlpha = .64; ctx.drawImage(backdrop, 0, 0, w, h); ctx.globalAlpha = 1;
  } else {
    ctx.save(); ctx.translate(w * .52, h * .37); ctx.rotate(-.3);
    for (let i = 0; i < 7; i++) {
      const radius = Math.min(w, h) * (.14 + i * .057 + .009 * Math.sin(time * .7 + i * .4));
      ctx.strokeStyle = color + (i % 2 ? '33' : '55'); ctx.lineWidth = Math.max(1, scale * 2);
      ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .48, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  if(settings.guide==='guided'){
    if(settings.visual==='body')drawBody(ctx,cx,h*.37,Math.min(h*.097,w*.145),settings.focus,color,time);
    drawGuide(ctx,w,h,time,project,settings,timeline,color,settings.visual==='body');
    ctx.restore();return;
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.ink; ctx.font = `600 ${31 * scale}px ${theme.sansFont}`;
  ctx.fillText(project.title, cx, h * .132, textWidth);
  if (settings.visual === 'body') drawBody(ctx, cx, h * .36, Math.min(h * .097, w * .145), settings.focus, color, time);

  const center = h * (settings.visual === 'body' ? .64 : .53);
  const digits = digitRows(timeline.sequence);
  const cell = Math.min(81 * scale, textWidth / Math.max(1, ...digits.map(row => row.length)));
  const cardWidth = textWidth + 36 * scale, cardHeight = (read ? digits.length * cell : 64 * scale) + 86 * scale;
  ctx.fillStyle = 'rgba(9,13,24,.88)';
  ctx.strokeStyle = color + '60'; ctx.lineWidth = Math.max(1, scale * 2);
  if (read || project.captions) {
    ctx.beginPath(); ctx.roundRect(cx - cardWidth / 2, center - cardHeight / 2, cardWidth, cardHeight, 25 * scale); ctx.fill(); ctx.stroke();
  }

  if (read) {
    let digitIndex = 0;
    ctx.font = `600 ${cell * 1.13}px ui-monospace, monospace`;
    digits.forEach((row, rowIndex) => {
      for (const [index, char] of [...row].entries()) {
        if (char === ' ') continue;
        const active = phase.kind === 'read' && (digit === digitIndex || !phase.digits?.length);
        ctx.fillStyle = active ? color : theme.ink;
        ctx.shadowColor = active ? color : 'transparent'; ctx.shadowBlur = active ? 18 * scale : 0;
        ctx.fillText(char, cx + (index - (row.length - 1) / 2) * cell, center + (rowIndex - (digits.length - 1) / 2) * cell * 1.14 - 18 * scale);
        digitIndex++;
      }
    });
    ctx.shadowBlur = 0;
  }
  const label = phase.kind === 'read' ? 'Follow the sequence' : phase.text;
  if (project.captions) {
    ctx.fillStyle = theme.ink; ctx.font = `${26 * scale}px ${theme.sansFont}`;
    if (read) ctx.fillText(label, cx, center + cardHeight / 2 - 23 * scale, textWidth);
    else {
      const lines: string[] = [];
      for (const word of label.split(/\s+/)) {
        const last = lines.at(-1);
        if (last && ctx.measureText(last + ' ' + word).width <= textWidth) lines[lines.length - 1] += ' ' + word;
        else lines.push(word);
      }
      lines.forEach((line, index) => ctx.fillText(line, cx, center + (index - (lines.length - 1) / 2) * 30 * scale, textWidth));
    }
  }
  ctx.fillStyle = theme.mutedInk; ctx.font = `${20 * scale}px ${theme.sansFont}`;
  ctx.fillText(settings.presetId === 'gateway-55515' ? 'Monroe Institute · Gateway Workbook (1977) · p. 14' : 'Number repetition for reflection', cx, h * .762, textWidth);
  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'top-right' });
  ctx.restore();
}
