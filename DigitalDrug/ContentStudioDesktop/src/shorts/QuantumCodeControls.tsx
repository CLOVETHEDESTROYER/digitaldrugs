import { CINEMATIC_VISUALS } from '../core/visualDesign';
import { VisualOptions } from '../components/VisualOptions';
import type { Recording } from '../core/model';
import type { ShortProject } from './model';
import { BODY_FOCUS, defaultQuantum, QUANTUM_DURATIONS, QUANTUM_PRESETS, quantumCredit, quantumPreset, quantumSequence, validQuantumDigits, type QuantumSettings } from './quantum';

export function QuantumCodeControls({ project, recordings, disabled, onChange, onImport }: {
  project: ShortProject; recordings: Recording[]; disabled: boolean;
  onChange: (update: Partial<ShortProject>) => void; onImport: () => void;
}) {
  const settings = project.quantum ?? defaultQuantum();
  const change = (update: Partial<QuantumSettings>) => onChange({ quantum: { ...settings, ...update } });
  const sequence = quantumSequence(settings);
  const hasBundledVoice = !!quantumPreset(settings.presetId) && settings.presetId !== 'gateway-55515';
  return <fieldset className="quantum-controls" disabled={disabled}>
    <h2>Repeat-along</h2>
    <label className="live-field">Sequence preset
      <select aria-label="Sequence preset" value={settings.presetId} onChange={e => {
        const id = e.target.value, preset = quantumPreset(id);
        onChange({ title: preset?.title ?? 'Custom Quantum Code', quantum: {
          ...settings, presetId: id, intention: preset?.intention ?? settings.intention, voice: 'off',
        }, narrationId: '' });
      }}>
        {QUANTUM_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.title}</option>)}
        <option value="custom">Custom sequence</option>
      </select>
    </label>
    {settings.presetId === 'custom' ? <label className="live-field">Custom digits
      <input inputMode="text" maxLength={31} value={settings.customDigits} placeholder="00 12 507"
        onChange={e => change({ customDigits: e.target.value.replace(/[^0-9 ]/g, '') })} />
    </label> : <p className="quantum-sequence">{sequence}</p>}
    {!validQuantumDigits(sequence) && <p className="muted">Enter up to 16 digits. Spaces can separate groups.</p>}
    <p className="muted">{quantumCredit(settings)}</p>
    <label className="live-field">Intention
      <textarea rows={2} maxLength={120} value={settings.intention} onChange={e => change({ intention: e.target.value })} />
    </label>
    <label className="live-field">Practice duration
      <select aria-label="Practice duration" value={project.duration} onChange={e => onChange({ duration: Number(e.target.value) })}>
        {QUANTUM_DURATIONS.map(seconds => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
      </select>
    </label>
    {!project.sceneTimeline?.enabled && <label className="live-field">Practice visual
      <select aria-label="Practice visual" value={settings.visual} onChange={e => change({ visual: e.target.value as QuantumSettings['visual'] })}>
        <optgroup label="Cinematic light">
          {CINEMATIC_VISUALS.map(scene => <option key={scene.id} value={scene.id}>{scene.title}</option>)}
        </optgroup>
        <option value="ambient">Ambient animation</option>
        <option value="body">Body outline</option>
      </select>
    </label>}
    {(project.sceneTimeline?.enabled ? project.sceneTimeline.shots.some(s => s.visual === 'cinematic-body')
      : settings.visual === 'body' || settings.visual === 'cinematic-body') && <label className="live-field">Attention point
      <select aria-label="Attention point" value={settings.focus} onChange={e => change({ focus: e.target.value as QuantumSettings['focus'] })}>
        {BODY_FOCUS.map(region => <option key={region} value={region}>{region[0].toUpperCase() + region.slice(1)}</option>)}
      </select>
    </label>}
    {!project.sceneTimeline?.enabled && settings.visual === 'ambient' && <label className="live-field">Ambient backdrop
      <select aria-label="Ambient backdrop" value={project.backdropVisual} onChange={e => onChange({ backdropVisual: e.target.value })}>
        <option value="">Slow light rings</option><VisualOptions />
      </select>
    </label>}
    <label className="live-field">Practice voice
      <select aria-label="Practice voice" value={settings.voice} onChange={e => change({ voice: e.target.value as QuantumSettings['voice'] })}>
        <option value="off">Off · repeat silently</option>
        {hasBundledVoice && <option value="bundled">ZenWave recorded guidance</option>}
        <option value="recording">My narration</option>
      </select>
    </label>
    {settings.voice === 'recording' && <>
      <label className="live-field">Practice narration
        <select aria-label="Practice narration" value={project.narrationId} onChange={e => onChange({ narrationId: e.target.value })}>
          <option value="">Choose a recording</option>
          {recordings.filter(recording => recording.metadata).map(recording => <option key={recording.id} value={recording.id}>{recording.title}</option>)}
        </select>
      </label>
      <button type="button" className="sacred-playlist-button" disabled={!window.studio} onClick={onImport}>Import narration audio</button>
    </>}
    {settings.voice !== 'off' && <p className="muted">Voice plays once, followed by quiet repetition. Individual digits follow matching word timings when available.</p>}
  </fieldset>;
}
