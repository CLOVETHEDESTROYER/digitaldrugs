import { captionAt, type Recording, type Settings } from './model';
import type { PreparedAudio } from './audio';
export type AudioLevels = { timeByteArray: Uint8Array; timeByteArrayL: Uint8Array; timeByteArrayR: Uint8Array };

export class StudioRenderer {
  readonly output: HTMLCanvasElement;
  private gpu: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private ctx: CanvasRenderingContext2D;
  private engine: ReturnType<typeof window.butterchurn.default.createVisualizer>;
  private left = new Uint8Array(1024);
  private right = new Uint8Array(1024);
  constructor(private width: number, private height: number, private recording: Recording, private settings: Settings) {
    this.gpu = document.createElement('canvas'); this.output = document.createElement('canvas');
    this.gpu.width = this.output.width = width; this.gpu.height = this.output.height = height;
    const gl = this.gpu.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) throw new Error('WebGL 2 is unavailable. Update your graphics driver and try again.');
    this.gl = gl;
    this.ctx = this.output.getContext('2d', { alpha: false })!;
    const visual = window.ZenWavePresets.find(item => item.id === settings.visual) ?? window.ZenWavePresets[0];
    this.engine = window.butterchurn.default.createVisualizer(null, this.gpu, { width, height, meshWidth: 32, meshHeight: 24, pixelRatio: 1, textureRatio: 1 });
    this.engine.loadPreset(visual.preset, 0);
  }
  render(time: number, audio: PreparedAudio | null, presentation?: { drawText?: boolean; delta?: number; levels?: AudioLevels }) {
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
    this.engine.render({ elapsedTime: presentation?.delta ?? 1 / 30, audioLevels: presentation?.levels ?? { timeByteArray: leftPower >= rightPower ? this.left : this.right, timeByteArrayL: this.left, timeByteArrayR: this.right } });
    const ctx = this.ctx, w = this.width, h = this.height;
    ctx.drawImage(this.gpu, 0, 0);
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
      ctx.font = `${27 * scale}px sans-serif`;
      ctx.fillText('Z E N W A V E', w / 2, h * 0.94);
    }
    return this.output;
  }
  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.gpu.width = this.output.width = 1; }
}
