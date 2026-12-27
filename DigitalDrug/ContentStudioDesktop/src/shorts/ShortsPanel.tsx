import {CinemaPanel} from './CinemaPanel';
import {cinematic} from './explainer/cinema';
import { StoryArtPanel } from './StoryArtPanel';
import { loadFrames } from './storyArt';
import { looks, reelScript, reelLook, styledScript, type Look } from './explainer/reels';
import { CINEMATIC_VISUALS, ENVIRONMENTS, restoreVisualDesign } from '../core/visualDesign';
import { loadChakraFigure } from '../core/chakraFigure';
import { retimeChakraScenes } from './sceneCues';
import { SceneInspector, SceneTrack, useSceneEditor } from './SceneTimelineEditor';
import { VisualDesignControls } from '../components/VisualDesignControls';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { VisualOptions } from '../components/VisualOptions';
import { audioContext } from '../core/audio';
import { loadLibrary } from '../core/library';
import { dimensions, formatTime, NATURE, subtitles, type Recording } from '../core/model';
import { wavBytes } from '../core/pcm';
import { prepareShortAudio, type ShortPreparedAudio as PreparedAudio } from './audioMix';
import { BRAND_THEMES, type BrandThemeId, type SafeZonePlatform } from './brandTheme';
import {
  breathPhaseAt,
  cloneShortPreset,
  quantumShortPreset,
  restoreShortProject,
  SHORT_CHAKRAS,
  SHORT_PRESETS,
  type BreathVisualId,
  type ShortProject,
  type ShortTemplateId,
} from './model';
import { ShortsRenderer } from './ShortsRenderer';
import { explainerTotal, generateScriptFromCues, parseExplainerScript, PROP_LIBRARY } from './explainer/script';
import { ScriptGeneratorModal } from './ScriptGeneratorModal';
import { extractVoiceoverFromScript, type GeneratedShortDraft } from './scriptGenerator';
import { BREATH_RHYTHMS, FREQUENCY_PROFILES, LOOP_MOTIFS, type BreathRhythmId, type LoopMotifId } from './contentCatalog';
import {
  buildMultiAspectQueueItems,
  loadSavedDrafts,
  persistSavedDrafts,
  upsertDraft,
  type RenderQueueItem,
  type SavedShortDraft,
} from './drafts';
import { ATMOSPHERE_OPTIONS, type AtmosphereId } from './overlays';
import { buildSocialPostCopy } from './postCopy';
import { QuantumCodeControls } from './QuantumCodeControls';
import { compileQuantum, defaultQuantum, GATEWAY_CREDIT, quantumSequence, validQuantumDigits, type QuantumTimeline } from './quantum';
import { breathTimerDuration, resolveBreathPhases } from './templates/breathTimer';
import { shuffleAll, shuffleSound, shuffleText, shuffleVisual } from './remix';

function usesRadiantFigure(project: ShortProject) {
  return project.chakraFigure === 'radiant' && (project.template === 'frequency-spine' || project.template === 'breath-challenge');
}

function optimizedPreset(preset: ShortProject): ShortProject {
  if (!window.studio?.intelMac) return preset;
  return { ...preset, fps: 30, visualDesign: { ...restoreVisualDesign(preset.visualDesign), detail: 'light' } };
}

function initialShortProject(): ShortProject {
  try {
    const saved = localStorage.getItem('zenwave.shorts.v1');
    if (saved) return restoreShortProject(JSON.parse(saved));
    return optimizedPreset(cloneShortPreset(SHORT_PRESETS[0].id));
  } catch {
    return optimizedPreset(cloneShortPreset(SHORT_PRESETS[0].id));
  }
}

function buildShortSrt(project: ShortProject, recording: Recording | null, duration: number, quantum?: QuantumTimeline): string {
  if (!project.captions) return '';
  if (project.template === 'quantum-code') {
    return subtitles((quantum ?? compileQuantum(project)).phases, duration);
  }
  if (project.template === 'explainer') {
    return subtitles(
      parseExplainerScript(project.script)
        .filter(scene => scene.caption)
        .map(scene => ({ start: scene.start, end: scene.end, text: scene.caption.replace(/\*/g, '') })),
      duration,
    );
  }
  if (project.template === 'sacred-short' && recording) {
    return subtitles(recording.cues, duration);
  }
  if (project.template === 'frequency-spine') {
    const step = duration / SHORT_CHAKRAS.length;
    return subtitles(
      SHORT_CHAKRAS.map((ch, i) => ({
        start: i * step,
        end: (i + 1) * step,
        text: `${ch.bija} · ${ch.hz} Hz · ${ch.sanskrit}`,
      })),
      duration,
    );
  }
  if (project.template === 'breath-timer') {
    const phases = resolveBreathPhases(project);
    const pace = Math.max(0.75, Math.min(2, project.breathPace || 1));
    const cycles = Math.max(1, Math.min(10, Math.round(project.breathCycles || 3)));
    const cues: { start: number; end: number; text: string }[] = [];
    let cursor = 0;
    for (let c = 1; c <= cycles; c++) {
      for (const p of phases) {
        const dur = p.seconds * pace;
        cues.push({ start: cursor, end: cursor + dur, text: `${p.label} · ${p.seconds}s (Cycle ${c}/${cycles})` });
        cursor += dur;
      }
    }
    return subtitles(cues, duration);
  }
  const inhale = Math.min(duration * 0.25, Math.max(2, project.inhaleSeconds));
  const hold = breathPhaseAt(0, project).holdDuration;
  const cues = [
    { start: 0, end: inhale, text: 'Breathe in fully' },
    ...SHORT_CHAKRAS.map((ch, i) => ({
      start: inhale + (i / 7) * hold,
      end: inhale + ((i + 1) / 7) * hold,
      text: `${ch.number} · ${ch.sanskrit} (${ch.hz} Hz)`,
    })),
    { start: inhale + hold, end: duration, text: project.endQuestion },
  ];
  return subtitles(cues, duration);
}

