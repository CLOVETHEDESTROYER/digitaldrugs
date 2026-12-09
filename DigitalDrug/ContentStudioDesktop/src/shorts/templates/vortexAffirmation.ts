import { BRAND_THEMES, drawShortsBrand, drawThemeBackdrop } from '../brandTheme.ts';
import { FREQUENCY_PROFILES } from '../contentCatalog.ts';
import type { ShortProject } from '../model.ts';
import { drawStarfield, hexToRgba } from '../proceduralGeometry.ts';

export function parseAffirmationSlides(script: string, fallback: string[]): string[] {
  const raw = script
    .replace(/\r/g, '')
    .split(/\n\s*\n|---/)
    .map(block => block.trim())
    .filter(Boolean);
  return raw.length ? raw.slice(0, 12) : fallback;
}

/**
 * Template: VortexAffirmation (Ruhezeit-style Minimalist Binaural Golden Vortex + Cycling Affirmations).
 */
export function renderVortexAffirmation(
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
  const freqProfile = FREQUENCY_PROFILES.find(f => f.hz === project.customToneHz) ?? FREQUENCY_PROFILES[10]; // 888 Hz
  const gold = freqProfile.color || theme.accent;
  const accent = theme.zenCyan;

  // Minimalist obsidian / dark theme backdrop + optional subtle WebGL atmosphere
  drawThemeBackdrop(ctx, w, h, theme, hexToRgba(gold, 0.14 + audioLevel * 0.12), 0.53);
  if (backdropCanvas) {
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.drawImage(backdropCanvas, 0, 0, w, h);
    ctx.globalAlpha = 1;
    const scrim = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    scrim.addColorStop(0, 'rgba(0,0,0,0.35)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  drawStarfield(ctx, w, h, time * 0.6, theme, 36);

  const cx = w * 0.5;

  // 1. Luxury editorial typography hierarchy
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Brand micro-header
  ctx.font = `500 ${20 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = theme.mutedInk;
  ctx.fillText('Z E N W A V E   S T U D I O', cx, h * 0.082);

  // Tracked category kicker
  ctx.font = `600 ${22 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = gold;
  const kicker = (project.ctaSubtext.trim() || `${freqProfile.name.toUpperCase()} AFFIRMATION`).toUpperCase();
  ctx.fillText(kicker, cx, h * 0.125, w * 0.84);

  // Classic editorial serif hero title
  const hero = (project.hookText || freqProfile.heroHook).replace(/\*/g, '');
  ctx.font = `400 ${78 * scale}px ${theme.serifFont}`;
  ctx.fillStyle = '#f7efe0';
  ctx.fillText(hero, cx, h * 0.188, w * 0.86);

  // Technical frequency spec line
  const beatHz = project.beat === 'delta' ? '3 Hz' : project.beat === 'theta' ? '7 Hz' : project.beat === 'alpha' ? '10 Hz' : '';
  const hzPart = project.secondaryToneHz > 0
    ? `${project.customToneHz || 888} Hz + ${project.secondaryToneHz} Hz`
    : `${project.customToneHz || 888} Hz center`;
  const spec = beatHz ? `${hzPart}  ·  ${beatHz} binaural beat` : hzPart;
  ctx.font = `400 ${24 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = theme.mutedInk;
  ctx.fillText(spec, cx, h * 0.242);
  ctx.restore();

  // 2. Procedural Golden Spiral Vortex + Double Circular Border + Orbiting Nodes
  const cy = h * 0.515;
  const R = 250 * vScale;

  ctx.save();
  // Soft inner radial radiance
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
  glow.addColorStop(0, hexToRgba('#fff5db', 0.42 + audioLevel * 0.18));
  glow.addColorStop(0.28, hexToRgba(gold, 0.24));
  glow.addColorStop(0.78, hexToRgba(gold, 0.06));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Clipped spiral vortex curves (moiré Fibonacci/logarithmic golden arms)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.94, 0, Math.PI * 2);
  ctx.clip();

  const arms = 28;
  const twist = 2.6 + 0.18 * Math.sin(time * 0.55);
  for (let a = 0; a < arms; a++) {
    const baseAngle = (a / arms) * Math.PI * 2 + time * 0.14;
    ctx.strokeStyle = a % 7 === 0 ? hexToRgba(accent, 0.38) : hexToRgba(gold, 0.42);
    ctx.lineWidth = (a % 4 === 0 ? 2.1 : 1.3) * vScale;
    ctx.beginPath();
    for (let step = 0; step <= 44; step++) {
      const f = step / 44;
      const r = f * R * 0.96;
      const ang = baseAngle + f * twist + Math.sin(f * 5 - time * 0.8) * 0.12;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Luminous center pearl/orb
  const pearlR = (22 + audioLevel * 10 + 2 * Math.sin(time * 2.2)) * vScale;
  const pearl = ctx.createRadialGradient(cx, cy, 0, cx, cy, pearlR * 2.2);
  pearl.addColorStop(0, '#ffffff');
  pearl.addColorStop(0.35, hexToRgba(gold, 0.85));
  pearl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pearl;
  ctx.beginPath();
  ctx.arc(cx, cy, pearlR * 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Thin double circular border
  ctx.strokeStyle = hexToRgba(gold, 0.65);
  ctx.lineWidth = 1.8 * scale;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = hexToRgba(gold, 0.28);
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.07, 0, Math.PI * 2);
  ctx.stroke();

  // Orbiting white-gold dots along the outer perimeter
  for (let i = 0; i < 6; i++) {
    const orbAngle = time * 0.22 + (i / 6) * Math.PI * 2;
    const ox = cx + Math.cos(orbAngle) * R * 1.07;
    const oy = cy + Math.sin(orbAngle) * R * 1.07;
    ctx.fillStyle = '#fff9eb';
    ctx.shadowColor = gold;
    ctx.shadowBlur = 12 * scale;
    ctx.beginPath();
    ctx.arc(ox, oy, (i % 2 === 0 ? 5.5 : 3.5) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Timed cycling affirmations at lower center
  const slides = parseAffirmationSlides(project.script, freqProfile.affirmations);
  const slideDur = Math.max(3.5, project.duration / Math.max(1, slides.length));
  const slideIdx = Math.min(slides.length - 1, Math.floor(Math.max(0, time) / slideDur));
  const local = Math.max(0, time - slideIdx * slideDur);
  const fadeIn = Math.min(1, local / 0.75);
  const fadeOut = slideIdx === slides.length - 1 ? 1 : Math.min(1, (slideDur - local) / 0.65);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${46 * scale}px ${theme.serifFont}`;
  ctx.fillStyle = '#f6f0e4';
  const lines = slides[slideIdx].replace(/\*/g, '').split(/\n/).slice(0, 3);
  const baseY = h * 0.795;
  lines.forEach((ln, i) => {
    ctx.fillText(ln.trim(), cx, baseY + (i - (lines.length - 1) / 2) * 58 * scale, w * 0.82);
  });
  ctx.restore();

  // 4. Subtle bottom micro-footer & ZenWave watermark
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${21 * scale}px ${theme.sansFont}`;
  ctx.fillStyle = theme.mutedInk;
  ctx.fillText(project.ctaText.trim() || 'Headphones on · Volume low', cx, h * 0.892, w * 0.84);
  ctx.restore();

  drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom', opacity: 0.78 });
}
