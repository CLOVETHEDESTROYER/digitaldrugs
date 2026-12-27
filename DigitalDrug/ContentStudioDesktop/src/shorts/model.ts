import {restoreCinema,type Cinema} from './explainer/cinema.ts';
import { restoreArt, type StoryArt } from './storyArt.ts';
import { restoreTimeline, type SceneTimeline } from './sceneTimeline.ts';
import { restoreVisualDesign, type VisualDesign } from '../core/visualDesign.ts';
import type { BrandThemeId, SafeZonePlatform } from './brandTheme.ts';
import { LOOP_MOTIFS, type BreathRhythmId, type LoopMotifId } from './contentCatalog.ts';
import { ATMOSPHERE_OPTIONS, type AtmosphereId } from './overlays.ts';
import type { CaptionStyle } from './typography.ts';

import { defaultQuantum, GATEWAY_EXPLAINER_SCRIPT, quantumDuration, restoreQuantum, type QuantumSettings } from './quantum.ts';

export type ShortTemplateId = 'frequency-spine' | 'frequency-loop' | 'frequency-compare' | 'vortex-affirmation' | 'breath-challenge' | 'breath-timer' | 'sacred-short' | 'explainer' | 'quantum-code';
const TEMPLATE_IDS: ShortTemplateId[] = ['frequency-spine', 'frequency-loop', 'frequency-compare', 'vortex-affirmation', 'breath-challenge', 'breath-timer', 'sacred-short', 'explainer', 'quantum-code'];
export const MAX_SCRIPT_LENGTH = 8000;

export const FREQUENCY_528_SCRIPT = `> fork | charcoal | 528 Hz — miracle tone | 6s | transition=fade
Turn your sound *up*. You are listening to *528 Hz* — the Miracle Transformation Frequency.

> oscilloscope | blueprint | instant alignment | 7s | transition=slide
528 Hz clears stress, sharpens *clarity*, and locks your energy into high confidence.

> checklist | chalkboard | what 528 Hz unlocks | items=clears stress & mental fog;lifts mood & vitality fast;sharpens magnetic confidence;aligns you with rapid wins | 8s | transition=zoom
Play *528 Hz* every morning to set a steady, high-energy baseline for the entire day.

> figure | charcoal | feel it now | 6s | transition=iris
Drop your shoulders and take *one* slow breath while this frequency settles in.

> statement | kraft | 528 Hz · ZenWave | 6s | transition=fade
Save this sound for your *morning* reset. Comment "528" for the full track.`;

export const NUMEROLOGY_9_SCRIPT = `> statement | kraft | numerology · life path 9 | 6s | transition=fade
Life Path *9* — The Old Soul. What they excel at, and what trips them up.

> checklist | chalkboard | excels at | items=deep empathy & insight;artistic & spiritual depth;inspiring large groups;seeing the bigger picture | 8s | transition=slide
Nines naturally feel the *whole* room and carry rare perspective.

> magnifier | blueprint | hidden blind spots | 7s | transition=zoom
Where they struggle: *weak* boundaries, holding onto the past, and feeling misunderstood.

> figure | charcoal | the balance | 7s | transition=iris
Their gift expands the moment they stop *rescuing* everyone else first.

> statement | kraft | life path 9 lesson | 6s | transition=fade
Release what has already run its *course*. Comment your Life Path number.`;

export const EXPLAINER_DEMO_SCRIPT = `> fork | charcoal | fig. 1 — you | 6s
How to build a frequency so *strong* nothing can shake it.

> scale | charcoal | fig. 2 — the scale, made real | value=540 | 7s
Every emotion vibrates at a level. *Fear* sits low. *Peace* sits high.

> figure | charcoal | fig. 3 — the anchor | 6s
Your body is the *instrument*. Your breath tunes it.

> checklist | chalkboard | the practice | items=find certainty;feel it in the body;breathe it daily;speak from it | 8s
Four steps. Do them *every morning*.

> magnifier | blueprint | why does it work? | 7s
Repetition teaches the *nervous system* to expect calm.

> oscilloscope | blueprint | tuned. | 6s
Hold the note long enough and the world *matches* it.`;

export type ChakraNodeSpec = {
  id: string;
  number: number;
  sanskrit: string;
  english: string;
  bija: string;
  glyph: string;
  hz: number;
  color: string;
  petals: number;
  cueText: string;
};

