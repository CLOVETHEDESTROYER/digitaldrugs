import type { Cue, Recording } from './model.ts';

export type NarrationWord = { word: string; start: number; end: number };
export type StoryScene = {
  id: string; start: number; end: number; cue: string; label: string;
  theme: 'river' | 'temple' | 'forest' | 'cosmos';
  motion: 'drift' | 'push-in' | 'pan-left' | 'pan-right'; pace: 'calm' | 'story';
};
export const SCENE_THEMES = ['river', 'temple', 'forest', 'cosmos'] as const;
export const SCENE_MOVES = ['drift', 'push-in', 'pan-left', 'pan-right'] as const;
const token = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Preserve actual speech gaps and pauses. No trimming or duration estimation.
export function captionsFromWords(words: NarrationWord[], maxWords = 7): Cue[] {
  const cues: Cue[] = [];
  let chunk: NarrationWord[] = [];
  const flush = () => {
    if (chunk.length) cues.push({ start: chunk[0].start, end: chunk.at(-1)!.end, text: chunk.map(w => w.word).join(' ') });
    chunk = [];
  };
  for (const word of words) {
    if (chunk.length && (word.start - chunk.at(-1)!.end > .65 || chunk.length >= maxWords)) flush();
    chunk.push(word);
    if (/[.!?…]$/.test(word.word)) flush();
  }
  flush(); return cues;
}

export function draftScenes(cues: Cue[], duration: number, pace: StoryScene['pace']): StoryScene[] {
  if (!cues.length || duration <= 0) return [];
  const spacing = pace === 'calm' ? 24 : 9;
  const anchors = [cues[0]];
  for (const cue of cues.slice(1)) if (cue.start - anchors.at(-1)!.start >= spacing && duration - cue.start >= 3) anchors.push(cue);
  return anchors.map((cue, i) => ({
    id: 'scene-' + (i + 1), start: cue.start, end: anchors[i + 1]?.start ?? duration,
    cue: cue.text.split(/\s+/).slice(0, 3).join(' '), label: '',
    theme: SCENE_THEMES[i % SCENE_THEMES.length], motion: pace === 'calm' ? 'drift' : SCENE_MOVES[i % SCENE_MOVES.length], pace,
  }));
}

export function alignScenes(scenes: StoryScene[], words: NarrationWord[], duration: number): StoryScene[] {
  const tokens = words.flatMap((w, i) => w.word.split(/\s+/).map(part => ({ text: token(part), i })).filter(p => p.text));
  let cursor = 0;
  const aligned = scenes.map(scene => {
    const cue = scene.cue.trim().split(/\s+/).map(token).filter(Boolean);
    if (!cue.length) throw new Error('Enter the spoken phrase for every scene.');
    const index = tokens.findIndex((_, i) => i >= cursor && cue.every((t, j) => tokens[i + j]?.text === t));
    if (index < 0) throw new Error('Could not align scene cue: “' + scene.cue + '”. Use words from the timed transcript, in order.');
    cursor = index + cue.length;
    return { ...scene, start: words[tokens[index].i].start };
  });
  return closeSceneEnds(aligned, duration);
}

export function closeSceneEnds(scenes: StoryScene[], duration: number): StoryScene[] {
  return scenes.map((scene, i) => {
    const end = scenes[i + 1]?.start ?? duration;
    if (!Number.isFinite(scene.start) || scene.start < 0 || end <= scene.start || end > duration) throw new Error('Scene starts must increase and stay within the narration.');
    return { ...scene, end };
  });
}

export function sceneMoment(scenes: StoryScene[] | undefined, time: number) {
  const index = scenes?.findIndex(s => time >= s.start && time < s.end) ?? -1;
  if (!scenes || index < 0) return null;
  const scene = scenes[index];
  const fade = Math.min(scene.pace === 'calm' ? 2.5 : 1, (scene.end - scene.start) / 3);
  const p = Math.min(1, Math.max(0, (time - scene.start) / fade));
  return { scene, previous: index > 0 && Math.abs(scenes[index - 1].end - scene.start) < .05 ? scenes[index - 1] : null, blend: p * p * (3 - 2 * p) };
}

export function storyAt(recording: Recording | null | undefined, time: number, enabled = true) {
  return enabled ? sceneMoment(recording?.scenes, time) : null;
}
