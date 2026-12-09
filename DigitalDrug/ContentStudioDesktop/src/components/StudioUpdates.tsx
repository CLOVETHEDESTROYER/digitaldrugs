import { useEffect, useState } from 'react';
import type { DesktopBridge } from '../env';
type State = Awaited<ReturnType<DesktopBridge['update']>>;
export function StudioUpdates() {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const [state, setState] = useState<State | null>(null), [error, setError] = useState('');
  useEffect(() => { if (open) void act('status'); }, [open]);
  async function act(action: 'status' | 'check' | 'download' | 'install') {
    if (!window.studio) return;
    setBusy(true); setError('');
    try { setState(await window.studio.update(action)); }
    catch (problem) { setError(problem instanceof Error ? problem.message : String(problem)); }
    finally { setBusy(false); }
  }
  return <><button className="updates-button" onClick={() => setOpen(true)}>Updates</button>{open && <div className="story-overlay"><section role="dialog" aria-modal="true" aria-labelledby="update-heading" className="story-dialog update-dialog">
    <h1 id="update-heading">Studio updates</h1>
    <p>Installed version: {state?.current ?? '…'}</p>
    <p>{busy ? 'Working…' : state?.message}</p>
    {state?.version && <p>Available version: <strong>{state.version}</strong></p>}
    {state?.notes && <pre className="release-notes">{state.notes}</pre>}
    {error && <p role="alert">{error}</p>}
    <div className="update-actions">
      <button disabled={busy} onClick={() => void act('check')}>Check for updates</button>
      {state?.canInstall && state.phase === 'available' && <button disabled={busy} onClick={() => void act('download')}>Download update</button>}
      {state?.canInstall && state.phase === 'prepared' && <button disabled={busy} onClick={() => void act('install')}>Install &amp; restart</button>}
      <button disabled={busy} onClick={() => void window.studio?.viewReleases()}>View releases</button>
      <button disabled={busy} onClick={() => setOpen(false)}>Close</button>
    </div>
    <p className="live-note">{state?.platform === 'win32' ? 'Windows updates are installed manually. Open View releases and download the Windows x64 ZIP. Close the studio before replacing the application folder. Saved sessions and imported stories live separately from the app.' : state?.canInstall ? 'Updates keep your saved sessions and imported stories. Installation restarts the studio and keeps a copy of the previous app. Pause LIVE and finish exports first.' : 'Use a packaged studio to install updates. View releases contains the available downloads.'}</p>
  </section></div>}</>;
}