export const SHORT_CHAKRAS: ChakraNodeSpec[] = [
  { id: 'root', number: 1, sanskrit: 'Muladhara', english: 'Root chakra', bija: 'LAM', glyph: 'लं', hz: 396, color: '#ff4d5a', petals: 4, cueText: '*LAM* · feel the ground beneath you' },
  { id: 'sacral', number: 2, sanskrit: 'Svadhishthana', english: 'Sacral chakra', bija: 'VAM', glyph: 'वं', hz: 417, color: '#ff9642', petals: 6, cueText: '*VAM* · warmth at the lower belly' },
  { id: 'solar', number: 3, sanskrit: 'Manipura', english: 'Solar plexus', bija: 'RAM', glyph: 'रं', hz: 528, color: '#ffd859', petals: 10, cueText: '*RAM* · steady golden center' },
  { id: 'heart', number: 4, sanskrit: 'Anahata', english: 'Heart chakra', bija: 'YAM', glyph: 'यं', hz: 639, color: '#4be38a', petals: 12, cueText: '*YAM* · open across the chest' },
  { id: 'throat', number: 5, sanskrit: 'Vishuddha', english: 'Throat chakra', bija: 'HAM', glyph: 'हं', hz: 741, color: '#34e7ff', petals: 16, cueText: '*HAM* · clear resonance at the throat' },
  { id: 'thirdEye', number: 6, sanskrit: 'Ajna', english: 'Third eye chakra', bija: 'OM', glyph: 'ॐ', hz: 852, color: '#8b7dff', petals: 2, cueText: '*OM* · quiet focus between the brows' },
  { id: 'crown', number: 7, sanskrit: 'Sahasrara', english: 'Crown chakra', bija: 'SILENCE', glyph: '✦', hz: 963, color: '#d9a7ff', petals: 24, cueText: '...and at the crown, *silence*.' },
];

export type BreathVisualId = 'sun-vessel' | 'lungs' | 'orb';

export type ShortProject = {
  visualDesign?: VisualDesign;
  autoLevel?: boolean;
  sceneTimeline?: SceneTimeline;
  chakraFigure?: 'radiant' | 'spine';
  quantum?: QuantumSettings;
  historicalSource?: 'gateway-55515';
  id: string;
  title: string;
  subtitle: string;
  template: ShortTemplateId;
  theme: BrandThemeId;
  fps: 30 | 60;
  shape: 'portrait' | 'square' | 'landscape';
  quality: 720 | 1080;
  duration: number;
  hookText: string;
  ctaText: string;
  ctaSubtext: string;
  endQuestion: string;
  endPrompt: string;
  captionStyle: CaptionStyle;
  captions: boolean;
  branding: boolean;
  handle: string;
  safeZone: SafeZonePlatform;
  // Audio
  beat: 'off' | 'delta' | 'theta' | 'alpha';
  beatLevel: number;
  nature: string;
  natureLevel: number;
  chakraToneLevel: number;
  useChakraStems: boolean;
  // Frequency spine specifics
  showGlyphs: boolean;
  showHz: boolean;
  // Breath challenge specifics
  inhaleSeconds: number;
  exhaleSeconds: number;
  // Sacred short specifics
  recordingId: string;
  visualId: string;
  // Explainer & frequency / breath timer specifics
  script: string;
  storyArt?: StoryArt;
  cinema?: Cinema;
  narrationId: string;
  sceneChimes: boolean;
  customToneHz: number;
  secondaryToneHz: number;
  loopMotif: LoopMotifId;
  backdropVisual: string;
  atmosphere: AtmosphereId;
  breathRhythm: BreathRhythmId;
  breathVisual: BreathVisualId;
  breathInhale: number;
  breathHoldIn: number;
  breathExhale: number;
  breathHoldOut: number;
  breathPace: number;
  breathCycles: number;
};

