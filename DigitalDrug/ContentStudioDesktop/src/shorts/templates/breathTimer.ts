import { BRAND_THEMES, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
import { BREATH_RHYTHMS, type BreathPhaseSpec, type BreathRhythmId } from '../contentCatalog.ts';
import type { ShortProject } from '../model.ts';
import { drawStarfield, hexToRgba } from '../proceduralGeometry.ts';
import { drawCtaBanner, drawHookBlock } from '../typography.ts';

export type BreathTimerState = {
  cycle: number;
  totalCycles: number;
  phaseIndex: number;
  phases: BreathPhaseSpec[];
  phase: BreathPhaseSpec;
  phaseElapsed: number;
  phaseRemaining: number;
  phaseProgress: number;
  countdown: number;
  expansion: number; // 0 = empty lungs, 1 = full lungs
  totalElapsed: number;
  totalDuration: number;
  pace: number;
  finished: boolean;
};

function easeInOutSine(x: number) {
  const c = Math.max(0, Math.min(1, x));
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

/** Builds active breath phases from a project's custom Inhale/Hold/Exhale/Hold-Empty seconds. */
export function resolveBreathPhases(project: Pick<ShortProject, 'breathInhale' | 'breathHoldIn' | 'breathExhale' | 'breathHoldOut'>): BreathPhaseSpec[] {
  const inhale = Math.max(2, Math.min(12, Math.round(project.breathInhale || 4)));
  const holdIn = Math.max(0, Math.min(15, Math.round(project.breathHoldIn ?? 0)));
  const exhale = Math.max(2, Math.min(15, Math.round(project.breathExhale || 4)));
  const holdOut = Math.max(0, Math.min(12, Math.round(project.breathHoldOut ?? 0)));
  const list: BreathPhaseSpec[] = [{ kind: 'inhale', label: 'INHALE', seconds: inhale }];
  if (holdIn > 0) list.push({ kind: 'hold-in', label: 'HOLD', seconds: holdIn });
  list.push({ kind: 'exhale', label: 'EXHALE', seconds: exhale });
  if (holdOut > 0) list.push({ kind: 'hold-out', label: 'HOLD', seconds: holdOut });
  return list;
}

export function breathTimerDuration(project: Pick<ShortProject, 'breathInhale' | 'breathHoldIn' | 'breathExhale' | 'breathHoldOut' | 'breathPace' | 'breathCycles'>): number {
  const phases = resolveBreathPhases(project);
  const pace = Math.max(0.75, Math.min(2, project.breathPace || 1));
  const cycles = Math.max(1, Math.min(10, Math.round(project.breathCycles || 3)));
  return phases.reduce((sum, p) => sum + p.seconds * pace, 0) * cycles;
}

function computeState(time: number, phases: BreathPhaseSpec[], cycles: number, pace: number): BreathTimerState {
  const totalCycles = Math.max(1, Math.min(10, Math.round(cycles || 3)));
  const safePace = Math.max(0.75, Math.min(2, pace || 1));
  const cycleLen = phases.reduce((sum, p) => sum + p.seconds * safePace, 0);
  const totalDuration = cycleLen * totalCycles;
  const clamped = Math.max(0, Math.min(totalDuration, time));
  const finished = time >= totalDuration - 0.001;

  const rawCycle = Math.min(totalCycles - 1, Math.floor(clamped / cycleLen));
  const inCycle = finished ? cycleLen : clamped - rawCycle * cycleLen;

  let cursor = 0;
  let phaseIndex = phases.length - 1;
  for (let i = 0; i < phases.length; i++) {
    const dur = phases[i].seconds * safePace;
    if (inCycle < cursor + dur) {
      phaseIndex = i;
      break;
    }
    cursor += dur;
  }

  const phase = phases[phaseIndex];
  const realPhaseDur = phase.seconds * safePace;
  const phaseElapsed = finished ? realPhaseDur : Math.max(0, inCycle - cursor);
  const phaseRemaining = Math.max(0, realPhaseDur - phaseElapsed);
  const phaseProgress = Math.max(0, Math.min(1, phaseElapsed / Math.max(0.001, realPhaseDur)));
  // Exact count remaining in nominal seconds (e.g., 4 -> 3 -> 2 -> 1 at exact 1.0*pace intervals)
  const remainingNominal = phaseRemaining / safePace;
  const countdown = finished ? 0 : Math.max(1, Math.min(phase.seconds, Math.ceil(remainingNominal - 1e-6)));

  let expansion = 0.5;
  if (phase.kind === 'inhale') expansion = easeInOutSine(phaseProgress);
  else if (phase.kind === 'hold-in') expansion = 1;
  else if (phase.kind === 'exhale') expansion = 1 - easeInOutSine(phaseProgress);
  else expansion = 0;

  return {
    cycle: rawCycle + 1,
    totalCycles,
    phaseIndex,
    phases,
    phase,
    phaseElapsed,
    phaseRemaining,
    phaseProgress,
    countdown,
    expansion,
    totalElapsed: clamped,
    totalDuration,
    pace: safePace,
    finished,
  };
}

/** Backward-compatible preset state helper. */
export function breathTimerStateAt(time: number, rhythmId: BreathRhythmId, cycles: number): BreathTimerState {
  const rhythm = BREATH_RHYTHMS[rhythmId] ?? BREATH_RHYTHMS.box;
  return computeState(time, rhythm.phases, cycles || rhythm.defaultCycles, 1);
}

/** Exact project-aware state calculator using custom Inhale/Hold/Exhale/Hold-Empty + Pace. */
export function breathTimerStateForProject(time: number, project: ShortProject): BreathTimerState {
  return computeState(time, resolveBreathPhases(project), project.breathCycles, project.breathPace);
}

function fmt(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

type Pt = [number, number];

/** Draws clockwise inverted triangle (3 phases) or square (4 phases) path with per-second ticks & tracer orb. */
function drawBreathPolygonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  scale: number,
  state: BreathTimerState,
  activeColor: string,
  inactiveColor: string,
  labelColor: string,
  font: string,
) {
  const count = state.phases.length;
  let vertices: Pt[];
  if (count === 3) {
    // Inverted equilateral triangle: bottom apex -> top-left -> top-right -> bottom apex
    const topY = cy - size * 0.48;
    const botY = cy + size * 0.54;
    const halfW = size * 0.62;
    vertices = [
      [cx, botY],
      [cx - halfW, topY],
      [cx + halfW, topY],
    ];
  } else if (count === 4) {
    // Clockwise square starting bottom-left -> top-left -> top-right -> bottom-right
    const r = size * 0.48;
    vertices = [
      [cx - r, cy + r],
      [cx - r, cy - r],
      [cx + r, cy - r],
      [cx + r, cy + r],
    ];
  } else {
    // 2-phase vertical diamond / loop (inhale up left, exhale down right)
    const r = size * 0.48;
    vertices = [
      [cx, cy + r],
      [cx, cy - r],
    ];
  }

  const edgeAt = (idx: number): [Pt, Pt] => [vertices[idx % vertices.length], vertices[(idx + 1) % vertices.length]];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Unvisited hairline edges + per-second tick marks
  for (let i = 0; i < count; i++) {
    const [a, b] = edgeAt(i);
    ctx.strokeStyle = inactiveColor;
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();

    // Per-second segment ticks along each edge
    const segs = state.phases[i].seconds;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.strokeStyle = hexToRgba(inactiveColor, 0.7);
    ctx.lineWidth = 1.6 * scale;
    for (let t = 1; t < segs; t++) {
      const f = t / segs;
      const tx = a[0] + dx * f;
      const ty = a[1] + dy * f;
      ctx.beginPath();
      ctx.moveTo(tx - nx * 6 * scale, ty - ny * 6 * scale);
      ctx.lineTo(tx + nx * 6 * scale, ty + ny * 6 * scale);
      ctx.stroke();
    }

    // Edge label (e.g. "Inhale · 4 sec")
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    let angle = Math.atan2(dy, dx);
    if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
    // Push label cleanly outward from center
    const outX = mx - cx;
    const outY = my - cy;
    const outLen = Math.hypot(outX, outY) || 1;
    const lx = mx + (outX / outLen) * 36 * scale;
    const ly = my + (outY / outLen) * 36 * scale;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isCurrent = i === state.phaseIndex && !state.finished;
    ctx.font = `${isCurrent ? 600 : 400} ${21 * scale}px ${font}`;
    ctx.fillStyle = isCurrent ? activeColor : labelColor;
    const niceLabel = state.phases[i].kind === 'inhale' ? 'Inhale' : state.phases[i].kind === 'exhale' ? 'Exhale' : 'Hold';
    ctx.fillText(`${niceLabel} · ${state.phases[i].seconds} sec`, 0, 0);
    ctx.restore();
  }

  // 2. Traversed luminous trail behind tracer orb
  ctx.strokeStyle = activeColor;
  ctx.lineWidth = 4.5 * scale;
  ctx.shadowColor = activeColor;
  ctx.shadowBlur = 16 * scale;
  for (let i = 0; i < state.phaseIndex; i++) {
    const [a, b] = edgeAt(i);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  const [curA, curB] = edgeAt(state.phaseIndex);
  const orbX = curA[0] + (curB[0] - curA[0]) * state.phaseProgress;
  const orbY = curA[1] + (curB[1] - curA[1]) * state.phaseProgress;
  ctx.beginPath();
  ctx.moveTo(curA[0], curA[1]);
  ctx.lineTo(orbX, orbY);
  ctx.stroke();

  // 3. Vertex nodes
  ctx.shadowBlur = 0;
  vertices.forEach(([vx, vy], idx) => {
    const reached = idx <= state.phaseIndex;
    ctx.fillStyle = reached ? activeColor : '#0b0e18';
    ctx.strokeStyle = reached ? activeColor : inactiveColor;
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.arc(vx, vy, 7.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 4. Glowing tracer orb
  ctx.fillStyle = '#fffdf5';
  ctx.shadowColor = activeColor;
  ctx.shadowBlur = 22 * scale;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 12 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Reel 1 Hero: Liquid-Gold Sun Vessel with wavy meniscus fill & volumetric Hold rays. */
function drawSunVessel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  scale: number,
  time: number,
  state: BreathTimerState,
  gold: string,
) {
  ctx.save();

  // Volumetric sunburst rays behind orb (strongest on Hold, fading with expansion)
  const rayStrength = state.phase.kind === 'hold-in' ? 1 : state.expansion * 0.65;
  if (rayStrength > 0.05) {
    const rays = 24;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + time * 0.08;
      const len = radius * (1.75 + (i % 2 === 0 ? 0.55 : 0.22)) * (0.7 + 0.3 * rayStrength);
      const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      grad.addColorStop(0, hexToRgba(gold, 0.36 * rayStrength));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = (i % 2 === 0 ? 5 : 2.5) * scale;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * radius * 0.9, cy + Math.sin(a) * radius * 0.9);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }
  }

  // Outer radial dial tick marks around the sun vessel
  const ticks = 48;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const inner = radius * 1.1;
    const outer = radius * (i % 4 === 0 ? 1.22 : 1.15);
    ctx.strokeStyle = hexToRgba(gold, i % 4 === 0 ? 0.6 : 0.28);
    ctx.lineWidth = (i % 4 === 0 ? 2 : 1.2) * scale;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }

  // Dark vessel interior + clipped wavy liquid-gold fill
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 12, 22, 0.88)';
  ctx.fill();
  ctx.clip();

  if (state.expansion > 0.01) {
    const fillTop = cy + radius - state.expansion * (radius * 2);
    const waveAmp = state.phase.kind === 'hold-in' ? 3 * scale : 8 * scale;
    const liq = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
    liq.addColorStop(0, '#fff2be');
    liq.addColorStop(0.35, gold);
    liq.addColorStop(1, '#c9861c');
    ctx.fillStyle = liq;
    ctx.beginPath();
    ctx.moveTo(cx - radius - 4, cy + radius + 4);
    for (let x = cx - radius - 4; x <= cx + radius + 4; x += 6) {
      const waveY = fillTop + Math.sin((x - cx) * 0.035 / scale + time * 4.2) * waveAmp;
      ctx.lineTo(x, waveY);
    }
    ctx.lineTo(cx + radius + 4, cy + radius + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Crisp gold vessel border
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3 * scale;
  ctx.shadowColor = gold;
  ctx.shadowBlur = 16 * scale * (0.4 + 0.6 * state.expansion);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Reel 2 Hero: Clean stylized anatomical Lungs that fill bottom-to-top on Inhale and drain on Exhale. */
function drawLungsVessel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  scale: number,
  state: BreathTimerState,
  fillColor: string,
  mutedColor: string,
) {
  const s = (radius / 115) * (1 + 0.05 * state.expansion);

  const traceLobes = () => {
    ctx.beginPath();
    // Left lung lobe
    ctx.moveTo(cx - 18 * s, cy - 52 * s);
    ctx.bezierCurveTo(cx - 54 * s, cy - 66 * s, cx - 98 * s, cy - 12 * s, cx - 102 * s, cy + 54 * s);
    ctx.bezierCurveTo(cx - 104 * s, cy + 92 * s, cx - 72 * s, cy + 102 * s, cx - 38 * s, cy + 86 * s);
    ctx.bezierCurveTo(cx - 18 * s, cy + 76 * s, cx - 16 * s, cy + 20 * s, cx - 18 * s, cy - 52 * s);
    ctx.closePath();
    // Right lung lobe
    ctx.moveTo(cx + 18 * s, cy - 52 * s);
    ctx.bezierCurveTo(cx + 54 * s, cy - 66 * s, cx + 98 * s, cy - 12 * s, cx + 102 * s, cy + 54 * s);
    ctx.bezierCurveTo(cx + 104 * s, cy + 92 * s, cx + 72 * s, cy + 102 * s, cx + 38 * s, cy + 86 * s);
    ctx.bezierCurveTo(cx + 18 * s, cy + 76 * s, cx + 16 * s, cy + 20 * s, cx + 18 * s, cy - 52 * s);
    ctx.closePath();
  };

  ctx.save();
  // Trachea + bronchi (stays calm muted tone)
  ctx.strokeStyle = mutedColor;
  ctx.lineWidth = 12 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 110 * s);
  ctx.lineTo(cx, cy - 34 * s);
  ctx.moveTo(cx, cy - 38 * s);
  ctx.lineTo(cx - 34 * s, cy - 12 * s);
  ctx.moveTo(cx, cy - 38 * s);
  ctx.lineTo(cx + 34 * s, cy - 12 * s);
  ctx.stroke();

  // Inactive lung silhouette
  traceLobes();
  ctx.fillStyle = mutedColor;
  ctx.fill();

  // Clipped smooth bottom-to-top fill
  if (state.expansion > 0.01) {
    ctx.save();
    traceLobes();
    ctx.clip();
    const topY = cy - 68 * s;
    const botY = cy + 104 * s;
    const levelY = botY - state.expansion * (botY - topY);
    ctx.fillStyle = fillColor;
    ctx.shadowColor = fillColor;
    ctx.shadowBlur = 18 * scale;
    ctx.fillRect(cx - 120 * s, levelY, 240 * s, botY - levelY + 10);
    ctx.restore();
  }
  ctx.restore();
}

export function renderBreathTimer(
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
  const state = breathTimerStateForProject(time, project);
  const visual = project.breathVisual || 'sun-vessel';

  const phaseColor =
    visual === 'sun-vessel'
      ? '#f4c553'
      : visual === 'lungs'
      ? '#f5f2ec'
      : state.phase.kind === 'inhale'
      ? theme.zenCyan
      : state.phase.kind === 'hold-in'
      ? theme.accent
      : state.phase.kind === 'exhale'
      ? theme.zenViolet
      : theme.mutedInk;

  drawThemeBackdrop(ctx, w, h, theme, hexToRgba(phaseColor, 0.14 + state.expansion * 0.1 + audioLevel * 0.1), 0.48);
  if (backdropCanvas) {
    ctx.save();
    ctx.globalAlpha = project.backdropVisual.startsWith('sacred-') ? 0.52 : 0.36;
    ctx.drawImage(backdropCanvas, 0, 0, w, h);
    ctx.globalAlpha = 1;
    const scrim = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.1, w * 0.5, h * 0.48, Math.max(w, h) * 0.68);
    scrim.addColorStop(0, 'rgba(0,0,0,0.34)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.86)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  drawStarfield(ctx, w, h, time, theme, visual === 'lungs' ? 28 : 60);

  // Top overall session progress bar
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(w * 0.08, h * 0.032, w * 0.84, 5 * scale);
  ctx.fillStyle = phaseColor;
  ctx.fillRect(w * 0.08, h * 0.032, w * 0.84 * (state.totalElapsed / Math.max(1, state.totalDuration)), 5 * scale);
  ctx.restore();

  const cx = w * 0.5;

  // Top Editorial Header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${20 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = phaseColor;
  ctx.fillText((project.ctaSubtext || 'ZENWAVE BREATH STUDIO').toUpperCase(), cx, h * 0.082, w * 0.84);
  ctx.restore();

  drawHookBlock(ctx, w, h, project.hookText || 'Calm Breath', theme, time, {
    align: 'center',
    yRatio: 0.145,
    size: 58,
    tracked: false,
    fadeIn: 0.35,
  });

  // Cycle + Exact Real-Time Stopwatch HUD
  const cadence = state.phases
    .map(p => `${p.kind === 'inhale' ? 'IN' : p.kind === 'exhale' ? 'OUT' : 'HOLD'} ${p.seconds}s`)
    .join(' · ');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${22 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = theme.mutedInk;
  ctx.fillText(
    `${cadence}   ·   CYCLE ${state.cycle}/${state.totalCycles}   ·   ${fmt(state.totalElapsed)} / ${fmt(state.totalDuration)}`,
    cx,
    h * 0.212,
    w * 0.9,
  );
  ctx.restore();

  // Centerpiece Visual
  const cy = h * 0.485;
  if (visual === 'sun-vessel' || visual === 'lungs') {
    const polySize = 530 * vScale;
    const inactive = visual === 'lungs' ? 'rgba(150, 128, 168, 0.55)' : 'rgba(148, 163, 184, 0.36)';
    drawBreathPolygonPath(ctx, cx, cy, polySize, scale, state, phaseColor, inactive, theme.mutedInk, theme.sansFont);

    const heroCenterY = state.phases.length === 3 ? cy - 28 * vScale : cy;
    if (visual === 'sun-vessel') {
      drawSunVessel(ctx, cx, heroCenterY, 108 * vScale, scale, time, state, phaseColor);
    } else {
      drawLungsVessel(ctx, cx, heroCenterY, 104 * vScale, scale, state, '#ffffff', 'rgba(130, 108, 152, 0.65)');
    }

    // Bottom Editorial Phase + Real-Time Countdown + Calming Cue (Matches Reels 1 & 2!)
    const cue =
      state.finished
        ? 'well done · carry this calm with you'
        : state.phase.kind === 'inhale'
        ? visual === 'lungs' ? 'slowly through the nose' : 'breathe in calm and peace'
        : state.phase.kind === 'exhale'
        ? visual === 'lungs' ? 'gently out through the mouth' : 'slowly release all tension'
        : 'let the stillness settle in';

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const spacedPhase = state.finished ? 'C O M P L E T E' : state.phase.label.split('').join(' ');
    ctx.font = `600 ${26 * scale}px ${theme.sansFont}`;
    ctx.fillStyle = phaseColor;
    ctx.fillText(spacedPhase, cx, h * 0.725);

    ctx.font = `400 ${96 * vScale}px ${theme.serifFont}`;
    ctx.fillStyle = theme.ink;
    ctx.shadowColor = phaseColor;
    ctx.shadowBlur = 16 * scale;
    ctx.fillText(state.finished ? '✓' : String(state.countdown), cx, h * 0.792);

    ctx.shadowBlur = 0;
    ctx.font = `italic 400 ${32 * scale}px ${theme.serifFont}`;
    ctx.fillStyle = theme.mutedInk;
    ctx.fillText(cue, cx, h * 0.85, w * 0.84);
    ctx.restore();
  } else {
    // Classic ZenWave Luminous Expanding Breath Orb
    const maxR = 245 * vScale;
    const minR = 112 * vScale;
    const orbR = minR + (maxR - minR) * state.expansion + audioLevel * 12 * vScale;
    const trackR = maxR + 36 * vScale;

    ctx.save();
    const halo = ctx.createRadialGradient(cx, cy, orbR * 0.25, cx, cy, maxR * 1.55);
    halo.addColorStop(0, hexToRgba(phaseColor, 0.32));
    halo.addColorStop(0.55, hexToRgba(phaseColor, 0.1));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 1.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 6 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, trackR, 0, Math.PI * 2);
    ctx.stroke();

    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * state.phaseProgress;
    ctx.strokeStyle = phaseColor;
    ctx.lineWidth = 8 * scale;
    ctx.lineCap = 'round';
    ctx.shadowColor = phaseColor;
    ctx.shadowBlur = 18 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, trackR, startAngle, endAngle);
    ctx.stroke();

    ctx.shadowBlur = 0;
    const orbGrad = ctx.createRadialGradient(cx - orbR * 0.25, cy - orbR * 0.25, orbR * 0.1, cx, cy, orbR);
    orbGrad.addColorStop(0, hexToRgba('#ffffff', 0.24));
    orbGrad.addColorStop(0.45, hexToRgba(phaseColor, 0.34));
    orbGrad.addColorStop(1, hexToRgba(phaseColor, 0.08));
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(phaseColor, 0.85);
    ctx.lineWidth = 3 * scale;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.ink;
    ctx.shadowColor = phaseColor;
    ctx.shadowBlur = 20 * scale;
    ctx.font = `700 ${124 * vScale}px ${theme.sansFont}`;
    ctx.fillText(state.finished ? '✓' : String(state.countdown), cx, cy - 14 * vScale);

    ctx.shadowBlur = 8 * scale;
    ctx.fillStyle = phaseColor;
    ctx.font = `600 ${28 * scale}px ${theme.sansFont}`;
    ctx.fillText(state.finished ? 'COMPLETE' : state.phase.label, cx, cy + 72 * vScale);
    ctx.restore();

    const subLabel = project.customToneHz > 0 ? `${project.customToneHz} Hz · ${cadence}` : cadence;
    drawCtaBanner(ctx, w, h, state.finished ? project.endPrompt || project.ctaText : project.ctaText, subLabel, theme, 0.855, 1);
  }

  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom' });
}
