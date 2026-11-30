import { BEATS, type Settings } from '../core/model.ts';

const THEMES = {
  delta: { name: 'Delta', caption: 'Wind-down & quiet rest' },
  theta: { name: 'Theta', caption: 'Meditation & reflective listening' },
  alpha: { name: 'Alpha', caption: 'Calm, attentive listening' },
};

export function beatInfo(settings: Settings, ambientLevel: number) {
  if (settings.beat === 'off' || settings.beatLevel <= 0 || ambientLevel <= 0) return null;
  const [left, right] = BEATS[settings.beat];
  return { ...THEMES[settings.beat], frequency: right - left, left, right };
}

export function beatPopupOpacity(seconds: number) {
  const phase = Math.max(0, seconds) % 60;
  if (phase >= 12) return 0;
  return Math.min(1, phase, 12 - phase);
}

export function drawBeatPopup(ctx: CanvasRenderingContext2D, width: number, height: number, settings: Settings, ambientLevel: number, seconds: number) {
  const info = beatInfo(settings, ambientLevel);
  const opacity = beatPopupOpacity(seconds);
  if (!info || opacity <= 0) return;
  const scale = width / 720;
  const cardWidth = width * .88, cardHeight = 126 * scale;
  const x = (width - cardWidth) / 2, y = height * .23;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = 'rgba(7,15,18,.82)';
  ctx.strokeStyle = 'rgba(197,221,195,.32)';
  ctx.lineWidth = scale;
  ctx.beginPath();
  ctx.roundRect(x, y, cardWidth, cardHeight, 18 * scale);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f6f5ee';
  ctx.font = `500 ${38 * scale}px sans-serif`;
  ctx.fillText(`${info.frequency} Hz · ${info.name}`, width / 2, y + 52 * scale, cardWidth * .9);
  ctx.fillStyle = '#d2dfd1';
  ctx.font = `${23 * scale}px sans-serif`;
  ctx.fillText(info.caption, width / 2, y + 91 * scale, cardWidth * .9);
  ctx.restore();
}
