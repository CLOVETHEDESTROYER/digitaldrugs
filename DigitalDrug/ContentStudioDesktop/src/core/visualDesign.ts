/** Portable, optional settings. Missing fields preserve older sessions and receipts. */
export const VISUAL_PALETTES = [
  { id: 'original', title: 'Scene original', colors: ['#26d9d1', '#8255ed', '#ffc778'] },
  { id: 'aurora', title: 'Aurora · mint / violet', colors: ['#29efbb', '#7755ff', '#adf5ed'] },
  { id: 'cosmic', title: 'Cosmic · cyan / magenta', colors: ['#21bcff', '#e33ac9', '#ffb972'] },
  { id: 'ember', title: 'Ember · gold / copper', colors: ['#ffb535', '#dc4960', '#ffe7ba'] },
  { id: 'ocean', title: 'Ocean · teal / sapphire', colors: ['#20dccf', '#3055d9', '#a6e7ff'] },
  { id: 'rose', title: 'Rose quartz · pink / lavender', colors: ['#ed83b9', '#9379ef', '#ffe1cf'] },
] as const;
export type VisualDesign = { palette: string; speed: number; depth: number; movement: number; response: number; detail: 'balanced' | 'light' };
export const DEFAULT_VISUAL_DESIGN: VisualDesign = { palette: 'original', speed: 1, depth: 1, movement: 1, response: .65, detail: 'balanced' };
export function restoreVisualDesign(input: unknown): VisualDesign {
  const result = { ...DEFAULT_VISUAL_DESIGN };
  if (!input || typeof input !== 'object') return result;
  const value = input as Record<string, unknown>;
  if (VISUAL_PALETTES.some(p => p.id === value.palette)) result.palette = value.palette as string;
  for (const key of ['speed', 'depth', 'movement', 'response'] as const) {
    if (typeof value[key] === 'number' && Number.isFinite(value[key])) {
      const min = key === 'response' || key === 'movement' ? 0 : .25;
      result[key] = Math.max(min, Math.min(key === 'response' ? 2 : 2.5, value[key]));
    }
  }
  if (value.detail === 'light') result.detail = 'light';
  return result;
}
export const IMMERSIVE_VISUALS = [
  { id: 'immersive-cathedral', title: 'Gravitational Cathedral', engine: 'shader', scene: 0, colors: ['#31c9e8', '#7251dc', '#ffc789'] },
  { id: 'immersive-aurora', title: 'Aurora River', engine: 'shader', scene: 1, colors: ['#25e0b6', '#7a57ed', '#acecf3'] },
  { id: 'immersive-crystal', title: 'Crystal Observatory', engine: 'three', scene: 2, colors: ['#65d9f2', '#a575eb', '#ffdc9a'] },
  { id: 'immersive-nursery', title: 'Stellar Nursery', engine: 'shader', scene: 3, colors: ['#2ba5cc', '#bb4f99', '#ffe4ba'] },
  { id: 'immersive-opal', title: 'Liquid Opal', engine: 'butterchurn', scene: 4, colors: ['#44ded6', '#b46dd3', '#f5cea1'] },
  { id: 'immersive-mosaic', title: 'Infinite Mosaic', engine: 'butterchurn', scene: 5, colors: ['#35bfe4', '#9278ee', '#ffd48c'] },
  { id: 'immersive-silk', title: 'Silk Galaxy', engine: 'shader', scene: 6, colors: ['#4fc8d3', '#b968d9', '#fbd1a2'] },
  { id: 'immersive-garden', title: 'Resonance Garden', engine: 'butterchurn', scene: 7, colors: ['#70deab', '#9275e1', '#ffe2ad'] },
] as const;
export const ENVIRONMENTS = [
  { id: 'cinematic-passage', title: 'Prism Wormhole', colors: ['#27ebff', '#8743ff', '#ffe4ae'], mode: 'PASSAGE' },
  { id: 'cinematic-nebula', title: 'Nebula Drift', colors: ['#3ec7ff', '#be46dd', '#ffaf72'], mode: 'NEBULA' },
  { id: 'cinematic-sanctum', title: 'Golden Sanctum', colors: ['#ffc55b', '#38b9ca', '#fff5bd'], mode: 'SANCTUM' },
] as const;
export type EnvironmentId = typeof ENVIRONMENTS[number]['id'];
export function isEnvironment(id: unknown): id is EnvironmentId {
  return ENVIRONMENTS.some(scene => scene.id === id);
}
export const CINEMATIC_VISUALS = [
  { id: 'cinematic-solar', title: 'Solar Halo', colors: ['#ffad51', '#fa5529', '#fff1be'] },
  { id: 'cinematic-tidal', title: 'Tidal Light', colors: ['#40f6df', '#2676fc', '#cafff8'] },
  { id: 'cinematic-lotus', title: 'Lotus Bloom', colors: ['#fc8fdf', '#8643ff', '#ffe2fa'] },
  { id: 'cinematic-body', title: 'Energy Body', colors: ['#61ebff', '#7360ff', '#ffe0a1'] },
  ...ENVIRONMENTS,
] as const;
export type CinematicId = typeof CINEMATIC_VISUALS[number]['id'];
export function isCinematic(id: unknown): id is CinematicId {
  return CINEMATIC_VISUALS.some(scene => scene.id === id);
}

export function visualColors(id: string, design: VisualDesign): readonly string[] {
  const colors = design.palette === 'original'
    ? CINEMATIC_VISUALS.find(v => v.id === id)?.colors ?? IMMERSIVE_VISUALS.find(v => v.id === id)?.colors
    : VISUAL_PALETTES.find(p => p.id === design.palette)?.colors;
  return colors ?? VISUAL_PALETTES[0].colors;
}
