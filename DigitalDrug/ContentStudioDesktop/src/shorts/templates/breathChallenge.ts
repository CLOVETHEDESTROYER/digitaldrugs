import { BRAND_THEMES, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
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
) {
  const theme = BRAND_THEMES[project.theme];
  const scale = Math.min(w / 1080, h / 1080);
  const state = breathPhaseAt(time, project);
  const currentIdx = Math.max(0, state.currentIndex);
  const activeChakra = SHORT_CHAKRAS[currentIdx];

  drawThemeBackdrop(ctx, w, h, theme, hexToRgba(activeChakra.color, 0.16 + audioLevel * 0.2), 0.56);
  drawStarfield(ctx, w, h, time, theme, 82);

  // Meditating vector silhouette + exact midline chakra coordinates
  const figHeight = h * 0.44;
  const figTop = h * 0.345;
  const cx = w * 0.5;
  const nodeYs = drawMeditatingSilhouette(ctx, cx, figTop, figHeight, state.holdProgress, activeChakra.color, theme.zenCyan, time);

  // Inhale expanding breath halo around heart/solar center
  if (state.phase === 'inhale') {
    const ease = 0.5 - 0.5 * Math.cos(state.phaseProgress * Math.PI);
    const breathR = (55 + ease * 155) * scale;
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

  // Rising sinusoidal energy ribbon during Hold & Exhale
  if (state.phase !== 'inhale') {
    const startY = nodeYs[0];
    const endY = nodeYs[6];
    const tipY = startY + (endY - startY) * state.holdProgress;
    const segments = 90;

    ctx.save();
    const grad = ctx.createLinearGradient(cx, startY, cx, tipY);
    grad.addColorStop(0, SHORT_CHAKRAS[0].color);
    grad.addColorStop(0.5, activeChakra.color);
    grad.addColorStop(1, '#fff6da');
    ctx.strokeStyle = grad;
    ctx.lineWidth = (4.5 + audioLevel * 3) * scale;
    ctx.shadowColor = activeChakra.color;
    ctx.shadowBlur = 18 * scale;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const p = (i / segments) * state.holdProgress;
      const y = startY + (endY - startY) * p;
      const amp = 20 * scale * Math.sin(p * Math.PI);
      const x = cx + Math.sin(p * 18 - time * 4.5) * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Leading white-gold orb at the energy wave tip
    const tipAmp = 20 * scale * Math.sin(state.holdProgress * Math.PI);
    const tipX = cx + Math.sin(state.holdProgress * 18 - time * 4.5) * tipAmp;
    ctx.fillStyle = '#fff9e6';
    ctx.shadowColor = '#ffe9a8';
    ctx.shadowBlur = 24 * scale;
    ctx.beginPath();
    ctx.arc(tipX, tipY, (9 + audioLevel * 5) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7 midline chakra mandalas (dim until the energy wave reaches each level)
  for (let i = 0; i < SHORT_CHAKRAS.length; i++) {
    const threshold = i / 6;
    const lit = state.phase !== 'inhale' && state.holdProgress >= threshold * 0.94;
    const isCurrent = state.phase === 'hold' && i === state.currentIndex;
    const r = (isCurrent ? 34 : lit ? 24 : 11) * scale;
    drawProceduralChakraMandala(
      ctx,
      cx,
      nodeYs[i],
      r,
      i,
      SHORT_CHAKRAS[i].color,
      time * 0.35 + i,
      isCurrent ? 1.4 : lit ? 0.95 : 0.25,
      lit ? 0.96 : 0.28,
    );
  }

  // Crown halo bloom on Exhale
  if (state.phase === 'exhale') {
    const bloom = Math.sin(Math.min(1, state.phaseProgress * 1.4) * Math.PI * 0.5);
    drawProceduralChakraMandala(ctx, cx, nodeYs[6] - 18 * scale, (68 + audioLevel * 20) * scale * bloom, 6, '#e5ccff', time * 0.25, 1.4, 0.9);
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
}
