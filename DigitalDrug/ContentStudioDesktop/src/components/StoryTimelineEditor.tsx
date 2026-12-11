import { useEffect, useRef, useState } from 'react';
import { captionAt, formatTime, type Recording } from '../core/model';
import { drawStoryLayers } from '../core/layeredStory';
import { alignScenes, captionsFromWords, closeSceneEnds, draftScenes, SCENE_MOVES, SCENE_THEMES, type NarrationWord, type StoryScene } from '../core/storyTimeline';

export function StoryTimelineEditor({ recording, onSave, onClose }: { recording: Recording; onSave: (item: Recording) => void; onClose: () => void }) {
  const duration = recording.duration ?? 0;
  const [words, setWords] = useState(recording.words ?? []);
  const [cues, setCues] = useState(recording.cues);
  const [scenes, setScenes] = useState(recording.scenes ?? []);
  const [pace, setPace] = useState<StoryScene['pace']>('calm');
  const [captionSize, setCaptionSize] = useState(7);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [time, setTime] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  async function run(operation: () => Promise<void> | void) {
    setBusy(true); setNotice('');
    try { await operation(); } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  function acceptWords(next: NarrationWord[]) {
    const captions = captionsFromWords(next, captionSize);
    setWords(next); setCues(captions);
    if (!scenes.length) setScenes(draftScenes(captions, duration, pace));
    setNotice('Word timings loaded. Review the transcript, captions and scene starts before saving.');
  }
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d'); if (!ctx) return;
    ctx.fillStyle = '#0b1720'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const preview = scenes.map((scene, i) => ({ ...scene, end: scenes[i + 1]?.start ?? duration }));
    drawStoryLayers(ctx, { ...recording, scenes: preview }, time);
  }, [scenes, time, recording, duration]);
  const change = (id: string, update: Partial<StoryScene>) => setScenes(scenes.map(s => s.id === id ? { ...s, ...update } : s));
  return <div className="story-overlay"><section className="story-dialog timeline-dialog" role="dialog" aria-modal="true" aria-label="Narration timing and scenes">
    <h2>Narration timing &amp; scenes</h2><p>{recording.title} · {formatTime(duration)}</p>
    <button disabled={busy} onClick={onClose}>Close without saving</button>
    <fieldset disabled={busy}><legend>Narration timing</legend>
      <p>Use the actual narration’s word timestamps to place captions and scene changes. The audio and its pauses stay intact.</p>
      <button onClick={() => void run(async () => {
        const result = await window.studio!.storyTimeline({ action: 'importWords', id: recording.id }); if (result) acceptWords(result);
      })}>Import Whisper word timings</button>
      <button onClick={() => void run(async () => {
        setNotice('Transcribing locally. The first run may download the speech model; this can take several minutes.');
        const result = await window.studio!.storyTimeline({ action: 'transcribe', id: recording.id }); if (result) acceptWords(result);
      })}>Transcribe narration locally</button>
      <p>Local transcription requires Python 3 and faster-whisper. First use downloads its small model; narration stays on this computer. No paid API request. You can also import existing Whisper JSON.</p>
      <label>Caption length<select value={captionSize} onChange={e => setCaptionSize(Number(e.target.value))}><option value={7}>Calm phrases · up to 7 words</option><option value={2}>Short captions · up to 2 words</option></select></label>
      <button disabled={!words.length} onClick={() => { setCues(captionsFromWords(words, captionSize)); setNotice('Captions rebuilt from word timings.'); }}>Rebuild captions</button>
      <p>{words.length} timed words · {cues.length} captions · {scenes.length} scenes</p>
      <details><summary>Timed transcript</summary><div className="timed-transcript">{(words.length ? words.map(w => ({ start: w.start, text: w.word })) : cues).map((c, i) => <span key={i} title={c.start.toFixed(2) + ' seconds'}>{c.text} </span>)}</div></details>
    </fieldset>
    <fieldset disabled={busy}><legend>Layered scene plan</legend>
      <label>Scene pacing<select value={pace} onChange={e => setPace(e.target.value as StoryScene['pace'])}><option value="calm">Relaxed · longer scenes, gentle movement</option><option value="story">Story · more frequent changes</option></select></label>
      <button disabled={!cues.length} onClick={() => { setScenes(draftScenes(cues, duration, pace)); setNotice('Draft scene plan replaced. Choose landscapes and review the timing.'); }}>Draft scenes from captions</button>
      <button disabled={!words.length || !scenes.length} onClick={() => void run(() => { setScenes(alignScenes(scenes, words, duration)); setNotice('Scene starts aligned to the spoken cue phrases.'); })}>Align scene cues</button>
      <p>Align cues matches spoken phrases in order. You can also edit start times directly. Scenes crossfade, with foreground, middle and distant layers moving at different speeds.</p>
      {scenes.map((scene, index) => <section className="scene-card" key={scene.id} aria-label={'Scene ' + (index + 1)}>
        <h3>Scene {index + 1}</h3>
        <div className="scene-fields"><label>Start seconds<input aria-label={'Scene ' + (index + 1) + ' start'} type="number" min="0" max={duration} step="0.01" value={scene.start} onChange={e => change(scene.id, { start: Number(e.target.value) })} /></label>
        <label>Spoken cue<input value={scene.cue} maxLength={300} onChange={e => change(scene.id, { cue: e.target.value })} /></label>
        <label>Landscape<select aria-label="Landscape" value={scene.theme} onChange={e => change(scene.id, { theme: e.target.value as StoryScene['theme'] })}>{SCENE_THEMES.map(theme => <option key={theme}>{theme}</option>)}</select></label>
        <label>Camera<select aria-label="Camera" value={scene.motion} onChange={e => change(scene.id, { motion: e.target.value as StoryScene['motion'] })}>{SCENE_MOVES.map(move => <option key={move}>{move}</option>)}</select></label>
        <label>Movement<select aria-label="Movement" value={scene.pace} onChange={e => change(scene.id, { pace: e.target.value as StoryScene['pace'] })}><option value="calm">Gentle</option><option value="story">Story</option></select></label></div>
        <button onClick={() => { setTime(scene.start + Math.min(3, ((scenes[index + 1]?.start ?? duration) - scene.start) / 2)); }}>Preview scene</button>
        <button onClick={() => setScenes(scenes.filter(s => s.id !== scene.id))}>Remove scene {index + 1}</button>
      </section>)}
      <button disabled={scenes.length >= 200 || duration <= 0} onClick={() => {
        const start = scenes.length ? Math.min(duration - .1, scenes.at(-1)!.start + 3) : 0;
        setScenes([...scenes, { id: 'scene-' + crypto.randomUUID(), start, end: duration, cue: '', label: '', theme: 'river', motion: 'drift', pace }]);
      }}>Add scene</button>
      <button disabled={!scenes.length} onClick={() => setScenes([])}>Clear scene plan</button>
    </fieldset>
    <div className="scene-preview"><canvas ref={canvas} width={270} height={480} aria-label="Layered scene preview" /><div><label>Scene preview position<input type="range" min="0" max={Math.max(0, duration - .001)} step="0.1" value={time} onChange={e => setTime(Number(e.target.value))} /></label><p>{time.toFixed(1)} seconds</p><p>{captionAt(cues, time)}</p></div></div>
    <p>Save to use this plan in recording preview, MP4 exports and LIVE Story blocks. Use “Layered story scenes” in visual settings to switch back to the animation playlist.</p>
    <button disabled={busy} onClick={() => void run(async () => {
      const item = await window.studio!.storyTimeline({ action: 'save', id: recording.id, words, cues, scenes: closeSceneEnds(scenes, duration) }); onSave(item);
    })}>Save timing &amp; scenes</button>
    <p role="status" aria-live="polite">{notice || (busy ? 'Working…' : '')}</p>
  </section></div>;
}
