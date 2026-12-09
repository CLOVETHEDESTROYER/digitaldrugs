import { defaultChakraJourney } from './chakraJourney.ts';
import { defaultNatureRotation, defaultChakraCues, defaultMantraSchedule } from './soundPlan.ts';
import { NATURE, restoreSettings, DEFAULT_SETTINGS } from '../core/model.ts';
import { newBlock, type LiveSession } from './model.ts';

export function quickRelaxSession(available: string[], random: () => number = Math.random): LiveSession {
  const visuals = [...new Set(available)];
  if (!visuals.length) throw new Error('No relaxation visuals are available.');
  // Shuffle once per session so the selected order can be saved and replayed.
  for (let i = visuals.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [visuals[i], visuals[other]] = [visuals[other], visuals[i]];
  }
  const beats = ['delta', 'theta', 'alpha'] as const;
  const nature = NATURE.filter(item => item.file);
  const settings = restoreSettings(DEFAULT_SETTINGS);
  settings.visual = visuals[0];
  settings.beat = beats[Math.floor(random() * beats.length)];
  settings.beatLevel = .04;
  settings.nature = nature[Math.floor(random() * nature.length)].id;
  settings.natureLevel = .2;
  settings.captions = false;
  settings.branding = true;
  settings.shape = 'portrait';
  settings.length = 'full';
  settings.rotation = { enabled: true, interval: 240, fade: 12, visuals: visuals.slice(1) };
  return {
    chakraJourney: defaultChakraJourney(), natureRotation: defaultNatureRotation(), chakraCues: defaultChakraCues(), mantraSchedule: defaultMantraSchedule(), schemaVersion: 1, name: 'Relaxation LIVE', loop: true, narration: false, beatInfo: true,
    ambientLevel: .7, guides: false, layout: { right: 8, bottom: 12 }, settings,
    blocks: [newBlock('ambient', undefined, settings.visual)],
  };
}
