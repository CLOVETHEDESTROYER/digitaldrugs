import { syncReel } from './explainer/sync.ts';
import { reelLook } from './explainer/reels.ts';
import { masterShort, narrationGain } from './mastering.ts';
import { audioContext, decode, prepareAudio, type PreparedAudio } from '../core/audio.ts';
import { NATURE, type Recording, type Settings } from '../core/model.ts';
import type { PCM } from '../core/pcm.ts';
import { CHAKRAS } from '../live/soundPlan.ts';
import { addHarmonicDrone, addSceneChimes, synthesizeExplainerBed } from './explainer/mix.ts';
import { explainerTotal, parseExplainerScript } from './explainer/script.ts';
import { synthesizeShortMix } from './mixCore.ts';
import { compileQuantum, defaultQuantum, quantumDuration, quantumPreset, type QuantumTimeline } from './quantum.ts';
import type { ShortProject } from './model.ts';

const toPcm = (buf: AudioBuffer | null): PCM | null =>
  buf ? { rate: buf.sampleRate, channels: Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)) } : null;

function recordingSettings(project: ShortProject, visual: string, length: Settings['length']): Settings {
  return {
    rotation: { enabled: false, interval: 240, fade: 8, visuals: [visual] },
    visual,
    beat: project.beat,
    beatLevel: project.beatLevel,
    nature: project.nature,
    natureLevel: project.natureLevel,
    captions: project.captions,
    branding: project.branding,
    shape: project.shape,
    quality: project.quality,
    length,
  };
}

function withPlayback(project: ShortProject, voiced: boolean, mixed: { full: PreparedAudio["full"]; background: PreparedAudio["background"]; rate: number; duration: number; playback?: AudioBuffer }): ShortPreparedAudio {
  const target = project.autoLevel === false ? undefined : voiced ? -16 :
    project.template === 'frequency-spine' || project.template === 'breath-challenge' ? -18 : -20;
  const levels = masterShort(mixed.full, target);
  const playback = mixed.playback ?? audioContext().createBuffer(2, mixed.full[0].length, mixed.rate);
  mixed.full.forEach((channel, i) => playback.copyToChannel(channel, i));
  return { ...mixed, playback, levels };
}

async function prepareExplainerAudio(project: ShortProject, recordings: Recording[]): Promise<ShortPreparedAudio> {
  const scenes = parseExplainerScript(project.script);
  const starts = scenes.map(s => s.start);
  const narration = project.narrationId ? recordings.find(r => r.id === project.narrationId) : undefined;
  if (narration) {
    let sync: ReturnType<typeof syncReel> | undefined;
    const prepared = await prepareAudio(narration, recordingSettings(project, project.visualId, 'full'), channels => {
      if (!project.historicalSource && reelLook(project.script)) sync = syncReel(scenes,narration,channels,audioContext().sampleRate);
      return project.autoLevel === false ? 1 : narrationGain(channels);
    });
    const cueStarts = sync ? sync.scenes.map(scene=>scene.start) : starts;
    if (project.customToneHz > 0) {
      const droneGain = project.chakraToneLevel * 0.32;
      addHarmonicDrone(prepared.full, prepared.rate, project.customToneHz, droneGain);
      addHarmonicDrone(prepared.background, prepared.rate, project.customToneHz, droneGain);
    }
    if (project.sceneChimes) {
      const gain = project.chakraToneLevel * 0.35;
      addSceneChimes(prepared.full, prepared.rate, cueStarts, gain);
      addSceneChimes(prepared.background, prepared.rate, cueStarts, gain);
    }
    return {...withPlayback(project, true, prepared),sync};
  }
  const natureSpec = NATURE.find(n => n.id === project.nature);
  const natureBuf = natureSpec?.file && project.natureLevel > 0 ? await decode('Nature', natureSpec.file) : null;
  const duration = Math.min(180, Math.max(7, explainerTotal(scenes)));
  return withPlayback(project, false, synthesizeExplainerBed(project, 44100, toPcm(natureBuf), starts, duration));
}

export type ShortPreparedAudio = PreparedAudio & { sync?: ReturnType<typeof syncReel>; levels: ReturnType<typeof masterShort>; quantum?: QuantumTimeline };

async function prepareQuantumAudio(project: ShortProject, recordings: Recording[]): Promise<ShortPreparedAudio> {
  const settings = project.quantum ?? defaultQuantum();
  const recording = settings.voice === 'recording' ? recordings.find(r => r.id === project.narrationId) : undefined;
  if (settings.voice === 'recording' && !recording) throw new Error('Choose a narration recording or switch voice off.');
  const preset = quantumPreset(settings.presetId);
  const bundled = settings.voice === 'bundled' && preset && preset.id !== 'gateway-55515';
  const nature = NATURE.find(n => n.id === project.nature);
  const [voice, natureBuffer] = await Promise.all([
    recording ? decode('Audio', recording.fileName) : bundled ? decode('Quantum', 'quantum-' + preset.id + '-code-one.mp3') : null,
    nature?.file && project.natureLevel > 0 ? decode('Nature', nature.file) : null,
  ]);
  const duration = quantumDuration(project.duration);
  const timeline = compileQuantum(project, voice ? { duration: voice.duration, words: recording?.words } : undefined);
  const rate = 44100;
  const mixed = synthesizeShortMix({ ...project, duration }, rate, null, toPcm(natureBuffer));
  if (voice) {
    const gain = project.autoLevel === false ? 1 : narrationGain(toPcm(voice)!.channels);
    const start = Math.round(timeline.voiceStart * rate);
    for (const [channel, output] of mixed.full.entries()) {
      const samples = voice.getChannelData(Math.min(channel, voice.numberOfChannels - 1));
      for (let i = 0; i < samples.length; i++) {
        const fade = Math.min(1, i / (rate * .04), (samples.length - i - 1) / (rate * .08));
        output[start + i] = output[start + i] * (1 - .55 * fade) + samples[i] * gain * .68 * fade;
      }
    }
  }
  return { ...withPlayback(project, !!voice, mixed), quantum: timeline };
}

export async function prepareShortAudio(project: ShortProject, recordings: Recording[]): Promise<ShortPreparedAudio> {
  if (project.template === 'quantum-code') return prepareQuantumAudio(project, recordings);
  if (project.template === 'explainer') return prepareExplainerAudio(project, recordings);
  if (project.template === 'sacred-short') {
    const rec = recordings.find(r => r.id === project.recordingId) ?? recordings[0];
    if (!rec) throw new Error('No recordings are available for Sacred Short.');
    const prepared = await prepareAudio(rec, recordingSettings(project, project.visualId, project.duration <= 10 ? '10' : project.duration <= 30 ? '30' : 'full'), project.autoLevel === false ? undefined : narrationGain);
    return withPlayback(project, true, prepared);
  }

  const natureSpec = NATURE.find(n => n.id === project.nature);
  const [natureBuf, stemBufs] = await Promise.all([
    natureSpec?.file && project.natureLevel > 0 ? decode('Nature', natureSpec.file) : Promise.resolve(null),
    project.useChakraStems
      ? Promise.all(CHAKRAS.map(c => decode('Chakra', c.file).catch(() => null)))
      : Promise.resolve(null),
  ]);
  return withPlayback(project, false, synthesizeShortMix(project, 44100, stemBufs ? stemBufs.map(toPcm) : null, toPcm(natureBuf)));
}
