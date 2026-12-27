import type { ShortPreparedAudio as PreparedAudio } from './audioMix.ts';
import { compileQuantum, defaultQuantum } from './quantum.ts';
import { ScenePlayer } from './ScenePlayer';
import { newShot } from './sceneTimeline';
import { quantumLayout, drawQuantumOverlay } from './templates/cinematicQuantum';
import { isCinematic, isEnvironment } from '../core/visualDesign';
import { renderQuantumCode } from './templates/quantumCode.ts';
import type { Recording, Settings } from '../core/model.ts';
import { StudioRenderer } from '../core/renderer.ts';
import { BRAND_THEMES, drawSafeZoneGuides } from './brandTheme.ts';
import { FREQUENCY_PROFILES } from './contentCatalog.ts';
import { CymaticsRenderer } from './cymatics.ts';
import { ExplainerLayer } from './explainer/ExplainerRenderer.ts';
import { explainerTotal, parseExplainerScript, type ExplainerScene } from './explainer/script.ts';
import type { ShortProject } from './model.ts';
import { drawAtmosphereOverlay } from './overlays.ts';
import { renderBreathChallenge } from './templates/breathChallenge.ts';
import { renderBreathTimer } from './templates/breathTimer.ts';
import { renderFrequencyCompare } from './templates/frequencyCompare.ts';
import { renderFrequencyLoop } from './templates/frequencyLoop.ts';
import { renderFrequencySpine } from './templates/frequencySpine.ts';
import { SacredShortLayer } from './templates/sacredShort.ts';
import { renderVortexAffirmation } from './templates/vortexAffirmation.ts';
import { ThreeHeroRenderer, type ThreeHeroKind } from './ThreeHeroRenderer.ts';

function computeAudioRms(audio: PreparedAudio | null, time: number): number {
  if (!audio) return 0;
  const offset = Math.max(0, Math.floor(time * audio.rate));
  const left = audio.background[0];
  const right = audio.background[1];
  let sum = 0;
  let count = 0;
  for (let i = 0; i < 1024; i++) {
    const idx = offset + i;
    if (idx >= left.length) break;
    const s = Math.max(Math.abs(left[idx]), Math.abs(right[idx]));
    sum += s * s;
    count++;
  }
  return count ? Math.min(1, Math.sqrt(sum / count) * 3.2) : 0;
}

export class ShortsRenderer {
  readonly output = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D;
  private sacredLayer = new SacredShortLayer();
  private explainerLayer = new ExplainerLayer();
  private backdropStudio?: StudioRenderer;
  private backdropKey = '';
  private cymatics?: CymaticsRenderer;
  private cymaticsHero?: CymaticsRenderer;
  private threeHero?: ThreeHeroRenderer;
  private player?: ScenePlayer;
  private customBgCanvas?: HTMLCanvasElement;
  private parsed: { script: string | null; scenes: ExplainerScene[] } = { script: null, scenes: [] };

  constructor(private width: number, private height: number) {
    this.output.width = width;
    this.output.height = height;
    this.ctx = this.output.getContext('2d', { alpha: false })!;
  }

  private renderCustomImageBackdrop(image: HTMLImageElement, time: number): HTMLCanvasElement {
    if (!this.customBgCanvas) {
      this.customBgCanvas = document.createElement('canvas');
      this.customBgCanvas.width = this.width;
      this.customBgCanvas.height = this.height;
    }
    const c = this.customBgCanvas.getContext('2d', { alpha: false })!;
    const w = this.width;
    const h = this.height;
    const iw = image.naturalWidth || w;
    const ih = image.naturalHeight || h;
    // Slow cinematic Ken Burns zoom + gentle drift
    const zoom = 1.05 + 0.06 * Math.sin(time * 0.14);
    const baseScale = Math.max(w / iw, h / ih) * zoom;
    const dw = iw * baseScale;
    const dh = ih * baseScale;
    const dx = (w - dw) / 2 + Math.sin(time * 0.12) * (dw - w) * 0.25;
    const dy = (h - dh) / 2 + Math.cos(time * 0.1) * (dh - h) * 0.25;
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.drawImage(image, dx, dy, dw, dh);
    return this.customBgCanvas;
  }

