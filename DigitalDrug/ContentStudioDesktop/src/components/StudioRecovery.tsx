import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';

export function StudioReady({ children }: { children: ReactNode }) {
  useEffect(() => { window.studio?.ready(); }, []);
  return children;
}

function RecoveryScreen() {
  const [message, setMessage] = useState('');
  async function recover(action: 'reload' | 'logs') {
    try { if (window.studio) await window.studio.recover(action); else location.reload(); }
    catch { setMessage('The recovery action could not finish. Close the studio and reopen it from the desktop shortcut.'); }
  }
  return <main className="recovery-screen" role="alert"><h1>Let’s reopen the studio</h1>
    <p>The interface encountered a problem. Your saved sessions and imported stories are kept.</p>
    <div><button onClick={() => void recover('reload')}>Reload studio</button><button onClick={() => void recover('logs')}>Open diagnostics</button></div>
    {message && <p>{message}</p>}
  </main>;
}

export class StudioRecovery extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Stop audio/output even when React cannot render its usual cleanup controls.
    void window.studio?.recover('render-failed').catch(() => {});
  }
  render() { return this.state.failed ? <RecoveryScreen /> : this.props.children; }
}
