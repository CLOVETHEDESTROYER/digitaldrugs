import type { Recording } from '../core/model';
import { captionsFromWords } from '../core/storyTimeline';
import { isCinematic } from '../core/visualDesign';
import type { ShortPreparedAudio } from './audioMix';
import { parseExplainerScript } from './explainer/script';
import { breathPhaseAt, SHORT_CHAKRAS, type ShortProject } from './model';
import { compileQuantum } from './quantum';
import { draftTimeline, type Marker } from './sceneTimeline';
import { resolveBreathPhases } from './templates/breathTimer';

export function sceneCues(project: ShortProject, audio: ShortPreparedAudio | null, recording: Recording | null): Marker[] {
  const duration = audio?.duration ?? project.duration;
  switch (project.template) {
    case 'quantum-code':
      return (audio?.quantum ?? compileQuantum(project)).phases.map(p => ({ start: p.start, text: p.kind + ' · ' + p.text }));
    case 'frequency-spine':
      return SHORT_CHAKRAS.map((c, i) => ({ start: i * duration / 7, text: c.english + ' · ' + c.hz + ' Hz' }));
    case 'breath-challenge': {
      const inhale = Math.min(duration * .25, Math.max(2, project.inhaleSeconds));
      const hold = breathPhaseAt(0, project).holdDuration;
      return [{ start: 0, text: 'Inhale' }, ...SHORT_CHAKRAS.map((c, i) => ({ start: inhale + i * hold / 7, text: c.english })),
        { start: inhale + hold, text: 'Exhale' }];
    }
    case 'breath-timer': {
      const cues: Marker[] = [];
      const phases = resolveBreathPhases(project);
      let start = 0;
      for (let i = 0; i < project.breathCycles; i++) {
        for (const phase of phases) {
          cues.push({ start, text: phase.label + ' · cycle ' + (i + 1) });
          start += phase.seconds * project.breathPace;
        }
      }
      return cues;
    }
    case 'frequency-compare':
      return [{ start: 0, text: project.customToneHz + ' Hz' }, { start: duration / 2, text: project.secondaryToneHz + ' Hz' }];
    case 'sacred-short':
    case 'explainer':
      if (recording?.words?.length) return captionsFromWords(recording.words);
      if (recording?.cues.length) return recording.cues;
      return project.template === 'explainer' ? parseExplainerScript(project.script).map(s => ({ start: s.start, text: s.caption || s.note || s.prop })) : [];
    default:
      return [];
  }
}

export function autoScenes(project: ShortProject, duration: number, cues: Marker[]) {
  const chakra = project.template === 'frequency-spine' || project.template === 'breath-challenge';
  const visuals = chakra ? ['immersive-silk', 'immersive-nursery', 'immersive-cathedral', 'immersive-aurora']
    : ['cinematic-solar', 'cinematic-tidal', 'cinematic-lotus', 'immersive-aurora'];
  const primary = project.template === 'quantum-code' && isCinematic(project.quantum?.visual) ? project.quantum.visual
    : project.template === 'sacred-short' ? project.visualId : project.backdropVisual;
  if (!chakra && window.ZenWavePresets.some(v => v.id === primary)) {
    if (visuals.includes(primary)) visuals.splice(visuals.indexOf(primary), 1);
    visuals.unshift(primary);
  }
  const timeline = draftTimeline(duration, cues, visuals, chakra);
  if (chakra) {
    const palettes = ['ember', 'ember', 'original', 'aurora', 'ocean', 'cosmic', 'rose'];
    timeline.shots.forEach((shot, i) => { shot.palette = palettes[i - (project.template === 'breath-challenge' ? 1 : 0)] ?? ''; });
  }
  return timeline;
}

/** Keep automatic chakra cuts locked to the sound. A hand-timed edit owns its absolute times. */
export function retimeChakraScenes(previous: ShortProject, next: ShortProject) {
  const timeline = previous.sceneTimeline;
  if (!timeline || (previous.template !== 'frequency-spine' && previous.template !== 'breath-challenge')) return;
  const oldCues = sceneCues(previous, null, null);
  if (timeline.shots.length !== oldCues.length || timeline.shots.some((s, i) => Math.abs(s.start - oldCues[i].start) > .001)) return;
  const cues = sceneCues(next, null, null);
  next.sceneTimeline = { ...timeline, shots: timeline.shots.map((s, i) => ({ ...s, start: cues[i].start })) };
}
