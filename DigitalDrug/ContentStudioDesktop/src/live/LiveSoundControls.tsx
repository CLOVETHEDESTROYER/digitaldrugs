import { NATURE, type Recording } from '../core/model';
import { useEffect, useRef } from 'react';
import { CHAKRAS } from './soundPlan';
import type { LiveSession } from './model';

type Props = { session: LiveSession; disabled: boolean; onChange: (session: LiveSession) => void };
export function NatureRotationControls({ session, disabled, onChange }: Props) {
  const rotation = session.natureRotation;
  const update = (change: Partial<typeof rotation>) => onChange({ ...session, natureRotation: { ...rotation, ...change } });
  return <fieldset disabled={disabled} className="sound-controls">
    <label className="check"><input type="checkbox" checked={rotation.enabled} onChange={e => onChange({ ...session, settings: { ...session.settings, nature: e.target.checked && !session.settings.nature ? 'river' : session.settings.nature }, natureRotation: { ...rotation, enabled: e.target.checked } })} />Rotate nature sounds automatically</label>
    {rotation.enabled && <>
      <label className="live-field">Minutes between nature sounds<input aria-label="Minutes between nature sounds" type="number" min="0.1" max="60" step="0.1" value={rotation.interval / 60} onChange={e => { if (Number.isFinite(e.target.valueAsNumber)) update({ interval: Math.max(6, Math.min(3600, e.target.valueAsNumber * 60)) }); }} /></label>
      <label className="live-field">Nature crossfade seconds<input aria-label="Nature crossfade seconds" type="number" min="1" max={Math.min(30, rotation.interval / 2)} value={Math.min(rotation.fade, rotation.interval / 2)} onChange={e => { if (Number.isFinite(e.target.valueAsNumber)) update({ fade: Math.max(1, Math.min(30, rotation.interval / 2, e.target.valueAsNumber)) }); }} /></label>
      <details><summary>Choose nature sounds</summary><p className="live-note">The starting nature sound plays first, followed by checked sounds in selection order. The playlist repeats independently of queue blocks and visuals.</p>
        {NATURE.filter(n => n.file).map(n => <label className="check" key={n.id}><input type="checkbox" checked={session.settings.nature === n.id || rotation.sounds.includes(n.id)} disabled={session.settings.nature === n.id} onChange={e => update({ sounds: e.target.checked ? [...rotation.sounds, n.id] : rotation.sounds.filter(id => id !== n.id) })} />{n.title}</label>)}
      </details>
      <p className="live-note">20 minutes gives three sound sections in an hour. Continuous River and River Valley currently use the same original audio.</p>
    </>}
    <label className="range-label" htmlFor="nature-live-level">Nature sound level<span>{Math.round(session.settings.natureLevel * 100)}%</span></label><input id="nature-live-level" type="range" min="0" max=".3" step=".01" value={session.settings.natureLevel} onChange={e => onChange({ ...session, settings: { ...session.settings, natureLevel: Number(e.target.value) } })} />
  </fieldset>;
}

