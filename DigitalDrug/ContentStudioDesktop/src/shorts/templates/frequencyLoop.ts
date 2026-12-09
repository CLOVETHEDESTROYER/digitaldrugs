import { BRAND_THEMES, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
import { FREQUENCY_PROFILES, type LoopMotifId } from '../contentCatalog.ts';
import type { ShortProject } from '../model.ts';
import { drawProceduralChakraMandala, drawStarfield, hexToRgba } from '../proceduralGeometry.ts';

function drawMiniWaveform(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  scale: number,
  time: number,
  audioLevel: number,
  color: string,
) {
  const bars = 21;
  const half = Math.floor(bars / 2);
  const gap = 10 * scale;
  const barW = 4 * scale;
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12 * scale;
  for (let i = -half; i <= half; i++) {
    const dist = Math.abs(i) / half;
    const env = Math.cos(dist * Math.PI * 0.5);
    const wave = 0.35 + 0.65 * Math.abs(Math.sin(time * 5.2 + i * 0.55));
    const h = (8 + (38 + audioLevel * 34) * env * wave) * scale;
    const x = cx + i * gap - barW / 2;
    ctx.beginPath();
    ctx.roundRect(x, y - h / 2, barW, h, 999);
    ctx.fill();
  }
  ctx.restore();
}

function drawDottedRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, dots: number, rot: number, color: string, dotR: number, alpha: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < dots; i++) {
    const a = rot + (i / dots) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, dotR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#fffdf5';
  ctx.shadowColor = color;
  ctx.shadowBlur = r * 0.9;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.22;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: LoopMotifId,
  cx: number,
  cy: number,
  w: number,
  h: number,
  vScale: number,
  time: number,
  level: number,
  primary: string,
  secondary: string,
) {
  const pulse = 1 + 0.03 * Math.sin(time * 2.4) + level * 0.14;
  const R = 210 * vScale * pulse;

  // Soft volumetric glow behind motif
  const aura = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.9);
  aura.addColorStop(0, hexToRgba(primary, 0.36 + level * 0.2));
  aura.addColorStop(0.5, hexToRgba(secondary, 0.14));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(cx - R * 1.9, cy - R * 1.9, R * 3.8, R * 3.8);

  if (motif === 'octagram') {
    // Full-height vertical golden-white light beam
    const beam = ctx.createLinearGradient(cx, 0, cx, h);
    beam.addColorStop(0, 'rgba(255,255,255,0)');
    beam.addColorStop(0.32, hexToRgba(secondary, 0.35));
    beam.addColorStop(0.5, 'rgba(255,250,235,0.85)');
    beam.addColorStop(0.68, hexToRgba(secondary, 0.35));
    beam.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.strokeStyle = beam;
    ctx.lineWidth = 4 * vScale;
    ctx.shadowColor = secondary;
    ctx.shadowBlur = 22 * vScale;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();
    ctx.restore();

    drawDottedRing(ctx, cx, cy, R * 1.18, 48, time * 0.14, primary, 2.8 * vScale, 0.72);
    drawDottedRing(ctx, cx, cy, R * 0.96, 32, -time * 0.18, secondary, 2.2 * vScale, 0.55);

    // Two counter-rotating wireframe squares with bright corner nodes
    for (const [dir, col, offset] of [[1, primary, 0], [-1, secondary, Math.PI / 4]] as const) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.22 * dir + offset);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3 * vScale;
      ctx.shadowColor = col;
      ctx.shadowBlur = 18 * vScale;
      const side = R * 1.12;
      ctx.strokeRect(-side / 2, -side / 2, side, side);
      ctx.fillStyle = '#fff9ee';
      for (const sx of [-side / 2, side / 2]) {
        for (const sy of [-side / 2, side / 2]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 6 * vScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    drawFourPointStar(ctx, cx, cy, 46 * vScale * pulse, secondary);
    return;
  }

  if (motif === 'crown') {
    drawDottedRing(ctx, cx, cy, R * 1.24, 52, time * 0.12, primary, 3 * vScale, 0.72);
    drawDottedRing(ctx, cx, cy, R * 1.04, 36, -time * 0.16, secondary, 2.2 * vScale, 0.55);
    ctx.save();
    ctx.translate(cx, cy + 16 * vScale);
    const cw = R * 1.22;
    const ch = R * 0.88;
    const baseY = ch * 0.42;
    const bandY = ch * 0.22;
    const tips: [number, number][] = [
      [-cw * 0.54, -ch * 0.28],
      [-cw * 0.27, -ch * 0.42],
      [0, -ch * 0.58],
      [cw * 0.27, -ch * 0.42],
      [cw * 0.54, -ch * 0.28],
    ];
    const valleys: [number, number][] = [
      [-cw * 0.36, -ch * 0.04],
      [-cw * 0.14, -ch * 0.12],
      [cw * 0.14, -ch * 0.12],
      [cw * 0.36, -ch * 0.04],
    ];

    ctx.strokeStyle = primary;
    ctx.lineWidth = 4 * vScale;
    ctx.lineJoin = 'round';
    ctx.shadowColor = primary;
    ctx.shadowBlur = 22 * vScale;

    // Crown wireframe silhouette
    ctx.beginPath();
    ctx.moveTo(-cw * 0.46, baseY);
    ctx.lineTo(tips[0][0], tips[0][1]);
    ctx.lineTo(valleys[0][0], valleys[0][1]);
    ctx.lineTo(tips[1][0], tips[1][1]);
    ctx.lineTo(valleys[1][0], valleys[1][1]);
    ctx.lineTo(tips[2][0], tips[2][1]);
    ctx.lineTo(valleys[2][0], valleys[2][1]);
    ctx.lineTo(tips[3][0], tips[3][1]);
    ctx.lineTo(valleys[3][0], valleys[3][1]);
    ctx.lineTo(tips[4][0], tips[4][1]);
    ctx.lineTo(cw * 0.46, baseY);
    ctx.closePath();
    ctx.stroke();

    // Band line + diamond accents
    ctx.beginPath();
    ctx.moveTo(-cw * 0.48, bandY);
    ctx.lineTo(cw * 0.48, bandY);
    ctx.stroke();

    for (let i = -2; i <= 2; i++) {
      const dx = i * cw * 0.16;
      const dy = (baseY + bandY) / 2;
      const dr = 8 * vScale;
      ctx.fillStyle = i === 0 ? '#fff9e6' : secondary;
      ctx.beginPath();
      ctx.moveTo(dx, dy - dr);
      ctx.lineTo(dx + dr * 0.75, dy);
      ctx.lineTo(dx, dy + dr);
      ctx.lineTo(dx - dr * 0.75, dy);
      ctx.closePath();
      ctx.fill();
    }

    // Pulsing tip orbs
    tips.forEach(([tx, ty], idx) => {
      const orbPulse = 1 + 0.18 * Math.sin(time * 3.4 + idx * 1.1);
      ctx.fillStyle = '#fff9e6';
      ctx.shadowColor = primary;
      ctx.shadowBlur = 18 * vScale;
      ctx.beginPath();
      ctx.arc(tx, ty - 14 * vScale, (idx === 2 ? 10 : 7.5) * vScale * orbPulse, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    return;
  }

  if (motif === 'wealth-mandala') {
    // Full-height vertical cyan/gold energy beam
    ctx.save();
    const vBeam = ctx.createLinearGradient(cx, 0, cx, h);
    vBeam.addColorStop(0, 'rgba(0,0,0,0)');
    vBeam.addColorStop(0.28, hexToRgba(secondary, 0.35));
    vBeam.addColorStop(0.5, hexToRgba('#ffffff', 0.85));
    vBeam.addColorStop(0.72, hexToRgba(secondary, 0.35));
    vBeam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = vBeam;
    ctx.lineWidth = 4 * vScale;
    ctx.shadowColor = secondary;
    ctx.shadowBlur = 24 * vScale;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    // Full-width intertwined dual sine waves
    for (const [col, phaseShift, ampMul] of [[primary, 0, 1], [secondary, Math.PI, 0.85]] as const) {
      ctx.strokeStyle = hexToRgba(col, 0.78);
      ctx.lineWidth = 3 * vScale;
      ctx.shadowColor = col;
      ctx.shadowBlur = 16 * vScale;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const dist = Math.abs(x - cx) / (w * 0.5);
        const env = 1 - 0.55 * dist;
        const y = cy + Math.sin(x * 0.025 / vScale - time * 3.2 + phaseShift) * 32 * vScale * ampMul * env * (1 + level * 0.45);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Outer rippling sinusoidal wave ring
    ctx.save();
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3 * vScale;
    ctx.shadowColor = secondary;
    ctx.shadowBlur = 18 * vScale;
    ctx.beginPath();
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ripple = Math.sin(a * 16 + time * 3.6) * (10 + level * 14) * vScale;
      const rr = R * 1.26 + ripple;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    drawDottedRing(ctx, cx, cy, R * 1.06, 40, time * 0.14, primary, 3 * vScale, 0.8);
    drawProceduralChakraMandala(ctx, cx, cy, R * 0.92, 6, primary, time * 0.16, 1.15, 0.95);
    drawProceduralChakraMandala(ctx, cx, cy, R * 0.62, 3, secondary, -time * 0.24, 1.1, 0.9);
    drawFourPointStar(ctx, cx, cy, 42 * vScale * pulse, primary);
    return;
  }

  if (motif === 'golden-vortex') {
    // Fibonacci spiral vortex + orbiting perimeter nodes
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.05, 0, Math.PI * 2);
    ctx.clip();
    const arms = 28;
    const twist = 2.6 + 0.2 * Math.sin(time * 0.6);
    for (let a = 0; a < arms; a++) {
      const baseAngle = (a / arms) * Math.PI * 2 + time * 0.16;
      ctx.strokeStyle = a % 7 === 0 ? hexToRgba(secondary, 0.52) : hexToRgba(primary, 0.5);
      ctx.lineWidth = (a % 4 === 0 ? 2.2 : 1.3) * vScale;
      ctx.beginPath();
      for (let step = 0; step <= 44; step++) {
        const f = step / 44;
        const rr = f * R * 1.08;
        const ang = baseAngle + f * twist + Math.sin(f * 5 - time * 0.9) * 0.14;
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = hexToRgba(primary, 0.72);
    ctx.lineWidth = 2.2 * vScale;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(secondary, 0.35);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const oa = time * 0.26 + (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#fff9ee';
      ctx.shadowColor = primary;
      ctx.shadowBlur = 14 * vScale;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(oa) * R * 1.18, cy + Math.sin(oa) * R * 1.18, 5.5 * vScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    drawFourPointStar(ctx, cx, cy, 34 * vScale * pulse, primary);
    return;
  }

  if (motif === 'infinity-portal') {
    // Glowing lemniscate (figure-8 / 888 abundance portal) + travelling light beads
    drawDottedRing(ctx, cx, cy, R * 1.24, 48, time * 0.12, secondary, 2.5 * vScale, 0.6);
    const scaleX = R * 1.18;
    const scaleY = R * 0.78;
    const lemPoint = (theta: number): [number, number] => {
      const denom = 1 + Math.sin(theta) * Math.sin(theta);
      return [cx + (scaleX * Math.cos(theta)) / denom, cy + (scaleY * Math.sin(theta) * Math.cos(theta)) / denom];
    };
    ctx.save();
    for (const [col, lw, offset] of [[primary, 5.5 * vScale, 0], [secondary, 2.5 * vScale, 0.15]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.shadowColor = col;
      ctx.shadowBlur = 22 * vScale;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const theta = (i / 140) * Math.PI * 2 + offset;
        const [x, y] = lemPoint(theta);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    for (let b = 0; b < 4; b++) {
      const theta = time * 1.45 + (b / 4) * Math.PI * 2;
      const [bx, by] = lemPoint(theta);
      ctx.fillStyle = '#fffdf5';
      ctx.shadowColor = b % 2 === 0 ? primary : secondary;
      ctx.shadowBlur = 20 * vScale;
      ctx.beginPath();
      ctx.arc(bx, by, (8.5 + level * 4) * vScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    drawFourPointStar(ctx, cx, cy, 32 * vScale * pulse, primary);
    return;
  }

  if (motif === 'solar-rings') {
    // 3D-tilted gyroscopic orbital rings + radiant sun core
    drawDottedRing(ctx, cx, cy, R * 1.25, 56, -time * 0.1, primary, 2.4 * vScale, 0.55);
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(time * (0.22 + i * 0.06) * (i % 2 === 0 ? 1 : -1) + (i * Math.PI) / 4);
      const rx = R * (1.16 - i * 0.12);
      const ry = rx * (0.36 + 0.18 * Math.sin(time * 0.8 + i));
      ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
      ctx.lineWidth = 3 * vScale;
      ctx.shadowColor = i % 2 === 0 ? primary : secondary;
      ctx.shadowBlur = 18 * vScale;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      const beadA = time * (1.2 + i * 0.3);
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.arc(Math.cos(beadA) * rx, Math.sin(beadA) * ry, 6 * vScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    drawFourPointStar(ctx, cx, cy, 48 * vScale * pulse, primary);
    return;
  }

  if (motif === 'lotus-halo') {
    drawDottedRing(ctx, cx, cy, R * 1.26, 48, time * 0.1, secondary, 2.8 * vScale, 0.7);
    drawProceduralChakraMandala(ctx, cx, cy, R * 1.08, 4, primary, time * 0.14, 1.2, 0.95);
    drawProceduralChakraMandala(ctx, cx, cy, R * 0.72, 3, secondary, -time * 0.2, 1.15, 0.9);
    drawFourPointStar(ctx, cx, cy, 38 * vScale * pulse, secondary);
    return;
  }

  if (motif === 'metatron-star') {
    // Glowing Metatron hexagram + 6 orbiting satellite nodes
    drawDottedRing(ctx, cx, cy, R * 1.22, 42, time * 0.12, primary, 2.6 * vScale, 0.65);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.15);
    const pts: [number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      pts.push([Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.02]);
    }
    ctx.strokeStyle = hexToRgba(primary, 0.85);
    ctx.lineWidth = 2.4 * vScale;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 16 * vScale;
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2 * vScale;
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px, py, R * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.arc(px, py, 5.5 * vScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    drawFourPointStar(ctx, cx, cy, 40 * vScale * pulse, secondary);
    return;
  }

  if (motif === 'cosmic-eye') {
    // Sacred vesica / third-eye geometry with radiating light rays
    drawDottedRing(ctx, cx, cy, R * 1.22, 48, -time * 0.12, secondary, 2.6 * vScale, 0.65);
    ctx.save();
    ctx.translate(cx, cy);
    // Radiating rays
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + time * 0.08;
      ctx.strokeStyle = hexToRgba(i % 2 === 0 ? primary : secondary, 0.35);
      ctx.lineWidth = 1.8 * vScale;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62);
      ctx.lineTo(Math.cos(a) * R * 1.15, Math.sin(a) * R * 1.15);
      ctx.stroke();
    }
    // Vesica almond eye
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4 * vScale;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 22 * vScale;
    ctx.beginPath();
    ctx.moveTo(-R * 1.05, 0);
    ctx.quadraticCurveTo(0, -R * 0.78, R * 1.05, 0);
    ctx.quadraticCurveTo(0, R * 0.78, -R * 1.05, 0);
    ctx.closePath();
    ctx.stroke();
    // Iris & pupil
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3 * vScale;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawFourPointStar(ctx, cx, cy, 36 * vScale * pulse, secondary);
    return;
  }

  // zen-prism: ZenWave's signature luminous sacred triangle prism
  drawDottedRing(ctx, cx, cy, R * 1.2, 44, time * 0.14, secondary, 2.8 * vScale, 0.65);
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate(time * (i % 2 === 0 ? 0.18 : -0.14) + (i * Math.PI) / 3);
    const triR = R * (1.02 - i * 0.22);
    ctx.strokeStyle = i === 0 ? primary : secondary;
    ctx.lineWidth = (3.5 - i * 0.6) * vScale;
    ctx.shadowColor = i === 0 ? primary : secondary;
    ctx.shadowBlur = 20 * vScale;
    ctx.beginPath();
    for (let v = 0; v <= 3; v++) {
      const a = -Math.PI / 2 + (v / 3) * Math.PI * 2;
      const x = Math.cos(a) * triR;
      const y = Math.sin(a) * triR;
      if (v === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  drawFourPointStar(ctx, cx, cy, 40 * vScale * pulse, primary);
}

/**
 * Template: FrequencyLoop (Manifestly-style Cosmic Frequency Hook, ZenWave branded).
 */
export function renderFrequencyLoop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  audioLevel: number,
  project: ShortProject,
  backdropCanvas?: HTMLCanvasElement | null,
  heroCanvas?: HTMLCanvasElement | null,
) {
  const theme = BRAND_THEMES[project.theme];
  const scale = Math.min(w / 1080, h / 1080);
  const vScale = Math.min(scale, h / 1920);
  const freqProfile = FREQUENCY_PROFILES.find(f => f.hz === project.customToneHz) ?? FREQUENCY_PROFILES[8];
  const primary = freqProfile.color || theme.accent;
  const secondary = freqProfile.accentColor || theme.zenCyan;

  drawThemeBackdrop(ctx, w, h, theme, hexToRgba(primary, 0.22 + audioLevel * 0.18), 0.5);
  if (backdropCanvas) {
    ctx.save();
    ctx.globalAlpha = project.backdropVisual.startsWith('sacred-') ? 0.62 : 0.44;
    ctx.drawImage(backdropCanvas, 0, 0, w, h);
    ctx.globalAlpha = 1;
    const scrim = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    scrim.addColorStop(0, 'rgba(0,0,0,0.28)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.82)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  drawStarfield(ctx, w, h, time, theme, 90);

  // Subtle floating cosmic bokeh particles
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const bx = (((i * 0.618 + time * 0.008 * (i % 2 === 0 ? 1 : -1)) % 1) + 1) % 1 * w;
    const by = (((i * 0.381 - time * 0.014) % 1) + 1) % 1 * h;
    const br = (22 + (i % 4) * 16) * scale;
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    g.addColorStop(0, hexToRgba(i % 2 === 0 ? primary : secondary, 0.14));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const cx = w * 0.5;

  // 1. Top symmetric audio-reactive mini waveform
  drawMiniWaveform(ctx, cx, h * 0.088, scale, time, audioLevel, secondary);

  // 2. Stacked frequency spec header (e.g. "7Hz Theta Waves + / 528Hz + 888Hz Wealth Frequency")
  const beatLabel =
    project.beat === 'delta' ? '3Hz Delta Waves' : project.beat === 'theta' ? '7Hz Theta Waves' : project.beat === 'alpha' ? '10Hz Alpha Waves' : '';
  const defaultStack = project.secondaryToneHz > 0
    ? `${beatLabel ? beatLabel + ' +\n' : ''}${project.customToneHz || 528}Hz + ${project.secondaryToneHz}Hz Frequency`
    : `${beatLabel ? beatLabel + ' +\n' : ''}${project.customToneHz || 777}Hz ${freqProfile.name}`;
  const kickerLines = (project.ctaSubtext.trim() || defaultStack).split(/\n/).slice(0, 2);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${34 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = theme.ink;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 12 * scale;
  kickerLines.forEach((line, i) => {
    ctx.fillText(line.trim(), cx, h * 0.148 + i * 44 * scale, w * 0.86);
  });
  ctx.restore();

  // 3. Bold glowing hero hook
  const hookClean = (project.hookText || freqProfile.heroHook).replace(/\*/g, '');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${70 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = primary;
  ctx.shadowBlur = 28 * scale;
  const words = hookClean.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && ctx.measureText(next).width > w * 0.84) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  const heroBaseY = h * 0.255;
  lines.slice(0, 3).forEach((ln, i) => {
    ctx.fillText(ln, cx, heroBaseY + i * 78 * scale, w * 0.86);
  });
  ctx.restore();

  // 4. Central glowing sacred motif (or live WebGL2 Cymatics / 3D PBR centerpiece)
  if (heroCanvas && (project.loopMotif === 'cymatics-plate' || project.loopMotif.startsWith('3d-'))) {
    const cy = h * 0.54;
    const size = 560 * vScale;
    ctx.save();
    if (project.loopMotif === 'cymatics-plate') {
      // Circular Chladni resonance plate frame with soft golden/cyan rim
      const r = size * 0.48;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(heroCanvas, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      ctx.strokeStyle = hexToRgba(primary, 0.85);
      ctx.lineWidth = 3 * vScale;
      ctx.shadowColor = primary;
      ctx.shadowBlur = 22 * vScale;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      drawDottedRing(ctx, cx, cy, r * 1.1, 48, time * 0.14, secondary, 2.8 * vScale, 0.72);
    } else {
      // Transparent 3D Three.js PBR centerpiece with volumetric aura
      const aura = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.65);
      aura.addColorStop(0, hexToRgba(primary, 0.32 + audioLevel * 0.2));
      aura.addColorStop(0.55, hexToRgba(secondary, 0.14));
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(cx - size * 0.65, cy - size * 0.65, size * 1.3, size * 1.3);
      drawDottedRing(ctx, cx, cy, size * 0.48, 44, time * 0.12, secondary, 2.5 * vScale, 0.55);
      ctx.drawImage(heroCanvas, cx - size / 2, cy - size / 2, size, size);
    }
    ctx.restore();
  } else {
    drawMotif(ctx, project.loopMotif || freqProfile.defaultMotif, cx, h * 0.54, w, h, vScale, time, audioLevel, primary, secondary);
  }

  // 5. Bottom bold-italic benefit statement
  const benefitText = (project.ctaText || freqProfile.benefitLine).replace(/\*/g, '');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 700 ${42 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = '#f8f6f0';
  ctx.shadowColor = 'rgba(0,0,0,0.92)';
  ctx.shadowBlur = 14 * scale;
  const bLines: string[] = [];
  for (const para of benefitText.split(/\n/)) {
    let bCur = '';
    for (const word of para.trim().split(/\s+/)) {
      if (!word) continue;
      const next = bCur ? `${bCur} ${word}` : word;
      if (bCur && ctx.measureText(next).width > w * 0.82) {
        bLines.push(bCur);
        bCur = word;
      } else bCur = next;
    }
    if (bCur) bLines.push(bCur);
  }
  const bStartY = h * 0.828 - ((Math.min(3, bLines.length) - 1) * 52 * scale) / 2;
  bLines.slice(0, 3).forEach((ln, i) => {
    ctx.fillText(ln, cx, bStartY + i * 52 * scale, w * 0.84);
  });
  ctx.restore();

  // 6. ZenWave brand watermark
  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom', opacity: 0.85 });
}