export function ShortsPanel({ onModeChange }: { onModeChange: (mode: 'recording' | 'live' | 'shorts') => void }) {
  const [project, setProject] = useState<ShortProject>(initialShortProject);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [audio, setAudio] = useState<PreparedAudio | null>(null);
  const [preparedAudioKey, setPreparedAudioKey] = useState('');
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [status, setStatus] = useState('Ready to create');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [exported, setExported] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [generatingVoice, setGeneratingVoice] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [drafts, setDrafts] = useState<SavedShortDraft[]>(loadSavedDrafts);
  const [queue, setQueue] = useState<RenderQueueItem[]>([]);
  const [encoder, setEncoder] = useState<'cpu' | 'gpu'>(window.studio?.intelMac ? 'gpu' : 'cpu');
  const customImageRef = useRef<HTMLImageElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ShortsRenderer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioRef = useRef<PreparedAudio | null>(null);
  const projectRef = useRef(project);
  const recordingRef = useRef<Recording | null>(null);
  const offsetRef = useRef(0);
  const startedAtRef = useRef(0);
  const rafRef = useRef(0);
  const cancelledRef = useRef(false);

  const exporting = progress !== null;
  const recording = useMemo(
    () => recordings.find(r => r.id === project.recordingId) ?? recordings[0] ?? null,
    [recordings, project.recordingId],
  );
  projectRef.current = project;
  recordingRef.current = recording;
  const scenes = useMemo(() => parseExplainerScript(project.script), [project.script]);
  const narration = recordings.find(r => r.id === project.narrationId) ?? null;
  const isExplainer = project.template === 'explainer';
  const isQuantum = project.template === 'quantum-code';
  const frameRef = useRef(new Map<string, HTMLImageElement>());
  const [loadedArt,setLoadedArt] = useState<typeof project.storyArt>();
  useEffect(()=>{
    let live=true;
    const previous = frameRef.current;
    frameRef.current=new Map();
    loadFrames(project.storyArt,previous).then(images=>{
      if(live){frameRef.current=images;setLoadedArt(project.storyArt);if(!sourceRef.current)renderFrame(offsetRef.current);}
    }).catch(e=>{if(live){setLoadedArt(project.storyArt);setError(e.message)}});
    return ()=>{live=false};
  },[project.storyArt]);
  const historical = isExplainer && project.historicalSource === 'gateway-55515';
  const validSequence = !isQuantum || validQuantumDigits(quantumSequence(project.quantum ?? defaultQuantum()));
  const [importingQuantumVoice, setImportingQuantumVoice] = useState(false);

  const update = <K extends keyof ShortProject>(key: K, value: ShortProject[K]) => {
    setProject(prev => {
      const next = { ...prev, [key]: value };
      if (key === 'duration') retimeChakraScenes(prev, next);
      return next;
    });
  };

  useEffect(() => {
    loadLibrary()
      .then(list => setRecordings(list))
      .catch(err => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('zenwave.shorts.v1', JSON.stringify(project));
    } catch {
      /* Ignore storage quota issues */
    }
  }, [project]);

  function stopPlayback() {
    if (sourceRef.current) {
      offsetRef.current = Math.min(
        audioRef.current?.duration ?? 0,
        offsetRef.current + audioContext().currentTime - startedAtRef.current,
      );
    }
    const old = sourceRef.current;
    sourceRef.current = null;
    if (old) {
      old.onended = null;
      old.stop();
      old.disconnect();
    }
    cancelAnimationFrame(rafRef.current);
    setPlaying(false);
    setTime(offsetRef.current);
  }

  function renderFrame(atTime: number) {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const out = renderer.render(atTime, audioRef.current, projectRef.current, recordingRef.current, {
      preview: true,
      frames: frameRef.current,
      customImage: customImageRef.current,
    });
    canvas.getContext('2d', { alpha: false })?.drawImage(out, 0, 0);
  }

  // Recreate preview canvas & renderer when preview aspect ratio changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const [w, h] = dimensions(project.shape, window.studio?.intelMac ? 360 : 540);
    canvas.width = w;
    canvas.height = h;
    rendererRef.current?.dispose();
    rendererRef.current = new ShortsRenderer(w, h);
    renderFrame(offsetRef.current);
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [project.shape]);

  // Loading a visual must not restart the audio or move the playhead.
  const radiant = usesRadiantFigure(project);
  useEffect(() => {
    if (!radiant) return;
    let cancelled = false;
    loadChakraFigure().then(() => {
      if (!cancelled && !sourceRef.current) renderFrame(offsetRef.current);
    }).catch(err => { if (!cancelled) setError(String(err)); });
    return () => { cancelled = true; };
  }, [radiant]);

  // Re-render current frame immediately on any visual/text/theme/safe-zone change
  useEffect(() => {
    if (!sourceRef.current) renderFrame(offsetRef.current);
  }, [project, recording, audio, customImageUrl]);

  function loadCustomBackdropUrl(url: string, label: string) {
    if (!url) {
      customImageRef.current = null;
      setCustomImageUrl('');
      return;
    }
    const img = new Image();
    img.onload = () => {
      customImageRef.current = img;
      setCustomImageUrl(url);
      setStatus(label);
    };
    img.onerror = () => setError('Could not load that background image.');
    img.src = url;
  }

  async function generateGeminiBackdrop() {
    if (!window.studio?.generateShortImage) return;
    let apiKey = '';
    try { apiKey = localStorage.getItem('zenwave.geminiKey.v1') ?? ''; } catch { /* ignore */ }
    if (!apiKey.trim()) {
      setGeneratorOpen(true);
      setStatus('Enter your Gemini API key in Script generator to generate backdrop art.');
      return;
    }
    setGeneratingImage(true);
    setError('');
    setStatus('Generating custom backdrop art with Gemini…');
    try {
      const res = await window.studio.generateShortImage({
        apiKey,
        topic: `${project.title} ${project.customToneHz ? project.customToneHz + ' Hz' : ''}`,
        shape: project.shape,
      });
      loadCustomBackdropUrl(res.dataUrl, 'Applied Gemini-generated backdrop art');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus('Backdrop art did not finish');
    } finally {
      setGeneratingImage(false);
    }
  }

  // Prepare audio mix only when audio-affecting parameters change
  const audioKey = [
    project.template,
    project.duration,
    project.beat,
    project.beatLevel,
    project.nature,
    project.natureLevel,
    project.chakraToneLevel,
    project.useChakraStems,
    project.autoLevel !== false,
    project.inhaleSeconds,
    project.exhaleSeconds,
    project.customToneHz,
    project.secondaryToneHz,
    project.breathRhythm,
    project.breathInhale,
    project.breathHoldIn,
    project.breathExhale,
    project.breathHoldOut,
    project.breathPace,
    project.breathCycles,
    project.template === 'sacred-short' ? recording?.id ?? '' : '',
    isQuantum ? [project.quantum?.guide,project.quantum?.pace,project.quantum?.presetId, project.quantum?.customDigits, project.quantum?.intention, project.quantum?.voice, project.narrationId].join('/') : '',
    isExplainer ? [project.narrationId ? project.script : "", project.narrationId, project.sceneChimes, scenes.map(s => s.start.toFixed(2)).join(','), explainerTotal(scenes).toFixed(2)].join('/') : '',
    recordings.length,
  ].join('|');
  const loadingAudio = preparedAudioKey !== audioKey;
  audioRef.current = loadingAudio ? null : audio;

  useEffect(() => {
    if (project.template === 'sacred-short' && !recording) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      stopPlayback();
      offsetRef.current = 0;
      setTime(0);
      setAudio(null);
      setError('');
      prepareShortAudio(projectRef.current, recordings)
        .then(prepared => {
          if (cancelled) return;
          audioRef.current = prepared;
          setAudio(prepared);
          setPreparedAudioKey(audioKey);
        })
        .catch(err => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : String(err));
            setPreparedAudioKey(audioKey);
          }
        });
    }, isExplainer ? 450 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [audioKey]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      const old = sourceRef.current;
      sourceRef.current = null;
      if (old) {
        old.onended = null;
        old.stop();
        old.disconnect();
      }
    };
  }, []);

  async function play() {
    try {
      if (!audio || loadingAudio || sourceRef.current) return;
      await audioContext().resume();
      if (offsetRef.current >= audio.duration - 0.02) {
        offsetRef.current = 0;
        setTime(0);
      }
      const node = audioContext().createBufferSource();
      node.buffer = audio.playback;
      node.connect(audioContext().destination);
      sourceRef.current = node;
      startedAtRef.current = audioContext().currentTime;
      node.start(0, offsetRef.current);
      setPlaying(true);
      node.onended = () => {
        if (sourceRef.current !== node) return;
        sourceRef.current = null;
        node.disconnect();
        cancelAnimationFrame(rafRef.current);
        offsetRef.current = audio.duration;
        setTime(audio.duration);
        setPlaying(false);
        renderFrame(audio.duration);
      };
      let lastUi = 0;
      const tick = (now: number) => {
        if (sourceRef.current !== node) return;
        const next = Math.min(audio.duration, offsetRef.current + audioContext().currentTime - startedAtRef.current);
        renderFrame(next);
        if (now - lastUi > 65) {
          setTime(next);
          lastUi = now;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function seek(nextTime: number) {
    stopPlayback();
    const maxD = audio?.duration ?? project.duration;
    const clamped = Math.max(0, Math.min(maxD, nextTime));
    offsetRef.current = clamped;
    setTime(clamped);
    renderFrame(clamped);
  }

  useEffect(() => {
    persistSavedDrafts(drafts);
  }, [drafts]);

  function saveCurrentDraft(asCopy = false) {
    const id = asCopy || !drafts.some(d => d.id === project.id) ? `draft-${Date.now()}` : project.id;
    const nextProj = { ...project, id, title: asCopy ? `${project.title} (Copy)` : project.title };
    setProject(nextProj);
    setDrafts(prev => upsertDraft(prev, nextProj));
    setStatus(asCopy ? 'Saved duplicate draft' : 'Draft saved to library');
  }

  function addCurrentToQueue() {
    const tag = project.shape === 'portrait' ? '9:16' : project.shape === 'square' ? '1:1' : '16:9';
    setQueue(prev => [
      ...prev,
      { queueId: `q-${Date.now()}-${prev.length}`, label: `${project.title} (${tag} · ${project.fps} fps)`, project: { ...project } },
    ]);
    setStatus(`Added to render queue (${queue.length + 1} queued)`);
  }

  function addAllShapesToQueue() {
    const items = buildMultiAspectQueueItems(project);
    setQueue(prev => [...prev, ...items]);
    setStatus(`Added 9:16, 1:1 & 16:9 to queue (${queue.length + 3} queued)`);
  }

  async function renderSingleProject(targetProject: ShortProject, targetAudio: PreparedAudio, useBatchFolder: boolean, batchLabel?: string) {
    if (!window.studio) return false;
    if (targetProject.template === 'quantum-code' && !validQuantumDigits(quantumSequence(targetProject.quantum ?? defaultQuantum()))) throw new Error('Enter a valid Quantum Codes sequence before exporting.');
    let engine: ShortsRenderer | undefined;
    let id: string | undefined;
    try {
      const storyImages = await loadFrames(targetProject.storyArt);
      if (usesRadiantFigure(targetProject)) await loadChakraFigure();
      const [width, height] = dimensions(targetProject.shape, targetProject.quality);
      const targetRec = recordings.find(r => r.id === targetProject.recordingId) ?? recordings[0] ?? null;
      const targetNarr = recordings.find(r => r.id === targetProject.narrationId) ?? null;
      const exportRecording: Recording =
        targetProject.template === 'sacred-short' && targetRec
          ? targetRec
          : targetProject.template === 'explainer' && targetNarr
          ? targetNarr
          : {
              id: targetProject.id,
              title: `${targetProject.title} ${targetProject.shape}`,
              subtitle: targetProject.subtitle,
              category: 'Shorts',
              fileName: `${targetProject.id}.wav`,
              timing: 'timed',
              cues: [],
            };

      const result = await window.studio.beginExport({
        recording: exportRecording,
        settings: targetProject,
        duration: targetAudio.duration,
        width,
        height,
        fps: targetProject.fps,
        encoder,
        useBatchFolder,
        audio: wavBytes(targetAudio.full, targetAudio.rate),
        srt: buildShortSrt(targetProject, targetRec, targetAudio.duration, targetAudio.quantum),
        postText: buildSocialPostCopy(targetProject),
      });
      if (result.cancelled) return false;
      id = result.id!;
      engine = new ShortsRenderer(width, height);
      const frames = Math.ceil(targetAudio.duration * targetProject.fps);
      for (let frame = 0; frame < frames; frame++) {
        if (cancelledRef.current) break;
        const canvas = engine.render(frame / targetProject.fps, targetAudio, targetProject, targetRec, {
          preview: false,
          frames: storyImages,
          customImage: customImageRef.current,
        });
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(value => (value ? resolve(value) : reject(new Error('Could not capture frame.'))), 'image/jpeg', 0.96),
        );
        await window.studio.writeFrame(id, await blob.arrayBuffer(), frame);
        if (frame % 10 === 0 || frame === frames - 1) {
          const pct = Math.round(((frame + 1) / frames) * 100);
          setProgress(pct);
          setStatus(`${batchLabel ? `${batchLabel} · ` : ''}Rendering ${targetProject.fps} fps · ${pct}%`);
        }
      }
      if (cancelledRef.current) {
        await window.studio.cancelExport(id);
        id = undefined;
        return false;
      }
      setStatus(`${batchLabel ? `${batchLabel} · ` : ''}Finishing MP4…`);
      await window.studio.finishExport(id);
      id = undefined;
      return true;
    } finally {
      if (id) await window.studio.cancelExport(id).catch(() => {});
      engine?.dispose();
    }
  }

  async function exportShort() {
    if (!window.studio || !audio || loadingAudio || !validSequence || exporting) return;
    stopPlayback();
    cancelledRef.current = false;
    setError('');
    setExported(false);
    setProgress(0);
    setStatus('Choose a folder for your Short…');
    try {
      const ok = await renderSingleProject(project, audio, false);
      if (!ok) {
        setStatus('Export cancelled');
        return;
      }
      setExported(true);
      const [width, height] = dimensions(project.shape, project.quality);
      setStatus(`Short saved · ${width}×${height} @ ${project.fps} fps + post.txt`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus('Export did not finish');
    } finally {
      setProgress(null);
    }
  }

  async function renderBatchQueue() {
    if (!window.studio?.pickExportFolder || !queue.length || exporting) return;
    stopPlayback();
    cancelledRef.current = false;
    setError('');
    setExported(false);
    setProgress(0);
    setStatus('Choose a folder for your batch export…');
    try {
      const picked = await window.studio.pickExportFolder();
      if (picked.cancelled) {
        setStatus('Batch export cancelled');
        return;
      }
      let completed = 0;
      for (let i = 0; i < queue.length; i++) {
        if (cancelledRef.current) break;
        const item = queue[i];
        const label = `Batch ${i + 1}/${queue.length}`;
        setStatus(`${label} · Preparing audio for ${item.project.title}…`);
        const itemAudio = await prepareShortAudio(item.project, recordings);
        const ok = await renderSingleProject(item.project, itemAudio, true, label);
        if (!ok) break;
        completed++;
      }
      if (cancelledRef.current) {
        setStatus(`Batch cancelled after ${completed} of ${queue.length} videos`);
      } else {
        setQueue([]);
        setExported(true);
        setStatus(`Batch complete · saved ${completed} Shorts (MP4 + SRT + post.txt)`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus('Batch export did not finish');
    } finally {
      setProgress(null);
    }
  }

  const totalDuration = audio?.duration ?? project.duration;
  const timelineActive = project.sceneTimeline?.enabled;
  const sceneEditor = useSceneEditor(project, audioRef.current, isExplainer ? narration : recording, time,
    exporting || loadingAudio || !audio || !validSequence, seek, timeline => update('sceneTimeline', timeline));
  const curatedBackdrops = useMemo(
    () => (window.ZenWavePresets ?? []).filter(v => ['space', 'sacred', 'story', 'showcase', 'immersive', 'cinematic'].includes(v.collection ?? '')).map(v => v.id),
    [],
  );

  function applyDraft(draft: GeneratedShortDraft, narrationId?: string) {
    const rhythmSpec = BREATH_RHYTHMS[draft.breathRhythm ?? 'box'];
    setProject(prev => ({
      ...prev,
      id: `custom-${Date.now()}`,
      title: draft.title,
      subtitle: draft.subtitle,
      template: draft.template,
      sceneTimeline: undefined,
      historicalSource: undefined,
      theme: draft.theme,
      duration: draft.duration,
      beat: draft.beat,
      nature: draft.nature,
      captionStyle: draft.captionStyle,
      hookText: draft.hookText,
      ctaText: draft.ctaText,
      ctaSubtext: draft.ctaSubtext,
      endQuestion: draft.endQuestion,
      endPrompt: draft.endPrompt,
      script: draft.script,
      customToneHz: draft.customToneHz ?? 0,
      secondaryToneHz: draft.secondaryToneHz ?? 0,
      loopMotif: draft.loopMotif ?? prev.loopMotif,
      breathRhythm: draft.breathRhythm ?? prev.breathRhythm,
      breathInhale: draft.breathRhythm ? rhythmSpec.phases.find(p => p.kind === 'inhale')?.seconds ?? 4 : prev.breathInhale,
      breathHoldIn: draft.breathRhythm ? rhythmSpec.phases.find(p => p.kind === 'hold-in')?.seconds ?? 0 : prev.breathHoldIn,
      breathExhale: draft.breathRhythm ? rhythmSpec.phases.find(p => p.kind === 'exhale')?.seconds ?? 4 : prev.breathExhale,
      breathHoldOut: draft.breathRhythm ? rhythmSpec.phases.find(p => p.kind === 'hold-out')?.seconds ?? 0 : prev.breathHoldOut,
      breathCycles: draft.breathCycles ?? prev.breathCycles,
      narrationId: narrationId ?? '',
      recordingId: narrationId ?? prev.recordingId,
    }));
    setGeneratorOpen(false);
    setStatus('Script applied to Shorts Studio');
  }

  function openQuantumPreset(kind: 'practice' | 'historical') {
    const preset = quantumShortPreset(kind);
    setProject({ ...optimizedPreset(preset), id: preset.id + '-' + crypto.randomUUID() });
    setExported(false);
    setStatus('Ready to create');
  }

  async function importQuantumNarration() {
    if (!window.studio) return;
    setImportingQuantumVoice(true);
    try {
      const item = await window.studio.importStory({
        schemaVersion: 1, title: project.title + ' narration', storyMode: 'original', rights: 'Creator supplied narration', cues: [],
      });
      if (!item) return;
      setRecordings(previous => [item, ...previous.filter(recording => recording.id !== item.id)]);
      setProject(previous => previous.id === project.id && previous.template === 'quantum-code' ? { ...previous, narrationId: item.id } : previous);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setImportingQuantumVoice(false);
    }
  }

  async function quickGeminiVoice() {
    if (!window.studio?.generateShortVoice) return;
    let apiKey = '';
    try { apiKey = localStorage.getItem('zenwave.geminiKey.v1') ?? ''; } catch { /* ignore */ }
    if (!apiKey.trim()) {
      setGeneratorOpen(true);
      setStatus('Enter your Gemini API key in Script generator to generate voiceover.');
      return;
    }
    const text = extractVoiceoverFromScript(project.script);
    if (text.length < 3) {
      setError('Add caption lines to your scene script before generating a voiceover.');
      return;
    }
    setGeneratingVoice(true);
    setError('');
    setStatus('Generating Gemini TTS voiceover…');
    try {
      const imported = await window.studio.generateShortVoice({
        apiKey,
        title: project.title,
        text,
        voice: 'Kore',
        style: 'explainer',
      });
      setRecordings(prev => [imported, ...prev.filter(r => r.id !== imported.id)]);
      update('narrationId', imported.id);
      setStatus(`Attached Gemini voiceover (${formatTime(imported.duration ?? 0)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus('Voiceover did not finish');
    } finally {
      setGeneratingVoice(false);
    }
  }

  return (
    <div className="app-shell shorts-shell">
      {generatorOpen && (
        <ScriptGeneratorModal
          initialTemplate={project.template}
          onApply={applyDraft}
          onNarrated={item => {
            setRecordings(prev => [item, ...prev.filter(r => r.id !== item.id)]);
          }}
          onClose={() => setGeneratorOpen(false)}
        />
      )}
      <AppHeader mode="shorts" onModeChange={mode => { if (!exporting) { stopPlayback(); onModeChange(mode); } }}>
        <button disabled={exporting} onClick={() => { stopPlayback(); setGeneratorOpen(true); }}>
          Script generator
        </button>
        <button
          className="export-button"
          disabled={exporting || loadingAudio || !audio || !window.studio || !!error || !validSequence}
          onClick={exportShort}
        >
          {exporting ? 'Exporting…' : `Export ${project.fps} fps MP4`}
        </button>
      </AppHeader>

      <div className="editor shorts-editor">
        {/* Left column: Saved Drafts, Presets & Script / Hook */}
        <aside className="library shorts-library" aria-label="Shorts templates and script">
          <div className="shorts-draft-header">
            <h2>Saved drafts ({drafts.length})</h2>
            <div className="shorts-draft-btns">
              <button type="button" disabled={exporting || !validSequence} onClick={() => saveCurrentDraft(false)}>Save</button>
              <button type="button" disabled={exporting || !validSequence} onClick={() => saveCurrentDraft(true)}>Copy</button>
            </div>
          </div>
          {drafts.length > 0 && (
            <div className="shorts-drafts-list">
              {drafts.map(d => (
                <div key={d.id} className={`shorts-draft-row${project.id === d.id ? ' selected' : ''}`}>
                  <button type="button" disabled={exporting} onClick={() => setProject({ ...d.project })}>
                    <strong>{d.project.title}</strong>
                    <small>{d.project.template} · {d.project.duration}s</small>
                  </button>
                  <button
                    type="button"
                    className="draft-del"
                    aria-label={`Delete ${d.project.title}`}
                    disabled={exporting}
                    onClick={() => setDrafts(prev => prev.filter(item => item.id !== d.id))}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <section className="quantum-section" aria-label="Illustrated reels">
            <h2>Illustrated reels</h2>
            <p className="muted">Start a new sample, or change the look under Scene script to keep your words.</p>
            <div className="shorts-remix-bar">{(Object.keys(looks) as Look[]).map(key =>
              <button type="button" key={key} disabled={exporting} onClick={() => {
                stopPlayback();
                const [title,hookText]=looks[key];
                setProject({...optimizedPreset(cloneShortPreset('frequency-explainer')), id:crypto.randomUUID(),
                  title,hookText,subtitle:'Illustrated reel',script:reelScript(key),cinema:cinematic,fps:30,safeZone:'reels',
                  duration:key==='hours'?12:key==='gates'?20:15,ctaText:'',ctaSubtext:'',sceneChimes:false});
                setExported(false);
                setStatus('Edit scene headings and captions in Scene script');
              }}>{looks[key][0]}</button>)}</div>
          </section>
          <section className="quantum-section" aria-label="Quantum Codes">
            <h2>Quantum Codes</h2>
            <button type="button" className="sacred-playlist-button" disabled={exporting || importingQuantumVoice}
              onClick={() => openQuantumPreset('practice')}>Create repeat-along</button>
            <button type="button" className="sacred-playlist-button" disabled={exporting || importingQuantumVoice}
              onClick={() => openQuantumPreset('historical')}>Open the 55515 explainer</button>
            {isQuantum && <QuantumCodeControls project={project} recordings={recordings} disabled={exporting || importingQuantumVoice}
              onChange={patch => setProject(previous => ({ ...previous, ...patch }))} onImport={() => void importQuantumNarration()} />}
            {historical && <p className="muted">{GATEWAY_CREDIT}</p>}
          </section>
          <div className="sub-divider" />
          <h2>Format presets</h2>
          <div className="shorts-presets">
            {SHORT_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                className={`recording shorts-preset${project.id === preset.id ? ' selected' : ''}`}
                disabled={exporting}
                onClick={() => setProject(optimizedPreset(cloneShortPreset(preset.id)))}
              >
                <div>
                  <strong>{preset.title}</strong>
                  <small>{preset.duration}s · {optimizedPreset(preset).fps} fps</small>
                </div>
              </button>
            ))}
          </div>

          <div className="sub-divider" />
          {isExplainer && (
            <div className="explainer-editor">
              <h2>Scene script</h2>
              {!historical && <label className="live-field">Illustration style
                <select aria-label="Illustration style" disabled={exporting} value={reelLook(project.script) ?? ''}
                  onChange={e=>update('script',styledScript(project.script,e.target.value as Look | ''))}>
                  <option value="">Classic explainer</option>
                  {Object.entries(looks).map(([id,[title]])=><option key={id} value={id}>{title}</option>)}
                </select>
              </label>}
              {!historical && reelLook(project.script) && <CinemaPanel value={project.cinema} change={v=>update("cinema",v)} scenes={scenes} disabled={exporting}/>}
              {!historical && reelLook(project.script) && <StoryArtPanel
                key={JSON.stringify([project.id,project.script,project.shape])}
                art={project.storyArt} shape={project.shape} scenes={scenes}
                disabled={exporting || (!!project.storyArt?.frames.length && loadedArt!==project.storyArt)}
                frames={loadedArt===project.storyArt?frameRef.current:new Map()}
                openKey={()=>setGeneratorOpen(true)} change={art=>update('storyArt',art)} />}
              {!historical && reelLook(project.script) && <p className="muted">Each &gt; line sets a heading, seconds and transition. {audioRef.current?.sync?.mode ?? 'Script timing'} · Narration sets scene lengths. Use the final scene for your call to action.</p>}
              <label className="live-field">
                <span>Narration audio</span>
                <select aria-label="Narration audio" disabled={exporting} value={project.narrationId} onChange={e => update('narrationId', e.target.value)}>
                  <option value="">None · soundscape + scene chimes</option>
                  {recordings.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="sacred-playlist-button"
                disabled={exporting || generatingVoice || !window.studio?.generateShortVoice}
                onClick={() => void quickGeminiVoice()}
              >
                {generatingVoice ? 'Generating Gemini voice…' : 'Generate voiceover (Gemini TTS)'}
              </button>
              <button
                type="button"
                className="sacred-playlist-button"
                disabled={exporting || !narration?.cues.length}
                onClick={() => {
                  if (!narration) return;
                  const script = generateScriptFromCues(narration.cues, narration.title);
                  if (script) setProject(previous => ({ ...previous, script: styledScript(script,reelLook(previous.script) ?? ''), historicalSource: undefined }));
                }}
              >
                Build scenes from narration captions
              </button>
              <label className="live-field">
                <span>One scene per <code>&gt; prop | backdrop | note | 6s</code> line, caption below it</span>
                <textarea
                  aria-label="Scene script"
                  className="explainer-script"
                  rows={12}
                  maxLength={8000}
                  spellCheck={false}
                  disabled={exporting}
                  value={project.script}
                  onChange={e => update('script', e.target.value)}
                />
              </label>
              <ol className="explainer-scenes" aria-label="Scenes">
                {(audioRef.current?.sync?.scenes ?? scenes).map(scene => (
                  <li key={scene.index}>
                    <button type="button" disabled={exporting} onClick={() => seek(scene.start + Math.min(.7,scene.duration/2))}>
                      <strong>{scene.index + 1} · {reelLook(project.script) ? scene.note || 'Illustration' : PROP_LIBRARY.find(p => p.id === scene.prop)?.title}</strong>
                      <small>{formatTime(scene.start)} · {Number(scene.duration.toFixed(2))}s · {scene.backdrop} · {scene.transition}</small>
                    </button>
                  </li>
                ))}
              </ol>
              <details className="explainer-help">
                <summary>Props, backdrops &amp; options</summary>
                <ul>
                  {PROP_LIBRARY.map(p => (
                    <li key={p.id}>
                      <code>{p.id}</code> — {p.hint}
                    </li>
                  ))}
                </ul>
                <p>Backdrops: charcoal, kraft, chalkboard, blueprint. Transitions: cut, fade, slide, zoom, iris, whip. Extras: value=540, items=a;b;c. Wrap a word in *asterisks* to highlight it. Lines starting with // are notes to yourself.</p>
              </details>
              <div className="sub-divider" />
            </div>
          )}
          {!isQuantum && <div className="shorts-script-fields">
            <h2>{isExplainer ? 'Opening hook & CTA' : 'Hook & script'}</h2>
            <label className="live-field">
              <span>Top hook (*word* = accent highlight)</span>
              <textarea
                rows={2}
                disabled={exporting}
                value={project.hookText}
                onChange={e => update('hookText', e.target.value)}
              />
            </label>
            <label className="live-field">
              <span>CTA / prompt banner</span>
              <input
                type="text"
                disabled={exporting}
                value={project.ctaText}
                onChange={e => update('ctaText', e.target.value)}
              />
            </label>
            {project.template === 'breath-challenge' ? (
              <>
                <label className="live-field">
                  <span>End-card question</span>
                  <input
                    type="text"
                    disabled={exporting}
                    value={project.endQuestion}
                    onChange={e => update('endQuestion', e.target.value)}
                  />
                </label>
                <label className="live-field">
                  <span>End-card CTA</span>
                  <input
                    type="text"
                    disabled={exporting}
                    value={project.endPrompt}
                    onChange={e => update('endPrompt', e.target.value)}
                  />
                </label>
              </>
            ) : (
              <>
                <label className="live-field">
                  <span>{project.template === 'frequency-loop' ? 'Top frequency stack label' : project.template === 'vortex-affirmation' ? 'Category kicker' : 'CTA sub-label'}</span>
                  <textarea
                    rows={project.template === 'frequency-loop' ? 2 : 1}
                    disabled={exporting}
                    value={project.ctaSubtext}
                    onChange={e => update('ctaSubtext', e.target.value)}
                  />
                </label>
                {project.template === 'vortex-affirmation' && (
                  <label className="live-field">
                    <span>Cycling affirmations (blank line between slides)</span>
                    <textarea
                      rows={7}
                      disabled={exporting}
                      value={project.script}
                      onChange={e => update('script', e.target.value)}
                    />
                  </label>
                )}
              </>
            )}
          </div>}
        </aside>

        {/* Center column: Live Canvas Preview */}
        <main className="workspace">
          <div className="recording-heading">
            <h1>{project.title}</h1>
            <p>{project.subtitle}</p>
          </div>
          {!timelineActive && isQuantum && <div className="shorts-remix-bar quantum-looks" role="group" aria-label="Cinematic light">
            {CINEMATIC_VISUALS.map(scene => (
              <button key={scene.id} type="button" disabled={exporting}
                aria-pressed={project.quantum?.visual === scene.id}
                onClick={() => update('quantum', { ...(project.quantum ?? defaultQuantum()), visual: scene.id })}>
                <span style={{ background: `radial-gradient(circle at 35% 30%, ${scene.colors[2]}, ${scene.colors[0]} 35%, ${scene.colors[1]})` }} />
                {scene.title}
              </button>
            ))}
          </div>}
          {!timelineActive && !isQuantum && !historical && <div className="shorts-remix-bar" role="toolbar" aria-label="Quick remix controls">
            <button
              type="button"
              className="remix-primary"
              disabled={exporting}
              onClick={() => { stopPlayback(); setProject(prev => ({ ...shuffleAll(prev, curatedBackdrops), sceneTimeline: undefined })); setStatus('Remixed new Short'); }}
            >
              Shuffle All
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => { setProject(prev => shuffleVisual(prev, curatedBackdrops)); setStatus('Shuffled visual & backdrop'); }}
            >
              Shuffle Visual
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => { setProject(prev => shuffleText(prev)); setStatus('Shuffled hook & copy'); }}
            >
              Shuffle Text
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => { stopPlayback(); setProject(prev => shuffleSound(prev)); setStatus('Shuffled frequency stack & beat'); }}
            >
              Shuffle Sound
            </button>
          </div>}
          <div className={`stage ${project.shape}`}>
            <canvas ref={canvasRef} aria-label="Shorts preview" />
          </div>
          <SceneTrack editor={sceneEditor} />
          <div className="transport">
            <button
              className="play-button"
              aria-label={playing ? 'Pause' : 'Play'}
              disabled={exporting || loadingAudio || !audio || !validSequence}
              onClick={playing ? stopPlayback : play}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {playing ? <path d="M7 5h3v14H7zm7 0h3v14h-3z" /> : <path d="m8 4 13 8-13 8z" />}
              </svg>
            </button>
            <span className="time">
              {formatTime(time)} / {formatTime(totalDuration)}
            </span>
            <input
              aria-label="Playback position"
              type="range"
              min="0"
              max={totalDuration || 1}
              step="0.05"
              value={time}
              disabled={exporting || loadingAudio || !audio}
              onChange={e => seek(Number(e.target.value))}
            />
          </div>
          <div className="status-line">
            <span role={error ? 'alert' : 'status'}>{error || (loadingAudio ? 'Preparing soundscape…' : status)}</span>
            {exported && !exporting && (
              <button className="text-button" onClick={() => void window.studio?.showExport()}>
                Show video
              </button>
            )}
            {progress !== null && progress < 100 && (
              <button
                className="text-button"
                onClick={() => {
                  cancelledRef.current = true;
                  setStatus('Cancelling export…');
                }}
              >
                Cancel export
              </button>
            )}
          </div>
          {progress !== null && <progress aria-label="Export progress" max="100" value={progress} />}
        </main>

        {/* Right column: Brand Kit, Visuals, Audio & Export */}
        <aside className="inspector" aria-label="Shorts brand and export settings">
          <section>
            <label className="check"><input type="checkbox" disabled={exporting} checked={project.autoLevel !== false}
              onChange={e => update('autoLevel', e.target.checked)} />Balance voice and output</label>
            {audio && !loadingAudio && <p className="credit">{Number.isFinite(audio.levels.lufs)
              ? audio.levels.lufs.toFixed(1) + ' LUFS · ' + audio.levels.peakDb.toFixed(1) + ' dBFS sample peak'
              : 'No measurable loudness'}</p>}
          </section>
          <SceneInspector editor={sceneEditor} />
          <VisualDesignControls value={project.visualDesign} disabled={exporting} onChange={value => update('visualDesign', value)} />
          <fieldset disabled={exporting}>
            <section>
              <h2>Template &amp; brand kit</h2>
              <select
                aria-label="Animation template"
                value={project.template}
                onChange={e => {
                  const template = e.target.value as ShortTemplateId;
                  if (template === 'quantum-code') openQuantumPreset('practice');
                  else setProject(previous => ({ ...previous, template, historicalSource: undefined, sceneTimeline: undefined }));
                }}
              >
                <option value="frequency-loop">Frequency Loop · Cosmic Hook</option>
                <option value="frequency-compare">Frequency Compare · Live A/B Test</option>
                <option value="vortex-affirmation">Binaural Vortex · Affirmations</option>
                <option value="frequency-spine">Frequency Spine · 7 Chakras</option>
                <option value="breath-timer">Breath Timer · Real-Time Guide</option>
                <option value="breath-challenge">Breath Challenge · Hold &amp; Rise</option>
                <option value="sacred-short">Sacred Short · Library Recording</option>
                <option value="explainer">Explainer · Scene timeline</option>
                <option value="quantum-code">Quantum Codes · Repeat-along</option>
              </select>

              <select
                aria-label="Brand theme"
                value={project.theme}
                onChange={e => update('theme', e.target.value as BrandThemeId)}
              >
                {Object.values(BRAND_THEMES).map(t => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>

              <select
                aria-label="Caption style"
                value={project.captionStyle}
                onChange={e => update('captionStyle', e.target.value as 'editorial' | 'pill')}
              >
                <option value="editorial">Editorial Serif Captions</option>
                <option value="pill">Dark Pill + Word Highlight</option>
              </select>

              {project.template === 'sacred-short' && (
                <>
                  <select
                    aria-label="Library recording"
                    value={recording?.id ?? ''}
                    onChange={e => update('recordingId', e.target.value)}
                  >
                    {recordings.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                  {!timelineActive && <select
                    aria-label="Background visual"
                    value={project.visualId}
                    onChange={e => update('visualId', e.target.value)}
                  >
                    <VisualOptions />
                  </select>}
                </>
              )}

              {project.template === 'frequency-loop' && (
                <select
                  aria-label="Center motif"
                  value={project.loopMotif}
                  onChange={e => update('loopMotif', e.target.value as LoopMotifId)}
                >
                  {LOOP_MOTIFS.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              )}

              {(project.template === 'frequency-loop' || project.template === 'frequency-compare' || project.template === 'vortex-affirmation' || project.template === 'breath-timer') && (
                <>
                  {!timelineActive && <select
                    aria-label="Moving WebGL backdrop"
                    value={project.backdropVisual}
                    onChange={e => update('backdropVisual', e.target.value)}
                  >
                    <option value="">Backdrop: Clean Obsidian / Cosmic</option>
                    <option value="cymatics-live">Live Cymatics · Chladni Waves (WebGL2)</option>
                    <VisualOptions />
                  </select>}
                  <select
                    aria-label="Atmosphere overlay"
                    value={project.atmosphere}
                    onChange={e => update('atmosphere', e.target.value as AtmosphereId)}
                  >
                    {ATMOSPHERE_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.title}
                      </option>
                    ))}
                  </select>
                  {!timelineActive && <div className="shorts-backdrop-tools">
                    <label className="shorts-file-btn">
                      <span>{customImageUrl ? 'Replace image' : 'Use custom image'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') loadCustomBackdropUrl(reader.result, `Loaded backdrop: ${file.name}`);
                          };
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={exporting || generatingImage || !window.studio?.generateShortImage}
                      onClick={() => void generateGeminiBackdrop()}
                    >
                      {generatingImage ? 'Generating art…' : 'AI Backdrop (Gemini)'}
                    </button>
                    {customImageUrl && (
                      <button type="button" onClick={() => loadCustomBackdropUrl('', 'Cleared custom backdrop image')}>
                        Clear image
                      </button>
                    )}
                  </div>}
                </>
              )}

              {project.template === 'breath-timer' && (
                <>
                  <select
                    aria-label="Breath visual style"
                    value={project.breathVisual}
                    onChange={e => update('breathVisual', e.target.value as BreathVisualId)}
                  >
                    <option value="sun-vessel">Liquid-Gold Sun Vessel (Triangle / Box)</option>
                    <option value="lungs">Animated Filling Lungs (Triangle / Box)</option>
                    <option value="orb">Luminous Expanding Breath Orb</option>
                  </select>
                  <select
                    aria-label="Breathing rhythm"
                    value={project.breathRhythm}
                    onChange={e => {
                      const next = e.target.value as BreathRhythmId;
                      const spec = BREATH_RHYTHMS[next];
                      const inhale = spec.phases.find(p => p.kind === 'inhale')?.seconds ?? 4;
                      const holdIn = spec.phases.find(p => p.kind === 'hold-in')?.seconds ?? 0;
                      const exhale = spec.phases.find(p => p.kind === 'exhale')?.seconds ?? 4;
                      const holdOut = spec.phases.find(p => p.kind === 'hold-out')?.seconds ?? 0;
                      setProject(prev => {
                        const updated = {
                          ...prev,
                          breathRhythm: next,
                          breathInhale: inhale,
                          breathHoldIn: holdIn,
                          breathExhale: exhale,
                          breathHoldOut: holdOut,
                          breathCycles: spec.defaultCycles,
                        };
                        return { ...updated, duration: Math.round(breathTimerDuration(updated)) };
                      });
                    }}
                  >
                    {Object.values(BREATH_RHYTHMS).map(r => (
                      <option key={r.id} value={r.id}>
                        Preset: {r.title}
                      </option>
                    ))}
                  </select>

                  <label className="range-label" htmlFor="shorts-breath-inhale">
                    Inhale <span>{project.breathInhale}s</span>
                  </label>
                  <input
                    id="shorts-breath-inhale"
                    type="range"
                    min="2"
                    max="12"
                    step="1"
                    value={project.breathInhale}
                    onChange={e => setProject(prev => {
                      const next = { ...prev, breathInhale: Number(e.target.value) };
                      return { ...next, duration: Math.round(breathTimerDuration(next)) };
                    })}
                  />

                  <label className="range-label" htmlFor="shorts-breath-holdin">
                    Hold (full) <span>{project.breathHoldIn === 0 ? 'Off' : `${project.breathHoldIn}s`}</span>
                  </label>
                  <input
                    id="shorts-breath-holdin"
                    type="range"
                    min="0"
                    max="15"
                    step="1"
                    value={project.breathHoldIn}
                    onChange={e => setProject(prev => {
                      const next = { ...prev, breathHoldIn: Number(e.target.value) };
                      return { ...next, duration: Math.round(breathTimerDuration(next)) };
                    })}
                  />

                  <label className="range-label" htmlFor="shorts-breath-exhale">
                    Exhale <span>{project.breathExhale}s</span>
                  </label>
                  <input
                    id="shorts-breath-exhale"
                    type="range"
                    min="2"
                    max="15"
                    step="1"
                    value={project.breathExhale}
                    onChange={e => setProject(prev => {
                      const next = { ...prev, breathExhale: Number(e.target.value) };
                      return { ...next, duration: Math.round(breathTimerDuration(next)) };
                    })}
                  />

                  <label className="range-label" htmlFor="shorts-breath-holdout">
                    Hold (empty) <span>{project.breathHoldOut === 0 ? 'Off' : `${project.breathHoldOut}s`}</span>
                  </label>
                  <input
                    id="shorts-breath-holdout"
                    type="range"
                    min="0"
                    max="12"
                    step="1"
                    value={project.breathHoldOut}
                    onChange={e => setProject(prev => {
                      const next = { ...prev, breathHoldOut: Number(e.target.value) };
                      return { ...next, duration: Math.round(breathTimerDuration(next)) };
                    })}
                  />

                  <select
                    aria-label="Breath pace"
                    value={project.breathPace}
                    onChange={e => setProject(prev => {
                      const next = { ...prev, breathPace: Number(e.target.value) };
                      return { ...next, duration: Math.round(breathTimerDuration(next)) };
                    })}
                  >
                    <option value={1}>Pace: 1.0× (Exact wall-clock seconds)</option>
                    <option value={1.25}>Pace: 1.25× (Relaxed slower count)</option>
                    <option value={1.5}>Pace: 1.5× (Deep meditative slow)</option>
                  </select>

                  <label className="range-label" htmlFor="shorts-breath-cycles">
                    Cycles ({Math.round(breathTimerDuration(project))}s total) <span>{project.breathCycles}</span>
                  </label>
                  <input
                    id="shorts-breath-cycles"
                    type="range"
                    min="1"
                    max="8"
                    step="1"
                    value={project.breathCycles}
                    onChange={e => setProject(prev => {
                      const next = { ...prev, breathCycles: Number(e.target.value) };
                      return { ...next, duration: Math.round(breathTimerDuration(next)) };
                    })}
                  />
                </>
              )}

              {(project.template === 'frequency-spine' || project.template === 'breath-challenge') && (
                <>
                {!timelineActive && <label className="live-field">Chakra background
                  <select aria-label="Chakra background" value={project.backdropVisual} onChange={e => update('backdropVisual', e.target.value)}>
                    <option value="">Original star field</option>
                    {ENVIRONMENTS.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}
                  </select>
                </label>}
                <label className="live-field">Chakra figure
                  <select value={project.chakraFigure ?? 'spine'} onChange={e => update('chakraFigure', e.target.value as ShortProject['chakraFigure'])}>
                    <option value="radiant">Radiant · flowing light and lotuses</option>
                    <option value="spine">{project.template === 'frequency-spine' ? 'Classic · mandala spine' : 'Classic · silhouette'}</option>
                  </select>
                </label>
                </>
              )}
              {project.template === 'frequency-spine' && (
                <>
                  {project.chakraFigure !== 'radiant' && <label className="check">
                    <input type="checkbox" checked={project.showGlyphs} onChange={e => update('showGlyphs', e.target.checked)} />
                    Sanskrit glyphs in orb
                  </label>}
                  <label className="check">
                    <input type="checkbox" checked={project.showHz} onChange={e => update('showHz', e.target.checked)} />
                    Show Hz frequency label
                  </label>
                </>
              )}

              <label className="check">
                <input type="checkbox" checked={project.captions} onChange={e => update('captions', e.target.checked)} />
                Show timed captions
              </label>
              <label className="check">
                <input type="checkbox" checked={project.branding} onChange={e => update('branding', e.target.checked)} />
                ZenWave logo &amp; handle
              </label>
              <label className="live-field shorts-handle-field">
                <span>Social handle</span>
                <input type="text" value={project.handle} onChange={e => update('handle', e.target.value)} />
              </label>
            </section>

            <section>
              <h2>Soundscape</h2>
              {(isExplainer || project.template === 'breath-timer' || project.template === 'frequency-loop' || project.template === 'frequency-compare' || project.template === 'vortex-affirmation') && (
                <>
                  <select
                    aria-label="Paired frequency tone"
                    value={project.customToneHz}
                    onChange={e => update('customToneHz', Number(e.target.value))}
                  >
                    <option value={0}>Primary tone: Off</option>
                    <option value={440}>440 Hz · Standard Tuning (A/B)</option>
                    {FREQUENCY_PROFILES.map(f => (
                      <option key={f.hz} value={f.hz}>
                        {f.hz} Hz · {f.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Stacked second frequency"
                    value={project.secondaryToneHz}
                    onChange={e => update('secondaryToneHz', Number(e.target.value))}
                  >
                    <option value={0}>2nd stacked / Sound B: Off</option>
                    <option value={440}>+ 440 Hz · Standard Tuning</option>
                    {FREQUENCY_PROFILES.map(f => (
                      <option key={f.hz} value={f.hz}>
                        + {f.hz} Hz · {f.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
              {!isQuantum && project.template !== 'sacred-short' && !isExplainer && project.template !== 'breath-timer' && project.template !== 'frequency-loop' && project.template !== 'frequency-compare' && project.template !== 'vortex-affirmation' && (
                <>
                  <label className="check">
                    <input type="checkbox" checked={project.useChakraStems} onChange={e => update('useChakraStems', e.target.checked)} />
                    Use bundled Chakra tones
                  </label>
                  <label className="range-label" htmlFor="shorts-tone-level">
                    Tone level <span>{Math.round(project.chakraToneLevel * 100)}%</span>
                  </label>
                  <input
                    id="shorts-tone-level"
                    type="range"
                    min="0"
                    max="0.5"
                    step="0.02"
                    value={project.chakraToneLevel}
                    onChange={e => update('chakraToneLevel', Number(e.target.value))}
                  />
                  <div className="sub-divider" />
                </>
              )}
              {(isExplainer || project.template === 'breath-timer' || project.template === 'frequency-loop' || project.template === 'frequency-compare' || project.template === 'vortex-affirmation') && (
                <>
                  {isExplainer && (
                    <label className="check">
                      <input type="checkbox" checked={project.sceneChimes} onChange={e => update('sceneChimes', e.target.checked)} />
                      Paper whoosh + chime on each scene
                    </label>
                  )}
                  <label className="range-label" htmlFor="shorts-chime-level">
                    Tone &amp; chime level <span>{Math.round(project.chakraToneLevel * 100)}%</span>
                  </label>
                  <input
                    id="shorts-chime-level"
                    type="range"
                    min="0"
                    max="0.5"
                    step="0.02"
                    value={project.chakraToneLevel}
                    onChange={e => update('chakraToneLevel', Number(e.target.value))}
                  />
                  <div className="sub-divider" />
                </>
              )}

              <select
                aria-label="Binaural beat"
                value={project.beat}
                onChange={e => update('beat', e.target.value as ShortProject['beat'])}
              >
                <option value="off">Binaural: None</option>
                <option value="delta">Delta · 3 Hz</option>
                <option value="theta">Theta · 7 Hz</option>
                <option value="alpha">Alpha · 10 Hz</option>
              </select>
              <label className="range-label" htmlFor="shorts-beat-level">
                Binaural level <span>{Math.round(project.beatLevel * 100)}%</span>
              </label>
              <input
                id="shorts-beat-level"
                type="range"
                min="0"
                max="0.15"
                step="0.01"
                disabled={project.beat === 'off'}
                value={project.beatLevel}
                onChange={e => update('beatLevel', Number(e.target.value))}
              />
              <div className="sub-divider" />
              <select aria-label="Nature sound" value={project.nature} onChange={e => update('nature', e.target.value)}>
                {NATURE.map(n => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
              <label className="range-label" htmlFor="shorts-nature-level">
                Nature level <span>{Math.round(project.natureLevel * 100)}%</span>
              </label>
              <input
                id="shorts-nature-level"
                type="range"
                min="0"
                max="0.30"
                step="0.01"
                disabled={!project.nature}
                value={project.natureLevel}
                onChange={e => update('natureLevel', Number(e.target.value))}
              />
            </section>

            <section>
              <h2>Safe zones &amp; export</h2>
              <select
                aria-label="Preview safe-zone guide"
                value={project.safeZone}
                onChange={e => update('safeZone', e.target.value as SafeZonePlatform)}
              >
                <option value="off">Safe zone guide: Off</option>
                <option value="tiktok">Safe zone: TikTok</option>
                <option value="shorts">Safe zone: YouTube Shorts</option>
                <option value="reels">Safe zone: Instagram Reels</option>
              </select>
              {project.shape === 'portrait' && (project.template === 'frequency-spine' || project.template === 'breath-challenge') &&
                <small>Platform selection also fits chakra artwork and captions in the export. Guides appear only in preview.</small>}
              <select
                aria-label="Video shape"
                value={project.shape}
                onChange={e => update('shape', e.target.value as ShortProject['shape'])}
              >
                <option value="portrait">Portrait · 9:16</option>
                <option value="square">Square · 1:1</option>
                <option value="landscape">Landscape · 16:9</option>
              </select>
              <select
                aria-label="Export quality"
                value={project.quality}
                onChange={e => update('quality', Number(e.target.value) as ShortProject['quality'])}
              >
                <option value="1080">1080p HD</option>
                <option value="720">720p Fast</option>
              </select>
              <select
                aria-label="Frame rate"
                value={project.fps}
                onChange={e => update('fps', Number(e.target.value) as 30 | 60)}
              >
                <option value="60">60 fps · Silky motion</option>
                <option value="30">30 fps · Fast render</option>
              </select>
              <select
                aria-label="Video encoder"
                value={encoder}
                onChange={e => setEncoder(e.target.value as 'cpu' | 'gpu')}
              >
                <option value="cpu">Encoder: CPU (Universal libx264)</option>
                <option value="gpu">Auto · {window.studio?.platform === 'darwin' ? 'VideoToolbox' : 'NVENC'} or CPU</option>
              </select>
              {window.studio?.intelMac && <p className="credit">Intel Mac · 360p preview. New presets use 30 fps and Light detail.</p>}
              <div className="shorts-batch-tools">
                <button type="button" disabled={exporting} onClick={addCurrentToQueue}>
                  + Add to queue
                </button>
                <button type="button" disabled={exporting} onClick={addAllShapesToQueue}>
                  + Queue 3 shapes
                </button>
              </div>
              {queue.length > 0 && (
                <div className="shorts-queue-box">
                  <div className="shorts-draft-header">
                    <strong>Render queue ({queue.length})</strong>
                    <button type="button" disabled={exporting} onClick={() => setQueue([])}>Clear</button>
                  </div>
                  <ul>
                    {queue.map(item => (
                      <li key={item.queueId}>
                        <span>{item.label}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.label}`}
                          disabled={exporting}
                          onClick={() => setQueue(prev => prev.filter(q => q.queueId !== item.queueId))}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="export-button shorts-batch-run"
                    disabled={exporting || !window.studio?.pickExportFolder}
                    onClick={() => void renderBatchQueue()}
                  >
                    Render queue ({queue.length})
                  </button>
                </div>
              )}
              {!isQuantum && project.template !== 'sacred-short' && !isExplainer && project.template !== 'breath-timer' && (
                <>
                  <label className="range-label" htmlFor="shorts-duration">
                    Duration <span>{project.duration}s</span>
                  </label>
                  <input
                    id="shorts-duration"
                    type="range"
                    min="15"
                    max="90"
                    step="1"
                    value={project.duration}
                    onChange={e => update('duration', Number(e.target.value))}
                  />
                </>
              )}
            </section>
          </fieldset>
        </aside>
      </div>
    </div>
  );
}
