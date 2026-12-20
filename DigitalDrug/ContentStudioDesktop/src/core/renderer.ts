import { blendVisuals, transitionColors, type LivePresentation } from './liveTransition';
import { EnvironmentRenderer } from './EnvironmentRenderer';
import { ImmersiveRenderer } from './ImmersiveRenderer';
import { CinematicRenderer, type CinematicFrame } from './CinematicRenderer';
import { CrystalRenderer } from './CrystalRenderer';
import { immersivePreset } from './immersivePresets';
import { isEnvironment, isCinematic, restoreVisualDesign, type VisualDesign } from './visualDesign';
import { drawBrand } from './branding';
import { BrandVisualRenderer } from './BrandVisualRenderer';
import { captionAt, type Recording, type Settings } from './model';
import type { PreparedAudio } from './audio';
import { visualRotationAt } from './visualRotation';
import type { VisualPreset } from '../env';
import { StoryVisualRenderer } from './storyVisuals';
import { drawStoryLayers } from './layeredStory';
export type AudioLevels = { timeByteArray: Uint8Array; timeByteArrayL: Uint8Array; timeByteArrayR: Uint8Array };

class VisualLayer {
  readonly canvas = document.createElement('canvas');
  private gl: WebGL2RenderingContext;
  private story?: StoryVisualRenderer | BrandVisualRenderer | ImmersiveRenderer | CrystalRenderer | CinematicRenderer | EnvironmentRenderer;
  private lastTime?: number;
  private engine?: ReturnType<typeof window.butterchurn.default.createVisualizer>;

  constructor(width: number, height: number, private visual: VisualPreset, private design: VisualDesign) {
    this.canvas.width = width; this.canvas.height = height;
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: visual.collection === 'brand' || (visual.engine === 'three' && !isEnvironment(visual.id)) });
    if (!gl) throw new Error('WebGL 2 is unavailable. Update your graphics driver and try again.');
    this.gl = gl;
    try {
      if (visual.engine === 'shader') this.story = new ImmersiveRenderer(this.canvas, gl, visual.id, design);
      else if (isCinematic(visual.id)) {
        this.story = isEnvironment(visual.id)
          ? new EnvironmentRenderer(this.canvas, gl, visual.id, design)
          : new CinematicRenderer(this.canvas, gl, visual.id, design);
      } else if (visual.engine === 'three') this.story = new CrystalRenderer(this.canvas, gl, design);
      else if (visual.collection === 'brand') this.story = new BrandVisualRenderer(this.canvas, gl);
      else if (visual.collection === 'story' || visual.collection === 'sacred') this.story = new StoryVisualRenderer(this.canvas, gl, visual.id);
      else {
        this.engine = window.butterchurn.default.createVisualizer(null, this.canvas, { width, height, meshWidth: design.detail === 'light' && visual.collection === 'immersive' ? 20 : 32, meshHeight: design.detail === 'light' && visual.collection === 'immersive' ? 16 : 24, pixelRatio: 1, textureRatio: 1 });
        this.engine.loadPreset(visual.engine === 'butterchurn' ? immersivePreset(visual.id, design) : visual.preset, 0);
      }
    } catch (error) { this.dispose(); throw error; }
  }
  render(time: number, levels: AudioLevels, delta: number, frame?: CinematicFrame) {
    this.story?.render(time, levels.timeByteArray, frame);
    if (this.engine && !(this.visual.collection === 'immersive' && this.lastTime === time)) {
      this.engine.render({ elapsedTime: delta * (this.visual.collection === 'immersive' ? this.design.speed : 1), audioLevels: levels });
    }
    this.lastTime = time;
  }
  dispose() {
    this.story?.dispose();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.canvas.width = this.canvas.height = 1;
  }
}

