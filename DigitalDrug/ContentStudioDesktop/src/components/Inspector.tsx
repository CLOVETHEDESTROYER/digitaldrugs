import { VisualDesignControls } from './VisualDesignControls';
import { VisualRotationControls } from './VisualRotationControls';
import { VisualOptions } from './VisualOptions';
import { NATURE, type Settings } from '../core/model';
export function Inspector({ settings, disabled, onChange }: { settings: Settings; disabled: boolean; onChange: (settings: Settings) => void }) {
  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });
  return <aside className="inspector" aria-label="Video settings"><fieldset disabled={disabled}>
    <section><h2>Visual</h2><select aria-label="Visual" value={settings.visual} onChange={event => update('visual', event.target.value)}>
      <VisualOptions />
    </select><p className="credit">{window.ZenWavePresets.find(p => p.id === settings.visual)?.authorPreset}</p><label className="check"><input type="checkbox" checked={settings.storyScenes !== false} onChange={e => update('storyScenes', e.target.checked)} />Layered story scenes</label><VisualDesignControls value={settings.visualDesign} onChange={value => update('visualDesign', value)} /><VisualRotationControls settings={settings} onChange={onChange} /></section>
    <section><h2>Audio layers</h2>
      <select aria-label="Binaural beat" value={settings.beat} onChange={event => update('beat', event.target.value as Settings['beat'])}><option value="off">None</option><option value="delta">Delta · 3 Hz</option><option value="theta">Theta · 7 Hz</option><option value="alpha">Alpha · 10 Hz</option></select>
      <label className="range-label" htmlFor="beat-level">Binaural level <span>{Math.round(settings.beatLevel * 100)}%</span></label><input id="beat-level" type="range" min="0" max="0.15" step="0.01" value={settings.beatLevel} disabled={settings.beat === 'off'} onChange={event => update('beatLevel', Number(event.target.value))} />
      <div className="sub-divider" />
      <select aria-label="Nature sound" value={settings.nature} onChange={event => update('nature', event.target.value)}>{NATURE.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}</select>
      <label className="range-label" htmlFor="nature-level">Nature level <span>{Math.round(settings.natureLevel * 100)}%</span></label><input id="nature-level" type="range" min="0" max="0.30" step="0.01" value={settings.natureLevel} disabled={!settings.nature} onChange={event => update('natureLevel', Number(event.target.value))} />
    </section>
    <section><h2>Text & branding</h2><label className="check"><input type="checkbox" checked={settings.captions} onChange={event => update('captions', event.target.checked)} />Captions</label><label className="check"><input type="checkbox" checked={settings.branding} onChange={event => update('branding', event.target.checked)} />ZenWave logo &amp; wordmark</label></section>
    <section><h2>Export</h2>
      <select aria-label="Video shape" value={settings.shape} onChange={event => update('shape', event.target.value as Settings['shape'])}><option value="portrait">Portrait · 9:16</option><option value="square">Square · 1:1</option><option value="landscape">Landscape · 16:9</option></select>
      <select aria-label="Export quality" value={settings.quality} onChange={event => update('quality', Number(event.target.value) as Settings['quality'])}><option value="1080">1080p · 30 fps</option><option value="720">720p · 30 fps</option></select>
      <select aria-label="Clip length" value={settings.length} onChange={event => update('length', event.target.value as Settings['length'])}><option value="full">Full recording</option><option value="10">First 10 seconds</option><option value="30">First 30 seconds</option></select>
    </section>
  </fieldset></aside>;
}
