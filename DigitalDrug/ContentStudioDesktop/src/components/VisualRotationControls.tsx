import type { Settings } from '../core/model';
import { restoreRotation } from '../core/visualRotation';
import { IMMERSIVE_VISUALS } from '../core/visualDesign';
import { VISUAL_GROUPS, SACRED_VISUALS } from '../core/visualCatalog';

export function VisualRotationControls({ settings, disabled = false, onChange }: {
  settings: Settings; disabled?: boolean; onChange: (settings: Settings) => void;
}) {
  const rotation = settings.rotation;
  const update = (change: Partial<typeof rotation>) => onChange({ ...settings, rotation: restoreRotation({ ...rotation, ...change }) });
  return <fieldset disabled={disabled} className="visual-rotation">
    <button className="sacred-playlist-button" type="button" onClick={() => {
      const available = SACRED_VISUALS.filter(visual => window.ZenWavePresets.some(preset => preset.id === visual.id));
      if (available.length) onChange({ ...settings, visual: available[0].id, rotation: restoreRotation({ ...rotation, enabled: true, visuals: available.slice(1).map(visual => visual.id) }) });
    }}>Use sacred geometry playlist</button>
    <button type="button" onClick={() => {
      onChange({ ...settings, visual: IMMERSIVE_VISUALS[0].id, rotation: restoreRotation({ ...rotation, enabled: true, interval: 180, fade: 12, visuals: IMMERSIVE_VISUALS.slice(1).map(v => v.id) }) });
    }}>Use immersive journey playlist</button>
    <label className="check"><input type="checkbox" checked={rotation.enabled} onChange={event => update({ enabled: event.target.checked })} />Rotate animations automatically</label>
    {rotation.enabled && <>
      <label className="live-field">Minutes between transitions<input aria-label="Minutes between transitions" type="number" min="0.1" max="60" step="0.1" value={rotation.interval / 60} onChange={event => {
        const minutes = event.target.valueAsNumber;
        if (Number.isFinite(minutes)) update({ interval: minutes * 60 });
      }} /></label>
      <label className="live-field">Crossfade seconds<input aria-label="Crossfade seconds" type="number" min="1" max={Math.min(30, rotation.interval / 2)} step="1" value={rotation.fade} onChange={event => {
        if (Number.isFinite(event.target.valueAsNumber)) update({ fade: event.target.valueAsNumber });
      }} /></label>
      <details><summary>Choose animations</summary>
        <p className="live-note">The starting visual plays first. Other animations follow in the order you select them, then repeat.</p>
        {VISUAL_GROUPS.map(group => <div className="visual-collection" key={group.id}><h3>{group.title}</h3>{window.ZenWavePresets.filter(visual => (visual.collection ?? 'classic') === group.id).map(visual => <label className="check" key={visual.id}>
          <input type="checkbox" checked={visual.id === settings.visual || rotation.visuals.includes(visual.id)} disabled={visual.id === settings.visual} onChange={event => update({
            visuals: event.target.checked ? [...rotation.visuals, visual.id] : rotation.visuals.filter(id => id !== visual.id),
          })} />{visual.title}
        </label>)}</div>)}
      </details>
      {!rotation.visuals.some(id => id !== settings.visual && window.ZenWavePresets.some(v => v.id === id)) && <p role="status">Choose another animation to enable transitions.</p>}
    </>}
  </fieldset>;
}
