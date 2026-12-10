export type VisualRotation = { enabled: boolean; interval: number; fade: number; visuals: string[] };
export const DEFAULT_ROTATION: VisualRotation = {
  enabled: false, interval: 240, fade: 12, visuals: ['three-emerald-spiral', 'three-liquid-light'],
};
export function restoreRotation(input: unknown): VisualRotation {
  const result = { ...DEFAULT_ROTATION, visuals: [...DEFAULT_ROTATION.visuals] };
  if (!input || typeof input !== 'object') return result;
  const value = input as Record<string, unknown>;
  if (typeof value.enabled === 'boolean') result.enabled = value.enabled;
  if (typeof value.interval === 'number' && Number.isFinite(value.interval)) result.interval = Math.max(5, Math.min(3600, value.interval));
  if (typeof value.fade === 'number' && Number.isFinite(value.fade)) result.fade = Math.max(1, Math.min(30, value.fade));
  result.fade = Math.min(result.fade, result.interval / 2);
  if (Array.isArray(value.visuals)) result.visuals = [...new Set(value.visuals.filter((id): id is string => typeof id === 'string' && id.length < 100))].slice(0, 64);
  return result;
}
export function visualRotationAt(time: number, first: string, rotation: VisualRotation, available: string[]) {
  const initial = available.includes(first) ? first : available[0];
  if (!initial) throw new Error('No animations are available.');
  const sequence = [...new Set([initial, ...rotation.visuals.filter(id => available.includes(id))])];
  const still = { from: initial, to: initial, blend: 0, warm: null as string | null };
  if (!rotation.enabled || sequence.length < 2) return still;
  const seconds = Math.max(0, Number.isFinite(time) ? time : 0);
  const index = Math.floor(seconds / rotation.interval);
  const phase = seconds - index * rotation.interval;
  const current = sequence[index % sequence.length];
  if (index > 0 && phase < rotation.fade) {
    const progress = phase / rotation.fade;
    return { from: sequence[(index - 1) % sequence.length], to: current, blend: progress * progress * (3 - 2 * progress), warm: null };
  }
  return { from: current, to: current, blend: 0, warm: phase >= rotation.interval - 2 ? sequence[(index + 1) % sequence.length] : null };
}
