import { useEffect, useRef, useState, type RefObject } from 'react';
import { audioContext, prepareAudio, type PreparedAudio } from '../core/audio';
import { dimensions, type Recording, type Settings } from '../core/model';
import { StudioRenderer } from '../core/renderer';

export function useStudio(recording: Recording | null, settings: Settings, canvasRef: RefObject<HTMLCanvasElement | null>) {
  const [audio, setAudio] = useState<PreparedAudio | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState(0);
  const [error, setError] = useState('');
  const source = useRef<AudioBufferSourceNode | null>(null);
  const renderer = useRef<StudioRenderer | null>(null);
  const offset = useRef(0), startedAt = useRef(0), frame = useRef(-1), raf = useRef(0);
  const seeking = useRef(0);
  const currentAudio = useRef<PreparedAudio | null>(null);
  currentAudio.current = audio;

  function pause() {
    if (source.current) offset.current = Math.min(currentAudio.current?.duration ?? 0, offset.current + audioContext().currentTime - startedAt.current);
    const old = source.current; source.current = null;
    if (old) { old.onended = null; old.stop(); old.disconnect(); }
    cancelAnimationFrame(raf.current); setPlaying(false); setTime(offset.current);
  }
  function draw(target: number) {
    if (!renderer.current) return;
    // Preview follows the audio clock. Limit catch-up work so a slow GPU cannot freeze controls.
    // Export uses its own sequential renderer and always writes every frame.
    const targetFrame = Math.floor(target * 30);
    if (targetFrame - frame.current > 3) frame.current = targetFrame - 1;
    while (frame.current < targetFrame) {
      frame.current++;
      renderer.current.render(frame.current / 30, currentAudio.current);
    }
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d', { alpha: false })?.drawImage(renderer.current.output, 0, 0);
  }
  function resetRenderer() {
    renderer.current?.dispose(); renderer.current = null;
    if (!recording || !canvasRef.current) return;
    const [width, height] = dimensions(settings.shape, 360);
    canvasRef.current.width = width; canvasRef.current.height = height;
    renderer.current = new StudioRenderer(width, height, recording, settings); frame.current = -1;
  }
  useEffect(() => {
    if (!recording) return;
    let cancelled = false;
    pause(); seeking.current++; offset.current = 0; setTime(0); setAudio(null); currentAudio.current = null;
    setLoading(true); setError('');
    try { resetRenderer(); draw(0); }
    catch (problem) { setError(String(problem)); setLoading(false); return; }
    prepareAudio(recording, settings).then(prepared => {
      if (cancelled) return;
      currentAudio.current = prepared; setAudio(prepared); setLoading(false);
      resetRenderer(); draw(0);
    }).catch(problem => { if (!cancelled) { setError(problem.message); setLoading(false); } });
    return () => {
      cancelled = true; seeking.current++; cancelAnimationFrame(raf.current);
      const old = source.current; source.current = null;
      if (old) { old.onended = null; old.stop(); old.disconnect(); }
      renderer.current?.dispose(); renderer.current = null;
    };
  }, [recording, settings]);

  async function play() {
    try {
      if (!audio || loading || source.current) return;
      await audioContext().resume();
      if (offset.current >= audio.duration - 0.02) await seek(0);
      const node = audioContext().createBufferSource(); node.buffer = audio.playback; node.connect(audioContext().destination);
      source.current = node; startedAt.current = audioContext().currentTime;
      node.start(0, offset.current); setPlaying(true);
      node.onended = () => {
        if (source.current !== node) return;
        source.current = null; node.disconnect(); cancelAnimationFrame(raf.current);
        offset.current = audio.duration; setTime(audio.duration); setPlaying(false);
      };
      let lastUpdate = 0;
      const tick = (now: number) => {
        if (source.current !== node) return;
        const next = Math.min(audio.duration, offset.current + audioContext().currentTime - startedAt.current);
        try { draw(next); }
        catch (problem) { pause(); setError(String(problem)); return; }
        if (now - lastUpdate > 100) { setTime(next); lastUpdate = now; }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    } catch (problem) { setError(String(problem)); }
  }
  async function seek(value: number) {
    pause(); const generation = ++seeking.current;
    offset.current = Math.max(0, Math.min(value, audio?.duration ?? 0)); setTime(offset.current);
    setLoading(true);
    try {
      resetRenderer();
      const target = Math.floor(offset.current * 30);
      while (frame.current < target) {
        if (generation !== seeking.current) return;
        draw(Math.min(target, frame.current + 15) / 30);
        await new Promise<void>(resolve => setTimeout(resolve, 0));
      }
      if (target === 0) draw(0);
    } catch (problem) { setError(String(problem)); }
    finally { if (generation === seeking.current) setLoading(false); }
  }
  return { audio, playing, loading, time, error, play, pause, seek };
}
