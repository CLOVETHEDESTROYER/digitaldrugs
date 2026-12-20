import { brandMark } from '../core/branding.ts';

export type BrandThemeId = 'obsidian' | 'cosmic' | 'sanctuary';
export type SafeZonePlatform = 'off' | 'tiktok' | 'shorts' | 'reels';

export type BrandTheme = {
  id: BrandThemeId;
  title: string;
  description: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  vignette: string;
  ink: string;
  mutedInk: string;
  accent: string;
  zenCyan: string;
  zenViolet: string;
  pillBg: string;
  pillBorder: string;
  starTint: string;
  starDensity: number;
  serifFont: string;
  sansFont: string;
};

export const BRAND_THEMES: Record<BrandThemeId, BrandTheme> = {
  obsidian: {
    id: 'obsidian',
    title: 'ZenWave Obsidian',
    description: 'Pure OLED black with high-contrast serif & luminous ZenWave glow',
    bgTop: '#000000',
    bgMid: '#03050a',
    bgBottom: '#000000',
    vignette: 'rgba(0,0,0,0.82)',
    ink: '#f6f3eb',
    mutedInk: '#a8b2c4',
    accent: '#e8c98e',
    zenCyan: '#34e7ff',
    zenViolet: '#9863ff',
    pillBg: 'rgba(10, 13, 20, 0.88)',
    pillBorder: 'rgba(232, 201, 142, 0.28)',
    starTint: '#dce8ff',
    starDensity: 0.45,
    serifFont: '"Cormorant Garamond", "Playfair Display", Georgia, "Times New Roman", serif',
    sansFont: '"Space Grotesk", Inter, "Segoe UI", -apple-system, sans-serif',
  },
  cosmic: {
    id: 'cosmic',
    title: 'ZenWave Cosmic Indigo',
    description: 'Deep midnight indigo radial aura with drifting starfield & gold accents',
    bgTop: '#050814',
    bgMid: '#0c1328',
    bgBottom: '#040711',
    vignette: 'rgba(3, 6, 16, 0.84)',
    ink: '#f7f4ec',
    mutedInk: '#b7c2dc',
    accent: '#f0cc80',
    zenCyan: '#4be8ff',
    zenViolet: '#a777ff',
    pillBg: 'rgba(8, 12, 26, 0.88)',
    pillBorder: 'rgba(75, 232, 255, 0.28)',
    starTint: '#e6eeff',
    starDensity: 1,
    serifFont: '"Cormorant Garamond", "Playfair Display", Georgia, "Times New Roman", serif',
    sansFont: '"Space Grotesk", Inter, "Segoe UI", -apple-system, sans-serif',
  },
  sanctuary: {
    id: 'sanctuary',
    title: 'ZenWave Sanctuary',
    description: 'Calm obsidian-emerald backdrop with sage & warm gold contrast',
    bgTop: '#030a0a',
    bgMid: '#091819',
    bgBottom: '#020708',
    vignette: 'rgba(2, 8, 9, 0.84)',
    ink: '#f2f5ee',
    mutedInk: '#adc0b8',
    accent: '#e8cb8e',
    zenCyan: '#4de2c5',
    zenViolet: '#9bb5ff',
    pillBg: 'rgba(7, 17, 17, 0.88)',
    pillBorder: 'rgba(182, 210, 177, 0.30)',
    starTint: '#d8f5ea',
    starDensity: 0.65,
    serifFont: '"Cormorant Garamond", "Playfair Display", Georgia, "Times New Roman", serif',
    sansFont: '"Space Grotesk", Inter, "Segoe UI", -apple-system, sans-serif',
  },
};

export function drawThemeBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, theme: BrandTheme, accentGlow?: string, glowY = 0.5) {
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, theme.bgTop);
  base.addColorStop(0.52, theme.bgMid);
  base.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  if (accentGlow) {
    const aura = ctx.createRadialGradient(w * 0.5, h * glowY, 0, w * 0.5, h * glowY, Math.max(w, h) * 0.52);
    aura.addColorStop(0, accentGlow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);
  }
}

