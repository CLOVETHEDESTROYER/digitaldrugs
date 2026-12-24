import { drawReel, reelLook, reelText, type Look } from './reels.ts';
import { BRAND_THEMES, drawShortsBrand, type BrandTheme } from '../brandTheme.ts';
import { GATEWAY_CREDIT } from '../quantum.ts';
import type { ShortProject } from '../model.ts';
import { drawCtaBanner, drawHookBlock, drawKineticCaption } from '../typography.ts';
import { drawExplainerProp } from './props.ts';
import { sceneAt, type ExplainerScene, type TransitionKind } from './script.ts';
import { easeInOutCubic, handWrite, phase, sketchPath } from './sketch.ts';
import { BACKDROP_STYLE, backdropCanvas } from './textures.ts';

export const TRANSITION_SECONDS = 0.6;

function composite(
  ctx: CanvasRenderingContext2D, A: HTMLCanvasElement, B: HTMLCanvasElement,
  kind: TransitionKind, p: number, w: number, h: number, theme: BrandTheme,
) {
  const scaled = (img: HTMLCanvasElement, k: number) => {
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.drawImage(img, -w / 2, -h / 2); ctx.restore();
  };
  ctx.save();
  switch (kind) {
    case 'slide':
      ctx.drawImage(A, -p * w, 0); ctx.drawImage(B, (1 - p) * w, 0);
      break;
    case 'zoom':
      scaled(A, 1 + p * 0.3);
      ctx.globalAlpha = p; scaled(B, 0.82 + 0.18 * p);
      break;
    case 'iris': {
      ctx.drawImage(A, 0, 0);
      const r = p * Math.hypot(w, h) * 0.6;
      ctx.save(); ctx.beginPath(); ctx.arc(w / 2, h * 0.46, r, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
      ctx.strokeStyle = theme.accent; ctx.globalAlpha = 1 - p; ctx.lineWidth = Math.max(2, w / 300);
      ctx.beginPath(); ctx.arc(w / 2, h * 0.46, r, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'whip': {
      const off = p * w;
      ctx.drawImage(A, -off, 0); ctx.drawImage(B, w - off, 0);
      ctx.globalAlpha = 0.25 * Math.sin(p * Math.PI);
      ctx.drawImage(A, -off - w * 0.06, 0); ctx.drawImage(B, w - off + w * 0.06, 0);
      break;
    }
    default:
      ctx.drawImage(A, 0, 0); ctx.globalAlpha = p; ctx.drawImage(B, 0, 0);
  }
  ctx.restore();
}

/** Template D: Explainer — JSON-free scene timeline with textured paper, rigged props and transitions. */
export class ExplainerLayer {
  private a = document.createElement('canvas');
  private b = document.createElement('canvas');
  private actx = this.a.getContext('2d', { alpha: false })!;
  private bctx = this.b.getContext('2d', { alpha: false })!;

  private ensure(w: number, h: number) {
    if (this.a.width !== w || this.a.height !== h) {
      this.a.width = this.b.width = w;
      this.a.height = this.b.height = h;
    }
  }

  private drawScene(ctx: CanvasRenderingContext2D, scene: ExplainerScene, local: number, w: number, h: number, time: number, level: number, theme: BrandTheme, hooked: boolean, backdrop?: HTMLCanvasElement, look?: Look) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'transparent';
    if (look) return drawReel(ctx,look,scene,w,h,time,level,backdrop);
    ctx.drawImage(backdropCanvas(scene.backdrop, w, h), 0, 0);
    if (backdrop) {
      ctx.globalAlpha = .34;
      ctx.drawImage(backdrop, 0, 0);
      ctx.globalAlpha = 1;
    }
    const style = BACKDROP_STYLE[scene.backdrop];
    const s = Math.min(w / 1080, h / 1920);
    const cy = h * 0.46;
    const drift = 1 + 0.025 * Math.min(1, local / Math.max(1, scene.duration));
    ctx.save();
    ctx.translate(w / 2, cy); ctx.scale(drift, drift); ctx.translate(-w / 2, -cy);
    drawExplainerProp(ctx, scene, { w, h, s, cx: w / 2, cy, t: local, dur: scene.duration, time, level, theme, ink: style.ink, light: style.light });
    ctx.restore();
    if (scene.note) {
      const x = w * 0.08, y = h * (hooked ? 0.215 : 0.17), size = 48 * s;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-0.03);
      const width = handWrite(ctx, scene.note, 0, 0, size, style.ink, phase(local, 0.25, 0.8), 'left', w * 0.8);
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
      sketchPath(ctx, [[0, size * 0.62], [width + 10 * s, size * 0.55]], { seed: scene.index * 11 + 4, amp: 1.3 * s, progress: phase(local, 1.0, 0.5), time });
      ctx.restore();
    }
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, level: number, project: ShortProject, scenes: ExplainerScene[], total: number, backdrop?: HTMLCanvasElement) {
    const theme = BRAND_THEMES[project.theme];
    if (!scenes.length) {
      ctx.fillStyle = '#141312'; ctx.fillRect(0, 0, w, h);
      handWrite(ctx, 'Add a scene: > fork | charcoal | 6s', w / 2, h / 2, 44 * Math.min(w / 1080, h / 1920), '#efe6d2', 1, 'center', w * 0.86);
      return;
    }
    this.ensure(w, h);
    const { index, local } = sceneAt(scenes, time);
    const scene = scenes[index];
    const look = project.historicalSource ? undefined : reelLook(project.script);
    const hooked = index === 0 && !!project.hookText.trim();
    const fadeSeconds = Math.min(TRANSITION_SECONDS,scene.duration/2);
    if (index > 0 && scene.transition !== 'cut' && local < fadeSeconds) {
      const prev = scenes[index - 1];
      this.drawScene(this.actx, prev, time - prev.start, w, h, time, level, theme, false, backdrop, look);
      this.drawScene(this.bctx, scene, local, w, h, time, level, theme, hooked, backdrop, look);
      composite(ctx, this.a, this.b, scene.transition, easeInOutCubic(local / fadeSeconds), w, h, theme);
    } else {
      this.drawScene(ctx, scene, local, w, h, time, level, theme, hooked, backdrop, look);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;

    if (look) return reelText(ctx,look,scene,w,h,time,project,total);
    const s = Math.min(w / 1080, h / 1920);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(w * 0.06, h * 0.018, w * 0.88, 5 * s);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(w * 0.06, h * 0.018, w * 0.88 * Math.min(1, time / Math.max(0.1, total)), 5 * s);

    if (hooked) drawHookBlock(ctx, w, h, project.hookText, theme, time, { align: 'center', yRatio: project.historicalSource ? .163 : .1, size: 52, fadeIn: 0.4 });
    const last = index === scenes.length - 1;
    if (project.captions && scene.caption && scene.prop !== 'statement') {
      drawKineticCaption(ctx, w, h, { start: scene.start, end: last ? Math.max(scene.end, total) : scene.end, text: scene.caption }, time, theme, project.captionStyle, 0.745);
    }
    if (last && local > 0.8) drawCtaBanner(ctx, w, h, project.ctaText, project.ctaSubtext, theme, 0.872, phase(local, 0.8, 0.5));
    if (project.historicalSource === 'gateway-55515') {
      ctx.save();
      ctx.fillStyle = '#141312e8'; ctx.fillRect(w * .07, h * .112, w * .78, h * .039);
      ctx.fillStyle = '#fff7e7'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `500 ${26 * Math.min(w / 1080, h / 1080)}px ${theme.sansFont}`;
      ctx.fillText(GATEWAY_CREDIT, w * .46, h * .132, w * .73);
      ctx.restore();
    }
    drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom' });
  }
}
