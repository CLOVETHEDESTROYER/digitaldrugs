import { QuantumBlockControls } from './QuantumBlockControls';
import type { Recording } from '../core/model';
import { VisualOptions } from '../components/VisualOptions';
import { applyRhythm, RHYTHMS, type LiveBlock, type Rhythm } from './model';

export function BlockEditor({ block, recordings, disabled, rotating = false, onChange }: { block: LiveBlock; recordings: Recording[]; disabled: boolean; rotating?: boolean; onChange: (block: LiveBlock) => void }) {
  const numberField = (title: string, value: number, min: number, max: number, update: (n: number) => void) => <label className="live-field inline-number">{title}<input type="number" min={min} max={max} step="1" value={value} onChange={event => update(Math.max(min, Math.min(max, Math.round(Number(event.target.value)))))} /></label>;
  return <fieldset disabled={disabled} className="block-editor"><h2>Selected block</h2>
    {(block.kind === 'mantra' || block.kind === 'story') && <>
      <label className="live-field">Recording<select value={block.recordingId} onChange={event => onChange({ ...block, recordingId: event.target.value })}>{recordings.filter(r => block.kind !== 'story' || r.metadata).map(recording => <option key={recording.id} value={recording.id}>{recording.title}</option>)}</select></label>
      {numberField('Complete repetitions', block.repeats, 1, 20, repeats => onChange({ ...block, repeats }))}
      {numberField('Rest between repetitions (s)', block.rest, 0, 60, rest => onChange({ ...block, rest }))}
      <p className="live-note">Every repetition plays the full recording. Captions follow its original timing.</p>
      {recordings.find(r => r.id === block.recordingId)?.timing !== 'timed' && <p className="timing-note">Captions may be absent or estimated. Review before broadcasting.</p>}
    </>}
    {block.kind === 'breathing' && <>
      <label className="live-field">Practice<select value={block.preset} onChange={event => onChange(applyRhythm(block, event.target.value as Rhythm))}>{Object.entries(RHYTHMS).map(([id, item]) => <option key={id} value={id}>{item.title}</option>)}</select></label>
      {numberField('Complete cycles', block.cycles, 1, 120, cycles => onChange({ ...block, cycles }))}
      <p className="live-rhythm">{block.inhale}s in · {block.hold}s hold · {block.exhale}s out · {block.pause}s pause</p>
      {block.preset === 'custom' && <>
        {numberField('Inhale (s)', block.inhale, 2, 10, inhale => onChange({ ...block, inhale }))}
        {numberField('Hold after inhale (s)', block.hold, 0, 8, hold => onChange({ ...block, hold }))}
        {numberField('Exhale (s)', block.exhale, 2, 10, exhale => onChange({ ...block, exhale }))}
        {numberField('Pause after exhale (s)', block.pause, 0, 8, pause => onChange({ ...block, pause }))}
      </>}
      <p className="live-note">Timed studio pacing · 6 seconds to settle in, complete cycles, then 4 seconds of natural breathing. Guide viewers with your microphone in LIVE Studio.</p>
      <p className="live-note">Breathe comfortably. Skip holds if uncomfortable. Stop and breathe normally if dizzy.</p>
    </>}
    {block.kind === 'ambient' && block.quantum && <QuantumBlockControls block={block} value={block.quantum} onChange={onChange} />}
    {block.kind === 'ambient' && !block.quantum && <>
      {numberField('Ambient duration (s)', block.seconds, 5, 3600, seconds => onChange({ ...block, seconds }))}
      <p className="live-note">Nature and binaural audio continue through repeated passes. Visuals follow the animation rotation settings.</p>
    </>}
    {block.kind === 'reflection' && <>
      <label className="live-field">Reflection prompt<textarea maxLength={180} rows={4} value={block.prompt} onChange={event => onChange({ ...block, prompt: event.target.value })} /></label>
      {numberField('Length (s)', block.seconds, 5, 300, seconds => onChange({ ...block, seconds }))}
    </>}
    {!(block.kind === 'ambient' && block.quantum) && <label className="live-field">Block visual<select disabled={rotating} value={block.visual} onChange={event => onChange({ ...block, visual: event.target.value })}><VisualOptions /></select></label>}
  </fieldset>;
}