export const SHORT_PRESETS: ShortProject[] = [
  {
    id: 'bija-7-sounds',
    title: '7 Chakra Bija Sounds',
    subtitle: 'Seven tones with synchronized chakra activations',
    chakraFigure: 'radiant',
    template: 'frequency-spine',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: 'Say these 7 sounds\n*slowly* with me.',
    ctaText: 'Comment "GOLDEN" for the full frequency',
    ctaSubtext: 'Bija Mantras · ZenWave',
    endQuestion: 'Which sound did you feel most?',
    endPrompt: 'Comment 1 to 7',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'tiktok',
    beat: 'theta',
    beatLevel: 0.05,
    nature: '',
    natureLevel: 0.12,
    chakraToneLevel: 0.34,
    useChakraStems: true,
    showGlyphs: true,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'sacred-flower-of-life',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 0,
    secondaryToneHz: 0,
    loopMotif: 'octagram',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'breath-challenge-60',
    title: '7 Chakra Breath Challenge',
    subtitle: 'Seven chakra activations with breath timing and a live counter',
    chakraFigure: 'radiant',
    template: 'breath-challenge',
    theme: 'cosmic',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 60,
    hookText: 'CAN YOU REACH THE *CROWN*?',
    ctaText: 'Breathe in. Hold. Rise through all 7 chakras.',
    ctaSubtext: '7 Chakra Breath Challenge',
    endQuestion: 'Which chakra did you reach?',
    endPrompt: 'Comment 1 to 7',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'tiktok',
    beat: 'theta',
    beatLevel: 0.05,
    nature: 'forest',
    natureLevel: 0.14,
    chakraToneLevel: 0.28,
    useChakraStems: true,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 8,
    recordingId: 'abundance',
    visualId: 'sacred-metatron',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 0,
    secondaryToneHz: 0,
    loopMotif: 'octagram',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'nervous-system-reset-35',
    title: '35s Nervous System Reset',
    subtitle: 'Fast TikTok/Reels breath hold · Sanctuary palette & ascending chimes',
    template: 'breath-challenge',
    theme: 'sanctuary',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 35,
    hookText: '35-SECOND *NERVOUS SYSTEM* RESET',
    ctaText: 'Inhale deep. Hold gently. Follow the light.',
    ctaSubtext: 'Save this for anxious moments',
    endQuestion: 'Feel the shift?',
    endPrompt: 'Save & share with someone who needs calm',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'tiktok',
    beat: 'alpha',
    beatLevel: 0.05,
    nature: 'ocean',
    natureLevel: 0.16,
    chakraToneLevel: 0.26,
    useChakraStems: true,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'sacred-seed-of-life',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 0,
    secondaryToneHz: 0,
    loopMotif: 'octagram',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'sacred-mantra-short',
    title: 'ZenWave Mantra Short',
    subtitle: 'Pair any ZenWave recording with kinetic pill captions, hook & Sacred Geometry',
    template: 'sacred-short',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 30,
    hookText: 'Listen before *sleep*\nfor 30 seconds.',
    ctaText: 'Comment "PEACE" for the full track',
    ctaSubtext: 'ZenWave Audio',
    endQuestion: 'Save for tonight',
    endPrompt: '@zenwave',
    captionStyle: 'pill',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.06,
    nature: '',
    natureLevel: 0.14,
    chakraToneLevel: 0.25,
    useChakraStems: false,
    showGlyphs: false,
    showHz: false,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'zenwave-brand-1',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 0,
    secondaryToneHz: 0,
    loopMotif: 'octagram',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'frequency-explainer',
    title: 'How to Build a Strong Frequency',
    subtitle: 'MindsetVibrations-style explainer · paper props, chalk notes, pill captions & scene transitions',
    template: 'explainer',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 40,
    hookText: '',
    ctaText: 'Comment "TUNED" for the 7-day practice',
    ctaSubtext: 'ZenWave · Frequency series',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'pill',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.04,
    nature: '',
    natureLevel: 0.12,
    chakraToneLevel: 0.3,
    useChakraStems: false,
    showGlyphs: false,
    showHz: false,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'zenwave-brand-1',
    script: EXPLAINER_DEMO_SCRIPT,
    narrationId: '',
    sceneChimes: true,
    customToneHz: 0,
    secondaryToneHz: 0,
    loopMotif: 'octagram',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'freq-528-spotlight',
    title: '528 Hz · Benefits & Tone',
    subtitle: 'Sound frequency explainer · paired with a live 528 Hz harmonic drone',
    template: 'explainer',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 33,
    hookText: 'What *528 Hz* is claimed to do',
    ctaText: 'Comment "528" for the full frequency track',
    ctaSubtext: '528 Hz · ZenWave Sound Lab',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'pill',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'off',
    beatLevel: 0.04,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.28,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'zenwave-brand-1',
    script: FREQUENCY_528_SCRIPT,
    narrationId: '',
    sceneChimes: true,
    customToneHz: 528,
    secondaryToneHz: 0,
    loopMotif: 'wealth-mandala',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'box-breath-timer',
    title: 'Box Breathing · 4-4-4-4 Timer',
    subtitle: 'Real-time guided breath exercise · sweeping countdown ring & 528 Hz calm bed',
    template: 'breath-timer',
    theme: 'cosmic',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 48,
    hookText: 'Breathe with this *real-time* box timer',
    ctaText: 'Save this for instant nervous system calm',
    ctaSubtext: 'Box Breathing · 4-4-4-4',
    endQuestion: 'Notice your shoulders drop?',
    endPrompt: 'Comment "CALM" if you finished all 3 cycles',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.04,
    nature: 'forest',
    natureLevel: 0.12,
    chakraToneLevel: 0.26,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 4,
    recordingId: 'abundance',
    visualId: 'sacred-flower-of-life',
    script: '',
    narrationId: '',
    sceneChimes: true,
    customToneHz: 528,
    secondaryToneHz: 0,
    loopMotif: 'wealth-mandala',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'numerology-path-9',
    title: 'Life Path 9 · Strengths & Shadow',
    subtitle: 'Numerology explainer · what Path 9 excels at, blind spots & 963 Hz tone',
    template: 'explainer',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 34,
    hookText: 'Life Path *9* — strengths & blind spots',
    ctaText: 'Comment your Life Path number for yours next',
    ctaSubtext: 'ZenWave Numerology · 963 Hz',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'pill',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'off',
    beatLevel: 0.04,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.24,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'zenwave-brand-1',
    script: NUMEROLOGY_9_SCRIPT,
    narrationId: '',
    sceneChimes: true,
    customToneHz: 963,
    secondaryToneHz: 0,
    loopMotif: 'zen-prism',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'billionaire-frequency-loop',
    title: 'Billionaire Frequency · 528 + 888 Hz',
    subtitle: 'Cosmic frequency hook · stacked 528 Hz + 888 Hz + 7 Hz Theta & glowing wealth mandala',
    template: 'frequency-loop',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: 'Billionaire Frequency',
    ctaText: 'This Frequency Unlocks\nWealth, Confidence and Abundance',
    ctaSubtext: '7Hz Theta Waves +\n528Hz + 888Hz Wealth Frequency',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.06,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.28,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'zenwave-brand-1',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 528,
    secondaryToneHz: 888,
    loopMotif: 'wealth-mandala',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'luckiest-week-777',
    title: '777 Hz · Make This Your Luckiest Week',
    subtitle: 'Cosmic frequency hook · 777 Hz + 7 Hz Theta & glowing octagram star beam',
    template: 'frequency-loop',
    theme: 'cosmic',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: 'Make This Your Luckiest Week',
    ctaText: 'This Frequency Brings\nLuck, Good News and Wins All Week',
    ctaSubtext: '7Hz Theta Waves +\n777Hz Luck Frequency',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.06,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.28,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'zenwave-brand-1',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 777,
    secondaryToneHz: 0,
    loopMotif: 'octagram',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'money-magnet-vortex-888',
    title: 'Money Magnet · 888 Hz Vortex',
    subtitle: 'Minimalist obsidian golden vortex · 888 Hz + 7 Hz binaural & timed affirmations',
    template: 'vortex-affirmation',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: 'Money Magnet',
    ctaText: 'Headphones on · Volume low',
    ctaSubtext: 'ABUNDANCE AFFIRMATION',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.06,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.26,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'zenwave-brand-1',
    script: 'Breathe slowly.\nSet your intention.\n\nI am open to new\nfinancial opportunities.\n\nI turn intention\ninto abundant action.\n\nWealth flows to me\nwith calm certainty.',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 888,
    secondaryToneHz: 0,
    loopMotif: 'wealth-mandala',
    backdropVisual: '',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'calm-breath-sun-478',
    title: 'Calm Breath · Sun Vessel (4-7-8)',
    subtitle: 'Liquid-gold sun vessel, volumetric rays & clockwise 4-7-8 triangle timer',
    template: 'breath-timer',
    theme: 'cosmic',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 57,
    hookText: 'Calm Breath',
    ctaText: 'Breathe slowly. Feel the calm.',
    ctaSubtext: 'ZENWAVE BREATH STUDIO',
    endQuestion: 'Feel the stillness settle in?',
    endPrompt: 'Save this for when you need to reset',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.04,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.24,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 8,
    recordingId: 'abundance',
    visualId: 'sacred-flower-of-life',
    script: '',
    narrationId: '',
    sceneChimes: true,
    customToneHz: 432,
    secondaryToneHz: 0,
    loopMotif: 'solar-rings',
    backdropVisual: '',
    breathRhythm: '4-7-8',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 7,
    breathExhale: 8,
    breathHoldOut: 0,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'sleep-lungs-478',
    title: '4-7-8 Night Lungs · Sleep Reset',
    subtitle: 'Filling animated lungs & clockwise 4-7-8 triangle timer for deep sleep',
    template: 'breath-timer',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 57,
    hookText: '4-7-8 Breathing',
    ctaText: 'Save this for tonight',
    ctaSubtext: 'SLEEP & ANXIETY RESET',
    endQuestion: 'Ready for deeper sleep?',
    endPrompt: 'Save this for tonight',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'delta',
    beatLevel: 0.04,
    nature: 'ocean',
    natureLevel: 0.12,
    chakraToneLevel: 0.22,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 8,
    recordingId: 'abundance',
    visualId: 'sacred-seed-of-life',
    script: '',
    narrationId: '',
    sceneChimes: true,
    customToneHz: 432,
    secondaryToneHz: 0,
    loopMotif: 'zen-prism',
    backdropVisual: '',
    breathRhythm: '4-7-8',
    breathVisual: 'lungs',
    breathInhale: 4,
    breathHoldIn: 7,
    breathExhale: 8,
    breathHoldOut: 0,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'sacred-geometry-528',
    title: 'Sacred Geometry · 528 Hz Flower of Life',
    subtitle: 'Real WebGL2 Flower of Life shader + 528 Hz Miracle Frequency & blooming lotus',
    template: 'frequency-loop',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: '528 Hz Sacred Alignment',
    ctaText: 'This Frequency Unlocks\nClarity, Peace and Magnetic Energy',
    ctaSubtext: '7Hz Theta Waves +\n528Hz Sacred Geometry',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.06,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.28,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 5,
    exhaleSeconds: 7,
    recordingId: 'abundance',
    visualId: 'sacred-flower-of-life',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 528,
    secondaryToneHz: 0,
    loopMotif: 'lotus-halo',
    backdropVisual: 'sacred-flower-of-life',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
    atmosphere: 'none',
  },
  {
    id: 'cymatics-432-live',
    title: 'Live Cymatics · 432 Hz Standing Waves',
    subtitle: 'Real WebGL2 Chladni plate standing waves + 432 Hz tone & rising golden embers',
    template: 'frequency-loop',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: '432 Hz Live Cymatics',
    ctaText: 'Watch How 432 Hz Shapes\nPure Harmonic Geometry in Real Time',
    ctaSubtext: '7Hz Theta Waves +\n432Hz Cymatics Frequency',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.06,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.28,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 4,
    recordingId: 'abundance',
    visualId: 'sacred-flower-of-life',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 432,
    secondaryToneHz: 0,
    loopMotif: 'cymatics-plate',
    backdropVisual: 'cymatics-live',
    atmosphere: 'embers',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
  },
  {
    id: 'zenwave-3d-528',
    title: '3D ZenWave Signal · 528 Hz Miracle',
    subtitle: 'Metallic 3D ZenWave centerpiece + Metatron Sacred Geometry & aurora light veil',
    template: 'frequency-loop',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: '528 Hz Miracle Energy',
    ctaText: 'This Frequency Unlocks\nClarity, Confidence and Magnetic Alignment',
    ctaSubtext: '7Hz Theta Waves +\n528Hz Miracle Frequency',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'theta',
    beatLevel: 0.06,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.28,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 4,
    recordingId: 'abundance',
    visualId: 'sacred-metatron',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 528,
    secondaryToneHz: 0,
    loopMotif: '3d-zenwave-signal',
    backdropVisual: 'sacred-metatron',
    atmosphere: 'aurora',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
  },
  {
    id: 'compare-440-vs-432',
    title: '440 Hz vs 432 Hz · Hear the Difference',
    subtitle: 'Live A/B frequency switcher · crossfades from 440 Hz to 432 Hz at the midpoint',
    template: 'frequency-compare',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 24,
    hookText: '440 Hz vs 432 Hz\nCan You Hear the Shift?',
    ctaText: 'Which felt calmer? Comment 440 or 432',
    ctaSubtext: 'Headphones recommended · Live A/B Test',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'off',
    beatLevel: 0.04,
    nature: '',
    natureLevel: 0.1,
    chakraToneLevel: 0.34,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 4,
    recordingId: 'abundance',
    visualId: 'sacred-flower-of-life',
    script: '',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 440,
    secondaryToneHz: 432,
    loopMotif: 'cymatics-plate',
    backdropVisual: 'cymatics-live',
    atmosphere: 'none',
    breathRhythm: 'box',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 4,
    breathExhale: 4,
    breathHoldOut: 4,
    breathPace: 1,
    breathCycles: 3,
  },
  {
    id: 'deep-sleep-subliminal-432',
    title: 'Deep Sleep · 432 Hz + 3 Hz Delta',
    subtitle: 'Midnight subliminal sleep affirmations · 432 Hz + 3 Hz Delta + Ocean & Aurora',
    template: 'vortex-affirmation',
    theme: 'obsidian',
    fps: 60,
    shape: 'portrait',
    quality: 1080,
    duration: 32,
    hookText: 'Deep Sleep Reset',
    ctaText: 'Save for tonight · Volume low',
    ctaSubtext: 'SUBLIMINAL SLEEP AFFIRMATIONS',
    endQuestion: '',
    endPrompt: '',
    captionStyle: 'editorial',
    captions: true,
    branding: true,
    handle: '@zenwave',
    safeZone: 'off',
    beat: 'delta',
    beatLevel: 0.06,
    nature: 'ocean',
    natureLevel: 0.16,
    chakraToneLevel: 0.24,
    useChakraStems: false,
    showGlyphs: false,
    showHz: true,
    inhaleSeconds: 4,
    exhaleSeconds: 8,
    recordingId: 'abundance',
    visualId: 'sacred-seed-of-life',
    script: 'Close your eyes.\nToday is complete.\n\nMy nervous system\nis safe to rest deeply.\n\nEvery breath slows\ninto effortless sleep.\n\nI wake up restored,\nclear and energized.',
    narrationId: '',
    sceneChimes: false,
    customToneHz: 432,
    secondaryToneHz: 0,
    loopMotif: 'golden-vortex',
    backdropVisual: '',
    atmosphere: 'aurora',
    breathRhythm: '4-7-8',
    breathVisual: 'sun-vessel',
    breathInhale: 4,
    breathHoldIn: 7,
    breathExhale: 8,
    breathHoldOut: 0,
    breathPace: 1,
    breathCycles: 3,
  },
];

