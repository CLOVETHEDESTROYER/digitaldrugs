import type { BrandTheme } from './brandTheme.ts';

export function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace('#', '');
  const value = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

export function drawStarfield(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, theme: BrandTheme, count = 68) {
  const total = Math.round(count * theme.starDensity);
  if (total <= 0) return;
  const scale = Math.min(w / 1080, h / 1080);
  ctx.save();
  for (let i = 0; i < total; i++) {
    const seedA = (i * 0.6180339887) % 1;
    const seedB = (i * 0.3819660113) % 1;
    const speed = 0.008 + (i % 5) * 0.003;
    const x = ((seedA + time * 0.004 * (i % 2 === 0 ? 1 : -0.6)) % 1 + 1) % 1 * w;
    const y = ((seedB - time * speed) % 1 + 1) % 1 * h;
    const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * (1.2 + (i % 4) * 0.4) + i));
    const r = (1.1 + (i % 3) * 0.75) * scale;
    ctx.globalAlpha = twinkle * 0.55;
    ctx.fillStyle = theme.starTint;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPolygon(ctx: CanvasRenderingContext2D, radius: number, sides: number, offsetAngle = 0) {
  ctx.beginPath();
  for (let i = 0; i <= sides; i++) {
    const a = offsetAngle + (i / sides) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawPetalRing(ctx: CanvasRenderingContext2D, radius: number, petals: number, innerRatio = 0.54, widthRatio = 0.42) {
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * Math.PI * 2);
    const tipY = -radius;
    const baseY = -radius * innerRatio;
    const spread = (Math.PI * 2 / petals) * radius * widthRatio;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(spread, (baseY + tipY) * 0.52, 0, tipY);
    ctx.quadraticCurveTo(-spread, (baseY + tipY) * 0.52, 0, baseY);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draws an intricate procedural vector chakra mandala (no raster PNG dependencies).
 */
export function drawProceduralChakraMandala(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  index: number,
  color: string,
  rotation: number,
  glow = 1,
  alpha = 1,
) {
  if (alpha <= 0.01 || radius <= 1) return;
  ctx.save();
  ctx.translate(x, y);

  // Soft outer radial aura
  const aura = ctx.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius * 2.1);
  aura.addColorStop(0, hexToRgba(color, 0.34 * glow * alpha));
  aura.addColorStop(0.45, hexToRgba(color, 0.14 * glow * alpha));
  aura.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = aura;
  ctx.fillRect(-radius * 2.1, -radius * 2.1, radius * 4.2, radius * 4.2);

  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.min(28, radius * 0.24 * glow);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const thin = Math.max(1, radius * 0.016);
  const medium = Math.max(1.2, radius * 0.024);

  // Outer luminous ring(s)
  ctx.lineWidth = medium;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = thin;
  ctx.globalAlpha = alpha * 0.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.91, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = alpha;

  const idx = ((index % 7) + 7) % 7;
  if (idx === 0) {
    // Muladhara: 4 lotus petals + square earth yantra + inverted triangle
    ctx.lineWidth = medium;
    drawPetalRing(ctx, radius * 0.9, 4, 0.56, 0.45);
    ctx.lineWidth = thin;
    drawPolygon(ctx, radius * 0.52, 4, Math.PI / 4);
    drawPolygon(ctx, radius * 0.38, 3, Math.PI / 2);
  } else if (idx === 1) {
    // Svadhishthana: 6 petals + crescent moon
    ctx.lineWidth = medium;
    drawPetalRing(ctx, radius * 0.9, 6, 0.55, 0.42);
    ctx.lineWidth = thin;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -radius * 0.04, radius * 0.36, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
  } else if (idx === 2) {
    // Manipura: 10 petals + crisp downward fire triangle
    ctx.lineWidth = medium;
    drawPetalRing(ctx, radius * 0.9, 10, 0.58, 0.46);
    ctx.lineWidth = thin;
    drawPolygon(ctx, radius * 0.52, 3, Math.PI / 2);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  } else if (idx === 3) {
    // Anahata: 12 petals + intersecting hexagram (Star of David)
    ctx.lineWidth = medium;
    drawPetalRing(ctx, radius * 0.91, 12, 0.6, 0.48);
    ctx.lineWidth = thin;
    drawPolygon(ctx, radius * 0.54, 3, -Math.PI / 2);
    drawPolygon(ctx, radius * 0.54, 3, Math.PI / 2);
  } else if (idx === 4) {
    // Vishuddha: 16 petals + circle inside downward triangle
    ctx.lineWidth = thin * 1.15;
    drawPetalRing(ctx, radius * 0.91, 16, 0.64, 0.48);
    drawPolygon(ctx, radius * 0.54, 3, Math.PI / 2);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  } else if (idx === 5) {
    // Ajna: 2 sweeping wing petals + inverted triangle + inner bindu
    ctx.lineWidth = medium;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.48);
      ctx.bezierCurveTo(dir * radius * 0.65, -radius * 0.56, dir * radius * 0.96, -radius * 0.14, dir * radius * 0.94, 0);
      ctx.bezierCurveTo(dir * radius * 0.96, radius * 0.14, dir * radius * 0.65, radius * 0.56, 0, radius * 0.48);
      ctx.stroke();
    }
    ctx.lineWidth = thin;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    drawPolygon(ctx, radius * 0.44, 3, Math.PI / 2);
  } else {
    // Sahasrara: intricate 24-petal multi-ring rosette
    ctx.lineWidth = thin * 1.1;
    drawPetalRing(ctx, radius * 0.93, 24, 0.68, 0.46);
    ctx.save();
    ctx.rotate(Math.PI / 24);
    ctx.globalAlpha = alpha * 0.72;
    drawPetalRing(ctx, radius * 0.74, 12, 0.52, 0.44);
    ctx.restore();
    ctx.lineWidth = medium;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a faux-3D obsidian/glass sphere with spectral rim light, specular highlight, and glowing glyph.
 */
export function drawObsidianOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  glyph: string,
  glow = 1,
  alpha = 1,
  font = 'Georgia, serif',
) {
  if (alpha <= 0.01 || radius <= 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Outer rim glow
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.min(34, radius * 0.65 * glow);
  const body = ctx.createRadialGradient(x - radius * 0.32, y - radius * 0.34, radius * 0.08, x, y, radius);
  body.addColorStop(0, '#2a3044');
  body.addColorStop(0.35, '#0b0e18');
  body.addColorStop(0.85, '#03040a');
  body.addColorStop(1, hexToRgba(color, 0.45));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Rim stroke
  ctx.shadowBlur = 0;
  ctx.strokeStyle = hexToRgba(color, 0.75);
  ctx.lineWidth = Math.max(1.2, radius * 0.045);
  ctx.stroke();

  // Top-left glossy specular glint
  const glint = ctx.createRadialGradient(x - radius * 0.36, y - radius * 0.38, 0, x - radius * 0.36, y - radius * 0.38, radius * 0.55);
  glint.addColorStop(0, 'rgba(255,255,255,0.42)');
  glint.addColorStop(0.4, 'rgba(255,255,255,0.08)');
  glint.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glint;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.94, 0, Math.PI * 2);
  ctx.fill();

  if (glyph) {
    ctx.fillStyle = '#fff9ee';
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.min(24, radius * 0.5);
    ctx.font = `600 ${Math.round(radius * 0.86)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, x, y + radius * 0.04);
  }
  ctx.restore();
}

/**
 * Draws a crisp vector lotus-pose meditating silhouette with rising internal energy fill.
 */
export function drawMeditatingSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  height: number,
  fillProgress: number,
  activeColor: string,
  zenCyan: string,
  time: number,
) {
  const s = height / 640; // Canonical 640px figure height
  const baseY = topY + 610 * s;

  const traceBody = () => {
    ctx.beginPath();
    // Crown & Head
    ctx.moveTo(cx, topY + 12 * s);
    ctx.bezierCurveTo(cx + 42 * s, topY + 12 * s, cx + 48 * s, topY + 62 * s, cx + 38 * s, topY + 95 * s);
    ctx.bezierCurveTo(cx + 32 * s, topY + 118 * s, cx + 24 * s, topY + 132 * s, cx + 26 * s, topY + 148 * s);
    // Right shoulder -> arm -> knee
    ctx.bezierCurveTo(cx + 68 * s, topY + 158 * s, cx + 116 * s, topY + 188 * s, cx + 136 * s, topY + 258 * s);
    ctx.bezierCurveTo(cx + 152 * s, topY + 318 * s, cx + 178 * s, topY + 386 * s, cx + 224 * s, topY + 462 * s);
    // Crossed lotus knee & base
    ctx.bezierCurveTo(cx + 258 * s, topY + 518 * s, cx + 244 * s, topY + 576 * s, cx + 172 * s, topY + 596 * s);
    ctx.bezierCurveTo(cx + 96 * s, topY + 615 * s, cx + 38 * s, topY + 610 * s, cx, topY + 610 * s);
    // Mirror left side
    ctx.bezierCurveTo(cx - 38 * s, topY + 610 * s, cx - 96 * s, topY + 615 * s, cx - 172 * s, topY + 596 * s);
    ctx.bezierCurveTo(cx - 244 * s, topY + 576 * s, cx - 258 * s, topY + 518 * s, cx - 224 * s, topY + 462 * s);
    ctx.bezierCurveTo(cx - 178 * s, topY + 386 * s, cx - 152 * s, topY + 318 * s, cx - 136 * s, topY + 258 * s);
    ctx.bezierCurveTo(cx - 116 * s, topY + 188 * s, cx - 68 * s, topY + 158 * s, cx - 26 * s, topY + 148 * s);
    ctx.bezierCurveTo(cx - 24 * s, topY + 132 * s, cx - 32 * s, topY + 118 * s, cx - 38 * s, topY + 95 * s);
    ctx.bezierCurveTo(cx - 48 * s, topY + 62 * s, cx - 42 * s, topY + 12 * s, cx, topY + 12 * s);
    ctx.closePath();
  };

  ctx.save();
  // Translucent dark interior fill
  traceBody();
  ctx.fillStyle = 'rgba(11, 15, 29, 0.72)';
  ctx.fill();

  // Clipped rising spectral energy inside figure
  if (fillProgress > 0.01) {
    ctx.save();
    traceBody();
    ctx.clip();
    const waveY = baseY - (baseY - (topY + 20 * s)) * fillProgress;
    const innerGlow = ctx.createLinearGradient(0, baseY, 0, waveY - 90 * s);
    innerGlow.addColorStop(0, hexToRgba(activeColor, 0.34));
    innerGlow.addColorStop(0.55, hexToRgba(zenCyan, 0.2));
    innerGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = innerGlow;
    ctx.fillRect(cx - 270 * s, topY, 540 * s, height);
    ctx.restore();
  }

  // Luminous vector outline
  traceBody();
  ctx.strokeStyle = hexToRgba('#dbe4ff', 0.42 + 0.25 * fillProgress);
  ctx.lineWidth = Math.max(1.5, 2.5 * s);
  ctx.shadowColor = hexToRgba(activeColor, 0.6);
  ctx.shadowBlur = 12 * s;
  ctx.stroke();

  // Concentric 3D-tilted golden/cyan coil at root base
  for (let i = 0; i < 3; i++) {
    const pulse = 1 + 0.04 * Math.sin(time * 2.1 + i * 1.1);
    ctx.strokeStyle = hexToRgba(i === 0 ? '#e8c98e' : activeColor, 0.45 - i * 0.11);
    ctx.lineWidth = (2.2 - i * 0.4) * s;
    ctx.beginPath();
    ctx.ellipse(cx, topY + 545 * s, (72 + i * 32) * s * pulse, (16 + i * 7) * s * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Return exact midline Y anchor coordinates from Root (0) to Crown (6)
  const ratios = [0.835, 0.725, 0.615, 0.495, 0.365, 0.195, 0.075];
  return ratios.map(r => topY + r * height);
}
