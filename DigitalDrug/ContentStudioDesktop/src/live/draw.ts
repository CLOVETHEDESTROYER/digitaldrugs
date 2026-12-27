import { drawBrand } from '../core/branding';
import { drawBeatPopup } from './beatInfo';
import type { BreathBlock, LiveSession, Span, Timeline } from './model';

export const PHASE_LABELS = { settle: 'Settle in', inhale: 'Breathe in', hold: 'Hold gently', exhale: 'Breathe out', pause: 'Pause gently', finish: 'Breathe naturally', mantra: 'Manifestation', rest: 'Let it settle', reflection: 'Reflection', ambient: 'Relaxation', chakra: 'Chakra practice' };
function lines(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number) {
  const result: string[] = []; let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && ctx.measureText(`${line} ${word}`).width > width) { result.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) result.push(line);
  result.forEach((value, i) => ctx.fillText(value, x, y + (i - (result.length - 1) / 2) * lineHeight, width));
}
export function drawLive(canvas: HTMLCanvasElement, timeline: Timeline, span: Span, time: number, options: { timed?: { title: string; caption: string }; illustrated?: boolean; active: boolean; natural: boolean; caption: string; session: LiveSession; finished: boolean; popupTime?: number }) {
  const ctx = canvas.getContext('2d')!, fullWidth = canvas.width, fullHeight = canvas.height;
  const w = fullWidth * (1 - options.session.layout.right / 100), h = fullHeight * (1 - options.session.layout.bottom / 100), scale = w / 720;
  const block = timeline.session.blocks[span.block];
  if (block.kind === 'ambient') {
    if (options.timed) {
      ctx.fillStyle = 'rgba(5,12,16,.65)'; ctx.fillRect(0, h * .64, fullWidth, h * .25);
      ctx.fillStyle = '#faf8f1'; ctx.textAlign = 'center'; ctx.font = `${25 * scale}px sans-serif`;
      lines(ctx, options.timed.title, w / 2, h * .69, w * .8, 32 * scale);
      ctx.font = `${36 * scale}px Georgia,serif`;
      lines(ctx, options.timed.caption, w / 2, h * .79, w * .8, 44 * scale);
    }
    if (options.session.beatInfo && options.active && !options.finished) {
      ctx.save();
      if (block.quantum && !options.timed) ctx.translate(0, h * .56);
      drawBeatPopup(ctx, w, h, options.session.settings, options.session.ambientLevel, options.popupTime ?? time);
      ctx.restore();
    }
    if (options.session.settings.branding) {
      drawBrand(ctx,w,h);
    }
    if (options.session.guides) {
      ctx.strokeStyle = '#f6c38c'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.strokeRect(w * .05, h * .04, w * .9, h * .92); ctx.setLineDash([]);
    }
    return;
  }
  if (options.illustrated) {
    const shade = ctx.createLinearGradient(0, 0, 0, fullHeight);
    shade.addColorStop(0, 'rgba(5,12,16,.55)'); shade.addColorStop(.3, 'transparent');
    shade.addColorStop(.6, 'transparent'); shade.addColorStop(1, 'rgba(5,12,16,.8)'); ctx.fillStyle = shade;
  } else ctx.fillStyle = 'rgba(5,12,16,.58)';
  ctx.fillRect(0, 0, fullWidth, fullHeight);
  ctx.textAlign = 'center'; ctx.fillStyle = '#d8e8d4'; ctx.font = `500 ${21 * scale}px sans-serif`;
  ctx.fillText(options.session.name, w / 2, h * 0.08, w * 0.77);
  ctx.fillStyle = '#faf8f1'; ctx.font = `500 ${31 * scale}px sans-serif`;
  lines(ctx, options.timed?.title ?? timeline.titles[span.block], w / 2, h * 0.15, w * 0.76, 40 * scale);
  const breathing = block.kind === 'breathing';
  if (breathing || (options.natural && block.kind !== 'story') || options.finished) {
    const progress = Math.max(0, Math.min(1, (time - span.start) / (span.end - span.start)));
    const smooth = progress * progress * (3 - 2 * progress);
    const fill = !options.active ? 0.3 : span.phase === 'inhale' ? smooth : span.phase === 'hold' ? 1 : span.phase === 'exhale' ? 1 - smooth : 0;
    const radius = (86 + fill * 60) * scale, centerY = h * 0.40;
    ctx.strokeStyle = 'rgba(201,229,195,.22)'; ctx.lineWidth = 2 * scale;
    ctx.beginPath(); ctx.arc(w / 2, centerY, 150 * scale, 0, Math.PI * 2); ctx.stroke();
    const glow = ctx.createRadialGradient(w / 2, centerY, 0, w / 2, centerY, radius);
    glow.addColorStop(0, 'rgba(197,228,190,.30)'); glow.addColorStop(1, 'rgba(146,205,180,.06)');
    ctx.fillStyle = glow; ctx.strokeStyle = '#bddab7'; ctx.beginPath(); ctx.arc(w / 2, centerY, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8f8ee'; ctx.font = `500 ${72 * scale}px sans-serif`;
    const countdown = Math.max(1, Math.ceil(span.end - time));
    ctx.fillText(options.active && breathing && !['settle', 'finish'].includes(span.phase) ? String(countdown) : '·', w / 2, centerY + 24 * scale);
    ctx.font = `${43 * scale}px Georgia, serif`;
    const label = options.finished ? 'Session complete' : !options.active ? 'Breathe naturally' : PHASE_LABELS[span.phase];
    ctx.fillText(label, w / 2, h * 0.59, w * 0.80);
    ctx.font = `${21 * scale}px sans-serif`; ctx.fillStyle = '#ced8d4';
    if (options.active && breathing) {
      const b = block as BreathBlock;
      ctx.fillText(span.cycle ? `Cycle ${span.cycle} of ${b.cycles}` : 'Join on the next inhale', w / 2, h * 0.65);
      if (span.cycle) ctx.fillText('New here? Join on the next inhale.', w / 2, h * 0.70, w * 0.84);
      ctx.fillText('You can breathe naturally at any time.', w / 2, h * 0.75, w * 0.84);
      ctx.fillText(b.hold || b.pause ? 'Skip holds if uncomfortable.' : 'Breathe gently, without forcing.', w / 2, h * 0.79, w * 0.84);
    } else {
      ctx.fillText(options.finished ? 'Thank you for sharing this moment.' : 'Resume begins gently. No need to hold.', w / 2, h * 0.68, w * 0.80);
    }
  } else {
    ctx.fillStyle = '#faf8f1'; ctx.font = `${43 * scale}px Georgia, serif`;
    lines(ctx, options.caption || (block.kind === 'story' ? '' : span.phase === 'rest' ? 'Let this intention settle.' : 'Make room for your intention.'), w / 2, h * (options.illustrated ? .74 : .46), w * 0.76, 58 * scale);
    ctx.fillStyle = '#c6d8d0'; ctx.font = `${22 * scale}px sans-serif`;
    ctx.fillText(block.kind === 'story' ? '' : block.kind === 'mantra' ? span.phase === 'mantra' ? `Repetition ${span.repeat} of ${block.repeats}` : 'Breathe naturally' : 'Take a moment. Share if you wish.', w / 2, h * 0.66, w * 0.80);
  }
  ctx.fillStyle = '#c8d6d0'; ctx.font = `${19 * scale}px sans-serif`;
  const next = timeline.titles[span.block + 1] ?? (options.session.loop ? timeline.titles[0] : 'Closing');
  ctx.fillText(`Next · ${next}`, w / 2, h * 0.87, w * 0.78);
  if (options.session.settings.branding) drawBrand(ctx,w,h);
  if (options.session.guides) {
    ctx.fillStyle = 'rgba(255,197,137,.10)'; ctx.fillRect(w, 0, fullWidth - w, fullHeight); ctx.fillRect(0, h, fullWidth, fullHeight - h);
    ctx.strokeStyle = '#f6c38c'; ctx.setLineDash([8, 6]); ctx.strokeRect(w * .05, h * .04, w * .9, h * .92); ctx.setLineDash([]);
    ctx.font = `${17 * scale}px sans-serif`; ctx.fillStyle = '#ffe2bc'; ctx.fillText('LAYOUT GUIDES · VISIBLE IN CAPTURE', fullWidth / 2, fullHeight * .98, fullWidth * .92);
  }
}
