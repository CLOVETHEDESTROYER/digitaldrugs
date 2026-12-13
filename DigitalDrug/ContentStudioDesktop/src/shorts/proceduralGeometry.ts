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

// Coordinates in a 640-unit seated pose. The same landmarks drive the light and the mandalas.
const seatedCenters = [471, 400, 331, 261, 180, 78, 20];
const posePaths = {
  head: `M0 35 C-34 35 -45 62 -43 96 Q-54 87 -49 108 Q-46 121 -40 120
    C-37 135 -13 157 0 157 C13 157 37 135 40 120 Q46 121 49 108 Q54 87 43 96
    C45 62 34 35 0 35Z`,
  // Follow each arm down to a palm resting on the knee, then back up the inside of the elbow.
  upper: `M-26 132 Q-24 165 -39 171 L-96 191 C-131 202 -130 244 -142 284
    L-162 348 Q-165 357 -177 366 L-250 432 Q-280 441 -283 462 Q-246 476 -218 452
    C-178 423 -137 399 -120 372 Q-108 353 -94 295
    C-91 333 -68 364 -81 399 Q-95 428 -110 475 L-95 525 H95 L110 475
    Q95 428 81 399 C68 364 91 333 94 295 Q108 353 120 372
    C137 399 178 423 218 452 Q246 476 283 462 Q280 441 250 432 L177 366
    Q165 357 162 348 L142 284 C130 244 131 202 96 191 L39 171 Q24 165 26 132Z`,
  legs: `M-85 430 Q-127 433 -191 450 C-244 465 -297 448 -310 497
    C-326 555 -218 582 -129 593 Q0 615 129 593
    C218 582 326 555 310 497 C297 448 244 465 191 450 Q127 433 85 430
    Q0 463 -85 430Z`,
  shin: `M-257 522 C-210 546 -116 546 -55 527 C12 506 90 490 141 487
    Q157 486 162 494 C173 504 144 514 115 525 C45 553 -2 593 -99 597
    Q-191 595 -257 558`,
  hand: `M220 435 Q233 434 243 422 C248 415 253 399 258 404
    C270 404 282 422 269 434 L263 439 Q280 437 292 419 Q300 414 296 427
    Q305 418 303 428 L299 436 Q306 434 302 442
    Q294 458 274 462 Q250 469 216 453
    M254 431 Q257 436 264 428 Q271 421 259 412 Q256 424 250 427Z`,
  features: `M10 108 Q20 114 32 106 M14 214 Q65 201 91 211
    M104 223 Q86 256 94 295 M135 305 Q126 348 148 357 Q157 368 191 390
    M90 299 Q68 362 63 379 Q57 408 81 433 M101 449 Q164 446 213 468
    M255 445 Q281 452 296 427 M268 452 Q286 452 299 436 M118 503 Q146 491 157 495`,
  face: `M-33 98 Q-23 94 -13 99 M33 98 Q23 94 13 99
    M-3 112 L-6 124 Q-2 127 3 125 M-10 135 Q0 137 10 135 M-4 139 L4 139`,
  folds: `M-280 495 C-241 472 -140 471 5 513 M-194 484 Q-117 498 -64 519
    M-245 536 Q-164 564 -46 537 M-212 555 Q-129 568 -75 552
    M47 558 Q193 599 273 533 M85 541 Q188 564 245 524 M111 532 Q245 486 292 517`,
};
let pose: Record<keyof typeof posePaths, Path2D> | undefined;

export function drawMeditatingSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  height: number,
  reached: number,
  activeColor: string,
  zenCyan: string,
  time: number,
) {
  // Keep Path2D creation lazy for the non-browser audio and project tools.
  const paths = pose ??= Object.fromEntries(
    Object.entries(posePaths).map(([id, d]) => [id, new Path2D(d)]),
  ) as Record<keyof typeof posePaths, Path2D>;
  const s = height / 640;
  ctx.save();
  ctx.translate(cx, topY);
  ctx.scale(s, s);
  ctx.lineCap = ctx.lineJoin = 'round';
  const gold = '#ffe1a6';
  const tau = Math.PI * 2;
  const breath = Math.sin(time * .86);
  const aura = ctx.createRadialGradient(0, 238, 52, 0, 238, 305);
  aura.addColorStop(0, hexToRgba(activeColor, .24));
  aura.addColorStop(1, hexToRgba(activeColor, 0));
  ctx.fillStyle = aura;
  ctx.fillRect(-310, -70, 620, 620);

  // Halo and ground rings sit behind the figure.
  ctx.save();
  ctx.translate(0, 105);
  ctx.rotate(time * .065);
  for (const r of [84, 92, 111]) {
    ctx.setLineDash(r === 92 ? [1, 6] : []);
    ctx.strokeStyle = hexToRgba(gold, r === 111 ? .28 : .6);
    ctx.lineWidth = r === 92 ? 2.5 : 1.35;
    ctx.beginPath();
    ctx.arc(0, 0, r + breath * 2, 0, tau);
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = hexToRgba(i ? activeColor : gold, .58 - .16 * i);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 575, 246 + i * 55 + breath * 8, 37 + i * 10, 0, 0, tau);
    ctx.stroke();
  }

  const wash = ctx.createLinearGradient(0, 30, 0, 605);
  wash.addColorStop(0, '#243049');
  wash.addColorStop(.45, '#091323');
  wash.addColorStop(1, '#12172d');
  const index = Math.floor(reached);
  const waveY = seatedCenters[index] + (seatedCenters[Math.min(6, index + 1)] - seatedCenters[index]) * (reached - index);
  const energy = ctx.createLinearGradient(0, waveY - 55, 0, 615);
  energy.addColorStop(0, 'transparent');
  energy.addColorStop(.22, hexToRgba(activeColor, .32));
  energy.addColorStop(.85, hexToRgba(zenCyan, .12));
  energy.addColorStop(1, 'transparent');
  function paint(path: Path2D) {
    ctx.fillStyle = wash;
    ctx.fill(path, 'evenodd');
    if (reached > 0) {
      ctx.fillStyle = energy;
      ctx.fill(path, 'evenodd');
    }
    ctx.save();
    ctx.clip(path, 'evenodd');
    ctx.shadowBlur = 18 * s;
    ctx.shadowColor = activeColor;
    ctx.lineWidth = 10;
    ctx.strokeStyle = hexToRgba(activeColor, .28);
    ctx.stroke(path);
    ctx.restore();
    ctx.strokeStyle = hexToRgba(gold, .85);
    ctx.lineWidth = 2.5;
    ctx.stroke(path);
  }
  paint(paths.upper);
  paint(paths.head);
  paint(paths.legs);
  paint(paths.shin);
  for (const side of [1, -1]) {
    ctx.save();
    ctx.scale(side, 1);
    paint(paths.hand);
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = hexToRgba(gold, .72);
    ctx.stroke(paths.features);
    ctx.restore();
  }
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = hexToRgba(gold, .58);
  ctx.stroke(paths.folds);
  ctx.strokeStyle = hexToRgba(gold, .4);
  ctx.stroke(paths.face);
  ctx.restore();
  return seatedCenters.map(y => topY + y * s);
}