  private renderBackdrop(
    time: number,
    level: number,
    audio: PreparedAudio | null,
    project: ShortProject,
    recording: Recording | null,
    customImage?: HTMLImageElement | null,
  ): HTMLCanvasElement | null {
    if (customImage && customImage.complete && customImage.naturalWidth > 0) {
      return this.renderCustomImageBackdrop(customImage, time);
    }

    const visualId = project.backdropVisual;
    if (visualId === 'cymatics-live') {
      if (!this.cymatics) this.cymatics = new CymaticsRenderer(this.width, this.height);
      const profile = FREQUENCY_PROFILES.find(f => f.hz === project.customToneHz) ?? FREQUENCY_PROFILES[5];
      return this.cymatics.render(time, level, project.customToneHz || 528, profile.color, profile.accentColor);
    }

    if (!visualId || !window.ZenWavePresets?.some(v => v.id === visualId)) {
      if (this.backdropStudio) {
        this.backdropStudio.dispose();
        this.backdropStudio = undefined;
        this.backdropKey = '';
      }
      return null;
    }
    const key = `${this.width}x${this.height}:${visualId}:${JSON.stringify(project.visualDesign)}`;
    if (!this.backdropStudio || this.backdropKey !== key) {
      this.backdropStudio?.dispose();
      const dummyRecording: Recording = recording ?? {
        id: project.id, title: project.title, subtitle: project.subtitle, category: 'Shorts', fileName: '', timing: 'none', cues: [],
      };
      const settings: Settings = {
        visualDesign: project.visualDesign,
        rotation: { enabled: false, interval: 240, fade: 8, visuals: [visualId] },
        visual: visualId, beat: project.beat, beatLevel: project.beatLevel, nature: '', natureLevel: 0,
        captions: false, branding: false, shape: project.shape, quality: project.quality, length: 'full',
      };
      this.backdropStudio = new StudioRenderer(this.width, this.height, dummyRecording, settings);
      this.backdropKey = key;
    }
    return this.backdropStudio.render(time, audio, { drawText: false });
  }

  private renderHeroCanvas(time: number, level: number, project: ShortProject): HTMLCanvasElement | null {
    const motif = project.loopMotif;
    const profile = FREQUENCY_PROFILES.find(f => f.hz === project.customToneHz) ?? FREQUENCY_PROFILES[5];
    const heroDim = Math.max(360, Math.round(Math.min(this.width, this.height) * 0.56));
    if (motif === 'cymatics-plate') {
      if (!this.cymaticsHero) this.cymaticsHero = new CymaticsRenderer(heroDim, heroDim);
      return this.cymaticsHero.render(time, level, project.customToneHz || 528, profile.color, profile.accentColor);
    }
    if (motif.startsWith('3d-')) {
      if (!this.threeHero) this.threeHero = new ThreeHeroRenderer(heroDim, heroDim);
      return this.threeHero.render(motif as ThreeHeroKind, time, level, profile.color, profile.accentColor);
    }
    return null;
  }

