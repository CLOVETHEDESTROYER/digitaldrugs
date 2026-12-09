import { VISUAL_GROUPS } from '../core/visualCatalog';

export function VisualOptions() {
  return VISUAL_GROUPS.map(group => <optgroup key={group.id} label={group.title}>
    {window.ZenWavePresets.filter(visual => (visual.collection ?? 'classic') === group.id).map(visual => <option key={visual.id} value={visual.id}>{visual.title}</option>)}
  </optgroup>);
}
