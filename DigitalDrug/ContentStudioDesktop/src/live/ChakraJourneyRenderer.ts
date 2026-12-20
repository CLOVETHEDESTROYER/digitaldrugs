import { EnvironmentRenderer } from '../core/EnvironmentRenderer';
import { isEnvironment, restoreVisualDesign } from '../core/visualDesign';
import { chakraFigureY, drawChakraFigure, loadChakraFigure } from '../core/chakraFigure';
import { drawBrand } from '../core/branding';
import { CHAKRAS } from './soundPlan';
import { chakraOrder, chakraToneEvents, chakraJourneyMoment, CHAKRA_COLORS, CHAKRA_HEIGHTS } from './chakraJourney';
import type { LiveSession } from './model';

export class ChakraJourneyRenderer {
  private background?: { key: string; renderer: EnvironmentRenderer; gl: WebGL2RenderingContext };
  private releaseBackground() {
    if (!this.background) return;
    this.background.renderer.dispose();
    this.background.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.background = undefined;
  }
  private symbols: HTMLCanvasElement[];
  constructor(private art: HTMLImageElement) {
    this.symbols = CHAKRA_HEIGHTS.map(height => {
      const sprite = document.createElement('canvas'); sprite.width = sprite.height = 192;
      const ctx = sprite.getContext('2d')!;
      ctx.drawImage(art, 512 - 96, height * 1536 - 96, 192, 192, 0, 0, 192, 192);
      const mask = ctx.createRadialGradient(96, 96, 68, 96, 96, 94);
      mask.addColorStop(0, '#fff'); mask.addColorStop(1, '#ffffff00');
      ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = mask; ctx.fillRect(0, 0, 192, 192);
      return sprite;
    });
  }
  private drawWormhole(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, motion: number, color: string, light: boolean) {
    const t = time * motion, cx = w * (.5 + .035 * Math.sin(t * .07)), cy = h * (.47 + .02 * Math.cos(t * .09));
    const extent = Math.hypot(w, h) * .7;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    // Finite perspective rings and twisted spokes give the same forward-flight
    // feeling as our space scenes, without allocating another WebGL renderer.
    for (let ring = 0; ring < 36; ring += light ? 2 : 1) {
      const depth = ((ring / 36 + t * .016) % 1), radius = 14 + depth ** 2.5 * extent;
      ctx.globalAlpha = Math.sin(depth * Math.PI) * .32;
      ctx.strokeStyle = ring % 3 === 0 ? color : ring % 3 === 1 ? '#536ad5' : '#9966cc';
      ctx.lineWidth = .6 + depth * 1.4; ctx.beginPath();
      for (let j = 0; j <= 80; j++) {
        const a = j / 80 * Math.PI * 2, ripple = 1 + .06 * Math.sin(a * 5 + depth * 11 - t * .11);
        const theta = a + depth * 2 + t * .035;
        const x = cx + Math.cos(theta) * radius * ripple, y = cy + Math.sin(theta) * radius * ripple * 1.25;
        if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
    }
    for (let spoke = 0; spoke < 16; spoke += light ? 2 : 1) {
      ctx.globalAlpha = .13; ctx.strokeStyle = '#93a2ed'; ctx.lineWidth = .8; ctx.beginPath();
      for (let j = 0; j <= 48; j++) {
        const d = j / 48, r = 14 + d ** 2.5 * extent, a = spoke / 16 * Math.PI * 2 + d * 2 + t * .035;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 1.25;
        if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < (light ? 32 : 70); i++) {
      const d = (i * .6180339 + t * .012) % 1, a = i * 2.39996 + t * .008, r = 20 + d ** 2 * extent;
      ctx.globalAlpha = Math.sin(d * Math.PI) * .55; ctx.strokeStyle = '#cad4ff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.25);
      ctx.lineTo(cx + Math.cos(a) * (r + 2 + d * 9), cy + Math.sin(a) * (r + 2 + d * 9) * 1.25); ctx.stroke();
    }
    ctx.restore();
    const shade = ctx.createRadialGradient(cx, cy, 0, cx, cy, extent);
    shade.addColorStop(0, '#02050c66'); shade.addColorStop(.55, '#02050c22'); shade.addColorStop(1, '#02050cf0');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
  }
  static async load() {
    return new ChakraJourneyRenderer(await loadChakraFigure());
  }
  draw(canvas: HTMLCanvasElement, time: number, session: LiveSession, playing: boolean, toneDuration: (id: string) => number, finished = false, renderScale = 1) {
    const ctx = canvas.getContext('2d', { alpha: false })!, fullW = canvas.width, fullH = canvas.height;
    ctx.reset();
    const w = fullW * (1 - session.layout.right / 100), h = fullH * (1 - session.layout.bottom / 100), scale = w / 720;
    const current = chakraJourneyMoment(time, session.chakraCues.interval, session.chakraJourney);
    const guided = session.chakraJourney.mode === 'guided';
    const motion = session.chakraJourney.motion ?? .65;
    const color = CHAKRA_COLORS[current.index], chakra = CHAKRAS[current.index];
    const bg = ctx.createRadialGradient(w / 2, h * .52, 0, w / 2, h * .52, h * .7);
    bg.addColorStop(0, '#111126'); bg.addColorStop(1, '#02050c'); ctx.fillStyle = bg; ctx.fillRect(0, 0, fullW, fullH);
    const light = renderScale < 1 || session.settings.visualDesign?.detail === 'light';
    const scene = session.chakraJourney.background;
    if (isEnvironment(scene)) {
      const design = restoreVisualDesign(session.settings.visualDesign);
      design.movement = motion;
      if (light) design.detail = 'light';
      const key = JSON.stringify([scene, design, w, h, renderScale]);
      if (this.background?.key !== key) {
        this.releaseBackground();
        const surface = document.createElement('canvas');
        surface.width = Math.round(w * renderScale);
        surface.height = Math.round(h * renderScale);
        const gl = surface.getContext('webgl2', { alpha: false, antialias: false });
        if (!gl) throw new Error('WebGL 2 is unavailable. Choose the quiet chakra background.');
        this.background = { key, gl, renderer: new EnvironmentRenderer(surface, gl, scene, design) };
      }
      ctx.globalAlpha = scene === 'cinematic-nebula' ? .29 : .42;
      ctx.drawImage(this.background.renderer.render(time), 0, 0, w, h);
      ctx.globalAlpha = 1;
    } else {
      this.releaseBackground();
      if (scene !== 'still') this.drawWormhole(ctx, w, h, time, motion, color, light);
    }
    const width = Math.min(w * .96, h * (guided ? .52 : .65) * 1024 / 1190), height = width * 1190 / 1024;
    const rect = { x: (w - width) / 2, y: h * .19 + Math.sin(time * .3) * 2 * scale * motion, width, height };
    const nodeY = (i: number) => rect.y + chakraFigureY(i) * rect.height;
    const x = w / 2, y = nodeY(current.index), nextY = nodeY(current.nextIndex);
    const event = session.chakraJourney.mode ? chakraToneEvents(time, session.chakraCues.interval, session.chakraJourney).find(e => time >= e.at && time < e.at + Math.min(toneDuration(current.id), e.duration ?? Infinity)) : undefined;
    const eventTone = !!event;
    const active = !guided || current.stage === 'chakra' || (current.stage === 'opening' && !!eventTone);
    const tone = playing && active && (session.chakraJourney.mode ? eventTone : current.phase < Math.min(toneDuration(current.id), session.chakraCues.interval - .05));
    const pulse = .5 - .5 * Math.cos(time * motion * Math.PI / 2.8);
    const age = event ? time - event.at : current.phase;
    const radiant = session.chakraJourney.form === 'radiant';
    const waiting = guided && current.stage === 'chakra' && current.phase < (session.chakraJourney.entryDelay ?? 2);
    if (radiant) {
      drawChakraFigure(ctx, x, rect.y, width, {
        time, motion, light, index: current.index, next: current.nextIndex, active: active && !waiting,
        travel: guided && (current.stage !== 'chakra' || current.index === 6) ? 0 : current.travel,
        together: current.stage === 'integration',
        toneAge: active && (session.chakraJourney.mode ? eventTone : tone) ? age : undefined,
      });
    } else {
      ctx.save(); ctx.globalAlpha = .7; ctx.globalCompositeOperation = 'screen'; ctx.drawImage(this.art, 0, 150, 1024, 1190, rect.x, rect.y, rect.width, rect.height); ctx.restore();
      const hit = tone ? Math.exp(-age / 1.4) : 0;
      const bloom = 1.08 + motion * (hit * .85 + (tone ? .09 * Math.sin(age * 1.8) : 0));
      const radius = width * (.085 + .008 * pulse) * bloom;
      ctx.save(); ctx.globalAlpha = active ? 1 : .15;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.3);
      halo.addColorStop(0, color + (tone ? '69' : '32')); halo.addColorStop(1, color + '00');
      ctx.fillStyle = halo; ctx.fillRect(x - radius * 2.3, y - radius * 2.3, radius * 4.6, radius * 4.6);
      const entryDelay = guided ? session.chakraJourney.entryDelay ?? 2 : 0;
      const arriving = current.step > 0 && tone && current.phase >= entryDelay && current.phase < entryDelay + 1.3;
      const order = chakraOrder(session.chakraJourney, CHAKRAS.map(c => c.id));
      const previous = CHAKRAS.findIndex(c => c.id === order[(current.step - 1 + order.length) % order.length]);
      const travelPhase = Math.min(1, Math.max(0, (current.phase - entryDelay) / 1.3));
      const eased = travelPhase * travelPhase * (3 - 2 * travelPhase);
      const symbolY = arriving && motion > 0 ? nodeY(previous) + (y - nodeY(previous)) * eased : y;
      const spriteSize = width * 192 / 1024 * bloom;
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.translate(x, symbolY);
      ctx.rotate(Math.sin(time * .16) * .045 * motion);
      ctx.globalAlpha = active ? 1 : .2;
      ctx.drawImage(this.symbols[current.index], -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize); ctx.restore();
      if (tone && age < 2.8 && motion > 0) {
        ctx.save(); ctx.globalAlpha = (1 - age / 2.8) * .6 * motion; ctx.strokeStyle = color; ctx.lineWidth = 2 * scale;
        ctx.beginPath(); ctx.arc(x, symbolY, width * (.07 + age * .055) , 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      for (let i = 0; i < 14; i++) {
        const progress = (time * motion * .035 + i / 14) % 1;
        const along = current.upward ? progress : 1 - progress;
        ctx.fillStyle = `rgba(244,216,157,${Math.sin(progress * Math.PI) * .38})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(progress * 16 + time * motion * .15) * 3 * scale, nodeY(0) + (nodeY(6) - nodeY(0)) * along, 1.3 * scale, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save(); ctx.translate(x, y); ctx.rotate(time * motion * .12);
      ctx.strokeStyle = color; ctx.globalAlpha = tone ? .7 : .32; ctx.lineWidth = 1.4 * scale;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * .7, radius * .7, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.ellipse(0, -radius * .64, radius * .12, radius * .25, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      // A travelling light connects the current centre to the next; the destination
      // becomes fully illuminated exactly when its corresponding recording starts.
      const travellingY = y + (nextY - y) * current.travel;
      const beam = ctx.createLinearGradient(x, y, x, nextY);
      beam.addColorStop(0, color + '88'); beam.addColorStop(1, CHAKRA_COLORS[current.nextIndex] + '33');
      ctx.strokeStyle = beam; ctx.lineWidth = 2 * scale; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, travellingY); ctx.stroke();
      ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 16 * scale; ctx.fillStyle = '#fff6da';
      ctx.beginPath(); ctx.arc(x, travellingY, (3 + pulse * 2) * scale, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.restore();
    }
    if (session.chakraJourney.captions) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#e8c98e'; ctx.font = `${30 * scale}px Georgia,serif`;
      ctx.fillText(guided ? 'CHAKRA RITUAL' : session.chakraJourney.mode === 'focus' ? 'CHAKRA FOCUS' : 'CHAKRA JOURNEY', x, h * .075, w * .86);
      ctx.fillStyle = '#bfc6d9'; ctx.font = `${(radiant ? 20 : 17) * scale}px sans-serif`;
      ctx.fillText(guided ? '20 minutes · a little space to be' : 'A quiet journey, one tone at a time', x, h * .113, w * .86);
      ctx.fillStyle = color; ctx.font = `${(radiant ? 36 : 32) * scale}px Georgia,serif`;
      ctx.fillText(active ? chakra.title : current.stage === 'opening' ? 'Settle in' : current.stage === 'integration' ? 'Whole-body awareness' : 'Return gently', x, h * .155, w * .86);
      ctx.fillStyle = '#e2d5bb'; ctx.font = `${(radiant ? 23 : 20) * scale}px sans-serif`;
      const direction = current.upward ? 'Ascending' : 'Descending';
      const status = waiting ? 'Breathe gently' : tone ? 'Tone playing' : 'Let the sound settle';
      const action = session.chakraJourney.mode === 'focus' || (guided && current.stage !== 'chakra') ? 'Rest here' : direction;
      ctx.fillText(playing ? `${action} · ${status}` : finished ? 'Ritual complete · thank you for joining' : 'Paused · press Play when ready', x, h * .89, w * .88);
      ctx.fillStyle = '#aab6ce'; ctx.font = `${(radiant ? 20 : 16) * scale}px sans-serif`;
      ctx.fillText(guided ? `${finished ? 20 : Math.floor(current.ritualTime / 60)}:${String(finished ? 0 : Math.floor(current.ritualTime % 60)).padStart(2, '0')} / 20:00` : session.chakraJourney.mode === 'focus' ? 'Stay with this centre · breathe naturally' : `Next: ${CHAKRAS[current.nextIndex].title.split(' · ')[0]} · ${Math.ceil(current.remaining)}s · cycle ${current.cycle}`, x, h * .925, w * .88);
      if (guided) {
        // Fit the entire prompt between the figure and the progress dots, including on cropped LIVE layouts.
        const shade = ctx.createLinearGradient(0, h * .7, 0, h * .86);
        shade.addColorStop(0, 'transparent');
        shade.addColorStop(.25, '#02050ce0');
        shade.addColorStop(.75, '#02050ce0');
        shade.addColorStop(1, 'transparent');
        ctx.fillStyle = shade;
        ctx.fillRect(0, h * .7, w, h * .16);
        const words = current.prompt.split(' ');
        let font = 24 * scale;
        let lines: string[];
        do {
          ctx.font = `${font}px sans-serif`;
          lines = [];
          let line = '';
          for (const word of words) {
            const next = line ? line + ' ' + word : word;
            if (line && ctx.measureText(next).width > w * .9) {
              lines.push(line);
              line = word;
            } else line = next;
          }
          lines.push(line);
          if (lines.length * font * 1.27 <= h * .123 || font <= 1) break;
          font *= .94;
        } while (true);
        ctx.fillStyle = '#f1eada';
        lines.forEach((text, i) => ctx.fillText(text, x, h * .776 + (i - (lines.length - 1) / 2) * font * 1.27 + font * .34));
      }
    }
    for (let i = 0; i < 7; i++) {
      const lit = current.stage === 'integration' || (active && i === current.index);
      ctx.fillStyle = CHAKRA_COLORS[i] + (lit ? 'ff' : '55');
      ctx.beginPath();
      ctx.arc(x + (i - 3) * 23 * scale, h * (guided ? .85 : .845), (lit ? 5 : 3) * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    if (session.settings.branding) drawBrand(ctx,w,h,.975);
    if (session.guides) { ctx.strokeStyle = '#f6c38c'; ctx.setLineDash([8, 6]); ctx.strokeRect(w * .04, h * .03, w * .92, h * .94); ctx.setLineDash([]); }
  }
  dispose() { this.releaseBackground(); this.symbols.forEach(sprite => { sprite.width = sprite.height = 1; }); }
}
