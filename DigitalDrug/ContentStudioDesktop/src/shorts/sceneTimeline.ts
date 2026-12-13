import { VISUAL_PALETTES } from '../core/visualDesign.ts';

export const CAMERA_MOVES = {
  still: 'Locked', push: 'Push in', pull: 'Pull back', left: 'Pan left', right: 'Pan right', drift: 'Slow drift',
} as const;
export const SCENE_TRANSITIONS = { fade: 'Crossfade', cut: 'Cut', dip: 'Dip to black', zoom: 'Zoom dissolve' } as const;
export const MAX_SHOTS = 24;
export const MIN_SHOT = .5;

export type Shot = {
  start: number;
  visual: string;
  camera: keyof typeof CAMERA_MOVES;
  transition: keyof typeof SCENE_TRANSITIONS;
  fade: number;
  palette: string;
  intensity: number;
};
export type SceneTimeline = { enabled: boolean; loop: boolean; shots: Shot[] };
export type Marker = { start: number; text: string };
export const shotAt = (shots: Shot[], time: number) => {
  const next = shots.findIndex(shot => shot.start > time);
  return next < 0 ? shots.length - 1 : Math.max(0, next - 1);
};

export function newShot(start: number, visual: string): Shot {
  return { start, visual, camera: 'still', transition: 'fade', fade: 1, palette: '', intensity: 1 };
}

export function restoreTimeline(input: unknown): SceneTimeline | undefined {
  const data = input as Partial<SceneTimeline> | null;
  if (!Array.isArray(data?.shots)) return;
  const shots: Shot[] = [];
  for (const item of data.shots.slice(0, MAX_SHOTS)) {
    if (!item || typeof item.visual !== 'string' || !item.visual.trim() || item.visual.length > 200) continue;
    if (!Number.isFinite(item.start) || item.start < 0 || item.start >= 600) continue;
    if (shots.length && item.start < shots.at(-1)!.start + MIN_SHOT - 1e-6) continue;
    const shot = newShot(shots.length ? item.start : 0, item.visual);
    if (Object.hasOwn(CAMERA_MOVES, item.camera)) shot.camera = item.camera;
    if (Object.hasOwn(SCENE_TRANSITIONS, item.transition)) shot.transition = item.transition;
    if (Number.isFinite(item.fade)) shot.fade = Math.max(.1, Math.min(5, item.fade));
    if (Number.isFinite(item.intensity)) shot.intensity = Math.max(0, Math.min(2, item.intensity));
    if (VISUAL_PALETTES.some(p => p.id === item.palette)) shot.palette = item.palette;
    shots.push(shot);
  }
  if (shots.length) return { enabled: data.enabled === true, loop: data.loop === true, shots };
}

export function draftTimeline(duration: number, markers: Marker[], visuals: string[], everyCue = false): SceneTimeline {
  const starts = [0];
  const gap = everyCue ? MIN_SHOT : Math.max(2.4, duration / MAX_SHOTS);
  for (const marker of markers) {
    if (marker.start - starts.at(-1)! >= gap && duration - marker.start >= (everyCue ? MIN_SHOT : 1.2)) starts.push(marker.start);
  }
  if (starts.length === 1) {
    const count = Math.min(6, Math.max(1, Math.floor(duration / 4)));
    for (let i = 1; i < count; i++) starts.push(duration * i / count);
  }
  const moves = ['push', 'drift', 'pull', 'still'] as const;
  const shots = starts.slice(0, MAX_SHOTS).map((start, i) => ({
    ...newShot(start, visuals[i % visuals.length]), camera: moves[i % moves.length],
  }));
  return { enabled: true, loop: false, shots };
}

export function sceneMoment(timeline: SceneTimeline, time: number, duration: number) {
  const { shots } = timeline;
  const last = shotAt(shots, Math.max(0, duration - 1e-6));
  const index = Math.min(last, shotAt(shots, time));
  const end = (i: number) => i === last ? duration : shots[i + 1].start;
  const length = (i: number) => end(i) - shots[i].start;
  // A dissolve never consumes more than half of either adjacent shot.
  const loopFade = timeline.loop && last > 0 ? Math.min(1, length(last) / 2, length(0) / 2) : 0;
  const wrapping = loopFade > 0 && time >= duration - loopFade;
  const incoming = wrapping ? 0 : index;
  const shot = shots[incoming];
  const fade = wrapping ? loopFade : index === 0 || shot.transition === 'cut' ? 0
    : Math.min(shot.fade, length(index) / 2, length(index - 1) / 2);
  const elapsed = wrapping ? time - (duration - loopFade) : time - shot.start;
  const p = fade > 0 ? Math.min(1, Math.max(0, elapsed / fade)) : 1;
  function layer(i: number, beforeStart = false) {
    const progress = beforeStart ? 0 : Math.max(0, Math.min(1, (time - shots[i].start) / length(i)));
    return { index: i, shot: shots[i], progress: progress * progress * (3 - 2 * progress),
      clock: beforeStart ? elapsed : time + (i === 0 ? loopFade : 0) };
  }
  return {
    current: layer(incoming, wrapping),
    previous: p < 1 ? layer(wrapping ? last : index - 1) : null,
    blend: p * p * (3 - 2 * p),
    transition: wrapping ? 'fade' as const : shot.transition,
  };
}
