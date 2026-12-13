import type { CinematicFrame } from '../core/CinematicRenderer';
import { StudioRenderer } from '../core/renderer';
import { restoreVisualDesign } from '../core/visualDesign';
import type { ShortPreparedAudio } from './audioMix';
import type { ShortProject } from './model';
import { sceneMoment, type SceneTimeline } from './sceneTimeline';

type Layer = ReturnType<typeof sceneMoment>['current'];

/** Only the two backgrounds in a dissolve need a GPU context. Text and figures stay sharp above them. */
export class ScenePlayer {
  private canvas = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D;
  private layers = new Map<number, { key: string; renderer: StudioRenderer }>();

  constructor(private w: number, private h: number) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;
  }

  draw(time: number, audio: ShortPreparedAudio | null, project: ShortProject, timeline: SceneTimeline, frame?: CinematicFrame) {
    const { current, previous, blend, transition } = sceneMoment(timeline, time, audio?.duration ?? project.duration);
    const { ctx, w, h } = this;
    for (const [id, layer] of this.layers) {
      if (id !== current.index && id !== previous?.index) {
        layer.renderer.dispose();
        this.layers.delete(id);
      }
    }

    const paint = ({ index, shot, progress, clock }: Layer, alpha: number, zoom = 0) => {
      const design = restoreVisualDesign(project.visualDesign);
      if (shot.palette) design.palette = shot.palette;
      const key = JSON.stringify([shot.visual, design]);
      let layer = this.layers.get(index);
      if (layer?.key !== key) {
        layer?.renderer.dispose();
        const renderer = new StudioRenderer(w, h, {
          id: project.id, title: '', subtitle: '', category: 'Shorts', fileName: '', timing: 'none', cues: [],
        }, {
          visual: shot.visual, visualDesign: design, storyScenes: false,
          rotation: { enabled: false, interval: 240, fade: 8, visuals: [shot.visual] },
          beat: project.beat, beatLevel: project.beatLevel, nature: '', natureLevel: 0,
          captions: false, branding: false, shape: project.shape, quality: project.quality, length: 'full',
        });
        layer = { renderer, key };
        this.layers.set(index, layer);
      }
      const image = layer.renderer.render(time, audio, { drawText: false, visualTime: clock, cinematicFrame: frame });
      const move = shot.camera;
      const amount = shot.intensity * .12;
      const scale = 1 + zoom + amount * (move === 'still' ? 0 : move === 'push' ? progress : move === 'pull' ? 1 - progress : 1);
      const dx = move === 'left' ? progress : move === 'right' ? 1 - progress :
        move === 'drift' ? .5 + .4 * Math.sin(progress * Math.PI) : .5;
      const dy = move === 'drift' ? .8 - progress * .6 : .5;
      ctx.globalAlpha = alpha;
      ctx.drawImage(image, -w * (scale - 1) * dx, -h * (scale - 1) * dy, w * scale, h * scale);
    };

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const dip = transition === 'dip';
    if (previous) paint(previous, dip ? Math.max(0, 1 - blend * 2) : 1, transition === 'zoom' ? blend * .14 : 0);
    paint(current, dip ? Math.max(0, 2 * blend - 1) : blend, transition === 'zoom' ? (1 - blend) * .14 : 0);
    ctx.globalAlpha = 1;
    return this.canvas;
  }

  dispose() {
    for (const layer of this.layers.values()) layer.renderer.dispose();
    this.layers.clear();
    this.canvas.width = this.canvas.height = 1;
  }
}
