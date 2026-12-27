import { quantumShortPreset } from '../shorts/model';
import { compileQuantum, quantumPreset, type QuantumSettings } from '../shorts/quantum';
import { drawQuantumOverlay, quantumLayout } from '../shorts/templates/cinematicQuantum';
import type { LiveSession } from './model';

export class LivePractice {
  private project = quantumShortPreset('practice');
  private timeline: ReturnType<typeof compileQuantum>;
  constructor(
    readonly settings: QuantumSettings,
    private session: LiveSession,
  ) {
    Object.assign(this.project, {
      quantum: settings,
      title: quantumPreset(settings.presetId)?.title ?? 'Number practice',
      duration: 30,
      branding: false,
      captions: true,
      visualDesign: session.settings.visualDesign,
    });
    this.timeline = compileQuantum(this.project);
  }
  get title() {
    return this.project.title + ' · ' + this.timeline.sequence;
  }
  at(seconds: number, scale: number) {
    const w = 720 * (1 - this.session.layout.right / 100),
      h = 1280 * (1 - this.session.layout.bottom / 100);
    const layout = quantumLayout(
      w,
      h,
      seconds % this.timeline.duration,
      this.project,
      this.settings,
      this.timeline,
      'cinematic-body',
    );
    const { frame } = layout;
    frame.scale = Math.min(frame.scale, w * 0.35);
    return {
      frame: { ...frame, x: w * 0.5 * scale, y: frame.y * scale, scale: frame.scale * scale },
      paint: (ctx: CanvasRenderingContext2D) => {
        ctx.save();
        ctx.translate(w * 0.5 - frame.x, 0);
        drawQuantumOverlay(ctx, w, h, this.project, this.settings, this.timeline, layout, false);
        ctx.restore();
      },
    };
  }
}