export function quantumShortPreset(kind: 'practice' | 'historical'): ShortProject {
  const base = cloneShortPreset(SHORT_PRESETS[0].id);
  const audio = { beat: 'off' as const, nature: 'forest', natureLevel: .08, customToneHz: 0, secondaryToneHz: 0, chakraToneLevel: 0, useChakraStems: false, sceneChimes: false, narrationId: '' };
  if (kind === 'historical') return {
    ...base, ...audio, id: 'gateway-55515-explainer', title: 'Where did 55515 come from?',
    subtitle: 'A short history of the Gateway workbook sequence', template: 'explainer',
    historicalSource: 'gateway-55515', fps: 30, duration: 35, script: GATEWAY_EXPLAINER_SCRIPT,
    hookText: 'Where did *55515* come from?', ctaText: '', ctaSubtext: '', endQuestion: '', endPrompt: '',
  };
  return {
    ...base, ...audio, id: 'quantum-code-practice', title: 'Calm Code',
    subtitle: 'Repeat a number sequence at your own pace', template: 'quantum-code',
    quantum: defaultQuantum(), fps: 30, duration: 45, theme: 'sanctuary', safeZone: 'tiktok',
    backdropVisual: 'immersive-aurora', atmosphere: 'none',
    hookText: '', ctaText: '', ctaSubtext: '', endQuestion: '', endPrompt: '',
  };
}

