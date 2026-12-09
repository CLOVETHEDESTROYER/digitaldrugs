import { NATURE } from '../core/model.ts';

export const CHAKRAS = [
  { id: 'root', title: 'Root · 396 Hz', file: 'root_chakra.m4a' },
  { id: 'sacral', title: 'Sacral · 417 Hz', file: 'sacral_417.m4a' },
  { id: 'solar', title: 'Solar Plexus · 528 Hz', file: 'solar_plexus_528.m4a' },
  { id: 'heart', title: 'Heart · 639 Hz', file: 'heart_639.m4a' },
  { id: 'throat', title: 'Throat · 741 Hz', file: 'throat_741.m4a' },
  { id: 'thirdEye', title: 'Third Eye · 852 Hz', file: 'third_eye_852.m4a' },
  { id: 'crown', title: 'Crown · 963 Hz', file: 'crown_963.m4a' },
];
export type NatureRotation = { enabled: boolean; interval: number; fade: number; sounds: string[] };
export type ChakraCues = { enabled: boolean; interval: number; volume: number; sounds: string[]; atStart: boolean };
export type MantraSchedule = { mode: 'queue' | 'interval'; interval: number; recordings: string[]; atStart: boolean };
export const defaultNatureRotation = (): NatureRotation => ({ enabled: false, interval: 1200, fade: 8, sounds: NATURE.filter(n => n.file).map(n => n.id) });
export const defaultChakraCues = (): ChakraCues => ({ enabled: false, interval: 180, volume: .12, sounds: CHAKRAS.map(c => c.id), atStart: false });
export const defaultMantraSchedule = (): MantraSchedule => ({ mode: 'queue', interval: 180, recordings: ['abundance'], atStart: true });
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid LIVE sound schedule.');
  return value as Record<string, unknown>;
}
function num(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error('Invalid sound interval or level.');
  return value;
}
function flag(value: unknown) { if (typeof value !== 'boolean') throw new Error('Invalid sound schedule switch.'); return value; }
function ids(value: unknown, maximum: number, known?: string[]): string[] {
  if (!Array.isArray(value) || value.length > maximum || value.some(id => typeof id !== 'string' || !id || id.length > 120 || (known && !known.includes(id))) || new Set(value).size !== value.length) throw new Error('Choose valid, unique sounds for the schedule.');
  return [...value];
}
export function parseNatureRotation(input: unknown): NatureRotation {
  if (input === undefined) return defaultNatureRotation();
  const r = object(input);
  const result = { enabled: flag(r.enabled), interval: num(r.interval, 5, 3600), fade: num(r.fade, 1, 30), sounds: ids(r.sounds, 7, NATURE.filter(n => n.file).map(n => n.id)) };
  if (result.enabled && !result.sounds.length) throw new Error('Select nature sounds to rotate.');
  result.fade = Math.min(result.fade, result.interval / 2);
  return result;
}
export function parseChakraCues(input: unknown): ChakraCues {
  if (input === undefined) return defaultChakraCues();
  const r = object(input);
  const result = { enabled: flag(r.enabled), interval: num(r.interval, 5, 3600), volume: num(r.volume, 0, .3), sounds: ids(r.sounds, 7, CHAKRAS.map(c => c.id)), atStart: flag(r.atStart) };
  if (result.enabled && !result.sounds.length) throw new Error('Select at least one chakra sound.');
  return result;
}
export function parseMantraSchedule(input: unknown): MantraSchedule {
  if (input === undefined) return defaultMantraSchedule();
  const r = object(input);
  if (!['queue', 'interval'].includes(String(r.mode))) throw new Error('Choose queue or timed mantra playback.');
  const result = { mode: r.mode as MantraSchedule['mode'], interval: num(r.interval, 30, 3600), recordings: ids(r.recordings, 10), atStart: flag(r.atStart) };
  if (result.mode === 'interval' && !result.recordings.length) throw new Error('Select at least one recorded mantra.');
  return result;
}
export function natureSequence(first: string, rotation: NatureRotation) {
  const known = NATURE.filter(n => n.file).map(n => n.id);
  return [...new Set([first, ...(rotation.enabled ? rotation.sounds : [])].filter(id => known.includes(id)))];
}
export function natureMoment(time: number, first: string, rotation: NatureRotation) {
  const sequence = natureSequence(first, rotation);
  const active = rotation.enabled && sequence.length > 1;
  const slot = active ? Math.floor(Math.max(0, time) / rotation.interval) : 0;
  const phase = active ? Math.max(0, time) - slot * rotation.interval : 0;
  const fading = active && slot > 0 && phase < rotation.fade;
  return { sequence, slot, from: sequence[(fading ? slot - 1 : slot) % sequence.length] ?? '', to: sequence[slot % sequence.length] ?? '', blend: fading ? phase / rotation.fade : 1, fading, next: active ? sequence[(slot + 1) % sequence.length] : '', remaining: active ? rotation.interval - phase : 0 };
}
export function cueEvents(time: number, interval: number, atStart: boolean, count: number, lookahead = 3) {
  if (!count) return [];
  const first = atStart ? 0 : 1;
  const start = Math.max(first, Math.floor(Math.max(0, time) / interval));
  const events = [];
  for (let slot = start; slot * interval <= time + lookahead; slot++) events.push({ slot, index: (slot - first) % count, at: slot * interval });
  return events;
}
