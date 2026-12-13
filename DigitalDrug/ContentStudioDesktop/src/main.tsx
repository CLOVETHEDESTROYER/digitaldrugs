import { loadBrandAssets } from './core/branding';
import { createRoot } from 'react-dom/client';
import App from './App';
import LiveOutput from './live/LiveOutput';
import './styles.css';
import { CINEMATIC_VISUALS, IMMERSIVE_VISUALS } from './core/visualDesign';
import { storyVisuals } from './core/storyVisuals';
import { StudioReady, StudioRecovery } from './components/StudioRecovery';
window.ZenWavePresets = [...(window.ZenWavePresets ?? []), ...storyVisuals,
  ...CINEMATIC_VISUALS.map(({ id, title }) => ({
    id, title, engine: 'three' as const, collection: 'cinematic', authorPreset: 'ZenWave original · Three.js',
  })),
  ...IMMERSIVE_VISUALS.map(({ id, title, engine }) => ({ id, title, engine, collection: 'immersive', authorPreset: `ZenWave original · ${engine === 'shader' ? 'GLSL' : engine === 'three' ? 'Three.js' : 'Butterchurn feedback'}` }))];
void loadBrandAssets().then(() => {
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).get('view') === 'live-output' ? <LiveOutput /> : <StudioReady><StudioRecovery><App /></StudioRecovery></StudioReady>);

}).catch(error => {
 const Failure = () => { throw error; };
 createRoot(document.getElementById('root')!).render(<StudioReady><StudioRecovery><Failure /></StudioRecovery></StudioReady>);
});