export function cloneShortPreset(id: string): ShortProject {
  const found = SHORT_PRESETS.find(p => p.id === id) ?? SHORT_PRESETS[0];
  return { ...found };
}

export function restoreShortProject(input: unknown): ShortProject {
  const base = cloneShortPreset(SHORT_PRESETS[0].id);
  if (!input || typeof input !== 'object') return base;
  const v = input as Record<string, unknown>;
  base.autoLevel = v.autoLevel !== false;
  base.sceneTimeline = restoreTimeline(v.sceneTimeline);
  base.chakraFigure = v.chakraFigure === 'radiant' ? 'radiant' : 'spine';
  if (v.visualDesign !== undefined) base.visualDesign = restoreVisualDesign(v.visualDesign);
  if (typeof v.id === 'string' && v.id.length < 80) base.id = v.id;
  if (typeof v.title === 'string' && v.title.length < 120) base.title = v.title;
  if (typeof v.subtitle === 'string' && v.subtitle.length < 240) base.subtitle = v.subtitle;
  if ((TEMPLATE_IDS as string[]).includes(String(v.template))) {
    base.template = v.template as ShortTemplateId;
  }
  base.cinema = restoreCinema(v.cinema);
  base.storyArt = restoreArt(v.storyArt);
  if (typeof v.script === 'string') base.script = v.script.slice(0, MAX_SCRIPT_LENGTH);
  if (['obsidian', 'cosmic', 'sanctuary'].includes(String(v.theme))) {
    base.theme = v.theme as BrandThemeId;
  }
  if (v.fps === 30 || v.fps === 60) base.fps = v.fps;
  if (['portrait', 'square', 'landscape'].includes(String(v.shape))) base.shape = v.shape as ShortProject['shape'];
  if (v.quality === 720 || v.quality === 1080) base.quality = v.quality;
  if (typeof v.duration === 'number' && Number.isFinite(v.duration)) {
    base.duration = Math.min(180, Math.max(10, Math.round(v.duration)));
  }
  if (base.template === 'quantum-code') {
    base.quantum = restoreQuantum(v.quantum);
    base.duration = quantumDuration(base.duration);
  }
  if (base.template === 'explainer' && v.historicalSource === 'gateway-55515') base.historicalSource = 'gateway-55515';
  for (const key of ['hookText', 'ctaText', 'ctaSubtext', 'endQuestion', 'endPrompt', 'handle', 'nature', 'recordingId', 'visualId', 'narrationId'] as const) {
    if (typeof v[key] === 'string' && v[key].length < 200) base[key] = v[key];
  }
  if (v.captionStyle === 'editorial' || v.captionStyle === 'pill') base.captionStyle = v.captionStyle;
  if (['off', 'delta', 'theta', 'alpha'].includes(String(v.beat))) base.beat = v.beat as ShortProject['beat'];
  if (['off', 'tiktok', 'shorts', 'reels'].includes(String(v.safeZone))) base.safeZone = v.safeZone as SafeZonePlatform;
  for (const key of ['captions', 'branding', 'useChakraStems', 'showGlyphs', 'showHz', 'sceneChimes'] as const) {
    if (typeof v[key] === 'boolean') base[key] = v[key];
  }
  if (typeof v.beatLevel === 'number' && Number.isFinite(v.beatLevel)) base.beatLevel = Math.min(0.15, Math.max(0, v.beatLevel));
  if (typeof v.natureLevel === 'number' && Number.isFinite(v.natureLevel)) base.natureLevel = Math.min(0.3, Math.max(0, v.natureLevel));
  if (typeof v.chakraToneLevel === 'number' && Number.isFinite(v.chakraToneLevel)) base.chakraToneLevel = Math.min(0.5, Math.max(0, v.chakraToneLevel));
  if (typeof v.inhaleSeconds === 'number' && Number.isFinite(v.inhaleSeconds)) base.inhaleSeconds = Math.min(10, Math.max(2, Math.round(v.inhaleSeconds)));
  if (typeof v.exhaleSeconds === 'number' && Number.isFinite(v.exhaleSeconds)) base.exhaleSeconds = Math.min(15, Math.max(3, Math.round(v.exhaleSeconds)));
  if (typeof v.customToneHz === 'number' && Number.isFinite(v.customToneHz)) {
    base.customToneHz = v.customToneHz <= 0 ? 0 : Math.min(1200, Math.max(100, Math.round(v.customToneHz)));
  }
  if (typeof v.secondaryToneHz === 'number' && Number.isFinite(v.secondaryToneHz)) {
    base.secondaryToneHz = v.secondaryToneHz <= 0 ? 0 : Math.min(1200, Math.max(100, Math.round(v.secondaryToneHz)));
  }
  if (LOOP_MOTIFS.some(m => m.id === String(v.loopMotif))) {
    base.loopMotif = v.loopMotif as LoopMotifId;
  }
  if (typeof v.backdropVisual === 'string' && v.backdropVisual.length < 100) {
    base.backdropVisual = v.backdropVisual;
  }
  if (ATMOSPHERE_OPTIONS.some(a => a.id === String(v.atmosphere))) {
    base.atmosphere = v.atmosphere as AtmosphereId;
  }
  if (['box', '4-7-8', 'coherent', 'sigh'].includes(String(v.breathRhythm))) {
    base.breathRhythm = v.breathRhythm as BreathRhythmId;
  }
  if (['sun-vessel', 'lungs', 'orb'].includes(String(v.breathVisual))) {
    base.breathVisual = v.breathVisual as BreathVisualId;
  }
  if (typeof v.breathInhale === 'number' && Number.isFinite(v.breathInhale)) base.breathInhale = Math.min(12, Math.max(2, Math.round(v.breathInhale)));
  if (typeof v.breathHoldIn === 'number' && Number.isFinite(v.breathHoldIn)) base.breathHoldIn = Math.min(15, Math.max(0, Math.round(v.breathHoldIn)));
  if (typeof v.breathExhale === 'number' && Number.isFinite(v.breathExhale)) base.breathExhale = Math.min(15, Math.max(2, Math.round(v.breathExhale)));
  if (typeof v.breathHoldOut === 'number' && Number.isFinite(v.breathHoldOut)) base.breathHoldOut = Math.min(12, Math.max(0, Math.round(v.breathHoldOut)));
  if (typeof v.breathPace === 'number' && Number.isFinite(v.breathPace)) base.breathPace = Math.min(2, Math.max(0.75, v.breathPace));
  if (typeof v.breathCycles === 'number' && Number.isFinite(v.breathCycles)) {
    base.breathCycles = Math.min(10, Math.max(1, Math.round(v.breathCycles)));
  }
  return base;
}

