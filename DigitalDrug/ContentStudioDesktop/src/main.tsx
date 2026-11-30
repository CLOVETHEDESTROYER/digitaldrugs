import { createRoot } from 'react-dom/client';
import App from './App';
import LiveOutput from './live/LiveOutput';
import './styles.css';
import { storyVisuals } from './core/storyVisuals';
window.ZenWavePresets = [...(window.ZenWavePresets ?? []), ...storyVisuals];
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).get('view') === 'live-output' ? <LiveOutput /> : <App />);