export function ChakraControls({ session, disabled, onChange }: Props) {
  const cues = session.chakraCues;
  const update = (change: Partial<typeof cues>) => onChange({ ...session, chakraCues: { ...cues, ...change } });
  return <fieldset disabled={disabled} className="sound-controls"><h2>Chakra sound cues</h2>
    <label className="check"><input type="checkbox" checked={cues.enabled} onChange={e => update({ enabled: e.target.checked })} />Play scheduled chakra sounds</label>
    {cues.enabled && <>
      <div className="sound-presets"><button type="button" onClick={() => update({ interval: 60 })}>Every minute</button><button type="button" onClick={() => update({ interval: 180 })}>Every 3 minutes</button></div>
      <label className="live-field">Minutes between chakra sounds<input aria-label="Minutes between chakra sounds" type="number" min=".1" max="60" step=".1" value={cues.interval / 60} onChange={e => { if (Number.isFinite(e.target.valueAsNumber)) update({ interval: Math.max(6, Math.min(3600, e.target.valueAsNumber * 60)) }); }} /></label>
      <label className="check"><input type="checkbox" checked={cues.atStart} onChange={e => update({ atStart: e.target.checked })} />Play first chakra sound at session start</label>
      <label className="range-label" htmlFor="chakra-live-level">Chakra level<span>{Math.round(cues.volume * 100)}%</span></label><input id="chakra-live-level" type="range" min="0" max=".3" step=".01" value={cues.volume} onChange={e => update({ volume: Number(e.target.value) })} />
      <details><summary>Choose chakra sounds ({cues.sounds.length} selected)</summary><p className="live-note">Select one to repeat it, or several to cycle through them. Each cue plays once; it never loops or overlaps the next cue.</p>
        {CHAKRAS.map(c => <label className="check" key={c.id}><input type="checkbox" checked={cues.sounds.includes(c.id)} onChange={e => update({ sounds: e.target.checked ? [...cues.sounds, c.id] : cues.sounds.filter(id => id !== c.id) })} />{c.title}</label>)}
      </details>
    </>}
  </fieldset>;
}

export function MantraScheduleControls({ session, disabled, onChange, recordings, onEdit }: Props & { recordings: Recording[]; onEdit: () => void }) {
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => { controls.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, []);
  const schedule = session.mantraSchedule;
  const update = (change: Partial<typeof schedule>) => onChange({ ...session, mantraSchedule: { ...schedule, ...change } });
  const blocks = session.blocks.filter(b => b.kind === 'mantra' || b.kind === 'story');
  return <div className="sound-controls" ref={controls}><h3>Mantra timing &amp; rotation</h3>
    <p className="live-note">{disabled ? 'Pause before changing timing, then prepare the session again.' : 'Choose how recordings enter your LIVE. Prepare the session after changing timing or the selection.'}</p>
    <fieldset disabled={disabled}><label className="live-field">Mantra playback timing<select aria-label="Mantra playback timing" value={schedule.mode} onChange={e => update({ mode: e.target.value as typeof schedule.mode })}><option value="queue">Follow queue blocks</option><option value="interval">Timed intervals · replaces queue narration</option></select></label>
      {schedule.mode === 'queue' ? <>
        <p className="live-note">{blocks.length ? 'Queue blocks control recording order, complete repetitions and rest between plays.' : 'This session has no mantra blocks. Choose Timed intervals to play recordings over the ambient soundscape.'}</p>
        {blocks.length > 0 && <button type="button" onClick={onEdit}>Edit queue mantra settings</button>}
      </> : <>
        <label className="live-field">Minutes between mantras<input aria-label="Minutes between mantras" type="number" min=".5" max="60" step=".5" value={schedule.interval / 60} onChange={e => { if (Number.isFinite(e.target.valueAsNumber)) update({ interval: Math.max(30, Math.min(3600, e.target.valueAsNumber * 60)) }); }} /></label>
        <label className="check"><input type="checkbox" checked={schedule.atStart} onChange={e => update({ atStart: e.target.checked })} />Play first mantra at session start</label>
        <p className="live-note">One complete recording per interval, cycling through your selections. The interval must fit the longest recording. Nature and chakra sounds keep their own schedules. The voice switch mutes or unmutes this schedule; Restart returns to the first recording.</p>
        <details><summary>Choose recorded mantras ({schedule.recordings.length} selected)</summary>{recordings.filter(r => !r.metadata).map(r => <label className="check" key={r.id}><input type="checkbox" checked={schedule.recordings.includes(r.id)} disabled={!schedule.recordings.includes(r.id) && schedule.recordings.length >= 10} onChange={e => update({ recordings: e.target.checked ? [...schedule.recordings, r.id] : schedule.recordings.filter(id => id !== r.id) })} />{r.title}</label>)}</details>
      </>}
    </fieldset>
  </div>;
}
