import { NATURE, type Recording, type Settings } from './model';
import { mixPCM } from './pcm';
import { ambientGain } from './ambientLevel';

let context: AudioContext | undefined;
export function audioContext() { return context ??= new AudioContext({ sampleRate: 44100 }); }
// Keep only a small decode cache; imported libraries can contain many long recordings.
const cache = new Map<string, AudioBuffer>();
export async function decode(folder: string, file: string) {
  const key = `${folder}/${file}`;
  if (cache.has(key)) return cache.get(key)!;
  const response = await fetch(folder === 'Audio' && /^[a-f0-9]{32}\.wav$/.test(file) ? `./library/${file}` : `./studio/${folder}/${encodeURIComponent(file)}`);
  if (!response.ok) throw new Error(`Could not load ${file}. Re-run npm run prepare:assets.`);
  const decoded = await audioContext().decodeAudioData(await response.arrayBuffer());
  if (folder === 'Nature' || folder === 'Chakra') {
    const channels = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i));
    const gain = ambientGain(channels);
    for (const channel of channels) for (let i = 0; i < channel.length; i++) channel[i] *= gain;
  }
  if (cache.size >= 3) cache.delete(cache.keys().next().value!);
  cache.set(key, decoded);
  return decoded;
}
export async function prepareAudio(recording: Recording, settings: Settings, levelVoice?: (channels: Float32Array[]) => number) {
  const nature = NATURE.find(item => item.id === settings.nature);
  const [voice, ambient] = await Promise.all([
    decode('Audio', recording.fileName),
    nature?.file && settings.natureLevel > 0 ? decode('Nature', nature.file) : Promise.resolve(null),
  ]);
  const duration = settings.length === 'full' ? voice.duration : Math.min(Number(settings.length), voice.duration);
  if (duration > 600) throw new Error('This first studio build supports recordings up to 10 minutes.');
  const pcm = (buffer: AudioBuffer) => ({ rate: buffer.sampleRate, channels: Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)) });
  const speech = pcm(voice);
  const gain = levelVoice?.(speech.channels.map(ch => ch.subarray(0, Math.ceil(duration * voice.sampleRate))));
  const mixed = mixPCM(speech, ambient ? pcm(ambient) : null, settings, duration, gain);
  const playback = audioContext().createBuffer(2, mixed.full[0].length, mixed.rate);
  mixed.full.forEach((channel, i) => playback.copyToChannel(new Float32Array(channel), i));
  return { ...mixed, playback };
}
export type PreparedAudio = Awaited<ReturnType<typeof prepareAudio>>;
