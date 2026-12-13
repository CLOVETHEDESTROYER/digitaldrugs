import { useId } from 'react';
import { DEFAULT_VISUAL_DESIGN, restoreVisualDesign, VISUAL_PALETTES, type VisualDesign } from '../core/visualDesign';

export function VisualDesignControls({ value, disabled = false, onChange }: { value?: VisualDesign; disabled?: boolean; onChange: (value: VisualDesign) => void }) {
  const id = useId(), design = restoreVisualDesign(value);
  const update = (change: Partial<VisualDesign>) => onChange(restoreVisualDesign({ ...design, ...change }));
  return <fieldset disabled={disabled} className="visual-design"><legend>Immersive journey controls</legend>
    <p className="live-note">For Immersive journeys and Cinematic light. Sound response follows background audio.</p>
    <label className="live-field">Scene palette<select aria-label="Scene palette" value={design.palette} onChange={e => update({ palette: e.target.value })}>{VISUAL_PALETTES.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
    {([['speed', 'Flow speed'], ['depth', 'Scene depth'], ['movement', 'Movement intensity'], ['response', 'Sound response']] as const).map(([key, title]) => <div key={key}>
      <label className="range-label" htmlFor={`${id}-${key}`}>{title}<span>{Math.round(design[key] * 100)}%</span></label>
      <input id={`${id}-${key}`} aria-label={title} type="range" min={key === 'response' || key === 'movement' ? 0 : .25} max={key === 'response' ? 2 : 2.5} step=".05" value={design[key]} onChange={e => update({ [key]: Number(e.target.value) })} />
    </div>)}
    <label className="live-field">Visual detail<select aria-label="Visual detail" value={design.detail} onChange={e => update({ detail: e.target.value as VisualDesign['detail'] })}><option value="balanced">Balanced</option><option value="light">Light · older computers</option></select></label>
    <button type="button" onClick={() => onChange({ ...DEFAULT_VISUAL_DESIGN })}>Reset journey controls</button>
  </fieldset>;
}
