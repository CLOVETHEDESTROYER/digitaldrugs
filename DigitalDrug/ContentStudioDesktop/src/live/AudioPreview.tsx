import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { audioContext } from '../core/audio';
import type { Recording } from '../core/model';
import type { LiveSession } from './model';
import { CHAKRAS } from './soundPlan';
import { RITUAL_GUIDES } from './chakraJourney';
import { prepareAudioPreview, type PreviewLayer } from './previewAudioEngine';
export type AudioPreviewHandle = { stop: () => void };
export const AudioPreview = forwardRef<AudioPreviewHandle, { session: LiveSession; recordings: Recording[]; selected: string; disabled: boolean }>(function AudioPreview({ session, recordings, selected, disabled }, ref) {
  const [active, setActive] = useState<PreviewLayer | null>(null), [status, setStatus] = useState(''), [chakra, setChakra] = useState('root'), [guide, setGuide] = useState('opening');
  const cleanup = useRef<() => void>(() => {}), version = useRef(0);
  const guided = session.chakraJourney.enabled && session.chakraJourney.mode === 'guided';
  const block = session.blocks.find(b => b.id === selected);
  const recordingId = block && (block.kind === 'mantra' || block.kind === 'story') ? block.recordingId : session.mantraSchedule.recordings[0];
  const recording = recordings.find(r => r.id === recordingId);
  const voice = guided ? { folder: 'Ritual', file: guide + '.wav' } : block?.kind === 'chakra' ? undefined : recording ? { folder: 'Audio', file: recording.fileName } : undefined;
  const currentChakra = active === 'mix' && session.chakraJourney.mode === 'focus' ? session.chakraJourney.focus ?? chakra : chakra;
  const snapshot = JSON.stringify({ settings: session.settings, chakraCues: session.chakraCues, chakraJourney: session.chakraJourney, narration: session.narration, ambientLevel: session.ambientLevel, voice });
  function stop() { version.current++; cleanup.current(); cleanup.current = () => {}; setActive(null); setStatus('Preview stopped.'); }
  useImperativeHandle(ref, () => ({ stop }));
  useEffect(() => {
    if (disabled || !active) { cleanup.current(); if (disabled && active) setActive(null); return; }
    const ticket = ++version.current; let player: Awaited<ReturnType<typeof prepareAudioPreview>> | undefined, end = 0;
    setStatus('Loading audio preview…');
    const debounce = window.setTimeout(() => {
      void prepareAudioPreview(session, active, currentChakra, voice).then(next => {
        if (ticket !== version.current) { next.stop(); return; }
        player = next; next.start(); setStatus('Listening · ' + (active === 'mix' ? 'selected mix' : active === 'beat' ? 'binaural beat' : active) + ' · up to 30 seconds');
        end = window.setTimeout(stop, 30000);
      }).catch(error => { if (ticket === version.current) { setStatus(error instanceof Error ? error.message : String(error)); setActive(null); } });
    }, 200);
    const dispose = () => { clearTimeout(debounce); clearTimeout(end); player?.stop(); };
    cleanup.current = dispose;
    return () => { version.current++; dispose(); };
    // Snapshot includes each setting used to build the audition; draft changes refresh it.
  }, [active, disabled, snapshot, currentChakra]);
  useEffect(() => { const hide = () => { if (document.hidden) stop(); }; document.addEventListener('visibilitychange', hide); return () => { document.removeEventListener('visibilitychange', hide); version.current++; cleanup.current(); }; }, []);
  function audition(layer: PreviewLayer) {
    if (layer === active) { stop(); return; }
    const ticket = ++version.current;
    void audioContext().resume().then(() => { if (ticket === version.current) setActive(layer); }).catch(error => setStatus(String(error)));
  }
  return <section className="audio-preview" aria-label="Audio preview"><h2>Hear your audio</h2><p>Audition your selections while editing. Samples start immediately; your LIVE timing stays the same.</p>
    <div className="preview-buttons">{(['mix','nature','beat','chakra','voice'] as const).map(layer => <button key={layer} type="button" aria-pressed={active === layer && !disabled} disabled={disabled || layer === 'nature' && !session.settings.nature || layer === 'beat' && session.settings.beat === 'off' || layer === 'voice' && !voice} onClick={() => audition(layer)}>{active === layer && !disabled ? 'Stop ' : 'Preview '}{layer === 'beat' ? 'binaural' : layer}</button>)}<button type="button" onClick={stop} disabled={!active}>Stop audio preview</button></div>
    <div className="preview-selectors"><label>Preview chakra<select aria-label="Preview chakra" disabled={disabled} value={chakra} onChange={e => setChakra(e.target.value)}>{CHAKRAS.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>{guided && <label>Preview guidance<select aria-label="Preview guidance" disabled={disabled} value={guide} onChange={e => setGuide(e.target.value)}>{RITUAL_GUIDES.map(g => <option key={g.id} value={g.id}>{g.id === 'thirdEye' ? 'Third eye' : g.id === 'solar' ? 'Solar plexus' : g.id.charAt(0).toUpperCase() + g.id.slice(1)}</option>)}</select></label>}</div>
    <p role="status">{disabled ? 'Pause the LIVE session to audition audio.' : status || 'Choose Preview mix or listen to an individual layer. Current volume settings apply.'}</p>
  </section>;
});

