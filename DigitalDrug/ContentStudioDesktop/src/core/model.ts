import { restoreVisualDesign, type VisualDesign } from './visualDesign.ts';
import { DEFAULT_ROTATION, restoreRotation, type VisualRotation } from './visualRotation.ts';
import type { NarrationWord, StoryScene } from './storyTimeline.ts';
export type Cue = { start: number; end: number; text: string };
export type Recording = { id: string; title: string; subtitle: string; category: string; fileName: string; timing: string; cues: Cue[]; words?: NarrationWord[]; scenes?: StoryScene[]; duration?: number; metadata?: { storyMode: string; author: string; narrator: string; edition: string; rights: string; script: string; sources: string[] } };
export type Settings = {
  visualDesign?: VisualDesign;
  storyScenes?: boolean;
  rotation: VisualRotation;
  visual: string; beat: 'off' | 'delta' | 'theta' | 'alpha'; beatLevel: number;
  nature: string; natureLevel: number; captions: boolean; branding: boolean;
  shape: 'portrait' | 'square' | 'landscape'; quality: 720 | 1080; length: 'full' | '10' | '30';
};
export const DEFAULT_SETTINGS: Settings = {
  rotation: { ...DEFAULT_ROTATION, visuals: [...DEFAULT_ROTATION.visuals] },
  visual: 'zenwave-space-2', beat: 'theta', beatLevel: 0.07, nature: '', natureLevel: 0.15,
  captions: true, branding: true, storyScenes: true, shape: 'portrait', quality: 1080, length: 'full',
};
export const BEATS = { off: [0, 0], delta: [100, 103], theta: [200, 207], alpha: [400, 410] } as const;
export const NATURE = [
  { id: '', title: 'None', file: '' },
  { id: 'river', title: 'Continuous River', file: 'continuous_river.m4a' },
  { id: 'forest', title: 'Forest Ambience', file: 'forest_ambience.m4a' },
  { id: 'valley', title: 'River Valley', file: 'river_valley.m4a' },
  { id: 'thunder', title: 'Thunderstorm', file: 'thunderstorm.m4a' },
  { id: 'rain', title: 'Tropical Rain', file: 'tropical_rain.m4a' },
  { id: 'underwater', title: 'Underwater', file: 'underwater.m4a' },
  { id: 'ocean', title: 'Ocean', file: 'Ocean.wav' },
];
export function dimensions(shape: Settings['shape'], quality: number): [number, number] {
  const long = Math.round(quality * 16 / 9 / 2) * 2;
  return shape === 'portrait' ? [quality, long] : shape === 'landscape' ? [long, quality] : [quality, quality];
}
export function captionAt(cues: Cue[], time: number): string {
  return cues.find(cue => time >= cue.start && time < cue.end)?.text ?? '';
}
export function formatTime(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}
export function subtitles(cues: Cue[], duration: number): string {
  const timestamp = (value: number) => {
    const ms = Math.max(0, Math.round(value * 1000));
    return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
  };
  return cues.filter(cue => cue.start < duration && cue.end > 0).map((cue, i) =>
    `${i + 1}\n${timestamp(Math.max(0, cue.start))} --> ${timestamp(Math.min(duration, cue.end))}\n${cue.text}\n`,
  ).join('\n');
}
// Accept only known, bounded values from browser storage. Older snapshots fall back safely.
export function restoreSettings(input: unknown): Settings {
  const result = { ...DEFAULT_SETTINGS, rotation: restoreRotation(null) };
  if (!input || typeof input !== 'object') return result;
  const value = input as Record<string, unknown>;
  result.rotation = restoreRotation(value.rotation);
  if (value.visualDesign !== undefined) result.visualDesign = restoreVisualDesign(value.visualDesign);
  if (typeof value.visual === 'string' && value.visual.length < 100) result.visual = value.visual;
  if (typeof value.beat === 'string' && Object.hasOwn(BEATS, value.beat)) result.beat = value.beat as Settings['beat'];
  if (typeof value.nature === 'string' && NATURE.some(n => n.id === value.nature)) result.nature = value.nature;
  for (const key of ['beatLevel', 'natureLevel'] as const) {
    const max = key === 'beatLevel' ? 0.15 : 0.3;
    if (typeof value[key] === 'number' && Number.isFinite(value[key])) result[key] = Math.min(max, Math.max(0, value[key]));
  }
  for (const key of ['captions', 'branding', 'storyScenes'] as const) if (typeof value[key] === 'boolean') result[key] = value[key];
  if (['portrait', 'square', 'landscape'].includes(String(value.shape))) result.shape = value.shape as Settings['shape'];
  if (value.quality === 720 || value.quality === 1080) result.quality = value.quality;
  if (['full', '10', '30'].includes(String(value.length))) result.length = value.length as Settings['length'];
  return result;
}
