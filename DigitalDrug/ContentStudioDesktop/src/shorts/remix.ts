import type { BrandThemeId } from './brandTheme.ts';
import { NATURE } from '../core/model.ts';
import {
  BREATH_RHYTHMS,
  FREQUENCY_PROFILES,
  LOOP_MOTIFS,
  NUMEROLOGY_PATHS,
  type BreathRhythmId,
} from './contentCatalog.ts';
import type { BreathVisualId, ShortProject } from './model.ts';
import { ATMOSPHERE_OPTIONS, type AtmosphereId } from './overlays.ts';
import {
  buildBreathTimerShort,
  buildFrequencyCompareShort,
  buildFrequencyShort,
  buildNumerologyShort,
  buildZodiacShort,
} from './scriptGenerator.ts';
import { FREQUENCY_COMPARE_PAIRS, ZODIAC_SIGNS } from './zodiacCatalog.ts';

const THEMES: BrandThemeId[] = ['obsidian', 'cosmic', 'sanctuary'];
const BEATS: ShortProject['beat'][] = ['delta', 'theta', 'alpha'];
const BREATH_VISUALS: BreathVisualId[] = ['sun-vessel', 'lungs', 'orb'];
const ATMOSPHERES: AtmosphereId[] = ATMOSPHERE_OPTIONS.map(a => a.id);

function pickDifferent<T>(items: T[], current: T, random: () => number): T {
  const pool = items.filter(item => item !== current);
  const source = pool.length ? pool : items;
  return source[Math.floor(random() * source.length)];
}

function pickOptionalBackdrop(availableVisuals: string[], current: string, random: () => number): string {
  // Mix clean obsidian/cosmic, Live Cymatics, Sacred Geometry shaders, and Space/Showcase shaders
  const roll = random();
  if (roll < 0.22) return '';
  if (roll < 0.38 && current !== 'cymatics-live') return 'cymatics-live';
  const sacred = availableVisuals.filter(id => id.startsWith('sacred-'));
  if (sacred.length && roll < 0.72) return pickDifferent(sacred, current, random);
  if (!availableVisuals.length) return 'cymatics-live';
  return pickDifferent(availableVisuals, current, random);
}

/** Keeps text & audio intact while swapping motif/breath visual, theme, atmosphere, and WebGL backdrop. */
export function shuffleVisual(current: ShortProject, availableVisuals: string[], random: () => number = Math.random): ShortProject {
  const nextTheme = pickDifferent(THEMES, current.theme, random);
  const nextMotif = pickDifferent(LOOP_MOTIFS.map(m => m.id), current.loopMotif, random);
  const nextBackdrop = pickOptionalBackdrop(availableVisuals, current.backdropVisual, random);
  const nextAtmosphere = pickDifferent(ATMOSPHERES, current.atmosphere, random);

  if (current.template === 'breath-timer') {
    return {
      ...current,
      theme: nextTheme,
      breathVisual: pickDifferent(BREATH_VISUALS, current.breathVisual, random),
      backdropVisual: nextBackdrop,
      atmosphere: nextAtmosphere,
    };
  }

  if (current.template === 'sacred-short' && availableVisuals.length) {
    return {
      ...current,
      theme: nextTheme,
      visualId: pickDifferent(availableVisuals, current.visualId, random),
      atmosphere: nextAtmosphere,
    };
  }

  return {
    ...current,
    theme: nextTheme,
    loopMotif: nextMotif,
    backdropVisual: nextBackdrop,
    atmosphere: nextAtmosphere,
  };
}

