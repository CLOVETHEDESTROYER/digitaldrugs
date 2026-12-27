import {delivery} from './voice';
import type {SpokenScene} from './sync';
import {expression} from './emotion';
import {drawRig,natural} from './acting';
import {planePose,getLayers,drawPlane} from './depth';
import {atmosphere,sceneEffect,type Cinema} from './cinema';
import { frameKey } from '../storyArt';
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

  private drawScene(ctx: CanvasRenderingContext2D, scene: SpokenScene, local: number, w: number, h: number, time: number, level: number, theme: BrandTheme, hooked: boolean, backdrop?: HTMLCanvasElement, look?: Look, art?: HTMLImageElement, cinema?:Cinema, previous?:ExplainerScene) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'transparent';
    if (look) {
      const progress = Math.max(0,Math.min(1,local/scene.duration));
      const shot = cinema?.shots[scene.index];
      const camera = shot?.camera ?? cinema?.camera ?? 'still';
      const pose = (plane:-1|0|1)=>{
        const target=planePose(camera,scene.index,progress,cinema?.movement??0,cinema?.depth??0,plane);
        if(!previous||!cinema)return target;
        const from=planePose(cinema.shots[previous.index]?.camera??cinema.camera,previous.index,1,cinema.movement,cinema.depth,plane);
        const blend=easeInOutCubic(local/Math.min(TRANSITION_SECONDS,scene.duration/2));
        return {x:from.x+(target.x-from.x)*blend,y:from.y+(target.y-from.y)*blend,zoom:from.zoom+(target.zoom-from.zoom)*blend};
      };
      const base=cinema?cinema.acting??natural:undefined;
      const acting=base&&scene.voice?{...base,voice:delivery(scene,time)}:base;
      const face=expression(scene,time,shot?.mood??cinema?.mood??"neutral");
      const prepared = art && cinema ? getLayers(art) : undefined;
      const animate=prepared?.rig && acting && ((acting.lips&&acting.voice&&prepared.rig.mouth)|| (acting.strength && (prepared.rig.poses||acting.head||acting.blinking||acting.breathing||(acting.preparedWind&&(acting.hair||acting.cloth)))));
      const layers=cinema?.depth||animate?prepared:undefined;
      if (layers) {
        drawPlane(ctx,layers.background,pose(-1),w,h);
        if(layers.rig&&acting&&animate)drawRig(ctx,layers.rig,pose(0),w,h,time,acting,face);
        else drawPlane(ctx,layers.subject,pose(0),w,h);
        if(layers.foreground)drawPlane(ctx,layers.foreground,pose(1),w,h);
      } else if (art) {
        const zoom = 1+.065*(scene.index%2 ? 1-progress : progress);
        drawPlane(ctx,art,cinema?pose(0):{zoom,x:(1-zoom)/2,y:(1-zoom)/2},w,h);
      } else if (cinema?.depth) {
        drawReel(ctx,look,scene,w,h,time,level,backdrop,{far:pose(-1),subject:pose(0),near:pose(1)},acting,face);
      } else {
        ctx.save();
        if(cinema){
          const p=pose(0);
          ctx.translate(w*p.x,h*p.y);ctx.scale(p.zoom,p.zoom);
        }
        drawReel(ctx,look,scene,w,h,time,level,backdrop,undefined,acting,face);
        ctx.restore();
      }
      if (cinema) {
        const effect=shot?.effect ?? cinema.effect;
        atmosphere(ctx,effect==='auto'?sceneEffect(scene):effect,time,w,h,cinema.intensity);
      }
      if (art) {
        const shade=ctx.createLinearGradient(0,0,0,h);
        shade.addColorStop(0,'#070717dd'); shade.addColorStop(.4,'#07071700');
        shade.addColorStop(.58,'#07071711'); shade.addColorStop(.78,'#070717cc'); shade.addColorStop(1,'#070717ee');
        ctx.fillStyle=shade; ctx.fillRect(0,0,w,h);
      }
      return;
    }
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

  render(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, level: number, project: ShortProject, scenes: ExplainerScene[], total: number, backdrop?: HTMLCanvasElement, frames?: Map<string,HTMLImageElement>) {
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
    const motion=project.cinema?.enabled?project.cinema:undefined;
    const hooked = index === 0 && !!project.hookText.trim();
    const fadeSeconds = Math.min(TRANSITION_SECONDS,scene.duration/2);
    // Keep one speaking face on screen during fades between shots of the same portrait.
    const continuous=index>0 && look==='storyteller' && scene.transition==='fade' && local<fadeSeconds &&
      !frames?.has(frameKey(scene,project.shape)) && !frames?.has(frameKey(scenes[index-1],project.shape));
    if(continuous){
      this.drawScene(ctx,scene,local,w,h,time,level,theme,hooked,backdrop,look,undefined,motion,scenes[index-1]);
    } else if (index > 0 && scene.transition !== 'cut' && local < fadeSeconds) {
      const prev = scenes[index - 1];
      this.drawScene(this.actx, prev, time - prev.start, w, h, time, level, theme, false, backdrop, look, frames?.get(frameKey(prev,project.shape)),motion);
      this.drawScene(this.bctx, scene, local, w, h, time, level, theme, hooked, backdrop, look, frames?.get(frameKey(scene,project.shape)),motion);
      composite(ctx, this.a, this.b, scene.transition, easeInOutCubic(local / fadeSeconds), w, h, theme);
    } else {
      this.drawScene(ctx, scene, local, w, h, time, level, theme, hooked, backdrop, look, frames?.get(frameKey(scene,project.shape)),motion);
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
