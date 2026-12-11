import { loadLibrary } from './core/library';
import { useEffect, useRef, useState } from 'react';
import { Stories } from './components/Stories';
import { StoryTimelineEditor } from './components/StoryTimelineEditor';
import { Inspector } from './components/Inspector';
import { Preview } from './components/Preview';
import { RecordingLibrary } from './components/RecordingLibrary';
import { dimensions, restoreSettings, subtitles, type Recording } from './core/model';
import { wavBytes } from './core/pcm';
import { StudioRenderer } from './core/renderer';
import { useStudio } from './hooks/useStudio';
import LivePanel from './live/LivePanel';
import { AppHeader, type StudioMode } from './components/AppHeader';
import { ShortsPanel } from './shorts/ShortsPanel';

function initialSettings() {
  try { return restoreSettings(JSON.parse(localStorage.getItem('zenwave.settings.v1') ?? 'null')); }
  catch { return restoreSettings(null); }
}
function RecordingStudio({ onModeChange }: { onModeChange: (mode: StudioMode) => void }) {
  const [storiesOpen, setStoriesOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selected, setSelected] = useState('abundance');
  const [settings, setSettings] = useState(initialSettings);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Ready to create');
  const [progress, setProgress] = useState<number | null>(null);
  const [exported, setExported] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cancelled = useRef(false);
  const exporting = progress !== null;
  const recording = recordings.find(item => item.id === selected) ?? recordings[0] ?? null;
  const studio = useStudio(recording, settings, canvasRef);
  useEffect(() => {
    loadLibrary()
      .then((catalog: Recording[]) => {
        if (!Array.isArray(catalog) || !catalog.length) throw new Error('The recording library is empty.');
        if (!window.ZenWavePresets?.length || !window.butterchurn) throw new Error('The offline visual engine is missing. Re-run npm run prepare:assets.');
        setRecordings(catalog);
        setSettings(previous => window.ZenWavePresets.some(p => p.id === previous.visual) ? previous : { ...previous, visual: window.ZenWavePresets[0].id });
      }).catch(problem => setError(problem.message));
  }, []);
  useEffect(() => { try { localStorage.setItem('zenwave.settings.v1', JSON.stringify(settings)); } catch { /* Playback remains available when storage is full. */ } }, [settings]);
  async function exportVideo() {
    if (!window.studio || !recording || !studio.audio || exporting) return;
    studio.pause(); cancelled.current = false; setError(''); setExported(false); setProgress(0); setStatus('Choose a folder for your video…');
    let engine: StudioRenderer | undefined, id: string | undefined;
    try {
      const [width, height] = dimensions(settings.shape, settings.quality);
      const audio = studio.audio;
      const result = await window.studio.beginExport({ recording, settings, duration: audio.duration, width, height, audio: wavBytes(audio.full, audio.rate), srt: settings.captions ? subtitles(recording.cues, audio.duration) : '' });
      if (result.cancelled) { setStatus('Export cancelled'); return; }
      id = result.id!;
      engine = new StudioRenderer(width, height, recording, settings);
      const frames = Math.ceil(audio.duration * 30);
      for (let frame = 0; frame < frames; frame++) {
        if (cancelled.current) break;
        const canvas = engine.render(frame / 30, audio);
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not capture a video frame.')), 'image/jpeg', 0.96));
        await window.studio.writeFrame(id, await blob.arrayBuffer(), frame);
        if (frame % 10 === 0 || frame === frames - 1) {
          const percent = Math.round((frame + 1) / frames * 100);
          setProgress(percent); setStatus(`Rendering video · ${percent}%`);
        }
      }
      if (cancelled.current) { await window.studio.cancelExport(id); id = undefined; setStatus('Export cancelled'); return; }
      setStatus('Finishing MP4…');
      await window.studio.finishExport(id); id = undefined;
      setExported(true); setStatus('Video saved · MP4, project settings and captions');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem)); setStatus('Export did not finish');
    } finally {
      if (id) await window.studio.cancelExport(id).catch(() => {});
      engine?.dispose(); setProgress(null);
    }
  }
  return <div className="app-shell">
    {timelineOpen && recording && <StoryTimelineEditor recording={recording} onClose={() => setTimelineOpen(false)} onSave={item => {
      setRecordings(previous => previous.map(r => r.id === item.id ? { ...r, ...item, title: r.title } : r));
      setTimelineOpen(false); setStatus('Narration timing and scene plan saved');
    }} />}
    {storiesOpen && <Stories onClose={() => setStoriesOpen(false)} onImport={item => {
      void loadLibrary().then(setRecordings).catch(problem => setError(problem.message)); setSelected(item.id);
      setStoriesOpen(false); setStatus('Story imported');
    }} />}
    <AppHeader mode="recording" onModeChange={mode => { if (!exporting) onModeChange(mode); }}><button disabled={exporting || !window.studio} onClick={() => { studio.pause(); setStoriesOpen(true); }}>Stories & books</button><button className="export-button" disabled={exporting || studio.loading || !studio.audio || !window.studio || !!studio.error} onClick={exportVideo}>{exporting ? 'Exporting…' : 'Export MP4'}</button></AppHeader>
    <div className="editor"><RecordingLibrary recordings={recordings} selected={recording?.id ?? ''} disabled={exporting} onSelect={setSelected} onEditStory={() => { studio.pause(); setTimelineOpen(true); }} />
      <Preview recording={recording} settings={settings} canvasRef={canvasRef} playing={studio.playing} loading={studio.loading} time={studio.time} duration={studio.audio?.duration ?? 0} disabled={exporting} onPlay={studio.play} onPause={studio.pause} onSeek={studio.seek} status={window.studio ? status : 'Browser preview · open the desktop app to export MP4'} error={error || studio.error} progress={progress} onCancel={() => { cancelled.current = true; setStatus('Cancelling export…'); }} exported={exported} onShow={() => { void window.studio?.showExport(); }} />
      <Inspector settings={settings} disabled={exporting} onChange={setSettings} />
    </div>
  </div>;
}
export default function App() {
  const [mode, setMode] = useState<StudioMode>('recording');
  if (mode === 'live') return <LivePanel onModeChange={setMode} />;
  if (mode === 'shorts') return <ShortsPanel onModeChange={setMode} />;
  return <RecordingStudio onModeChange={setMode} />;
}
