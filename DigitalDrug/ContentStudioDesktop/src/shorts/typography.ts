import type { BrandTheme } from './brandTheme.ts';

export type CaptionStyle = 'editorial' | 'pill';
export type TextSpan = { text: string; accent: boolean };

/** Parses `*highlighted*` spans into styled segments without failing on unmatched asterisks. */
export function parseAccentMarkup(input: string): TextSpan[] {
  const spans: TextSpan[] = [];
  const regex = /\*([^*]+)\*/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    if (match.index > cursor) spans.push({ text: input.slice(cursor, match.index), accent: false });
    spans.push({ text: match[1], accent: true });
    cursor = match.index + match[0].length;
  }
  if (cursor < input.length) spans.push({ text: input.slice(cursor), accent: false });
  return spans.length ? spans : [{ text: input, accent: false }];
}

export type WordToken = { text: string; accent: boolean; index: number; start: number; end: number };

/** Interpolates word-level timestamps across a cue's duration weighted by character length. */
export function interpolateWordTimings(text: string, cueStart: number, cueEnd: number): WordToken[] {
  const spans = parseAccentMarkup(text);
  const rawWords: { text: string; accent: boolean }[] = [];
  for (const span of spans) {
    for (const part of span.text.trim().split(/\s+/)) {
      if (part) rawWords.push({ text: part, accent: span.accent });
    }
  }
  if (!rawWords.length) return [];
  const duration = Math.max(0.2, cueEnd - cueStart);
  const weights = rawWords.map(w => Math.max(2, w.text.length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let cursor = cueStart;
  return rawWords.map((word, index) => {
    const slice = (weights[index] / totalWeight) * duration;
    const token: WordToken = { text: word.text, accent: word.accent, index, start: cursor, end: cursor + slice };
    cursor += slice;
    return token;
  });
}

function drawSegmentedLine(
  ctx: CanvasRenderingContext2D,
  tokens: { text: string; accent: boolean; active?: boolean }[],
  centerX: number,
  y: number,
  align: CanvasTextAlign,
  baseFont: string,
  accentFont: string,
  baseColor: string,
  accentColor: string,
  underlineActive = false,
  scale = 1,
) {
  const widths = tokens.map((token, idx) => {
    ctx.font = token.accent || token.active ? accentFont : baseFont;
    const spacer = idx < tokens.length - 1 ? ' ' : '';
    return ctx.measureText(token.text + spacer).width;
  });
  const total = widths.reduce((a, b) => a + b, 0);
  let x = align === 'center' ? centerX - total / 2 : align === 'right' ? centerX - total : centerX;

  ctx.textAlign = 'left';
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const highlighted = token.accent || token.active;
    ctx.font = highlighted ? accentFont : baseFont;
    ctx.fillStyle = highlighted ? accentColor : baseColor;
    const spacer = i < tokens.length - 1 ? ' ' : '';
    if (highlighted) {
      ctx.save();
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 12 * scale;
      ctx.fillText(token.text + spacer, x, y);
      ctx.restore();
    } else {
      ctx.fillText(token.text + spacer, x, y);
    }
    if (underlineActive && token.active) {
      const wordW = ctx.measureText(token.text).width;
      ctx.save();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = Math.max(2, 3.5 * scale);
      ctx.beginPath();
      ctx.moveTo(x, y + 8 * scale);
      ctx.lineTo(x + wordW, y + 8 * scale);
      ctx.stroke();
      ctx.restore();
    }
    x += widths[i];
  }
}

function wrapTokens(
  ctx: CanvasRenderingContext2D,
  tokens: { text: string; accent: boolean; active?: boolean }[],
  maxWidth: number,
  baseFont: string,
  accentFont: string,
) {
  const lines: typeof tokens[] = [];
  let current: typeof tokens = [];
  let lineWidth = 0;
  for (const token of tokens) {
    ctx.font = token.accent || token.active ? accentFont : baseFont;
    const w = ctx.measureText((current.length ? ' ' : '') + token.text).width;
    if (current.length && lineWidth + w > maxWidth) {
      lines.push(current);
      current = [token];
      lineWidth = ctx.measureText(token.text).width;
    } else {
      current.push(token);
      lineWidth += w;
    }
  }
  if (current.length) lines.push(current);
  return lines;
}

export function drawHookBlock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hook: string,
  theme: BrandTheme,
  time: number,
  options: { align?: 'left' | 'center'; yRatio?: number; size?: number; tracked?: boolean; fadeIn?: number } = {},
) {
  if (!hook.trim()) return;
  const scale = Math.min(w / 1080, h / 1080);
  const align = options.align ?? 'left';
  const yBase = h * (options.yRatio ?? 0.13);
  const size = (options.size ?? 58) * scale;
  const fade = options.fadeIn ? Math.min(1, Math.max(0, time / options.fadeIn)) : 1;
  const rise = (1 - fade) * 14 * scale;

  const baseFont = options.tracked
    ? `600 ${size}px ${theme.sansFont}`
    : `400 ${size}px ${theme.serifFont}`;
  const accentFont = options.tracked
    ? `700 ${size}px ${theme.sansFont}`
    : `italic 600 ${size}px ${theme.serifFont}`;

  const rawLines = hook.split(/\n/).map(s => s.trim()).filter(Boolean);
  const wrapped: { text: string; accent: boolean }[][] = [];
  for (const line of rawLines) {
    const tokens: { text: string; accent: boolean }[] = [];
    for (const span of parseAccentMarkup(line)) {
      for (const word of span.text.trim().split(/\s+/)) {
        if (word) tokens.push({ text: word, accent: span.accent });
      }
    }
    wrapped.push(...wrapTokens(ctx, tokens, w * 0.78, baseFont, accentFont));
  }

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,0.88)';
  ctx.shadowBlur = 16 * scale;
  const lineH = size * 1.18;
  const x = align === 'center' ? w * 0.5 : w * 0.085;
  wrapped.slice(0, 4).forEach((line, idx) => {
    drawSegmentedLine(ctx, line, x, yBase + rise + idx * lineH, align, baseFont, accentFont, theme.ink, theme.accent, false, scale);
  });
  ctx.restore();
}