export function drawShortsBrand(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: BrandTheme,
  options: { enabled: boolean; handle: string; position?: 'bottom' | 'top-right'; opacity?: number } = { enabled: true, handle: '@zenwave' },
) {
  if (!options.enabled) return;
  const scale = Math.min(w / 1080, h / 1080);
  const opacity = options.opacity ?? 0.88;
  const mark = brandMark();
  const handle = options.handle.trim();

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.textBaseline = 'middle';

  if (options.position === 'top-right') {
    const icon = 38 * scale;
    const x = w * 0.92 - icon;
    const y = h * 0.065;
    if (mark?.complete && mark.naturalWidth) ctx.drawImage(mark, x, y - icon / 2, icon, icon);
    if (handle) {
      ctx.font = `500 ${22 * scale}px ${theme.sansFont}`;
      ctx.fillStyle = theme.mutedInk;
      ctx.textAlign = 'right';
      ctx.fillText(handle, x - 12 * scale, y);
    }
    ctx.restore();
    return;
  }

  const icon = 44 * scale;
  const label = handle ? `Z E N W A V E  ·  ${handle}` : 'Z E N W A V E';
  ctx.font = `500 ${21 * scale}px ${theme.sansFont}`;
  const labelWidth = Math.min(w * 0.65, ctx.measureText(label).width);
  const gap = 12 * scale;
  const totalWidth = icon + gap + labelWidth;
  const x = (w - totalWidth) / 2;
  const y = h * 0.942;

  if (mark?.complete && mark.naturalWidth) ctx.drawImage(mark, x, y - icon / 2, icon, icon);
  ctx.fillStyle = theme.ink;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + icon + gap, y, labelWidth);
  ctx.restore();
}

function safeInsets(platform: SafeZonePlatform) {
  const top = platform === 'tiktok' ? 0.11 : platform === 'shorts' ? 0.12 : 0.13;
  const bottom = platform === 'tiktok' ? 0.22 : platform === 'shorts' ? 0.21 : 0.23;
  const right = platform === 'tiktok' ? 0.14 : 0.13;
  const left = 0.055;

  return { top, bottom, right, left };
}

// Chakra artwork occupies the middle 92% vertically. Keep circles round
// and leave the full-bleed backdrop untouched.
export function frameChakra(ctx: CanvasRenderingContext2D, w: number, h: number, platform: SafeZonePlatform) {
  if (platform === 'off' || w >= h) return;
  const { top, bottom, right, left } = safeInsets(platform);
  const scale = Math.min(1 - left - right, (1 - top - bottom) / .92);
  ctx.translate(w * (1 + left - right - scale) / 2, h * (1 + top - bottom - scale) / 2);
  ctx.scale(scale, scale);
}

export function drawSafeZoneGuides(ctx: CanvasRenderingContext2D, w: number, h: number, platform: SafeZonePlatform) {
  if (platform === 'off') return;
  const scale = Math.min(w / 1080, h / 1080);
  const { top, bottom, right, left } = safeInsets(platform);
  ctx.save();
  // Shade UI occlusion zones lightly so creator sees where platform buttons/captions sit.
  ctx.fillStyle = 'rgba(255, 110, 90, 0.12)';
  ctx.fillRect(0, 0, w, h * top);
  ctx.fillRect(0, h * (1 - bottom), w, h * bottom);
  ctx.fillRect(w * (1 - right), h * top, w * right, h * (1 - top - bottom));
  ctx.fillRect(0, h * top, w * left, h * (1 - top - bottom));

  ctx.strokeStyle = 'rgba(246, 195, 140, 0.8)';
  ctx.lineWidth = Math.max(1.5, 2 * scale);
  ctx.setLineDash([10 * scale, 8 * scale]);
  ctx.strokeRect(w * left, h * top, w * (1 - left - right), h * (1 - top - bottom));
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(246, 195, 140, 0.92)';
  ctx.font = `600 ${20 * scale}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${platform.toUpperCase()} SAFE ZONE (PREVIEW ONLY)`, w * left + 12 * scale, h * top + 10 * scale);
  ctx.restore();
}
