import { loadLibrary } from '../core/library';
import { useEffect, useRef, useState } from 'react';
import { LiveRuntime } from './runtime';
import { CLOSED_STATE, type LiveSession, type LiveState } from './model';
import type { Recording } from '../core/model';

export default function LiveOutput() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState('Prepare a session in ZenWave Studio.');
  useEffect(() => {
    document.title = 'ZenWave Live Output';
    const bridge = window.liveOutput;
    if (!bridge) { setMessage('Open clean output from the desktop studio.'); return; }
    let runtime: LiveRuntime | undefined, generation = 0, disposed = false;
    let state: LiveState = { ...CLOSED_STATE };
    const preview = document.createElement('canvas'); preview.width = 300; preview.height = 534;
    // Canvas readback and JPEG encoding share the render thread. Bound the
    // monitor refresh cost independently of the audio scheduler and IPC.
    let lastPreview = -Infinity;
    const publish = (next: LiveState) => {
      state = next; bridge.publish(next);
      const now = performance.now();
      if (next.status === 'playing' && now - lastPreview < ((next.renderScale ?? 1) < 1 ? 400 : 200)) return;
      if (canvas.current && !['closed', 'preparing', 'error'].includes(next.status)) {
        lastPreview = now;
        preview.getContext('2d')!.drawImage(canvas.current, 0, 0, preview.width, preview.height);
        bridge.preview(preview.toDataURL('image/jpeg', .60));
      }
    };
    const onPrepare = bridge.onPrepare(async (session: LiveSession) => {
      const current = ++generation; runtime?.dispose(); runtime = undefined;
      setMessage('Preparing your session…'); publish({ ...CLOSED_STATE, status: 'preparing', message: 'Preparing session audio and visuals…' });
      try {
        const library: Recording[] = await loadLibrary();
        const next = await LiveRuntime.prepare(canvas.current!, session, library, nextState => { if (!disposed && generation === current) { if (nextState.status === 'ready' && !runtime) state = nextState; else publish(nextState); } });
        if (disposed || generation !== current) { next.dispose(); return; }
        runtime = next; setMessage(''); publish(state);
      } catch (error) {
        if (disposed || generation !== current) return;
        const text = error instanceof Error ? error.message : String(error);
        setMessage(text); publish({ ...CLOSED_STATE, status: 'error', message: text });
      }
    });
    const onCommand = bridge.onCommand(command => {
      if (!runtime) return;
      runtime.command(command).catch(error => { runtime?.pause(); publish({ ...state, status: 'error', message: String(error) }); });
    });
    bridge.ready();
    return () => { disposed = true; generation++; onPrepare(); onCommand(); runtime?.dispose(); };
  }, []);
  return <div className="live-output-surface"><canvas ref={canvas} aria-label="ZenWave Live Output" />{message && <div className="output-message" role="status">{message}</div>}</div>;
}
