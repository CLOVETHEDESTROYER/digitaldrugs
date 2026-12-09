import { BEATS } from '../core/model.ts';
import type { PCM } from '../core/pcm.ts';
import { breathPhaseAt, SHORT_CHAKRAS, type ShortProject } from './model.ts';
import { breathTimerDuration, breathTimerStateForProject } from './templates/breathTimer.ts';

/** Warm continuous harmonic tone at exact Hz (soft octave + gentle breathing LFO). */
export function harmonicDroneSample(time: number, hz: number, channel: number) {
  if (hz <= 0) return 0;
  const detune = channel === 0 ? 0 : 0.35; // Subtle stereo warmth without harsh beating
  const lfo = 0.84 + 0.16 * Math.sin(2 * Math.PI * 0.16 * time + channel * 0.7);
  const f = hz + detune;
  const wave =
    Math.sin(2 * Math.PI * f * time) * 0.68 +
    Math.sin(2 * Math.PI * (f * 0.5) * time) * 0.18 +
    Math.sin(2 * Math.PI * (f * 2) * time) * 0.08;
  return wave * lfo;
}

function synthToneSample(time: number, localTime: number, span: number, hz: number) {
  if (localTime < 0 || localTime >= span) return 0;
  const attack = Math.min(1, localTime / 0.14);
  const release = Math.min(1, (span - localTime) / Math.min(0.8, span * 0.35));
  const env = attack * release * Math.exp(-localTime * 0.35);
  const wave =
    Math.sin(2 * Math.PI * hz * time) * 0.65 +
    Math.sin(2 * Math.PI * (hz * 2) * time) * 0.18 +
    Math.sin(2 * Math.PI * (hz * 1.5) * time) * 0.12;
  return wave * env;
}

/**
 * Pure deterministic stereo audio mixer for procedural Shorts templates.
 */
