import type { Settings } from '../core/model';
import { restoreRotation } from '../core/visualRotation';

export function VisualRotationControls({ settings, disabled = false, onChange }: {
  settings: Settings; disabled?: boolean; onChange: (settings: Settings) => void;
}) {
  const rotation = settings.rotation;
  const update = (change: Partial<typeof rotation>) => onChange({ ...settings, rotation: restoreRotation({ ...rotation, ...change }) });
  return <fieldset disabled={disabled} className="visual-rotation">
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
        {window.ZenWavePresets.map(visual => <label className="check" key={visual.id}>
          <input type="checkbox" checked={visual.id === settings.visual || rotation.visuals.includes(visual.id)} disabled={visual.id === settings.visual} onChange={event => update({
            visuals: event.target.checked ? [...rotation.visuals, visual.id] : rotation.visuals.filter(id => id !== visual.id),
          })} />{visual.title}
        </label>)}
      </details>
      {!rotation.visuals.some(id => id !== settings.visual && window.ZenWavePresets.some(v => v.id === id)) && <p role="status">Choose another animation to enable transitions.</p>}
    </>}
  </fieldset>;
}
