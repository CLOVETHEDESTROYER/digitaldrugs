import { useMemo } from 'react';
import { VisualOptions } from '../components/VisualOptions';
import type { Recording } from '../core/model';
import { VISUAL_PALETTES, visualColors, restoreVisualDesign } from '../core/visualDesign';
import type { ShortPreparedAudio } from './audioMix';
import type { ShortProject } from './model';
import { autoScenes, sceneCues } from './sceneCues';
import { CAMERA_MOVES, MAX_SHOTS, MIN_SHOT, SCENE_TRANSITIONS, shotAt, type SceneTimeline, type Shot } from './sceneTimeline';

function waveform(samples?: Float32Array) {
  if (!samples?.length) return '';
  const peaks = Array.from({ length: 360 }, (_, i) => {
    const width = samples.length / 360;
    let peak = 0;
    for (let x = Math.floor(i * width); x < (i + 1) * width; x += Math.max(1, Math.floor(width / 160))) {
      peak = Math.max(peak, Math.abs(samples[x]));
    }
    return peak;
  });
  const scale = 11 / Math.max(.01, ...peaks);
  return peaks.map((p, i) => 'M' + i + ' ' + (12 - p * scale) + 'v' + (2 * p * scale)).join('');
}

export function useSceneEditor(project: ShortProject, audio: ShortPreparedAudio | null, recording: Recording | null,
  time: number, disabled: boolean, seek: (time: number) => void, change: (timeline: SceneTimeline) => void) {
  const duration = audio?.duration ?? project.duration;
  const cues = useMemo(() => sceneCues(project, audio, recording).filter(c => c.start >= 0 && c.start < duration)
    .sort((a, b) => a.start - b.start), [project, audio, recording, duration]);
  const wave = useMemo(() => waveform(audio?.full[0]), [audio]);
  const timeline = project.sceneTimeline;
  const shots = timeline?.shots ?? [];
  const visible = shots.filter(s => s.start < duration);
  const index = shotAt(visible, Math.min(duration, time));
  const shot = visible[index];
  const end = visible[index + 1]?.start ?? duration;
  const min = index > 0 ? shots[index - 1].start + MIN_SHOT : 0;
  const max = end - MIN_SHOT;
  const canSplit = !!shot && shots.length < MAX_SHOTS && time >= shot.start + MIN_SHOT && time <= max;

  function select(i: number, list = visible) {
    const start = list[i].start;
    const end = Math.min(duration, list[i + 1]?.start ?? duration);
    seek(start + (end - start) / 2);
  }
  function update(patch: Partial<Shot>) {
    if (!timeline) return;
    const next = shots.map((s, i) => i === index ? { ...s, ...patch } : s);
    change({ ...timeline, shots: next });
    if (patch.start !== undefined) select(index, next);
  }
  function move(from: number, to: number) {
    if (!timeline || !visible[from] || !visible[to] || from === to) return;
    const order = shots.slice();
    order.splice(to, 0, ...order.splice(from, 1));
    change({ ...timeline, shots: order.map((s, i) => ({ ...s, start: shots[i].start })) });
    select(to);
  }
  function remove() {
    if (!timeline || visible.length <= 1) return;
    const next = shots.filter((_, i) => i !== index);
    next[0] = { ...next[0], start: 0 };
    change({ ...timeline, shots: next });
    select(Math.min(index, visible.length - 2), next);
  }
  function split() {
    if (!timeline || !canSplit) return;
    const next = shots.slice();
    next.splice(index + 1, 0, { ...shot, start: time });
    change({ ...timeline, shots: next });
    select(index + 1, next);
  }
  function rebuild() {
    change(autoScenes(project, duration, cues));
    seek(0);
  }

  return { project, duration, time, wave, disabled, cues, timeline, visible, index, shot, end, min, max,
    canSplit, change, seek, select, update, move, remove, split, rebuild };
}

type Props = { editor: ReturnType<typeof useSceneEditor> };
export function SceneTrack({ editor: e }: Props) {
  const { timeline, duration, time, disabled } = e;
  if (!timeline?.enabled) return <div className="scene-create">
    <button disabled={disabled} onClick={() => timeline ? e.change({ ...timeline, enabled: true }) : e.rebuild()}>
      {timeline ? 'Resume scene timeline' : 'Create scene timeline'}
    </button>
    <span>{timeline ? timeline.shots.length + ' scenes saved' : e.cues.length > 1 ? 'Use audio and scene cues' : 'Space scenes evenly'}</span>
  </div>;
  const design = restoreVisualDesign(e.project.visualDesign);
  return <fieldset className="scene-track" disabled={disabled}>
    <div className="scene-tools">
      <strong>Cinematic timeline</strong>
      <span>{time.toFixed(2)}s</span>
      <button onClick={e.split} disabled={!e.canSplit} title="Leave at least half a second on each side. Up to 24 scenes.">Split here</button>
      <button onClick={() => e.change({ ...timeline, enabled: false })}>Disable</button>
    </div>
    <div className="scene-rail">
      <div className="scene-clips">
        {e.visible.map((s, i) => {
          const name = window.ZenWavePresets.find(v => v.id === s.visual)?.title ?? s.visual;
          const colors = visualColors(s.visual, { ...design, palette: s.palette || design.palette });
          const width = ((e.visible[i + 1]?.start ?? duration) - s.start) / duration;
          const cue = e.cues.find(c => Math.abs(c.start - s.start) < .01)?.text;
          return <button key={s.start} draggable={!disabled} aria-pressed={i === e.index}
            style={{ width: (width * 100) + '%', background: 'linear-gradient(115deg,' + colors[0] + '45,' + colors[1] + '30)' }}
            title={s.start.toFixed(2) + 's · ' + name + (cue ? ' · ' + cue : '')}
            onClick={() => e.select(i)}
            onDragStart={event => event.dataTransfer.setData('application/zenwave-scene', String(i))}
            onDragOver={event => event.preventDefault()}
            onDrop={event => {
              event.preventDefault();
              const from = event.dataTransfer.getData('application/zenwave-scene');
              if (from && !disabled) e.move(Number(from), i);
            }}>{i + 1} · {name}</button>;
        })}
      </div>
      <svg viewBox="0 0 360 24" preserveAspectRatio="none" aria-hidden="true" onClick={event => {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (!disabled) e.seek((event.clientX - bounds.left) / bounds.width * duration);
      }}>
        <path d={e.wave} stroke="#85bca9" strokeWidth=".65" />
        {e.cues.map((cue, i) => <path key={i} d={'M' + cue.start / duration * 360 + ' 0v7'} stroke="#ffd897" />)}
      </svg>
      <i style={{ left: Math.min(100, time / duration * 100) + '%' }} />
    </div>
  </fieldset>;
}

