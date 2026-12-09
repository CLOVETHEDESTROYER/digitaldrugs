import { loadBrandAssets } from './core/branding';
import { createRoot } from 'react-dom/client';
import App from './App';
import LiveOutput from './live/LiveOutput';
import './styles.css';
import { storyVisuals } from './core/storyVisuals';
import { StudioReady, StudioRecovery } from './components/StudioRecovery';
window.ZenWavePresets = [...(window.ZenWavePresets ?? []), ...storyVisuals];
void loadBrandAssets().then(() => {
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).get('view') === 'live-output' ? <LiveOutput /> : <StudioReady><StudioRecovery><App /></StudioRecovery></StudioReady>);

}).catch(error => {
 const Failure = () => { throw error; };
 createRoot(document.getElementById('root')!).render(<StudioReady><StudioRecovery><Failure /></StudioRecovery></StudioReady>);
});
