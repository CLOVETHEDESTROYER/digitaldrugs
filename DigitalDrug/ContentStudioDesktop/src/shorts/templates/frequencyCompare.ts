import { BRAND_THEMES, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
import { FREQUENCY_PROFILES } from '../contentCatalog.ts';
import type { ShortProject } from '../model.ts';
import { drawStarfield, hexToRgba } from '../proceduralGeometry.ts';
import { drawCtaBanner } from '../typography.ts';

/**
 * Template: FrequencyCompare ("Hear the Difference" A/B Frequency Switcher).
 * Plays Frequency A for the first 50% and crossfades live to Frequency B at the midpoint.
 */
export function renderFrequencyCompare(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  audioLevel: number,
  project: ShortProject,
  backdropCanvas?: HTMLCanvasElement | null,
) {
  const theme = BRAND_THEMES[project.theme];
  const scale = Math.min(w / 1080, h / 1080);
  const vScale = Math.min(scale, h / 1920);
  const duration = Math.max(10, project.duration);
  const mid = duration / 2;
  const isB = time >= mid;

  const hzA = project.customToneHz || 440;
  const hzB = project.secondaryToneHz || 432;
  const profA = FREQUENCY_PROFILES.find(f => f.hz === hzA);
  const profB = FREQUENCY_PROFILES.find(f => f.hz === hzB);
  const colorA = profA?.color ?? '#ff6b6b';
  const colorB = profB?.color ?? '#e8c98e';
  const activeColor = isB ? colorB : colorA;

  drawThemeBackdrop(ctx, w, h, theme, hexToRgba(activeColor, 0.22 + audioLevel * 0.16), 0.52);
  if (backdropCanvas) {
    ctx.save();
    ctx.globalAlpha = project.backdropVisual.startsWith('sacred-') ? 0.52 : 0.36;
    ctx.drawImage(backdropCanvas, 0, 0, w, h);
    ctx.globalAlpha = 1;
    const scrim = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    scrim.addColorStop(0, 'rgba(0,0,0,0.34)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  drawStarfield(ctx, w, h, time, theme, 72);

  // Subtle switch flash right at the midpoint
  const distMid = Math.abs(time - mid);
  if (distMid < 0.45) {
    ctx.save();
    ctx.fillStyle = hexToRgba(colorB, (1 - distMid / 0.45) * 0.25);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const cx = w * 0.5;

  // Top progress timeline showing exact A | B midpoint
  const barX = w * 0.08;
  const barW = w * 0.84;
  const barY = h * 0.04;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(barX, barY, barW, 6 * scale);
  ctx.fillStyle = activeColor;
  ctx.fillRect(barX, barY, barW * Math.min(1, time / duration), 6 * scale);
  // Midpoint marker tick
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(barX + barW * 0.5 - 2 * scale, barY - 6 * scale, 4 * scale, 18 * scale);
  ctx.restore();

  // Top Hook
  const hookLines = (project.hookText || `${hzA} Hz vs ${hzB} Hz\nCan You Hear the Shift?`).replace(/\*/g, '').split(/\n/).slice(0, 2);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.ink;
  ctx.shadowColor = activeColor;
  ctx.shadowBlur = 22 * scale;
  hookLines.forEach((ln, i) => {
    ctx.font = i === 0 ? `800 ${62 * scale}px ${theme.sansFont}` : `400 ${42 * scale}px ${theme.serifFont}`;
    ctx.fillText(ln.trim(), cx, h * 0.115 + i * 64 * scale, w * 0.88);
  });
  ctx.restore();

  // Side-by-side A | B Frequency Cards
  const cardW = w * 0.39;
  const cardH = 310 * vScale;
  const cardY = h * 0.245;
  const gap = w * 0.05;
  const xA = cx - gap / 2 - cardW;
  const xB = cx + gap / 2;

  const drawCard = (x: number, tag: string, hz: number, label: string, color: string, active: boolean) => {
    ctx.save();
    ctx.fillStyle = active ? hexToRgba(color, 0.16) : 'rgba(12, 15, 24, 0.65)';
    ctx.strokeStyle = active ? color : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = (active ? 4 : 1.5) * scale;
    if (active) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 26 * scale;
    }
    ctx.beginPath();
    ctx.roundRect(x, cardY, cardW, cardH, 24 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const midX = x + cardW / 2;

    ctx.font = `700 ${20 * scale}px ${theme.sansFont}`;
    ctx.fillStyle = active ? color : theme.mutedInk;
    ctx.fillText(active ? `${tag} · PLAYING NOW` : tag, midX, cardY + 46 * vScale);

    ctx.font = `800 ${74 * vScale}px ${theme.sansFont}`;
    ctx.fillStyle = active ? '#ffffff' : 'rgba(255,255,255,0.45)';
    ctx.fillText(`${hz}`, midX, cardY + 148 * vScale);

    ctx.font = `600 ${24 * scale}px ${theme.sansFont}`;
    ctx.fillStyle = active ? color : theme.mutedInk;
    ctx.fillText('Hz', midX, cardY + 206 * vScale);

    ctx.font = `500 ${22 * scale}px ${theme.sansFont}`;
    ctx.fillStyle = active ? theme.ink : theme.mutedInk;
    ctx.fillText(label, midX, cardY + 260 * vScale, cardW * 0.88);
    ctx.restore();
  };

  const labelA = profA?.name.split(' ')[0] ?? (hzA === 440 ? 'Standard Tuning' : 'Tone A');
  const labelB = profB?.name.split(' ')[0] ?? 'Tone B';
  drawCard(xA, 'SOUND A', hzA, labelA, colorA, !isB);
  drawCard(xB, 'SOUND B', hzB, labelB, colorB, isB);

  // Live Oscillating Soundwave Visualizer (frequency density visually reflects A vs B!)
  const waveY = h * 0.625;
  const waveAmp = (56 + audioLevel * 58) * vScale;
  const cycles = isB ? 5.5 : 8.5; // Visually calmer/spacious vs tighter wave
  ctx.save();
  for (const [alpha, lw, shift] of [[0.25, 10 * scale, 0.3], [0.95, 4.5 * scale, 0]] as const) {
    ctx.strokeStyle = hexToRgba(activeColor, alpha);
    ctx.lineWidth = lw;
    ctx.shadowColor = activeColor;
    ctx.shadowBlur = 20 * scale;
    ctx.beginPath();
    for (let x = w * 0.08; x <= w * 0.92; x += 5) {
      const f = (x - w * 0.08) / (w * 0.84);
      const env = Math.sin(f * Math.PI);
      const y = waveY + Math.sin(f * Math.PI * 2 * cycles - time * 6.5 + shift) * waveAmp * env;
      if (x === w * 0.08) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Countdown to switch or Active B readout
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${28 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = activeColor;
  const statusLine = !isB
    ? `Switching to ${hzB} Hz in ${Math.max(1, Math.ceil(mid - time))}s…`
    : `Now listening to ${hzB} Hz · Feel the difference`;
  ctx.fillText(statusLine, cx, h * 0.745, w * 0.86);
  ctx.restore();

  drawCtaBanner(ctx, w, h, project.ctaText || `Which felt better? Comment ${hzA} or ${hzB}`, project.ctaSubtext || 'Headphones recommended', theme, 0.855, 1);
  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom' });
}
