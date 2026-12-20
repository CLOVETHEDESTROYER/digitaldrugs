import { chakraFigureY, drawChakraFigure } from '../../core/chakraFigure';
import { BRAND_THEMES, frameChakra, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
import { breathPhaseAt, SHORT_CHAKRAS, type ShortProject } from '../model.ts';
import { drawMeditatingSilhouette, drawProceduralChakraMandala, drawStarfield, hexToRgba } from '../proceduralGeometry.ts';
import { drawCtaBanner, drawHookBlock } from '../typography.ts';

/**
 * Template B: BreathChallenge (Mind-to-Meditate-style interactive breath-hold challenge).
 */
export function renderBreathChallenge(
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
  const state = breathPhaseAt(time, project);
  const currentIdx = Math.max(0, state.currentIndex);
  const activeChakra = SHORT_CHAKRAS[currentIdx];

  drawThemeBackdrop(ctx, w, h, theme, hexToRgba(activeChakra.color, 0.16 + audioLevel * 0.2), 0.56);
  if (backdrop) {
    ctx.save();
    ctx.globalAlpha = project.backdropVisual === 'cinematic-nebula' && !project.sceneTimeline?.enabled ? .29 : .42;
    ctx.drawImage(backdrop, 0, 0);
    ctx.restore();
  }
  drawStarfield(ctx, w, h, time, theme, 82);
  ctx.save();
  frameChakra(ctx, w, h, project.safeZone);

  // Meditating vector silhouette + exact midline chakra coordinates
  const figHeight = h * 0.44;
  const figTop = h * 0.345;
  const cx = w * 0.5;
  const radiant = project.chakraFigure === 'radiant';
  const figureScale = figHeight / 845;
  const local = Math.max(0, state.holdElapsed - currentIdx * state.holdDuration / 7);
  const transition = Math.min(1, Math.max(0, (local * 7 / state.holdDuration - .8) * 5));
  const travel = currentIdx < 6 ? transition * transition * (3 - 2 * transition) : 0;
  const reached = currentIdx + travel;
  if (radiant) {
    drawChakraFigure(ctx, cx, figTop, figHeight * 1024 / 1190, {
      time, motion: Math.min(1, .8 * (project.visualDesign?.movement ?? 1)),
      light: project.visualDesign?.detail === 'light', index: currentIdx, next: Math.min(6, currentIdx + 1),
      active: state.phase === 'hold', together: state.phase === 'exhale',
      travel,
      toneAge: state.phase === 'hold' ? local : undefined,
    });
  }
  const nodeYs = radiant ? SHORT_CHAKRAS.map((_, i) => figTop + chakraFigureY(i) * figHeight)
    : drawMeditatingSilhouette(ctx, cx, figTop, figHeight, reached, activeChakra.color, theme.zenCyan, time);

  // Inhale expanding breath halo around heart/solar center
  if (state.phase === 'inhale') {
    const ease = 0.5 - 0.5 * Math.cos(state.phaseProgress * Math.PI);
    const breathR = (55 + ease * 155) * figureScale;
    ctx.save();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.65);
    ctx.lineWidth = 3 * scale;
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 18 * scale;
    ctx.beginPath();
    ctx.arc(cx, nodeYs[3], breathR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = theme.ink;
    ctx.font = `600 ${64 * scale}px ${theme.serifFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(1, state.countdown)), cx, nodeYs[3]);
    ctx.restore();
  }

  if (!radiant) {
    // A strand passes through each actual anatomical landmark. It only moves to the
    // next centre at the end of a tone, so its arrival matches the next audio cue.
    if (reached > 0) {
      const strand = ctx.createLinearGradient(cx, nodeYs[0], cx, nodeYs[6]);
      nodeYs.forEach((y, i) => strand.addColorStop((nodeYs[0] - y) / (nodeYs[0] - nodeYs[6]), SHORT_CHAKRAS[i].color));
      ctx.save();
      ctx.strokeStyle = strand;
      ctx.lineWidth = (3 + audioLevel * 3) * figureScale;
      ctx.shadowColor = activeChakra.color;
      ctx.shadowBlur = 12 * figureScale;
      ctx.beginPath();
      ctx.moveTo(cx, nodeYs[0]);
      let x = cx, y = nodeYs[0];
      for (let i = 0; i < reached; i++) {
        const segment = Math.min(1, reached - i);
        for (let j = 1; j <= 12; j++) {
          const p = segment * j / 12;
          x = cx + 11 * figureScale * Math.sin(Math.PI * p) * Math.sin(time * 2.4 + i * Math.PI);
          y = nodeYs[i] + (nodeYs[i + 1] - nodeYs[i]) * p;
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      if (travel > 0) {
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(x, y, 7 * figureScale, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }

    SHORT_CHAKRAS.forEach((chakra, i) => {
      const lit = state.phase !== 'inhale' && i <= currentIdx;
      const current = state.phase === 'hold' && i === currentIdx;
      const pulse = current ? Math.sin(Math.min(1, local / 1.4) * Math.PI) : 0;
      if (current && local < 1.4) {
        ctx.save();
        ctx.strokeStyle = hexToRgba(chakra.color, .8 * (1 - local / 1.4) ** 2);
        ctx.lineWidth = 3 * figureScale;
        ctx.beginPath();
        ctx.arc(cx, nodeYs[i], (34 + 100 * local) * figureScale, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      const radius = (current ? 34 + 12 * pulse : lit ? 23 : 13) * figureScale;
      drawProceduralChakraMandala(ctx, cx, nodeYs[i], radius, i, chakra.color, time * .35 + i,
        current ? 1.4 : lit ? .95 : .25, lit ? .96 : .35);
    });
    if (state.phase === 'exhale') {
      const bloom = Math.sin(Math.min(1, state.phaseProgress * 1.4) * Math.PI * .5);
      drawProceduralChakraMandala(ctx, cx, nodeYs[6], (67 + audioLevel * 20) * figureScale * bloom, 6, '#e5ccff', time * .25, 1.4, .9);
    }
  }

  // Top Hook
  drawHookBlock(ctx, w, h, project.hookText, theme, time, {
    align: 'center',
    yRatio: 0.088,
    size: 48,
    tracked: true,
    fadeIn: 0.35,
  });

  // Top HUD: Phase pill, live percentage counter, elapsed hold timer
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const phaseLabel = state.phase === 'inhale' ? 'INHALE FULLY' : state.phase === 'hold' ? 'HOLDING' : 'EXHALE SLOWLY';
  ctx.font = `600 ${22 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = state.phase === 'hold' ? theme.accent : theme.zenCyan;
  ctx.fillText(phaseLabel, cx, h * 0.175);

  const pct = `${Math.round(state.holdProgress * 100)}%`;
  ctx.font = `700 ${78 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = theme.ink;
  ctx.fillText(pct, cx, h * 0.232);

  const secs = Math.floor(state.holdElapsed);
  const timer = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  ctx.font = `500 ${28 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = theme.mutedInk;
  ctx.fillText(timer, cx, h * 0.284);
  ctx.restore();

  // Active Chakra badge or End-card Question
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (state.phase === 'exhale') {
    ctx.font = `400 ${48 * scale}px ${theme.serifFont}`;
    ctx.fillStyle = theme.ink;
    ctx.fillText(project.endQuestion, cx, h * 0.822, w * 0.84);
    drawCtaBanner(ctx, w, h, project.endPrompt, '', theme, 0.875, 1);
  } else {
    if (state.phase === 'hold') {
      ctx.font = `600 ${28 * scale}px ${theme.sansFont}`;
      ctx.fillStyle = activeChakra.color;
      ctx.fillText(`${activeChakra.number} · ${activeChakra.sanskrit.toUpperCase()} · ${activeChakra.hz} Hz`, cx, h * 0.822);
    }
    ctx.font = `400 ${34 * scale}px ${theme.serifFont}`;
    ctx.fillStyle = theme.ink;
    ctx.fillText(project.ctaText, cx, h * 0.865, w * 0.84);
  }
  ctx.restore();

  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom' });
  ctx.restore();
}
