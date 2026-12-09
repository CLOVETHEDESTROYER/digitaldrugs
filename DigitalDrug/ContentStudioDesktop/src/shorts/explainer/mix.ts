import type { PCM } from '../../core/pcm.ts';
import { harmonicDroneSample, synthesizeShortMix } from '../mixCore.ts';
import type { ShortProject } from '../model.ts';

const BELLS = [528, 639, 741, 852, 963, 432];
const noise = (x: number) => {
  const s = Math.sin(x * 12.9898) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** Adds a soft paper whoosh + singing-bowl chime at every scene start. Mutates and clamps channels. */
export function addSceneChimes(channels: Float32Array[], rate: number, starts: number[], gain: number) {
  if (gain <= 0 || !channels.length) return;
  const len = channels[0].length;
  starts.forEach((start, n) => {
    const base = BELLS[n % BELLS.length];
    const begin = Math.floor(start * rate);
    const span = Math.floor(1.6 * rate);
    let lpL = 0, lpR = 0;
    for (let i = 0; i < span; i++) {
      const idx = begin + i;
      if (idx < 0) continue;
      if (idx >= len) break;
      const t = i / rate;
      const bell = (Math.sin(2 * Math.PI * base * t) * 0.6 + Math.sin(2 * Math.PI * base * 2.76 * t) * 0.18 + Math.sin(2 * Math.PI * base * 5.4 * t) * 0.06)
        * Math.exp(-t * 3.2) * Math.min(1, t / 0.004);
      lpL += (noise(i * 0.618 + n * 17.3) - lpL) * 0.08;
      lpR += (noise(i * 1.31 + n * 5.1) - lpR) * 0.08;
      const whoosh = t < 0.35 ? Math.sin((Math.PI * t) / 0.35) : 0;
      channels[0][idx] += (bell * 0.55 + lpL * whoosh * 0.9) * gain;
      if (channels[1]) channels[1][idx] += (bell * 0.55 + lpR * whoosh * 0.9) * gain;
    }
  });
  for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] = Math.max(-0.98, Math.min(0.98, ch[i]));
}

/** Blends a continuous paired frequency drone (e.g. 528 Hz) into stereo channels. */
export function addHarmonicDrone(channels: Float32Array[], rate: number, hz: number, gain: number) {
  if (hz <= 0 || gain <= 0 || !channels.length) return;
  const len = channels[0].length;
  const dur = len / rate;
  for (let ch = 0; ch < Math.min(2, channels.length); ch++) {
    for (let i = 0; i < len; i++) {
      const t = i / rate;
      const fade = Math.max(0, Math.min(1, t / 0.5, (dur - t) / 0.6));
      channels[ch][i] = Math.max(-0.98, Math.min(0.98, channels[ch][i] + harmonicDroneSample(t, hz, ch) * gain * fade));
    }
  }
}

/** Soundscape bed (binaural + nature + optional paired Hz drone) for an explainer without narration. */
export function synthesizeExplainerBed(project: ShortProject, rate: number, nature: PCM | null, starts: number[], duration: number) {
  const mix = synthesizeShortMix({ ...project, template: 'sacred-short', duration }, rate, null, nature);
  if (project.sceneChimes) {
    const gain = project.chakraToneLevel * 0.5;
    addSceneChimes(mix.full, rate, starts, gain);
    addSceneChimes(mix.background, rate, starts, gain);
  }
  return mix;
}
