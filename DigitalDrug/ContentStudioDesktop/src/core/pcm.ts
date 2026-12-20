import { BEATS, type Settings } from './model.ts';

export type PCM = { channels: Float32Array[]; rate: number };
export function mixPCM(voice: PCM, nature: PCM | null, settings: Settings, duration: number, voiceGain = 1) {
  const size = Math.ceil(duration * voice.rate);
  const background = [new Float32Array(size), new Float32Array(size)];
  const full = [new Float32Array(size), new Float32Array(size)];
  const frequencies = BEATS[settings.beat];
  const beatGain = settings.beat === 'off' ? 0 : settings.beatLevel;
  const natureGain = nature ? settings.natureLevel : 0;
  const backgroundScale = Math.min(1, 0.28 / Math.max(0.001, beatGain + natureGain));
  for (let channel = 0; channel < 2; channel++) {
    const narration = voice.channels[Math.min(channel, voice.channels.length - 1)];
    const ambient = nature?.channels[Math.min(channel, nature.channels.length - 1)];
    const overlap = ambient ? Math.min(Math.floor(voice.rate * 1.5), Math.floor(ambient.length / 4)) : 0;
    const period = ambient ? ambient.length - overlap : 1;
    for (let i = 0; i < size; i++) {
      const time = i / voice.rate;
      const fade = Math.max(0, Math.min(1, time / 0.5, (duration - time) / 0.7));
      let natureSample = 0;
      if (ambient) {
        const position = i % period;
        natureSample = ambient[position];
        // Linear overlap shares gain, avoiding an abrupt loop seam or a doubled peak.
        if (i >= period && position < overlap) {
          const blend = position / overlap;
          natureSample = ambient[period + position] * (1 - blend) + natureSample * blend;
        }
      }
      const bed = (Math.sin(2 * Math.PI * frequencies[channel] * time) * beatGain + natureSample * natureGain) * backgroundScale * fade;
      background[channel][i] = bed;
      full[channel][i] = (narration[i] ?? 0) * 0.70 * voiceGain + bed;
    }
  }
  return { full, background, rate: voice.rate, duration };
}
export function wavBytes(channels: Float32Array[], rate: number): ArrayBuffer {
  const frames = channels[0].length;
  const buffer = new ArrayBuffer(44 + frames * 4);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) => [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); text(8, 'WAVE'); text(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 4, true); view.setUint16(32, 4, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, frames * 4, true);
  for (let i = 0; i < frames; i++) for (let c = 0; c < 2; c++) {
    const value = Math.max(-1, Math.min(1, channels[c][i]));
    view.setInt16(44 + i * 4 + c * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true);
  }
  return buffer;
}
