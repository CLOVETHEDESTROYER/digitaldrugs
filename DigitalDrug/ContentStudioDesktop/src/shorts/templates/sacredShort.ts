import type { PreparedAudio } from '../../core/audio.ts';
import { captionAt, type Recording, type Settings } from '../../core/model.ts';
import { StudioRenderer } from '../../core/renderer.ts';
import { BRAND_THEMES, drawShortsBrand } from '../brandTheme.ts';
import type { ShortProject } from '../model.ts';
import { drawCtaBanner, drawHookBlock, drawKineticCaption } from '../typography.ts';

/**
 * Template C: SacredShort (Pairs ZenWave's WebGL2 Brand / Sacred Geometry / Space visuals
 * with Phase 1 editorial/pill kinetic captions, hook framing, and brand kit).
 */
export class SacredShortLayer {
  private studio?: StudioRenderer;
  private key = '';

  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    audio: PreparedAudio | null,
    recording: Recording,
    project: ShortProject,
    backdrop?: HTMLCanvasElement,
  ) {
    const nextKey = `${w}x${h}:${recording.id}:${project.visualId}:${JSON.stringify(project.visualDesign)}`;
    if (backdrop) this.dispose();
    else if (!this.studio || this.key !== nextKey) {
      this.studio?.dispose();
      const settings: Settings = {
        visualDesign: project.visualDesign,
        rotation: { enabled: false, interval: 240, fade: 8, visuals: [project.visualId] },
        visual: project.visualId,
        beat: project.beat,
        beatLevel: project.beatLevel,
        nature: project.nature,
        natureLevel: project.natureLevel,
        captions: false,
        branding: false,
        shape: project.shape,
        quality: project.quality,
        length: 'full',
      };
      this.studio = new StudioRenderer(w, h, recording, settings);
      this.key = nextKey;
    }

    const baseCanvas = backdrop ?? this.studio!.render(time, audio, { drawText: false });
    ctx.drawImage(baseCanvas, 0, 0, w, h);

    const theme = BRAND_THEMES[project.theme];
    // Top & bottom contrast vignette so editorial text reads cleanly over bright shaders
    const topShade = ctx.createLinearGradient(0, 0, 0, h * 0.34);
    topShade.addColorStop(0, theme.vignette);
    topShade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, w, h * 0.34);

    const bottomShade = ctx.createLinearGradient(0, h * 0.56, 0, h);
    bottomShade.addColorStop(0, 'rgba(0,0,0,0)');
    bottomShade.addColorStop(1, theme.vignette);
    ctx.fillStyle = bottomShade;
    ctx.fillRect(0, h * 0.56, w, h * 0.44);

    drawHookBlock(ctx, w, h, project.hookText, theme, time, {
      align: 'center',
      yRatio: 0.11,
      size: 56,
      tracked: false,
      fadeIn: 0.4,
    });

    if (project.captions) {
      const activeCue = recording.cues.find(c => time >= c.start && time < c.end);
      if (activeCue) {
        drawKineticCaption(ctx, w, h, activeCue, time, theme, project.captionStyle, 0.74);
      } else {
        const text = captionAt(recording.cues, time);
        if (text) drawKineticCaption(ctx, w, h, { start: 0, end: project.duration, text }, time, theme, project.captionStyle, 0.74);
      }
    }

    drawCtaBanner(ctx, w, h, project.ctaText, project.ctaSubtext, theme, 0.875, 1);
    drawShortsBrand(ctx, w, h, theme, { enabled: project.branding, handle: project.handle, position: 'bottom' });
  }

  dispose() {
    this.studio?.dispose();
    this.studio = undefined;
    this.key = '';
  }
}