export function synthesizeShortMix(
  project: ShortProject,
  rate: number,
  chakraStems: (PCM | null)[] | null,
  nature: PCM | null,
) {
  const duration =
    project.template === 'breath-timer'
      ? Math.max(8, breathTimerDuration(project))
      : Math.max(7, project.duration);
  const size = Math.ceil(duration * rate);
  const background = [new Float32Array(size), new Float32Array(size)];
  const full = [new Float32Array(size), new Float32Array(size)];

  const freqs = BEATS[project.beat];
  const beatGain = project.beat === 'off' ? 0 : project.beatLevel;
  const natureGain = nature ? project.natureLevel : 0;
  const toneGain = project.chakraToneLevel;
  const bedScale = Math.min(1, 0.32 / Math.max(0.001, beatGain + natureGain));

  const spineStep = duration / SHORT_CHAKRAS.length;
  const breathInfo = breathPhaseAt(0, project);
  const inhale = Math.min(duration * 0.25, Math.max(2, project.inhaleSeconds));
  const holdDuration = breathInfo.holdDuration;
  const exhale = Math.max(3, duration - inhale - holdDuration);

  for (let ch = 0; ch < 2; ch++) {
    const ambient = nature?.channels[Math.min(ch, nature.channels.length - 1)];
    const overlap = ambient ? Math.min(Math.floor(rate * 1.5), Math.floor(ambient.length / 4)) : 0;
    const period = ambient ? ambient.length - overlap : 1;

    for (let i = 0; i < size; i++) {
      const t = i / rate;
      const edgeFade = Math.max(0, Math.min(1, t / 0.35, (duration - t) / 0.5));

      let natureSample = 0;
      if (ambient) {
        const pos = i % period;
        natureSample = ambient[pos];
        if (i >= period && pos < overlap) {
          const blend = pos / overlap;
          natureSample = ambient[period + pos] * (1 - blend) + natureSample * blend;
        }
      }

      const bed = (Math.sin(2 * Math.PI * freqs[ch] * t) * beatGain + natureSample * natureGain) * bedScale * edgeFade;

      let feature = 0;
      if (project.template === 'frequency-spine') {
        const idx = Math.min(6, Math.floor(t / spineStep));
        const local = t - idx * spineStep;
        const stem = chakraStems?.[idx];
        const stemChannel = stem?.channels[Math.min(ch, stem.channels.length - 1)];
        const attack = Math.min(1, local / 0.12);
        const release = Math.min(1, (spineStep - local) / Math.min(0.45, spineStep * 0.2));
        const env = attack * release;
        if (stemChannel && stemChannel.length > 0) {
          const sampleIdx = Math.floor(local * stem.rate) % stemChannel.length;
          feature = stemChannel[sampleIdx] * env * toneGain * 1.35;
        } else {
          feature = synthToneSample(t, local, spineStep, SHORT_CHAKRAS[idx].hz) * toneGain;
        }
      } else if (project.template === 'breath-challenge') {
        if (t < inhale) {
          const p = t / inhale;
          const swell = Math.sin(p * Math.PI) * 0.14;
          feature += Math.sin(2 * Math.PI * 198 * t) * swell * toneGain;
        } else if (t < inhale + holdDuration) {
          const holdT = t - inhale;
          const stepLen = holdDuration / 7;
          const idx = Math.min(6, Math.floor(holdT / stepLen));
          const local = holdT - idx * stepLen;
          const stem = chakraStems?.[idx];
          const stemChannel = stem?.channels[Math.min(ch, stem.channels.length - 1)];
          if (stemChannel && stemChannel.length > 0 && local < Math.min(4.2, stepLen)) {
            const env = Math.min(1, local / 0.08) * Math.min(1, (Math.min(4.2, stepLen) - local) / 0.9);
            feature += stemChannel[Math.floor(local * stem.rate) % stemChannel.length] * env * toneGain * 1.1;
          } else {
            feature += synthToneSample(t, local, Math.min(3.5, stepLen), SHORT_CHAKRAS[idx].hz) * toneGain * 0.75;
          }
        } else {
          const exT = t - (inhale + holdDuration);
          const p = Math.min(1, exT / exhale);
          const releaseEnv = Math.sin(p * Math.PI) * (1 - p * 0.5);
          feature += (Math.sin(2 * Math.PI * 432 * t) * 0.4 + Math.sin(2 * Math.PI * 216 * t) * 0.6) * releaseEnv * toneGain * 0.45;
        }
      } else if (project.template === 'breath-timer') {
        const st = breathTimerStateForProject(t, project);
        // Gentle phase-switch chime + soft breath swell
        if (st.phaseElapsed < 1.1) {
          const chimeHz = st.phase.kind === 'inhale' ? 528 : st.phase.kind === 'exhale' ? 396 : 432;
          feature += synthToneSample(t, st.phaseElapsed, 1.1, chimeHz) * toneGain * 0.55;
        }
        const padHz = project.customToneHz > 0 ? project.customToneHz : 432;
        const breathEnv = 0.25 + 0.55 * st.expansion;
        feature += harmonicDroneSample(t, padHz, ch) * breathEnv * toneGain * 0.48;
      } else if (project.template === 'frequency-compare') {
        const hzA = project.customToneHz || 440;
        const hzB = project.secondaryToneHz || 432;
        const mid = duration / 2;
        const xfade = 0.35;
        let wA = 1;
        let wB = 0;
        if (t >= mid + xfade / 2) {
          wA = 0;
          wB = 1;
        } else if (t > mid - xfade / 2) {
          wB = (t - (mid - xfade / 2)) / xfade;
          wA = 1 - wB;
        }
        feature += (harmonicDroneSample(t, hzA, ch) * wA + harmonicDroneSample(t, hzB, ch) * wB) * toneGain * 0.52;
      }

      if (project.customToneHz > 0 && project.template !== 'breath-timer' && project.template !== 'frequency-compare') {
        const hasSecondary = project.secondaryToneHz > 0 && project.secondaryToneHz !== project.customToneHz;
        const primaryGain = hasSecondary ? 0.34 : 0.46;
        feature += harmonicDroneSample(t, project.customToneHz, ch) * toneGain * primaryGain;
        if (hasSecondary) {
          feature += harmonicDroneSample(t, project.secondaryToneHz, ch) * toneGain * 0.28;
        }
      }

      const mixed = bed + feature * edgeFade;
      background[ch][i] = mixed;
      full[ch][i] = Math.max(-0.98, Math.min(0.98, mixed));
    }
  }

  return { full, background, rate, duration };
}