export class StudioRenderer {
  readonly output = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D;
  private layers = new Map<string, VisualLayer>();
  private left = new Uint8Array(1024);
  private right = new Uint8Array(1024);
  private lastVisualTime?: number;
  private renderScale = 1;
  rotating = false;
  rotationStatus?: string;
  constructor(private width: number, private height: number, private recording: Recording, private settings: Settings) {
    this.output.width = width; this.output.height = height;
    this.ctx = this.output.getContext('2d', { alpha: false })!;
  }
  render(time: number, audio: PreparedAudio | null, presentation?: { live?: LivePresentation; drawText?: boolean; delta?: number; levels?: AudioLevels; visualTime?: number; cinematicFrame?: CinematicFrame; story?: { recording: Recording; time: number } }) {
    const offset = audio ? Math.floor(time * audio.rate) : 0;
    let leftPower = 0, rightPower = 0;
    for (let i = 0; i < 1024; i++) {
      const l = audio?.background[0][offset + i] ?? 0;
      const r = audio?.background[1][offset + i] ?? 0;
      leftPower += l * l; rightPower += r * r;
      this.left[i] = Math.max(0, Math.min(255, Math.round(l * 127 + 128)));
      this.right[i] = Math.max(0, Math.min(255, Math.round(r * 127 + 128)));
    }
    // Pick a whole channel by power so opposite-phase stereo never cancels the analysis.
    const levels = presentation?.levels ?? { timeByteArray: leftPower >= rightPower ? this.left : this.right, timeByteArrayL: this.left, timeByteArrayR: this.right };
    const visualTime = presentation?.visualTime ?? time;
    const delta = presentation?.delta ?? (this.lastVisualTime === undefined ? 1 / 30 : Math.max(0, visualTime - this.lastVisualTime));
    this.lastVisualTime = visualTime;
    const catalog = window.ZenWavePresets;
    const transition = visualRotationAt(visualTime, this.settings.visual, this.settings.rotation, catalog.map(v => v.id));
    const live = presentation?.live;
    this.rotating = transition.from !== transition.to;
    if (live) {
      const title = (id: string) => catalog.find(v => v.id === id)?.title ?? id;
      this.rotationStatus = this.rotating
        ? title(transition.from) + ' → ' + title(transition.to) + ' · ' + Math.round(100 * transition.blend) + '%'
        : title(transition.from);
      if (live.scale !== this.renderScale) {
        this.renderScale = live.scale;
        for (const layer of this.layers.values()) layer.dispose();
        this.layers.clear();
      }
    }
    const required = new Set([transition.from, transition.to, ...(transition.warm ? [transition.warm] : [])]);
    // Keep at most two GPU engines alive, including an upcoming scene's warm-up.
    for (const [id, layer] of this.layers) {
      if (!required.has(id)) { layer.dispose(); this.layers.delete(id); }
    }
    for (const id of required) {
      let layer = this.layers.get(id);
      // These shaders derive every pixel from the clock. Compile once during
      // warm-up and resume drawing when the dissolve actually starts.
      if (layer && id === transition.warm && isEnvironment(id)) continue;
      if (!layer) {
        const design = restoreVisualDesign(this.settings.visualDesign);
        if (this.renderScale < 1) design.detail = 'light';
        layer = new VisualLayer(Math.round(this.width * this.renderScale), Math.round(this.height * this.renderScale),
          catalog.find(v => v.id === id)!, design);
        this.layers.set(id, layer);
      }
      layer.render(visualTime, levels, delta, presentation?.cinematicFrame);
    }
    const ctx = this.ctx, w = this.width, h = this.height;
    ctx.globalAlpha = 1;
    const from = this.layers.get(transition.from)!.canvas;
    const to = this.layers.get(transition.to)!.canvas;
    if (this.rotating && live?.flow) {
      blendVisuals(ctx, from, to, transition.blend, live.energy,
        ...transitionColors(transition.from, transition.to, restoreVisualDesign(this.settings.visualDesign)));
    } else {
      ctx.drawImage(from, 0, 0, w, h);
      if (this.rotating) {
        ctx.globalAlpha = transition.blend;
        ctx.drawImage(to, 0, 0, w, h);
        ctx.globalAlpha = 1;
      }
    }
    drawStoryLayers(ctx, presentation?.story?.recording ?? this.recording, presentation?.story?.time ?? time, this.settings.storyScenes !== false);
    if (presentation?.drawText === false) return this.output;
    const scale = Math.min(w / 1080, h / 1080);
    const shade = ctx.createLinearGradient(0, h * 0.60, 0, h);
    shade.addColorStop(0, 'transparent'); shade.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = shade; ctx.fillRect(0, h * 0.6, w, h * 0.4);
    ctx.textAlign = 'center'; ctx.fillStyle = '#f5f3ed';
    ctx.font = `500 ${32 * scale}px sans-serif`;
    ctx.fillText(this.recording.title.replace(/ Mantra$/i, '').toUpperCase(), w / 2, h * 0.075, w * 0.85);
    const caption = this.settings.captions ? captionAt(this.recording.cues, time) : '';
    if (caption) {
      ctx.font = `${84 * scale}px Georgia, serif`;
      const lines: string[] = []; let line = '';
      for (const word of caption.split(/\s+/)) {
        if (line && ctx.measureText(`${line} ${word}`).width > w * 0.80) { lines.push(line); line = word; }
        else line = line ? `${line} ${word}` : word;
      }
      if (line) lines.push(line);
      const lineHeight = 100 * scale;
      ctx.shadowColor = 'black'; ctx.shadowBlur = 8 * scale;
      lines.forEach((text, i) => ctx.fillText(text, w / 2, h * 0.77 + (i - (lines.length - 1) / 2) * lineHeight, w * 0.84));
      ctx.shadowBlur = 0;
    }
    if (this.settings.branding) {
      drawBrand(ctx,w,h);
    }
    return this.output;
  }
  dispose() {
    for (const layer of this.layers.values()) layer.dispose();
    this.layers.clear();
    this.output.width = this.output.height = 1;
  }
}
