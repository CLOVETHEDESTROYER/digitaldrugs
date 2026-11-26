import { type RefObject } from 'react';
import { formatTime, type Recording, type Settings } from '../core/model';
export function Preview({ recording, settings, canvasRef, playing, loading, time, duration, disabled, onPlay, onPause, onSeek, status, error, progress, onCancel, exported, onShow }: {
  recording: Recording | null; settings: Settings; canvasRef: RefObject<HTMLCanvasElement | null>;
  playing: boolean; loading: boolean; time: number; duration: number; disabled: boolean;
  onPlay: () => void; onPause: () => void; onSeek: (time: number) => void;
  status: string; error: string; progress: number | null; onCancel: () => void; exported: boolean; onShow: () => void;
}) {
  return <main className="workspace">
    <div className="recording-heading"><h1>{recording?.title ?? 'ZenWave Studio'}</h1><p>{recording?.subtitle ?? 'Loading your recordings…'}</p></div>
    <div className={`stage ${settings.shape}`}><canvas ref={canvasRef} aria-label="Video preview" /></div>
    <div className="transport"><button className="play-button" aria-label={playing ? 'Pause' : 'Play'} disabled={disabled || loading || !duration} onClick={playing ? onPause : onPlay}><svg viewBox="0 0 24 24" aria-hidden="true">{playing ? <path d="M7 5h3v14H7zm7 0h3v14h-3z"/> : <path d="m8 4 13 8-13 8z"/>}</svg></button>
      <span className="time">{formatTime(time)} / {formatTime(duration)}</span><input aria-label="Playback position" type="range" min="0" max={duration || 1} step="0.1" value={time} disabled={disabled || loading || !duration} onChange={event => onSeek(Number(event.target.value))} />
    </div>
    <div className="status-line"><span role={error ? 'alert' : 'status'}>{error || (loading ? 'Preparing preview…' : status)}</span>{exported && !disabled && <button className="text-button" onClick={onShow}>Show video</button>}{progress !== null && progress < 100 && <button className="text-button" onClick={onCancel}>Cancel export</button>}</div>
    {progress !== null && <progress aria-label="Export progress" max="100" value={progress} />}
    {recording?.timing !== 'timed' && <p className="timing-note">Caption timings are estimated for this recording. Review before posting.</p>}
  </main>;
}
