import { audioContext, decode } from '../core/audio';
import type { LiveSession } from './model';
import { createAmbience } from './ambience';
import { defaultChakraJourney } from './chakraJourney';
export type PreviewLayer = 'mix' | 'nature' | 'beat' | 'chakra' | 'voice';
export async function prepareAudioPreview(session: LiveSession, layer: PreviewLayer, chakraId: string, voice?: { folder: string; file: string }) {
  const context = audioContext(), mix = layer === 'mix';
  const useChakra = layer === 'chakra' || (mix && (session.chakraJourney.enabled || session.chakraCues.enabled));
  const settings = { ...session.settings, beat: mix || layer === 'beat' ? session.settings.beat : 'off' as const, nature: mix || layer === 'nature' ? session.settings.nature : '', natureLevel: mix || layer === 'nature' ? session.settings.natureLevel : 0 };
  const voiceBuffer = voice && (layer === 'voice' || mix && (session.narration || session.chakraJourney.enabled && session.chakraJourney.mode === 'guided' && session.chakraJourney.voice)) ? await decode(voice.folder, voice.file) : undefined;
  const journey = { ...defaultChakraJourney(), enabled: useChakra, mode: 'focus' as const, focus: chakraId, repeat: 60, voice: false, sustain: session.chakraJourney.mode ? session.chakraJourney.sustain ?? 45 : 0 };
  const bed = await createAmbience(context, settings, { ...session.natureRotation, enabled: false }, { ...session.chakraCues, enabled: useChakra, sounds: [chakraId], atStart: true, interval: 60 }, journey);
  let source: AudioBufferSourceNode | undefined, gain: GainNode | undefined, timer = 0, restore = 0, stopped = false;
  const stop = () => { if (stopped) return; stopped = true; clearInterval(timer); clearTimeout(restore); if (source) { source.onended = null; source.stop(); source.disconnect(); } gain?.disconnect(); bed.dispose(); };
  return { stop, start() {
    const start = context.currentTime; bed.setLevel(session.ambientLevel * (voiceBuffer ? .4 : 1)); bed.sync(0, true);
    timer = window.setInterval(() => bed.sync(context.currentTime - start, true), 100);
    if (voiceBuffer) {
      source = context.createBufferSource(); gain = context.createGain(); gain.gain.value = .75; source.buffer = voiceBuffer; source.connect(gain); gain.connect(context.destination); source.start();
      restore = window.setTimeout(() => { if (!stopped) bed.setLevel(session.ambientLevel); }, voiceBuffer.duration * 1000);
    }
  } };
}
