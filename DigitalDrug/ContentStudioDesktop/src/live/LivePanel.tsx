import { quickRelaxSession } from './quickRelax';
import { VisualRotationControls } from '../components/VisualRotationControls';
import { loadLibrary } from '../core/library';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { formatTime, NATURE, type Recording, type Settings } from '../core/model';
import { BlockEditor } from './BlockEditor';
import { SessionQueue } from './SessionQueue';
import { CLOSED_STATE, contentKey, newBlock, parseSession, starterSession, type LiveBlock, type LiveCommand, type LiveSession } from './model';

function loadDraft() {
  try { const stored = localStorage.getItem('zenwave.live.v1'); if (stored) return parseSession(JSON.parse(stored)); } catch { /* A damaged draft does not prevent a new session. */ }
  return starterSession();
}
export default function LivePanel({ onRecording }: { onRecording: () => void }) {
  const [session, setSession] = useState<LiveSession>(loadDraft);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selected, setSelected] = useState(session.blocks[0].id);
  const [state, setState] = useState(CLOSED_STATE);
  const [frame, setFrame] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [preparedKey, setPreparedKey] = useState('');
  const submitted = useRef('');
  const quickStart = useRef('');
  const controlRevision = useRef(0);
  const inspector = useRef<HTMLElement>(null);
  const busy = state.status === 'preparing', running = state.status === 'playing';
  const prepared = ['ready', 'playing', 'paused', 'finished'].includes(state.status);
  const changed = preparedKey !== contentKey(session);
  const block = session.blocks.find(b => b.id === selected) ?? session.blocks[0];
  useEffect(() => { if (inspector.current) inspector.current.scrollTop = 0; }, [block.id]);
  useEffect(() => {
    loadLibrary().then(setRecordings).catch(problem => setError(problem.message));
    const bridge = window.studio;
    if (!bridge) return;
    const unsubscribe = bridge.onLiveState(next => {
      setState(next);
      if (next.status === 'ready' && submitted.current) {
        controlRevision.current = next.controlRevision ?? 0;
        setPreparedKey(submitted.current);
        if (quickStart.current === submitted.current) {
          quickStart.current = '';
          void bridge.liveCommand({ type: 'play' }).catch(problem => setError(String(problem)));
        }
      }
      if (next.status === 'closed' || next.status === 'error') { setPreparedKey(''); quickStart.current = ''; controlRevision.current = 0; }
      if (next.status === 'error') setError(next.message);
      if (['ready', 'playing', 'paused', 'finished'].includes(next.status) && (next.controlRevision ?? 0) >= controlRevision.current) {
        controlRevision.current = next.controlRevision ?? 0;
        setSession(previous => previous.narration === next.narration && previous.ambientLevel === next.ambientLevel && previous.beatInfo === next.beatInfo ? previous : { ...previous, narration: next.narration, beatInfo: next.beatInfo, ambientLevel: next.ambientLevel });
      }
    });
    const unframe = bridge.onLiveFrame(setFrame);
    return () => { quickStart.current = ''; unsubscribe(); unframe(); void bridge.liveCommand({ type: 'pause' }); };
  }, []);
  useEffect(() => { try { localStorage.setItem('zenwave.live.v1', JSON.stringify(session)); } catch { setNotice('Local storage is unavailable. Save the session to a file to keep it.'); } }, [session]);
  async function command(next: LiveCommand) {
    setError(''); setNotice('');
    try { await window.studio?.liveCommand(next); } catch (problem) { if (next.controlRevision === controlRevision.current) controlRevision.current = 0; setError(String(problem)); }
  }
  async function prepare(auto = false) {
    if (!window.studio || busy || running || quickStart.current) return;
    setError(''); setNotice(''); setFrame(''); controlRevision.current = 0;
    try {
      const curated = window.ZenWavePresets.filter(item => item.collection === 'space' || item.collection === 'story');
      const parsed = auto ? quickRelaxSession((curated.length ? curated : window.ZenWavePresets).map(item => item.id)) : parseSession(session);
      setSession(parsed);
      if (auto) setSelected(parsed.blocks[0].id);
      submitted.current = contentKey(parsed);
      quickStart.current = auto ? submitted.current : '';
      setState(previous => ({ ...previous, status: 'preparing', message: auto ? 'Starting a random relaxation mix…' : 'Opening the clean output…' }));
      await window.studio.livePrepare(parsed);
    } catch (problem) {
      quickStart.current = '';
      setState(previous => ({ ...previous, status: 'error' }));
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }
  function add(kind: LiveBlock['kind']) {
    const next = newBlock(kind, (kind === 'story' ? recordings.find(r => r.metadata) : recordings[0])?.id ?? 'abundance');
    setSession({ ...session, blocks: [...session.blocks, next] }); setSelected(next.id);
  }
  function settings<K extends keyof Settings>(key: K, value: Settings[K]) { setSession({ ...session, settings: { ...session.settings, [key]: value } }); }
  async function save() {
    try { if (await window.studio?.saveLive(parseSession(session))) setNotice('Session saved.'); }
    catch (problem) { setError(problem instanceof Error ? problem.message : String(problem)); }
  }
  async function open() {
    try { const value = await window.studio?.loadLive(); if (!value) return; const parsed = parseSession(value); setSession(parsed); setSelected(parsed.blocks[0].id); setNotice('Session loaded. Prepare it to update the output.'); setError(''); }
    catch (problem) { setError(problem instanceof Error ? problem.message : String(problem)); }
  }
  const toggleNarration = (value: boolean) => { setSession(previous => ({ ...previous, narration: value })); if (prepared) void command({ type: 'narration', value, controlRevision: ++controlRevision.current }); };
  return <div className="app-shell live-shell"><AppHeader mode="live" onModeChange={mode => { if (mode === 'recording' && !busy) onRecording(); }}><button className="quick-relax-button" onClick={() => void prepare(true)} disabled={busy || running || !window.studio}>Quick Relax LIVE</button><button className="export-button" onClick={() => void prepare()} disabled={busy || running || !recordings.length || !window.studio}>{busy ? 'Preparing…' : 'Prepare session'}</button></AppHeader>
    <div className="live-editor">
      <aside className="live-queue-pane"><div className="live-pane-heading"><h2>Session queue</h2><span>{session.blocks.length} / 30</span></div>
        <fieldset disabled={busy || running}><label className="live-field">Session name<input maxLength={100} value={session.name} onChange={event => setSession({ ...session, name: event.target.value })} /></label>
        <label className="check"><input type="checkbox" checked={session.loop} onChange={event => setSession({ ...session, loop: event.target.checked })} />Repeat the session</label>
        <div className="add-blocks"><button onClick={() => add('ambient')} disabled={session.blocks.length >= 30}>+ Ambient</button><button onClick={() => add('story')} disabled={session.blocks.length >= 30 || !recordings.some(r => r.metadata)}>+ Story</button><button onClick={() => add('mantra')} disabled={session.blocks.length >= 30}>+ Mantra</button><button onClick={() => add('breathing')} disabled={session.blocks.length >= 30}>+ Breath</button><button onClick={() => add('reflection')} disabled={session.blocks.length >= 30}>+ Reflection</button></div></fieldset>
        <SessionQueue session={session} recordings={recordings} selected={block.id} active={prepared ? state.block : -1} disabled={busy || running} onSelect={setSelected} onChange={setSession} />
        <div className="session-files"><button onClick={save} disabled={!window.studio || busy}>Save session</button><button onClick={open} disabled={!window.studio || busy || running}>Open session</button><button disabled={busy || running} onClick={() => { const next = starterSession(); setSession(next); setSelected(next.blocks[0].id); }}>Use starter</button></div>
      </aside>
      <main className="live-workspace"><div className="live-heading"><div><h1>{session.name || 'Live session'}</h1><p>{prepared ? `${formatTime(state.duration)} per pass · ${session.loop ? 'repeats' : 'one pass'}` : 'A shared breath. A little space for intention.'}</p></div><span className={`live-indicator ${running ? 'is-running' : ''}`}>{running ? 'Playing' : busy ? 'Preparing' : prepared ? 'Ready' : 'Offline studio'}</span></div>
        <div className="live-monitor">{frame ? <img src={frame} alt="Preview of ZenWave Live Output" /> : <div className="live-empty"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="35"/><circle cx="50" cy="50" r="24"/></svg><strong>Your session starts here.</strong><p>Prepare the queue to open a clean portrait window for TikTok LIVE Studio.</p></div>}</div>
        {block.kind === 'ambient' && <p className="live-note">{NATURE.find(item => item.id === session.settings.nature)?.title} · {session.settings.beat === 'off' ? 'Binaural off' : session.settings.beat + ' binaural'} · visual changes every {session.settings.rotation.interval / 60} minutes</p>}
        <div className="live-current"><strong>{prepared ? state.phase : 'Breathe & manifest'}</strong><span>{prepared ? `${formatTime(state.time)} / ${formatTime(state.duration)}${running && state.countdown ? ` · ${state.countdown}s` : ''}` : 'Complete recordings · whole breathing cycles'}</span></div>
        <div className="host-controls"><button className="primary-button" disabled={!prepared || busy || changed} onClick={() => void command({ type: running ? 'pause' : 'play' })}>{running ? 'Pause session' : 'Play session'}</button><button disabled={!prepared || busy} onClick={() => void command({ type: 'restart' })}>Restart</button><button disabled={!prepared || busy || changed || state.pendingNext} onClick={() => void command({ type: 'next' })}>{state.pendingNext ? 'Next queued…' : 'Next block'}</button></div>
        <button className="natural-button" disabled={!prepared || busy} onClick={() => void command({ type: 'natural' })}>Breathe naturally · pause now</button>
        <div className="live-feedback" role={error ? 'alert' : 'status'}>{error || notice || (prepared && changed ? 'Queue settings changed. Prepare the session to apply them.' : window.studio ? state.message : 'Open the desktop app to use LIVE output.')}</div>
        <div className="capture-help"><div><strong>Capture window: ZenWave Live Output</strong><p>Add studio audio and your microphone separately in LIVE Studio. Check the picture and sound before broadcasting.</p></div><button disabled={!prepared || busy} onClick={() => { void window.studio?.liveOpen().catch(problem => setError(String(problem))); }}>Open clean output</button></div>
        <p className="hotkey-note">While output is open: Ctrl/⌘ + Alt + Space play/pause · N next · B natural breathing · R restart.</p>
      </main>
      <aside className="live-inspector" ref={inspector}><BlockEditor rotating={session.settings.rotation.enabled} block={block} recordings={recordings} disabled={busy || running} onChange={next => setSession({ ...session, blocks: session.blocks.map(b => b.id === next.id ? next : b) })} />
        <section><h2>Animation rotation</h2><fieldset disabled={busy || running}>
          <label className="live-field">Starting visual<select aria-label="Starting visual" value={session.settings.visual} onChange={event => settings('visual', event.target.value)}>{window.ZenWavePresets.map(visual => <option key={visual.id} value={visual.id}>{visual.title}</option>)}</select></label>
          <VisualRotationControls settings={session.settings} onChange={value => setSession({ ...session, settings: value })} />
        </fieldset>{session.settings.rotation.enabled && <p className="live-note">Rotation runs across queue blocks and repeated sessions. Its timer pauses with playback. Prepare the session to apply changes.</p>}</section>
        <section><h2>Host audio</h2>{session.blocks.some(item => item.kind === 'ambient') && <label className="check"><input type="checkbox" checked={session.beatInfo} disabled={busy} onChange={event => {
          const value = event.target.checked;
          setSession(previous => ({ ...previous, beatInfo: value }));
          if (prepared) void command({ type: 'beatInfo', value, controlRevision: ++controlRevision.current });
        }} />Binaural pop-ups in ambient scenes</label>}<label className="check"><input type="checkbox" checked={session.narration} disabled={busy} onChange={event => toggleNarration(event.target.checked)} />Play recorded mantras</label><p className="live-note">Off leaves space for your live voice. Breathing cues are visual in this release.</p>
          <label className="range-label" htmlFor="live-ambient">Ambient level<span>{Math.round(session.ambientLevel * 100)}%</span></label><input id="live-ambient" type="range" min="0" max="1" step=".05" value={session.ambientLevel} disabled={busy} onChange={event => { const value = Number(event.target.value); setSession(previous => ({ ...previous, ambientLevel: value })); if (prepared) void command({ type: 'ambience', value, controlRevision: ++controlRevision.current }); }} />
        </section>
        <fieldset disabled={busy || running} className="live-background"><h2>Background layers</h2><label className="live-field">Binaural beat<select value={session.settings.beat} onChange={event => settings('beat', event.target.value as Settings['beat'])}><option value="off">None</option><option value="delta">Delta · 3 Hz</option><option value="theta">Theta · 7 Hz</option><option value="alpha">Alpha · 10 Hz</option></select></label>
          <label className="live-field">Nature sound<select value={session.settings.nature} onChange={event => settings('nature', event.target.value)}>{NATURE.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
          <label className="check"><input type="checkbox" checked={session.settings.branding} onChange={event => settings('branding', event.target.checked)} />ZenWave wordmark</label>
        </fieldset>
        <section><h2>Layout</h2>{(['right', 'bottom'] as const).map(side => <label className="live-field inline-number" key={side}>{side === 'right' ? 'Right margin (%)' : 'Bottom margin (%)'}<input type="number" min="0" max="35" step="1" value={session.layout[side]} disabled={busy} onChange={event => { const value = { ...session.layout, [side]: Math.max(0, Math.min(35, Math.round(Number(event.target.value)))) }; setSession(previous => ({ ...previous, layout: value })); if (prepared) void command({ type: 'layout', value }); }} /></label>)}<label className="check"><input type="checkbox" checked={session.guides} disabled={busy} onChange={event => { const value = event.target.checked; setSession(previous => ({ ...previous, guides: value })); if (prepared) void command({ type: 'guides', value }); }} />Show layout guides</label><p className="live-note">Margins move text and cues away from overlays. Guides are visible in capture: turn them off before broadcasting and check TikTok on your phone.</p></section>
      </aside>
    </div>
  </div>;
}
