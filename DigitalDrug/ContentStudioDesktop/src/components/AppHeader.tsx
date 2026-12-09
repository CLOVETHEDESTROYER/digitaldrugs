import { useEffect, useState, type ReactNode } from 'react';
import { StudioUpdates } from './StudioUpdates';
export type StudioMode = 'recording' | 'live' | 'shorts';
export function AppHeader({ mode, onModeChange, children }: { mode: StudioMode; onModeChange: (mode: StudioMode) => void; children?: ReactNode }) {
  const [version, setVersion] = useState('');
  useEffect(() => {
    let active = true;
    void window.studio?.appInfo().then(info => { if (active) setVersion(info.version); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <header className="app-header"><div className="identity"><img className="logo brand-logo" src="./studio/Brand/zenwave-triangle.png" alt="ZenWave triangle logo" /><div><strong>ZenWave Studio</strong>{version && <small className="studio-version">Version {version}</small>}</div></div><nav className="mode-switch" aria-label="Studio mode"><button aria-pressed={mode === 'recording'} onClick={() => onModeChange('recording')}>Recordings</button><button aria-pressed={mode === 'live'} onClick={() => onModeChange('live')}>Live sessions</button><button aria-pressed={mode === 'shorts'} onClick={() => onModeChange('shorts')}>Shorts studio</button></nav><div className="header-action"><StudioUpdates />{children}</div></header>;
}