export function drawKineticCaption(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cue: { start: number; end: number; text: string },
  time: number,
  theme: BrandTheme,
  style: CaptionStyle,
  yRatio = 0.77,
) {
  if (!cue.text.trim() || time < cue.start || time >= cue.end) return;
  const scale = Math.min(w / 1080, h / 1080);
  const duration = Math.max(0.2, cue.end - cue.start);
  const local = time - cue.start;
  const fadeIn = Math.min(1, local / Math.min(0.28, duration * 0.25));
  const fadeOut = Math.min(1, (cue.end - time) / Math.min(0.24, duration * 0.2));
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  const words = interpolateWordTimings(cue.text, cue.start, cue.end);
  if (!words.length) return;

  const isPill = style === 'pill';
  const size = (isPill ? 44 : 62) * scale;
  const baseFont = isPill ? `600 ${size}px ${theme.sansFont}` : `400 ${size}px ${theme.serifFont}`;
  const accentFont = isPill ? `700 ${size}px ${theme.sansFont}` : `italic 600 ${size}px ${theme.serifFont}`;

  const tokenModels = words.map(word => ({
    text: word.text,
    accent: word.accent,
    active: isPill && time >= word.start && time < word.end,
  }));
  const lines = wrapTokens(ctx, tokenModels, w * (isPill ? 0.74 : 0.80), baseFont, accentFont).slice(0, 4);
  const lineH = size * 1.24;
  const blockH = lines.length * lineH;
  const centerY = h * yRatio;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textBaseline = 'middle';

  if (isPill) {
    let maxW = 0;
    for (const line of lines) {
      let lw = 0;
      for (let i = 0; i < line.length; i++) {
        ctx.font = line[i].accent || line[i].active ? accentFont : baseFont;
        lw += ctx.measureText(line[i].text + (i < line.length - 1 ? ' ' : '')).width;
      }
      maxW = Math.max(maxW, lw);
    }
    const padX = 34 * scale;
    const padY = 22 * scale;
    const boxW = Math.min(w * 0.88, maxW + padX * 2);
    const boxH = blockH + padY * 1.7;
    const bx = (w - boxW) / 2;
    const by = centerY - boxH / 2;
    const radius = 22 * scale;

    ctx.fillStyle = theme.pillBg;
    ctx.strokeStyle = theme.pillBorder;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, radius);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 14 * scale;
  }

  lines.forEach((line, i) => {
    const ly = centerY + (i - (lines.length - 1) / 2) * lineH;
    drawSegmentedLine(ctx, line, w * 0.5, ly, 'center', baseFont, accentFont, theme.ink, theme.accent, isPill, scale);
  });
  ctx.restore();
}

export function drawCtaBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ctaText: string,
  subLabel: string,
  theme: BrandTheme,
  yRatio = 0.875,
  alpha = 1,
) {
  if (!ctaText.trim() && !subLabel.trim()) return;
  const scale = Math.min(w / 1080, h / 1080);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (ctaText.trim()) {
    const fontSize = 23 * scale;
    ctx.font = `600 ${fontSize}px ${theme.sansFont}`;
    const textW = Math.min(w * 0.78, ctx.measureText(ctaText.toUpperCase()).width);
    const padX = 28 * scale;
    const boxW = textW + padX * 2;
    const boxH = 48 * scale;
    const x = (w - boxW) / 2;
    const y = h * yRatio - boxH / 2;

    ctx.fillStyle = theme.pillBg;
    ctx.strokeStyle = theme.pillBorder;
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    ctx.fillText(ctaText.toUpperCase(), w / 2, h * yRatio, w * 0.76);
  }

  if (subLabel.trim()) {
    ctx.font = `600 ${20 * scale}px ${theme.sansFont}`;
    ctx.fillStyle = theme.mutedInk;
    ctx.fillText(subLabel.toUpperCase(), w / 2, h * (yRatio + 0.036), w * 0.8);
  }
  ctx.restore();
}