/** Keeps visual, motif, backdrop & audio intact while swapping hook & benefit/affirmation text. */
export function shuffleText(current: ShortProject, random: () => number = Math.random): ShortProject {
  const profile =
    FREQUENCY_PROFILES.find(f => f.hz === current.customToneHz) ??
    FREQUENCY_PROFILES[Math.floor(random() * FREQUENCY_PROFILES.length)];

  if (current.template === 'frequency-loop') {
    const nextHook = pickDifferent(profile.hookVariants, current.hookText, random);
    const nextBenefit = pickDifferent(profile.benefitVariants, current.ctaText, random);
    return {
      ...current,
      title: `${profile.hz} Hz · ${nextHook}`,
      hookText: nextHook,
      ctaText: nextBenefit,
    };
  }

  if (current.template === 'vortex-affirmation') {
    const nextHook = pickDifferent(profile.hookVariants, current.hookText, random);
    const rotated = [...profile.affirmations];
    if (rotated.length > 1) {
      const shift = 1 + Math.floor(random() * (rotated.length - 1));
      const reordered = [...rotated.slice(shift), ...rotated.slice(0, shift)];
      return {
        ...current,
        title: `${profile.hz} Hz · ${nextHook}`,
        hookText: nextHook,
        script: reordered.join('\n\n'),
      };
    }
    return { ...current, hookText: nextHook };
  }

  if (current.template === 'explainer') {
    // Rotate between a fresh frequency explainer or a random numerology path
    const useNumerology = random() < 0.45;
    const draft = useNumerology
      ? buildNumerologyShort(NUMEROLOGY_PATHS[Math.floor(random() * NUMEROLOGY_PATHS.length)].number, 'full')
      : buildFrequencyShort(profile.hz, 'explainer', current.secondaryToneHz);
    return {
      ...current,
      title: draft.title,
      subtitle: draft.subtitle,
      hookText: draft.hookText,
      ctaText: draft.ctaText,
      ctaSubtext: draft.ctaSubtext,
      script: draft.script,
      duration: draft.duration,
      customToneHz: draft.customToneHz ?? current.customToneHz,
    };
  }

  // Breath timer / challenge / spine / sacred short
  const nextHook = pickDifferent(profile.hookVariants, current.hookText, random);
  return {
    ...current,
    hookText: nextHook,
  };
}

/** Keeps visuals & text intact while remixing binaural wave, stacked 2nd Hz, and subtle nature bed. */
export function shuffleSound(current: ShortProject, random: () => number = Math.random): ShortProject {
  const nextBeat = pickDifferent(BEATS, current.beat, random);
  const stackChance = random();
  const stackPool = FREQUENCY_PROFILES.filter(f => f.hz !== current.customToneHz).map(f => f.hz);
  const nextSecondary =
    stackChance < 0.45 && stackPool.length
      ? pickDifferent(stackPool, current.secondaryToneHz, random)
      : 0;
  const natureIds = ['', ...NATURE.filter(n => n.file).map(n => n.id)];
  const nextNature = random() < 0.6 ? '' : pickDifferent(natureIds, current.nature, random);
  const beatLabel = nextBeat === 'delta' ? '3Hz Delta Waves' : nextBeat === 'alpha' ? '10Hz Alpha Waves' : '7Hz Theta Waves';
  const profile = FREQUENCY_PROFILES.find(f => f.hz === current.customToneHz);
  const hzLabel = nextSecondary > 0 ? `${current.customToneHz}Hz + ${nextSecondary}Hz` : `${current.customToneHz}Hz`;

  return {
    ...current,
    beat: nextBeat,
    beatLevel: 0.06,
    secondaryToneHz: nextSecondary,
    nature: nextNature,
    natureLevel: nextNature ? 0.12 : current.natureLevel,
    ctaSubtext:
      current.template === 'frequency-loop' && profile
        ? `${beatLabel} +\n${hzLabel} ${profile.name}`
        : current.ctaSubtext,
  };
}

