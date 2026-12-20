import { drawChakraFigure } from '../../core/chakraFigure';
import { BRAND_THEMES, frameChakra, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
import { SHORT_CHAKRAS, spineStepAt, type ShortProject } from '../model.ts';
import { drawObsidianOrb, drawProceduralChakraMandala, drawStarfield, hexToRgba } from '../proceduralGeometry.ts';
import { drawCtaBanner, drawHookBlock, drawKineticCaption } from '../typography.ts';

function springOut(t: number) {
  const c1 = 1.45;
  const c3 = c1 + 1;
  const x = Math.max(0, Math.min(1, t));
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Template A: FrequencySpine (Resonara-style vertical stack of 7 glowing vector mandalas + obsidian orb).
 */
export function renderFrequencySpine(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  audioLevel: number,
  project: ShortProject,
  backdrop?: HTMLCanvasElement,
) {
  const theme = BRAND_THEMES[project.theme];
  const scale = Math.min(w / 1080, h / 1080);
  const verticalScale = Math.min(scale, h / 1920);
  const step = spineStepAt(time, project.duration);
  const active = step.chakra;
  const activeRatioY = 0.71 - (step.index / 6) * 0.37; // Climbs cleanly from lower spine up toward crown

  drawThemeBackdrop(ctx, w, h, theme, hexToRgba(active.color, 0.19 + audioLevel * 0.25), activeRatioY);
  if (backdrop) {
    ctx.save();
    ctx.globalAlpha = project.backdropVisual === 'cinematic-nebula' && !project.sceneTimeline?.enabled ? .29 : .42;
    ctx.drawImage(backdrop, 0, 0);
    ctx.restore();
  }
  drawStarfield(ctx, w, h, time, theme, 48);
  ctx.save();
  frameChakra(ctx, w, h, project.safeZone);

  const spineX = w * 0.5;
  if (project.chakraFigure === 'radiant') {
    drawChakraFigure(ctx, spineX, h * .255, Math.min(w * .9, h * .52 * 1024 / 1190), {
      time, motion: Math.min(1, .8 * (project.visualDesign?.movement ?? 1)),
      light: project.visualDesign?.detail === 'light', index: step.index, next: Math.min(6, step.index + 1),
      travel: step.index < 6 ? Math.max(0, (step.progress - .8) * 5) : 0,
      active: true, toneAge: step.local,
    });
  } else {
    const bottomY = h * 0.71;
    const topY = h * 0.34;
    const nodeY = (idx: number) => bottomY - (idx / 6) * (bottomY - topY);

    // Connecting luminous energy filament along the spine
    ctx.save();
    const filament = ctx.createLinearGradient(spineX, bottomY, spineX, topY);
    filament.addColorStop(0, hexToRgba(SHORT_CHAKRAS[0].color, 0.55));
    filament.addColorStop(Math.max(0.05, Math.min(0.95, step.index / 6)), hexToRgba(active.color, 0.85));
    filament.addColorStop(1, hexToRgba(SHORT_CHAKRAS[6].color, step.index === 6 ? 0.85 : 0.16));
    ctx.strokeStyle = filament;
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.beginPath();
    ctx.moveTo(spineX, bottomY);
    ctx.lineTo(spineX, topY);
    ctx.stroke();
    ctx.restore();

    // Draw inactive & visited spine nodes first so the active mandala layers cleanly on top
    const focusEase = springOut(Math.min(1, step.local / 0.55));
    const baseRadius = 34 * verticalScale;
    const focusRadius = (152 + audioLevel * 32) * verticalScale;

    for (let i = 0; i < SHORT_CHAKRAS.length; i++) {
      if (i === step.index) continue;
      const ch = SHORT_CHAKRAS[i];
      const visited = i < step.index;
      const y = nodeY(i);
      const r = baseRadius * (visited ? 1.08 : 0.86);
      const alpha = visited ? 0.72 : 0.24;
      drawProceduralChakraMandala(
        ctx,
        spineX,
        y,
        r,
        i,
        ch.color,
        time * (i % 2 === 0 ? 0.16 : -0.14) + i,
        visited ? 0.8 : 0.35,
        alpha,
      );
      if (visited) {
        drawObsidianOrb(ctx, spineX, y, r * 0.36, ch.color, '', 0.65, 0.85, theme.serifFont);
      }
    }

    // Active expanded mandala + glossy 3D obsidian orb + shockwave ripple
    const activeY = nodeY(step.index);
    const currentRadius = baseRadius + (focusRadius - baseRadius) * focusEase;
    const pulse = 1 + 0.04 * Math.sin(time * 4.2) + audioLevel * 0.16;

    // Shockwave pulse ring on step arrival
    if (step.local < 1.2) {
      const p = step.local / 1.2;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.strokeStyle = active.color;
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.arc(spineX, activeY, currentRadius * (0.9 + p * 0.9), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawProceduralChakraMandala(
      ctx,
      spineX,
      activeY,
      currentRadius * pulse,
      step.index,
      active.color,
      time * 0.22,
      1.25 + audioLevel * 0.8,
      1,
    );

    const orbRadius = currentRadius * 0.42;
    const orbText = project.showGlyphs ? active.glyph : active.bija;
    drawObsidianOrb(ctx, spineX, activeY, orbRadius, active.color, orbText, 1.2 + audioLevel * 0.7, 1, theme.serifFont);
  }

  // Top editorial hook (pinned cleanly at top)
  drawHookBlock(ctx, w, h, project.hookText, theme, time, {
    align: 'left',
    yRatio: 0.095,
    size: 56,
    tracked: false,
    fadeIn: 0.45,
  });

  // Dynamic stepped cue / bija prompt just below the hook
  if (project.captions) {
    drawKineticCaption(
      ctx,
      w,
      h,
      { start: step.index * step.stepDuration, end: (step.index + 1) * step.stepDuration, text: active.cueText },
      time,
      theme,
      project.captionStyle,
      0.205,
    );
  }

  // Crisp bottom Hz + chakra title readout
  if (project.showHz) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active.color;
    ctx.shadowColor = active.color;
    ctx.shadowBlur = 14 * scale;
    ctx.font = `600 ${(project.chakraFigure === 'radiant' ? 40 : 34) * scale}px ${theme.sansFont}`;
    ctx.fillText(`${active.hz} Hz · ${active.sanskrit.toUpperCase()}`, spineX, h * 0.825);
    ctx.restore();
  }

  // Comment-trigger CTA
  drawCtaBanner(ctx, w, h, project.ctaText, project.ctaSubtext, theme, 0.878, time > 1.5 ? 1 : time / 1.5);
  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom' });
  ctx.restore();
}