  render(
    time: number,
    audio: PreparedAudio | null,
    project: ShortProject,
    recording: Recording | null,
    options: { frames?: Map<string,HTMLImageElement>; preview?: boolean; customImage?: HTMLImageElement | null } = {},
  ) {
    const w = this.width;
    const h = this.height;
    const ctx = this.ctx;
    const level = computeAudioRms(audio, time);
    const theme = BRAND_THEMES[project.theme];

    const practice = project.template === 'quantum-code' ? project.quantum ?? defaultQuantum() : null;
    const scenes = project.sceneTimeline?.enabled ? project.sceneTimeline :
      practice && isCinematic(practice.visual) ? { enabled: true, loop: false, shots: [newShot(0, practice.visual)] } : undefined;
    const timeline = practice ? audio?.quantum ?? compileQuantum(project) : null;
    // Keep the numbers anchored across dissolves, including sequences containing Energy Body.
    const layout = practice && timeline && scenes ? quantumLayout(w, h, time, project, practice, timeline,
      scenes.shots.some(s => s.visual === 'cinematic-body') ? 'cinematic-body' : scenes.shots[0].visual) : null;
    let background: HTMLCanvasElement | undefined;
    if (!scenes && (project.template === 'frequency-spine' || project.template === 'breath-challenge')) {
      if (isEnvironment(project.backdropVisual)) background = this.renderBackdrop(time, level, audio, project, recording) ?? undefined;
      else if (this.backdropStudio) {
        this.backdropStudio.dispose();
        this.backdropStudio = undefined;
      }
    }
    if (scenes) {
      if (this.backdropStudio) {
        this.backdropStudio.dispose();
        this.backdropStudio = undefined;
      }
      this.player ??= new ScenePlayer(w, h);
      background = this.player.draw(time, audio, project, scenes, layout?.frame);
    } else if (this.player) {
      this.player.dispose();
      this.player = undefined;
    }
    if (practice && timeline) {
      if (background && layout) {
        ctx.drawImage(background, 0, 0);
        drawQuantumOverlay(ctx, w, h, project, practice, timeline, layout, !!project.sceneTimeline?.enabled || isEnvironment(practice.visual));
      } else {
        const backdrop = practice.visual === 'ambient' ? this.renderBackdrop(time, level, audio, project, recording) : null;
        renderQuantumCode(ctx, w, h, time, project, timeline, backdrop);
      }
    } else if (project.template === 'frequency-spine') {
      renderFrequencySpine(ctx, w, h, time, level, project, background);
    } else if (project.template === 'frequency-loop') {
      const bg = background ?? this.renderBackdrop(time, level, audio, project, recording, options.customImage);
      const hero = this.renderHeroCanvas(time, level, project);
      renderFrequencyLoop(ctx, w, h, time, level, project, bg, hero);
    } else if (project.template === 'frequency-compare') {
      const bg = background ?? this.renderBackdrop(time, level, audio, project, recording, options.customImage);
      renderFrequencyCompare(ctx, w, h, time, level, project, bg);
    } else if (project.template === 'vortex-affirmation') {
      const bg = background ?? this.renderBackdrop(time, level, audio, project, recording, options.customImage);
      renderVortexAffirmation(ctx, w, h, time, level, project, bg);
    } else if (project.template === 'breath-challenge') {
      renderBreathChallenge(ctx, w, h, time, level, project, background);
    } else if (project.template === 'breath-timer') {
      const bg = background ?? this.renderBackdrop(time, level, audio, project, recording, options.customImage);
      renderBreathTimer(ctx, w, h, time, level, project, bg);
    } else if (project.template === 'explainer') {
      if (this.parsed.script !== project.script) this.parsed = { script: project.script, scenes: parseExplainerScript(project.script) };
      const scenes = audio?.sync?.scenes ?? this.parsed.scenes;
      this.explainerLayer.render(ctx, w, h, time, level, project, scenes, audio?.duration ?? explainerTotal(scenes), background, options.frames);
    } else if (recording) {
      this.sacredLayer.render(ctx, w, h, time, audio, recording, project, background);
    }

    if (project.template !== 'quantum-code' && project.atmosphere && project.atmosphere !== 'none') {
      drawAtmosphereOverlay(ctx, w, h, time, audio, theme, project.atmosphere);
    }

    if (options.preview && project.safeZone !== 'off') {
      drawSafeZoneGuides(ctx, w, h, project.safeZone);
    }

    return this.output;
  }

  dispose() {
    this.player?.dispose();
    this.sacredLayer.dispose();
    this.backdropStudio?.dispose();
    this.backdropStudio = undefined;
    this.backdropKey = '';
    this.cymatics?.dispose();
    this.cymatics = undefined;
    this.cymaticsHero?.dispose();
    this.cymaticsHero = undefined;
    this.threeHero?.dispose();
    this.threeHero = undefined;
    this.customBgCanvas = undefined;
    this.output.width = this.output.height = 1;
  }
}