export function spineStepAt(time: number, duration: number) {
  const count = SHORT_CHAKRAS.length;
  const safeDuration = Math.max(7, duration);
  const stepDuration = safeDuration / count;
  const clamped = Math.max(0, Math.min(safeDuration - 0.0001, time));
  const index = Math.min(count - 1, Math.floor(clamped / stepDuration));
  const local = clamped - index * stepDuration;
  const progress = Math.max(0, Math.min(1, local / stepDuration));
  return { index, stepDuration, local, progress, chakra: SHORT_CHAKRAS[index] };
}

export function breathPhaseAt(time: number, project: ShortProject) {
  const total = Math.max(15, project.duration);
  const inhale = Math.min(total * 0.25, Math.max(2, project.inhaleSeconds));
  const exhale = Math.min(total * 0.35, Math.max(3, project.exhaleSeconds));
  const holdDuration = Math.max(5, total - inhale - exhale);
  const t = Math.max(0, Math.min(total, time));

  if (t < inhale) {
    const p = t / inhale;
    return { phase: 'inhale' as const, phaseProgress: p, holdProgress: 0, holdElapsed: 0, holdDuration, activeChakras: 0, currentIndex: -1, countdown: Math.ceil((1 - p) * Math.min(3, inhale)) };
  }
  if (t < inhale + holdDuration) {
    const holdElapsed = t - inhale;
    const holdProgress = Math.max(0, Math.min(1, holdElapsed / holdDuration));
    const activeChakras = Math.min(7, Math.floor(holdProgress * 7) + (holdProgress > 0.02 ? 1 : 0));
    const currentIndex = Math.min(6, Math.floor(holdProgress * 7));
    return { phase: 'hold' as const, phaseProgress: holdProgress, holdProgress, holdElapsed, holdDuration, activeChakras, currentIndex, countdown: 0 };
  }
  const exhaleElapsed = t - (inhale + holdDuration);
  const p = Math.max(0, Math.min(1, exhaleElapsed / exhale));
  return { phase: 'exhale' as const, phaseProgress: p, holdProgress: 1, holdElapsed: holdDuration, holdDuration, activeChakras: 7, currentIndex: 6, countdown: 0 };
}
