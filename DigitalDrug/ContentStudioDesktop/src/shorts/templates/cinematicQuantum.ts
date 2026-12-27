import {drawGuide} from './numberGuide';
import { restoreVisualDesign, visualColors } from '../../core/visualDesign';
import { BRAND_THEMES, drawShortsBrand } from '../brandTheme';
import type { ShortProject } from '../model';
import type { QuantumSettings, QuantumTimeline } from '../quantum';
import { digitRows } from './quantumCode';

function wrapPrompt(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const previous = lines.at(-1);
    if (previous && ctx.measureText(previous + ' ' + word).width <= width) {
      lines[lines.length - 1] += ' ' + word;
    } else {
      let part = '';
      for (const character of word) {
        if (part && ctx.measureText(part + character).width > width) {
          lines.push(part);
          part = '';
        }
        part += character;
      }
      lines.push(part);
    }
  }
  return lines;
}

function drawDigits(ctx: CanvasRenderingContext2D, sequence: string, active: number | undefined,
  all: boolean, x: number, y: number, width: number, maxSize: number, color: string, ink: string) {
  const rows = digitRows(sequence);
  if (rows.length === 1 && sequence.length > 10 && !sequence.includes(' ')) {
    const split = Math.ceil(sequence.length / 2);
    rows.splice(0, 1, sequence.slice(0, split), sequence.slice(split));
  }
  const cell = Math.min(maxSize * .77, width / Math.max(...rows.map(row => row.length)));
  ctx.font = `500 ${cell * 1.29}px "Segoe UI", Arial, sans-serif`;
  let index = 0;
  for (const [rowIndex, row] of rows.entries()) {
    const baseline = y + (rowIndex - (rows.length - 1) / 2) * cell * 1.65;
    for (const [column, digit] of [...row].entries()) {
      if (digit === ' ') continue;
      const center = x + (column - (row.length - 1) / 2) * cell;
      const lit = all || active === index;
      ctx.fillStyle = lit ? color : ink;
      ctx.shadowColor = lit ? color : 'transparent';
      ctx.shadowBlur = lit ? cell * .43 : 0;
      ctx.fillText(digit, center, baseline);
      if (index === active) {
        ctx.save();
        ctx.translate(center, baseline + cell * .64);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-cell * .058, -cell * .058, cell * .116, cell * .116);
        ctx.restore();
      }
      index++;
    }
  }
  ctx.shadowBlur = 0;
}

export function quantumLayout(w: number, h: number, time: number, project: ShortProject,
  settings: QuantumSettings, timeline: QuantumTimeline, visual: string) {
  const theme = BRAND_THEMES[project.theme];
  const design = restoreVisualDesign(project.visualDesign);
  const color = visualColors(visual, design)[0];
  const phase = timeline.phases.find(item => time >= item.start && time < item.end) ?? timeline.phases.at(-1)!;
  const cue = phase.digits?.find(item => time >= item.start && time < item.end);
  const pulse = cue ? Math.sin(Math.PI * (time - cue.start) / (cue.end - cue.start)) ** 2 : 0;
  const body = visual === 'cinematic-body';
  const wide = w > h;
  const portrait = w < h;
  const unit = Math.min(w, h);
  const x = w * (wide ? .25 : .463);
  const y = h * (wide ? .45 : body ? .38 : .432);
  const needsRoom = settings.floating && (timeline.sequence.length > 10 || settings.focus === 'feet');
  const bodyScale = needsRoom ? .151 : .169;
  const scale = h * (wide ? .307 : body ? bodyScale : .211);
  const digits = timeline.sequence.replace(/[^0-9]/g, '').slice(0,16);
  const progress = cue ? (time - cue.start) / (cue.end - cue.start) : 0;
  const orbit = body && settings.floating ? { digits, active: cue?.index, progress } : undefined;
  const flow = body && settings.flow !== 'off' ? {
    level: settings.flow, digit: cue && Number(digits[cue.index]), index: cue?.index, progress,
  } : undefined;
  return { time, frame: { x, y, scale, pulse, orbit, flow, focus: settings.focus }, phase, cue, body, wide, portrait, unit, theme, color };
}

export function drawQuantumOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, project: ShortProject,
  settings: QuantumSettings, timeline: QuantumTimeline, layout: ReturnType<typeof quantumLayout>, shadeCenter: boolean) {
  const { frame: { x, y, scale }, phase, cue, body, wide, portrait, unit, theme, color } = layout;
  if(settings.guide==='guided')return drawGuide(ctx,w,h,layout.time,project,settings,timeline,color,body,wide);
  const textX = wide ? .658 * w : x;
  const textWidth = w * (wide ? .375 : .76);
  const numberY = wide ? .432 * h : body ? .624 * h : y;
  const read = phase.kind === 'read' || phase.kind === 'repeat';
  ctx.save();
  if (shadeCenter) {
    const shade = ctx.createRadialGradient(textX, numberY, 0, textX, numberY, unit * .55);
    shade.addColorStop(0, 'rgba(3,5,16,.86)');
    shade.addColorStop(1, 'transparent');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  }
  // Keep the brightest filaments clear of the text, even at maximum depth.
  if (!wide) {
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(.16, 'rgba(3,5,16,.64)');
    shade.addColorStop(.22, 'transparent');
    shade.addColorStop(body ? .53 : .62, 'transparent');
    shade.addColorStop(body ? .595 : .691, 'rgba(3,5,16,.72)');
    shade.addColorStop(.86, 'transparent');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.ink;
  ctx.font = `500 ${unit * (portrait ? .067 : .048)}px ${theme.serifFont}`;
  ctx.fillText(project.title, textX, h * (wide ? .244 : .161), textWidth);
  if (read) {
    const available = wide || body ? textWidth * .94 : scale * 1.13;
    drawDigits(ctx, timeline.sequence, cue?.index, phase.kind === 'read' && !phase.digits?.length,
      textX, numberY, available, Math.min(unit * .115, h * (body && !wide ? .05 : .112)), color, theme.ink);
  }
  if (project.captions) {
    const prompt = phase.kind === 'read' ? 'Follow the light' : phase.text;
    const promptY = read ? h * (wide ? .594 : body ? .71 : .698) : numberY;
    const width = !read && !body && !wide ? scale * 1.09 : textWidth;
    const limit = !read && body && !wide ? h * .124 : Math.min(h * .242, scale * .88);
    let font = unit * (portrait ? .044 : .034);
    ctx.font = `500 ${font}px ${theme.sansFont}`;
    let lines = wrapPrompt(ctx, prompt, width);
    while (lines.length * font * 1.25 > limit && font > 1) {
      font *= .93;
      ctx.font = `500 ${font}px ${theme.sansFont}`;
      lines = wrapPrompt(ctx, prompt, width);
    }
    ctx.fillStyle = theme.ink;
    lines.forEach((line, i) => ctx.fillText(line, textX, promptY + (i - (lines.length - 1) / 2) * font * 1.25, width));
  }
  ctx.fillStyle = theme.mutedInk;
  ctx.font = `500 ${unit * (portrait ? .024 : .019)}px ${theme.sansFont}`;
  const source = settings.presetId === 'gateway-55515' ? 'Monroe Institute · Gateway Workbook (1977) · p. 14' : 'Number repetition for reflection';
  ctx.fillText(source, textX, h * .752, textWidth);
  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'top-right' });
  ctx.restore();
}
