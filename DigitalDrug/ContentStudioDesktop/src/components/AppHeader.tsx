import type { ReactNode } from 'react';
import { StudioUpdates } from './StudioUpdates';
export function AppHeader({ mode, onModeChange, children }: { mode: 'recording' | 'live'; onModeChange: (mode: 'recording' | 'live') => void; children?: ReactNode }) {
  return <header className="app-header"><div className="identity"><svg className="logo" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="M4 25c10 0 10-8 20-3s10 3 20-1M5 33c10 0 10-8 20-3s10 3 18-1"/></svg><strong>ZenWave Studio</strong></div><nav className="mode-switch" aria-label="Studio mode"><button aria-pressed={mode === 'recording'} onClick={() => onModeChange('recording')}>Recordings</button><button aria-pressed={mode === 'live'} onClick={() => onModeChange('live')}>Live sessions</button></nav><div className="header-action"><StudioUpdates />{children}</div></header>;
}