/** One-click full Short generator: mixes frequency, viral format, copy variant, motif, backdrop & sound. */
export function shuffleAll(current: ShortProject, availableVisuals: string[], random: () => number = Math.random): ShortProject {
  const roll = random();
  const freq = FREQUENCY_PROFILES[Math.floor(random() * FREQUENCY_PROFILES.length)];

  if (roll < 0.55) {
    // Cosmic Frequency Hook (Manifestly style) with optional stacked 2nd frequency
    const secondary = random() < 0.35 ? pickDifferent(FREQUENCY_PROFILES.map(f => f.hz), freq.hz, random) : 0;
    const hook = freq.hookVariants[Math.floor(random() * freq.hookVariants.length)];
    const benefit = freq.benefitVariants[Math.floor(random() * freq.benefitVariants.length)];
    const draft = buildFrequencyShort(freq.hz, 'frequency-loop', secondary, hook);
    const motif = LOOP_MOTIFS[Math.floor(random() * LOOP_MOTIFS.length)].id;
    return {
      ...current,
      id: `remix-${Date.now()}`,
      title: draft.title,
      subtitle: draft.subtitle,
      template: 'frequency-loop',
      theme: THEMES[Math.floor(random() * THEMES.length)],
      duration: 24,
      hookText: hook,
      ctaText: benefit,
      ctaSubtext: draft.ctaSubtext,
      script: '',
      customToneHz: freq.hz,
      secondaryToneHz: secondary,
      loopMotif: motif,
      backdropVisual: pickOptionalBackdrop(availableVisuals, current.backdropVisual, random),
      beat: draft.beat,
      beatLevel: 0.06,
      nature: '',
      narrationId: '',
    };
  }

  if (roll < 0.72) {
    // Minimalist Binaural Vortex + Cycling Affirmations (Ruhezeit style)
    const hook = freq.hookVariants[Math.floor(random() * freq.hookVariants.length)];
    const draft = buildFrequencyShort(freq.hz, 'vortex-affirmation', 0, hook);
    return {
      ...current,
      id: `remix-${Date.now()}`,
      title: draft.title,
      subtitle: draft.subtitle,
      template: 'vortex-affirmation',
      theme: 'obsidian',
      duration: 24,
      hookText: hook,
      ctaText: draft.ctaText,
      ctaSubtext: draft.ctaSubtext,
      script: draft.script,
      customToneHz: freq.hz,
      secondaryToneHz: 0,
      backdropVisual: pickOptionalBackdrop(availableVisuals, current.backdropVisual, random),
      beat: draft.beat,
      beatLevel: 0.06,
      nature: '',
      narrationId: '',
    };
  }

  if (roll < 0.84) {
    // "Hear the Difference" A/B Frequency Switcher
    const pair = FREQUENCY_COMPARE_PAIRS[Math.floor(random() * FREQUENCY_COMPARE_PAIRS.length)];
    const draft = buildFrequencyCompareShort(pair.id);
    return {
      ...current,
      id: `remix-${Date.now()}`,
      title: draft.title,
      subtitle: draft.subtitle,
      template: 'frequency-compare',
      theme: 'obsidian',
      duration: 24,
      hookText: draft.hookText,
      ctaText: draft.ctaText,
      ctaSubtext: draft.ctaSubtext,
      script: '',
      customToneHz: draft.customToneHz ?? 440,
      secondaryToneHz: draft.secondaryToneHz ?? 432,
      backdropVisual: pickOptionalBackdrop(availableVisuals, current.backdropVisual, random),
      beat: 'off',
      nature: '',
      narrationId: '',
    };
  }

  if (roll < 0.92) {
    // Real-Time Guided Breather Timer (Sun Vessel, Lungs, or Orb)
    const rhythms = Object.keys(BREATH_RHYTHMS) as BreathRhythmId[];
    const rhythm = rhythms[Math.floor(random() * rhythms.length)];
    const spec = BREATH_RHYTHMS[rhythm];
    const draft = buildBreathTimerShort(rhythm, spec.defaultCycles);
    const inhale = spec.phases.find(p => p.kind === 'inhale')?.seconds ?? 4;
    const holdIn = spec.phases.find(p => p.kind === 'hold-in')?.seconds ?? 0;
    const exhale = spec.phases.find(p => p.kind === 'exhale')?.seconds ?? 4;
    const holdOut = spec.phases.find(p => p.kind === 'hold-out')?.seconds ?? 0;
    return {
      ...current,
      id: `remix-${Date.now()}`,
      title: draft.title,
      subtitle: draft.subtitle,
      template: 'breath-timer',
      theme: draft.theme,
      duration: draft.duration,
      hookText: draft.hookText,
      ctaText: draft.ctaText,
      ctaSubtext: draft.ctaSubtext,
      endQuestion: draft.endQuestion,
      endPrompt: draft.endPrompt,
      script: '',
      customToneHz: draft.customToneHz ?? 528,
      secondaryToneHz: 0,
      breathRhythm: rhythm,
      breathVisual: BREATH_VISUALS[Math.floor(random() * BREATH_VISUALS.length)],
      breathInhale: inhale,
      breathHoldIn: holdIn,
      breathExhale: exhale,
      breathHoldOut: holdOut,
      breathPace: 1,
      breathCycles: draft.breathCycles ?? 3,
      backdropVisual: pickOptionalBackdrop(availableVisuals, current.backdropVisual, random),
      beat: draft.beat,
      nature: draft.nature,
      narrationId: '',
    };
  }

  // Numerology Life Path or Zodiac Sign Explainer
  const useZodiac = random() < 0.5;
  const draft = useZodiac
    ? buildZodiacShort(ZODIAC_SIGNS[Math.floor(random() * ZODIAC_SIGNS.length)].id, 'full')
    : buildNumerologyShort(NUMEROLOGY_PATHS[Math.floor(random() * NUMEROLOGY_PATHS.length)].number, 'full');
  return {
    ...current,
    id: `remix-${Date.now()}`,
    title: draft.title,
    subtitle: draft.subtitle,
    template: 'explainer',
    theme: 'obsidian',
    duration: draft.duration,
    hookText: draft.hookText,
    ctaText: draft.ctaText,
    ctaSubtext: draft.ctaSubtext,
    script: draft.script,
    customToneHz: draft.customToneHz ?? 528,
    secondaryToneHz: 0,
    backdropVisual: '',
    beat: 'off',
    nature: '',
    narrationId: '',
  };
}