export function SceneInspector({ editor: e }: Props) {
  const { timeline, shot, index, visible, min, max } = e;
  if (!timeline?.enabled || !shot) return null;
  const choices = e.cues.filter(c => c.start >= min && c.start <= max);
  const current = e.cues.find(c => Math.abs(shot.start - c.start) < .005);
  const supported = /^(immersive|cinematic)-/.test(shot.visual);
  return <section className="scene-inspector">
    <fieldset disabled={e.disabled}>
      <h2>Scene {index + 1} of {visible.length} <span>{shot.start.toFixed(2)} – {e.end.toFixed(2)}s</span></h2>
      {current && <p>{current.text}</p>}
      <label>Scene visual<select value={shot.visual} onChange={ev => e.update({ visual: ev.target.value })}><VisualOptions /></select></label>
      <div className="scene-pair">
        <label>Camera<select value={shot.camera} onChange={ev => e.update({ camera: ev.target.value as Shot['camera'] })}>
          {Object.entries(CAMERA_MOVES).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select></label>
        <label>Travel · {Math.round(shot.intensity * 100)}%<input type="range" disabled={shot.camera === 'still'} min="0" max="2" step=".05"
          value={shot.intensity} onChange={ev => e.update({ intensity: +ev.target.value })} /></label>
      </div>
      {supported && <label>Palette override<select value={shot.palette} onChange={ev => e.update({ palette: ev.target.value })}>
        <option value="">Follow visual design</option>
        {VISUAL_PALETTES.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
      </select></label>}
      {index > 0 && <>
        <div className="scene-pair">
          <label>Start (s)<input type="number" key={shot.start} step="any" min={min} max={max}
            defaultValue={+shot.start.toFixed(3)} onKeyDown={ev => { if (ev.key === 'Enter') ev.currentTarget.blur(); }}
            onBlur={ev => {
              const start = ev.currentTarget.valueAsNumber;
              if (Number.isFinite(start) && start >= min && start <= max && start !== +shot.start.toFixed(3)) e.update({ start });
              else ev.currentTarget.value = String(+shot.start.toFixed(3));
            }} /></label>
          <label>Align start<select value="" disabled={!choices.length} onChange={ev => e.update({ start: +ev.target.value })}>
            <option value="" disabled>{choices.length ? 'Choose cue' : 'No cues'}</option>
            {choices.map((c, i) => <option key={i} value={c.start}>{c.start.toFixed(2)}s · {c.text}</option>)}
          </select></label>
        </div>
        <div className="scene-pair">
          <label>Transition<select value={shot.transition} onChange={ev => e.update({ transition: ev.target.value as Shot['transition'] })}>
            {Object.entries(SCENE_TRANSITIONS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select></label>
          <label>Fade · {shot.fade.toFixed(1)}s<input type="range" disabled={shot.transition === 'cut'} min=".1" max="5" step=".1"
            value={shot.fade} onChange={ev => e.update({ fade: +ev.target.value })} /></label>
        </div>
      </>}
      <div className="scene-tools">
        <button onClick={() => e.move(index, index - 1)} disabled={!index}>Earlier</button>
        <button onClick={() => e.move(index, index + 1)} disabled={index === visible.length - 1}>Later</button>
        <button onClick={e.remove} disabled={visible.length <= 1}>Delete</button>
      </div>
      <label className="check"><input type="checkbox" disabled={visible.length < 2} checked={timeline.loop}
        onChange={ev => e.change({ ...timeline, loop: ev.target.checked })} />Dissolve back to opening</label>
      {timeline.shots.length > visible.length && <p>{timeline.shots.length - visible.length} scenes past the end are saved but skipped.</p>}
      <button className="text-button" onClick={() => {
        if (window.confirm('Replace the scene edits with a new timeline for this audio?')) e.rebuild();
      }}>Rebuild scenes from timing</button>
    </fieldset>
  </section>;
}
