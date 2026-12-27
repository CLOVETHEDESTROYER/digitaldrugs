import { VisualDesignControls } from '../components/VisualDesignControls';
import { AudioPreview, type AudioPreviewHandle } from './AudioPreview';
import { chakraJourneySession } from './chakraSession';
import { ChakraJourneyControls } from './ChakraJourneyControls';
import { ChakraSegmentEditor } from './ChakraSegmentEditor';
import { chakraBlockSession, convertChakraToQueue } from './chakraSegments';
import { NatureRotationControls, ChakraControls, MantraScheduleControls } from './LiveSoundControls';
import { quickRelaxSession } from './quickRelax';
import { VisualOptions } from '../components/VisualOptions';
import { VisualRotationControls } from '../components/VisualRotationControls';
import { loadLibrary } from '../core/library';
import { useEffect, useRef, useState } from 'react';
import { AppHeader, type StudioMode } from '../components/AppHeader';
import { formatTime, NATURE, type Recording, type Settings } from '../core/model';
import { BlockEditor } from './BlockEditor';
import { SessionQueue } from './SessionQueue';
import { CLOSED_STATE, contentKey, quantumBlock, newBlock, parseSession, starterSession, type LiveBlock, type LiveCommand, type LiveSession } from './model';

function loadDraft() {
  try { const stored = localStorage.getItem('zenwave.live.v1'); if (stored) return parseSession(JSON.parse(stored)); } catch { /* A damaged draft does not prevent a new session. */ }
  return starterSession();
}
export default function LivePanel({ onModeChange }: { onModeChange: (mode: StudioMode) => void }) {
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
  const previewAudio = useRef<AudioPreviewHandle>(null);
  const previousJourneySession = useRef<LiveSession | null>(null);
  const [canRestoreJourney, setCanRestoreJourney] = useState(() => { try { return !!localStorage.getItem('zenwave.live.beforeJourney.v1'); } catch { return false; } });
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
    previewAudio.current?.stop();
    try { await window.studio?.liveCommand(next); } catch (problem) { if (next.controlRevision === controlRevision.current) controlRevision.current = 0; setError(String(problem)); }
  }
  async function prepare(auto = false, chakra = false) {
    if (!window.studio || busy || running || quickStart.current) return;
    previewAudio.current?.stop();
    setError(''); setNotice(''); setFrame(''); controlRevision.current = 0;
    try {
      if (chakra && !session.chakraJourney.enabled) {
        previousJourneySession.current = session; setCanRestoreJourney(true);
        try { localStorage.setItem('zenwave.live.beforeJourney.v1', JSON.stringify(session)); } catch { /* The in-memory backup remains available. */ }
      }
      const curated = window.ZenWavePresets.filter(item => ['space', 'story', 'sacred', 'showcase', 'brand', 'immersive', 'cinematic'].includes(item.collection ?? ''));
      const chakraPreset = chakraJourneySession();
      chakraPreset.settings = { ...chakraPreset.settings, beat: session.settings.beat, beatLevel: session.settings.beatLevel, nature: session.settings.nature, natureLevel: session.settings.natureLevel };
      chakraPreset.natureRotation = { ...session.natureRotation };
      const parsed = chakra ? parseSession(chakraPreset) : auto ? quickRelaxSession((curated.length ? curated : window.ZenWavePresets).map(item => item.id)) : parseSession(session);
      if (auto || chakra) {
        parsed.adaptive = session.adaptive;
        parsed.transition = session.transition;
      }
      setSession(parsed);
      if (auto || chakra) setSelected(parsed.blocks[0].id);
      submitted.current = contentKey(parsed);
      quickStart.current = auto ? submitted.current : '';
      setState(previous => ({ ...previous, status: 'preparing', message: chakra ? 'Preparing the chakra column and matching tones…' : auto ? 'Starting a random relaxation mix…' : 'Opening the clean output…' }));
      await window.studio.livePrepare(parsed);
    } catch (problem) {
      quickStart.current = '';
      setState(previous => ({ ...previous, status: 'error' }));
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }
  function add(kind: LiveBlock['kind'] | 'quantum') {
    const next = kind === 'quantum' ? quantumBlock() : newBlock(kind, (kind === 'story' ? recordings.find(r => r.metadata) : recordings[0])?.id ?? 'abundance');
    try {
      const queued = convertChakraToQueue(session);
      setSession({ ...queued, ...(kind === 'story' ? { narration: true, mantraSchedule: { ...queued.mantraSchedule, mode: 'queue' as const } } : {}), blocks: [...queued.blocks, next] }); setSelected(next.id);
      setError(''); setNotice(kind === 'story' ? 'Story added. Recorded narration is enabled for the queue.' : 'Block added. Prepare the session to apply changes.');
    } catch (error) { setError(error instanceof Error ? error.message : String(error)); }
  }
  function restorePreviousJourney() {
    try {
      const previous = parseSession(previousJourneySession.current ?? JSON.parse(localStorage.getItem('zenwave.live.beforeJourney.v1') ?? 'null'));
      setSession(previous); setSelected(previous.blocks[0].id); setError(''); setNotice('Previous session restored. Prepare it to update the clean output.');
    } catch { setError('The previous draft is unavailable. Open a saved session instead.'); }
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
  const toggleNarration = (value: boolean) => { setSession(previous => ({ ...previous, narration: value, mantraSchedule: value && !running && !previous.blocks.some(b => b.kind === 'mantra' || b.kind === 'story') ? { ...previous.mantraSchedule, mode: 'interval' } : previous.mantraSchedule })); if (prepared) void command({ type: 'narration', value, controlRevision: ++controlRevision.current }); };
  return <div className="app-shell live-shell"><AppHeader mode="live" onModeChange={mode => { if (!busy) onModeChange(mode); }}><button className="chakra-journey-button" onClick={() => void prepare(false, true)} disabled={busy || running || !window.studio}>Chakra Journey LIVE</button><button className="quick-relax-button" onClick={() => void prepare(true)} disabled={busy || running || !window.studio}>Quick Relax LIVE</button><button className="export-button" onClick={() => void prepare()} disabled={busy || running || !recordings.length || !window.studio}>{busy ? 'Preparing…' : 'Prepare session'}</button></AppHeader>
    <div className="live-editor">
      <aside className="live-queue-pane"><div className="live-pane-heading"><h2>Session queue</h2><span>{session.blocks.length} / 30</span></div>
        <fieldset disabled={busy || running}><label className="live-field">Session name<input maxLength={100} value={session.name} onChange={event => setSession({ ...session, name: event.target.value })} /></label>
        <label className="check"><input type="checkbox" checked={session.loop} onChange={event => setSession({ ...session, loop: event.target.checked })} />Repeat the session</label>
        <div className="add-blocks"><button onClick={() => add('quantum')} disabled={session.blocks.length >= 30}>+ Quantum Codes</button><button onClick={() => add('chakra')} disabled={session.blocks.length >= 30}>+ Chakra</button><button onClick={() => add('ambient')} disabled={session.blocks.length >= 30}>+ Ambient</button><button onClick={() => add('story')} disabled={session.blocks.length >= 30 || !recordings.some(r => r.metadata)}>+ Story</button><button onClick={() => add('mantra')} disabled={session.blocks.length >= 30}>+ Mantra</button><button onClick={() => add('breathing')} disabled={session.blocks.length >= 30}>+ Breath</button><button onClick={() => add('reflection')} disabled={session.blocks.length >= 30}>+ Reflection</button></div></fieldset>
        <SessionQueue session={session} recordings={recordings} selected={block.id} active={prepared ? state.block : -1} disabled={busy || running} onSelect={setSelected} onChange={setSession} />
        <div className="session-files"><button onClick={save} disabled={!window.studio || busy}>Save session</button><button onClick={open} disabled={!window.studio || busy || running}>Open session</button><button disabled={busy || running} onClick={() => { const next = starterSession(); setSession(next); setSelected(next.blocks[0].id); }}>Use starter</button></div>
      </aside>
      <main className="live-workspace"><div className="live-heading"><div><h1>{session.name || 'Live session'}</h1><p>{prepared ? `${formatTime(state.duration)} per pass · ${session.loop ? 'repeats' : 'one pass'}` : 'A shared breath. A little space for intention.'}</p></div><span className={`live-indicator ${running ? 'is-running' : ''}`}>{running ? 'Playing' : busy ? 'Preparing' : prepared ? 'Ready' : 'Offline studio'}</span></div>
        <div className="live-monitor">{frame ? <img src={frame} alt="Preview of ZenWave Live Output" /> : <div className="live-empty"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="35"/><circle cx="50" cy="50" r="24"/></svg><strong>Your session starts here.</strong><p>Prepare the queue to open a clean portrait window for TikTok LIVE Studio.</p></div>}</div>
        {block.kind === 'ambient' && <p className="live-note">{NATURE.find(item => item.id === session.settings.nature)?.title} · {session.settings.beat === 'off' ? 'Binaural off' : session.settings.beat + ' binaural'} · {block.quantum ? 'Energy body · 3D numbers' : 'visual changes every ' + session.settings.rotation.interval / 60 + ' minutes'}</p>}
        {prepared && <p className="live-note sound-status" aria-label="LIVE sound status">Nature: {NATURE.find(n => n.id === state.nature)?.title ?? 'None'}{state.nextNature ? (state.natureTransition ? ' · crossfading to ' : ' · next: ') + NATURE.find(n => n.id === state.nextNature)?.title + (state.natureTransition ? '' : ' in ' + formatTime(state.natureChangeIn ?? 0)) : ''}{session.chakraCues.enabled && session.chakraJourney.mode !== 'guided' ? ' · Chakra cue in ' + formatTime(state.chakraNextIn ?? 0) : ''}{session.narration && !state.chakra && session.mantraSchedule.mode === 'interval' ? ' · Mantra in ' + formatTime(state.mantraNextIn ?? 0) : ''}</p>}
        {prepared && state.status === 'playing' && <div className="live-note" aria-label="LIVE output monitor">
          <strong>{state.fps ?? '…'} / 30 fps</strong>
          {state.fps !== undefined && state.fps < 24 && ' · Rendering below target'}
          <span> · {session.adaptive === false ? 'Fixed' : 'Auto'} · {Math.round((state.renderScale ?? 1) * 100)}% detail</span>
          {state.peaks?.map((peak, i) => <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 10 }}>
            {i ? 'R' : 'L'} <meter aria-label={i ? 'Right peak' : 'Left peak'} min={-60} max={0} low={-6} high={-2} optimum={-18} value={Math.max(-60, peak)} style={{ width: 60 }} />
            {peak <= -90 ? '−∞' : peak} dBFS
          </span>)}
          {state.visualStatus && <div>{state.visualStatus}</div>}
        </div>}
        <div className="live-current"><strong>{prepared ? state.phase : 'Breathe & manifest'}</strong><span>{prepared ? `${formatTime(state.time)} / ${formatTime(state.duration)}${running && state.countdown ? ` · ${state.countdown}s` : ''}` : 'Complete recordings · whole breathing cycles'}</span></div>
        <AudioPreview ref={previewAudio} session={block.kind === 'chakra' ? chakraBlockSession(session, block) : session} recordings={recordings} selected={selected} disabled={busy || running} />
        <div className="host-controls"><button className="primary-button" disabled={!prepared || busy || changed} onClick={() => void command({ type: running ? 'pause' : 'play' })}>{running ? 'Pause session' : 'Play session'}</button><button disabled={!prepared || busy} onClick={() => void command({ type: 'restart' })}>Restart</button><button disabled={!prepared || busy || changed || state.pendingNext} onClick={() => void command({ type: 'next' })}>{state.pendingNext ? 'Next queued…' : 'Next block'}</button></div>
        <button className="natural-button" disabled={!prepared || busy} onClick={() => void command({ type: 'natural' })}>Breathe naturally · pause now</button>
        <div className="live-feedback" role={error ? 'alert' : 'status'}>{error || notice || (prepared && changed ? 'Queue settings changed. Prepare the session to apply them.' : window.studio ? state.message : 'Open the desktop app to use LIVE output.')}</div>
        <div className="capture-help"><div><strong>Capture window: ZenWave Live Output</strong><p>Add studio audio and your microphone separately in LIVE Studio. Check the picture and sound before broadcasting.</p></div><button disabled={!prepared || busy} onClick={() => { void window.studio?.liveOpen().catch(problem => setError(String(problem))); }}>Open clean output</button></div>
        <p className="hotkey-note">While output is open: Ctrl/⌘ + Alt + Space play/pause · N next · B natural breathing · R restart.</p>
      </main>
      <aside className="live-inspector" ref={inspector}>{!session.blocks.some(b => b.kind === 'chakra') && <ChakraJourneyControls session={session} disabled={busy || running} onChange={setSession} onRestore={canRestoreJourney ? restorePreviousJourney : undefined} />}{session.chakraJourney.enabled && <button className="sacred-playlist-button" disabled={busy || running} onClick={() => { try { setSession(convertChakraToQueue(session)); setNotice('Chakra Journey converted. Add stories or relaxation blocks, then prepare.'); } catch (error) { setError(String(error)); } }}>Use chakra as queue segment</button>}{block.kind === 'chakra' ? <ChakraSegmentEditor session={session} block={block} disabled={busy || running} onChange={setSession} /> : <BlockEditor rotating={session.settings.rotation.enabled || session.chakraJourney.enabled} block={block} recordings={recordings} disabled={busy || running} onChange={next => setSession({ ...session, blocks: session.blocks.map(b => b.id === next.id ? next : b) })} />}
        <section>
          <h2>LIVE rendering</h2>
          <fieldset disabled={busy || running}>
            <label className="check"><input type="checkbox" checked={session.adaptive !== false}
              onChange={e => setSession({ ...session, adaptive: e.target.checked })} />Adaptive rendering</label>
            <p className="live-note">Reduce animation detail when frames fall behind. Restore it after sustained recovery. Output stays at 720 × 1280.</p>
            <label className="live-field">Visual transition
              <select aria-label="Visual transition" value={session.transition ?? 'flow'}
                onChange={e => setSession({ ...session, transition: e.target.value as LiveSession['transition'] })}>
                <option value="flow">Flow · gentle zoom and glow</option>
                <option value="dissolve">Simple dissolve</option>
              </select>
            </label>
          </fieldset>
        </section>
        <section><h2>Animation rotation</h2><fieldset disabled={busy || running || session.chakraJourney.enabled}>
          <label className="live-field">Starting visual<select aria-label="Starting visual" value={session.settings.visual} onChange={event => settings('visual', event.target.value)}><VisualOptions /></select></label>
          <VisualDesignControls value={session.settings.visualDesign} onChange={value => settings('visualDesign', value)} />
          <label className="check"><input type="checkbox" checked={session.settings.storyScenes !== false} onChange={e => settings('storyScenes', e.target.checked)} />Layered story scenes</label>
          <label className="check"><input type="checkbox" checked={session.settings.captions} onChange={e => settings('captions', e.target.checked)} />Captions</label>
          <VisualRotationControls settings={session.settings} onChange={value => setSession({ ...session, settings: value })} />
        </fieldset>{session.settings.rotation.enabled && <p className="live-note">Rotation runs across queue blocks and repeated sessions. Its timer pauses with playback. Prepare the session to apply changes.</p>}</section>
        <section><h2>Host audio</h2>{session.blocks.some(item => item.kind === 'ambient') && <label className="check"><input type="checkbox" checked={session.beatInfo} disabled={busy} onChange={event => {
          const value = event.target.checked;
          setSession(previous => ({ ...previous, beatInfo: value }));
          if (prepared) void command({ type: 'beatInfo', value, controlRevision: ++controlRevision.current });
        }} />Binaural pop-ups in ambient scenes</label>}<label className="check"><input type="checkbox" checked={session.narration} disabled={busy} onChange={event => toggleNarration(event.target.checked)} />Play recorded mantras</label><p className="live-note">Enable to choose queue playback or timed mantra intervals and rotation. Off leaves space for your live voice. Breathing cues are visual.</p>
          {session.narration && <MantraScheduleControls session={session} disabled={busy || running} onChange={setSession} recordings={recordings} onEdit={() => { const first = session.blocks.find(b => b.kind === 'mantra' || b.kind === 'story'); if (first) { setSelected(first.id); inspector.current?.scrollTo({ top: 0 }); } }} />}
          <label className="range-label" htmlFor="live-ambient">Ambient level<span>{Math.round(session.ambientLevel * 100)}%</span></label><input id="live-ambient" type="range" min="0" max="1" step=".05" value={session.ambientLevel} disabled={busy} onChange={event => { const value = Number(event.target.value); setSession(previous => ({ ...previous, ambientLevel: value })); if (prepared) void command({ type: 'ambience', value, controlRevision: ++controlRevision.current }); }} />
        </section>
        <fieldset disabled={busy || running} className="live-background"><h2>Background layers</h2><label className="live-field">Binaural beat<select value={session.settings.beat} onChange={event => settings('beat', event.target.value as Settings['beat'])}><option value="off">None</option><option value="delta">Delta · 3 Hz</option><option value="theta">Theta · 7 Hz</option><option value="alpha">Alpha · 10 Hz</option></select></label>
          <label className="live-field">Nature sound<select value={session.settings.nature} onChange={event => setSession({ ...session, settings: { ...session.settings, nature: event.target.value }, natureRotation: { ...session.natureRotation, enabled: !!event.target.value && session.natureRotation.enabled } })}>{NATURE.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
          <NatureRotationControls session={session} disabled={busy || running} onChange={setSession} />{!session.chakraJourney.enabled && <ChakraControls session={session} disabled={busy || running} onChange={setSession} />}<label className="check"><input type="checkbox" checked={session.settings.branding} onChange={event => settings('branding', event.target.checked)} />ZenWave logo &amp; wordmark</label>
        </fieldset>
        <section><h2>Layout</h2>{(['right', 'bottom'] as const).map(side => <label className="live-field inline-number" key={side}>{side === 'right' ? 'Right margin (%)' : 'Bottom margin (%)'}<input type="number" min="0" max="35" step="1" value={session.layout[side]} disabled={busy} onChange={event => { const value = { ...session.layout, [side]: Math.max(0, Math.min(35, Math.round(Number(event.target.value)))) }; setSession(previous => ({ ...previous, layout: value })); if (prepared) void command({ type: 'layout', value }); }} /></label>)}<label className="check"><input type="checkbox" checked={session.guides} disabled={busy} onChange={event => { const value = event.target.checked; setSession(previous => ({ ...previous, guides: value })); if (prepared) void command({ type: 'guides', value }); }} />Show layout guides</label><p className="live-note">Margins move text and cues away from overlays. Guides are visible in capture: turn them off before broadcasting and check TikTok on your phone.</p></section>
      </aside>
    </div>
  </div>;
}
