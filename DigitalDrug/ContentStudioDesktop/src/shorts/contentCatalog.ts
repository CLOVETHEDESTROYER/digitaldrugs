import type { BrandThemeId } from './brandTheme.ts';

export type LoopMotifId =
  | 'wealth-mandala'
  | 'octagram'
  | 'crown'
  | 'zen-prism'
  | 'golden-vortex'
  | 'infinity-portal'
  | 'solar-rings'
  | 'lotus-halo'
  | 'metatron-star'
  | 'cosmic-eye'
  | 'cymatics-plate'
  | '3d-zenwave-signal'
  | '3d-merkaba'
  | '3d-torus-field'
  | '3d-crystal-pyramid';

export const LOOP_MOTIFS: { id: LoopMotifId; title: string }[] = [
  { id: 'cymatics-plate', title: 'Live Cymatics · Chladni Plate (WebGL2)' },
  { id: '3d-zenwave-signal', title: '3D ZenWave Signal (PBR Metallic)' },
  { id: '3d-merkaba', title: '3D Rotating Merkaba (Crystal)' },
  { id: '3d-torus-field', title: '3D Sacred Torus Energy Field' },
  { id: '3d-crystal-pyramid', title: '3D Crystal Pyramid + Rings' },
  { id: 'wealth-mandala', title: 'Wealth Mandala + Dual Waves' },
  { id: 'octagram', title: 'Octagram Star + Vertical Beam' },
  { id: 'crown', title: 'Golden Wireframe Crown' },
  { id: 'zen-prism', title: 'ZenWave Sacred Prism' },
  { id: 'golden-vortex', title: 'Golden Spiral Vortex' },
  { id: 'infinity-portal', title: 'Infinity 888 Portal' },
  { id: 'solar-rings', title: 'Solar Gyroscope Rings' },
  { id: 'lotus-halo', title: 'Blooming 16-Petal Lotus' },
  { id: 'metatron-star', title: 'Metatron Star Geometry' },
  { id: 'cosmic-eye', title: 'Cosmic Third-Eye Portal' },
];

export type FrequencyProfile = {
  hz: number;
  name: string;
  tagline: string;
  chakra: string;
  color: string;
  accentColor: string;
  claims: string[];
  bestFor: string;
  heroHook: string;
  hookVariants: string[];
  benefitLine: string;
  benefitVariants: string[];
  affirmations: string[];
  defaultMotif: LoopMotifId;
  defaultBeat: 'delta' | 'theta' | 'alpha';
  keyword: string;
};

export const FREQUENCY_PROFILES: FrequencyProfile[] = [
  {
    hz: 174,
    name: 'Deep Relief Frequency',
    tagline: 'Dissolves physical tension & restores deep comfort',
    chakra: 'Earth Star',
    color: '#e06c58',
    accentColor: '#ffb199',
    claims: ['melts away physical tension', 'grounds a restless body fast', 'slows shallow stress breathing', 'unlocks deep restorative rest'],
    bestFor: 'Evening decompression & body relief',
    heroHook: 'Melt Tension Away Fast',
    hookVariants: ['Melt Tension Away Fast', 'Deep Body Relief Tone', 'Release Stress in 30 Seconds'],
    benefitLine: 'This Frequency Releases Deep Tension, Stress and Heavy Energy',
    benefitVariants: [
      'This Frequency Releases\nDeep Tension, Stress and Heavy Energy',
      'Play This Tone to Soften\nPhysical Stress and Rest Deeply',
      'Let 174 Hz Ground Your Body\nand Dissolve Heavy Tension',
    ],
    affirmations: ['Breathe slowly.\nLet your body soften.', 'Every muscle releases\nwhat it no longer needs.', 'I am grounded, safe\nand deeply restored.'],
    defaultMotif: 'zen-prism',
    defaultBeat: 'delta',
    keyword: 'RELIEF',
  },
  {
    hz: 285,
    name: 'Cellular Renewal Tone',
    tagline: 'Restores energy, vitality & inner balance',
    chakra: 'Lower Root',
    color: '#f08254',
    accentColor: '#ffd1a9',
    claims: ['recharges drained energy', 'restores calm physical vitality', 'resets nervous exhaustion', 'brings your body back into balance'],
    bestFor: 'Deep recovery & midday recharge',
    heroHook: 'Full Body Reset Frequency',
    hookVariants: ['Full Body Reset Frequency', 'Recharge Your Energy Fast', 'Deep Renewal Soundwave'],
    benefitLine: 'This Frequency Restores Vitality, Balance and Deep Renewal',
    benefitVariants: [
      'This Frequency Restores\nVitality, Balance and Deep Renewal',
      'Play 285 Hz to Recharge\nDrained Energy and Calm Fatigue',
      'Reset Your Nervous System\nInto Full Strength and Balance',
    ],
    affirmations: ['Breathe slowly.\nWelcome renewal.', 'My body restores itself\nwith every quiet breath.', 'I return to full\nstrength and clarity.'],
    defaultMotif: 'octagram',
    defaultBeat: 'delta',
    keyword: 'RENEW',
  },
  {
    hz: 396,
    name: 'Fear & Blockage Clearing',
    tagline: 'Clears fear, guilt & subconscious resistance',
    chakra: 'Root · Muladhara',
    color: '#ff4d5a',
    accentColor: '#ff9ca3',
    claims: ['clears lingering fear & doubt', 'releases heavy guilt instantly', 'breaks subconscious blocks', 'grounds unshakable confidence'],
    bestFor: 'Breaking anxiety loops & clearing mental blocks',
    heroHook: 'Erase Fear & Doubt Fast',
    hookVariants: ['Erase Fear & Doubt Fast', 'Clear Subconscious Blocks', 'Unshakable Confidence Tone'],
    benefitLine: 'This Frequency Clears Fear, Heavy Doubt and Hidden Blocks',
    benefitVariants: [
      'This Frequency Clears\nFear, Heavy Doubt and Hidden Blocks',
      'Play 396 Hz to Release Anxiety\nand Ground Unshakable Confidence',
      'Dissolve Mental Resistance\nand Step Into Calm Power',
    ],
    affirmations: ['Breathe slowly.\nRelease the weight.', 'I let go of fear\nand step into strength.', 'I am steady, grounded\nand unshakable.'],
    defaultMotif: 'octagram',
    defaultBeat: 'theta',
    keyword: 'CLEAR',
  },
  {
    hz: 417,
    name: 'Breakthrough & Change Tone',
    tagline: 'Clears stagnant energy & accelerates fresh starts',
    chakra: 'Sacral · Svadhishthana',
    color: '#ff9642',
    accentColor: '#ffd29d',
    claims: ['wipes out stagnant energy', 'sparks unstoppable momentum', 'opens creative breakthroughs', 'turns setbacks into upgrades'],
    bestFor: 'Fresh starts, breakthroughs & creative flow',
    heroHook: 'Reset Your Entire Energy',
    hookVariants: ['Reset Your Entire Energy', 'Break Stagnant Patterns', 'Momentum & Breakthrough Tone'],
    benefitLine: 'This Frequency Clears Stagnation and Opens Fresh Breakthroughs',
    benefitVariants: [
      'This Frequency Clears\nStagnation and Opens Fresh Breakthroughs',
      'Play 417 Hz to Wipe Out\nOld Energy and Spark Momentum',
      'Unlock Creative Flow and\nTurn Setbacks Into Upgrades',
    ],
    affirmations: ['Breathe slowly.\nWelcome the shift.', 'Old patterns dissolve\nto make room for better.', 'I move forward with\nclarity and momentum.'],
    defaultMotif: 'zen-prism',
    defaultBeat: 'theta',
    keyword: 'SHIFT',
  },
  {
    hz: 432,
    name: 'Natural Harmony Frequency',
    tagline: 'Aligns mind & body with effortless calm',
    chakra: 'Whole Body',
    color: '#e8c98e',
    accentColor: '#34e7ff',
    claims: ['calms racing thoughts fast', 'aligns your nervous system', 'deepens effortless focus', 'fills your space with peace'],
    bestFor: 'Deep focus, sleep & peaceful clarity',
    heroHook: 'Instant Peace Frequency',
    hookVariants: ['Instant Peace Frequency', 'Quiet Racing Thoughts Fast', '432 Hz Pure Alignment'],
    benefitLine: 'This Frequency Brings Deep Peace, Mental Stillness and Alignment',
    benefitVariants: [
      'This Frequency Brings\nDeep Peace, Stillness and Alignment',
      'Play 432 Hz to Calm Your Mind\nand Lock Into Effortless Focus',
      'Turn Down Mental Noise and\nEnter Deep Harmonic Peace',
    ],
    affirmations: ['Breathe slowly.\nEnter stillness.', 'My mind settles into\neffortless clarity.', 'Peace is my natural\ndefault frequency.'],
    defaultMotif: 'zen-prism',
    defaultBeat: 'theta',
    keyword: '432',
  },
  {
    hz: 528,
    name: 'Miracle & Transformation',
    tagline: 'Unlocks clarity, vitality & magnetic alignment',
    chakra: 'Solar Plexus · Manipura',
    color: '#ffd859',
    accentColor: '#34e7ff',
    claims: ['unlocks magnetic confidence', 'lifts your mood & energy fast', 'clears stress & mental fog', 'aligns you with rapid wins'],
    bestFor: 'Morning tuning, manifestation & peak focus',
    heroHook: 'Miracle Transformation Tone',
    hookVariants: ['Miracle Transformation Tone', '528 Hz Magnetic Energy', 'Upgrade Your Frequency Fast'],
    benefitLine: 'This Frequency Unlocks Clarity, Confidence and Magnetic Alignment',
    benefitVariants: [
      'This Frequency Unlocks\nClarity, Confidence and Alignment',
      'Play 528 Hz Every Morning to\nLift Your Mood and Attract Wins',
      'Clear Stress Fast and Lock\nInto High-Energy Confidence',
    ],
    affirmations: ['Breathe slowly.\nSet your intention.', 'Everything I focus on\nexpands with ease.', 'I attract aligned\nopportunities daily.'],
    defaultMotif: 'wealth-mandala',
    defaultBeat: 'theta',
    keyword: '528',
  },
  {
    hz: 639,
    name: 'Heart Magnet Frequency',
    tagline: 'Attracts deep connection, warmth & harmony',
    chakra: 'Heart · Anahata',
    color: '#4be38a',
    accentColor: '#b7ffd6',
    claims: ['attracts genuine connection', 'opens magnetic heart energy', 'heals emotional tension', 'radiates calm charisma'],
    bestFor: 'Relationships, magnetism & emotional warmth',
    heroHook: 'Attract Magnetic Connection',
    hookVariants: ['Attract Magnetic Connection', '639 Hz Heart Magnet', 'Radiate Calm Charisma'],
    benefitLine: 'This Frequency Attracts Warmth, Harmony and Deep Connection',
    benefitVariants: [
      'This Frequency Attracts\nWarmth, Harmony and Connection',
      'Play 639 Hz to Open Your Heart\nand Magnetize Aligned People',
      'Heal Emotional Tension and\nRadiate Effortless Warmth',
    ],
    affirmations: ['Breathe slowly.\nOpen your heart.', 'I radiate warmth\nand attract aligned people.', 'Love and harmony flow\neffortlessly into my life.'],
    defaultMotif: 'zen-prism',
    defaultBeat: 'alpha',
    keyword: 'HEART',
  },
  {
    hz: 741,
    name: 'Laser Clarity Frequency',
    tagline: 'Cuts through noise & sharpens intuition',
    chakra: 'Throat · Vishuddha',
    color: '#34e7ff',
    accentColor: '#9863ff',
    claims: ['clears brain fog & overthinking', 'sharpens decisive clarity', 'unlocks bold self-expression', 'accelerates creative solutions'],
    bestFor: 'Deep work, speaking & big decisions',
    heroHook: 'Unlock Laser Mental Clarity',
    hookVariants: ['Unlock Laser Mental Clarity', 'Clear Brain Fog Instantly', '741 Hz Sharp Focus Tone'],
    benefitLine: 'This Frequency Clears Brain Fog and Sharpens Decisive Focus',
    benefitVariants: [
      'This Frequency Clears\nBrain Fog and Sharpens Focus',
      'Play 741 Hz to Cut Through Noise\nand Make Clear Decisions',
      'Silence Overthinking Loops and\nUnlock Bold Self-Expression',
    ],
    affirmations: ['Breathe slowly.\nClear the noise.', 'My thoughts are sharp,\ncalm and decisive.', 'I speak and act\nwith effortless clarity.'],
    defaultMotif: 'octagram',
    defaultBeat: 'alpha',
    keyword: 'CLARITY',
  },
  {
    hz: 777,
    name: 'Luck Frequency',
    tagline: 'Attracts lucky breaks, good news & wins all week',
    chakra: 'Cosmic Alignment',
    color: '#a78bfa',
    accentColor: '#f0cc80',
    claims: ['attracts unexpected good news', 'opens lucky timing & synchronicity', 'turns the week in your favor', 'magnetizes effortless wins'],
    bestFor: 'Starting your week & attracting lucky breaks',
    heroHook: 'Make This Your Luckiest Week',
    hookVariants: ['Make This Your Luckiest Week', '777 Hz Good News Frequency', 'Attract Lucky Breaks Fast'],
    benefitLine: 'This Frequency Brings Luck, Good News and Wins All Week',
    benefitVariants: [
      'This Frequency Brings\nLuck, Good News and Wins All Week',
      'Play 777 Hz to Align With\nLucky Timing and Unexpected Wins',
      'Open New Doors and Watch\nEverything Turn in Your Favor',
    ],
    affirmations: ['Breathe slowly.\nExpect good news.', 'Lucky timing and doors\nopen for me all week.', 'Everything is working\nin my favor right now.'],
    defaultMotif: 'octagram',
    defaultBeat: 'theta',
    keyword: 'LUCKY',
  },
  {
    hz: 852,
    name: 'Third Eye Awakening',
    tagline: 'Sharpens intuition & reveals hidden answers',
    chakra: 'Third Eye · Ajna',
    color: '#8b7dff',
    accentColor: '#34e7ff',
    claims: ['awakens sharp inner intuition', 'quiets surface mental chatter', 'reveals clear next moves', 'deepens visionary focus'],
    bestFor: 'Intuition, strategy & quiet meditation',
    heroHook: 'Awaken Sharp Intuition',
    hookVariants: ['Awaken Sharp Intuition', '852 Hz Third-Eye Clarity', 'See the Next Move Clearly'],
    benefitLine: 'This Frequency Awakens Deep Intuition, Insight and Clear Vision',
    benefitVariants: [
      'This Frequency Awakens\nDeep Intuition and Clear Vision',
      'Play 852 Hz to Quiet Chatter\nand Hear the Right Answers',
      'Unlock Deep Inner Knowing\nand Effortless Strategic Focus',
    ],
    affirmations: ['Breathe slowly.\nListen within.', 'I trust my intuition\nand see the path clearly.', 'The right answers arrive\nat the exact right time.'],
    defaultMotif: 'zen-prism',
    defaultBeat: 'theta',
    keyword: 'VISION',
  },
  {
    hz: 888,
    name: 'Abundance Frequency',
    tagline: 'Attracts wealth, recognition & financial flow',
    chakra: 'Abundance Field',
    color: '#f0cc80',
    accentColor: '#34e7ff',
    claims: ['attracts financial opportunities', 'magnetizes promotions & higher pay', 'locks in abundance mindset', 'multiplies momentum & wins'],
    bestFor: 'Wealth focus, career wins & daily abundance',
    heroHook: 'Money Magnet · 888 Hz',
    hookVariants: ['Money Magnet · 888 Hz', 'Get Promoted Fast', 'Attract Unexpected Abundance', '888 Hz Wealth Alignment'],
    benefitLine: 'This Frequency Attracts Wealth, Recognition and Higher Pay',
    benefitVariants: [
      'This Frequency Attracts\nWealth, Recognition and Higher Pay',
      'Play 888 Hz Daily to Magnetize\nNew Financial Opportunities',
      'Lock In Abundance Momentum\nand Multiply Your Wins',
    ],
    affirmations: ['Breathe slowly.\nSet your intention.', 'I am open to new\nfinancial opportunities.', 'I turn intention\ninto abundant results.'],
    defaultMotif: 'crown',
    defaultBeat: 'alpha',
    keyword: '888',
  },
  {
    hz: 963,
    name: 'Crown Awakening Frequency',
    tagline: 'Activates pure stillness, elevation & higher clarity',
    chakra: 'Crown · Sahasrara',
    color: '#d9a7ff',
    accentColor: '#34e7ff',
    claims: ['elevates your entire state', 'awakens spacious stillness', 'dissolves petty stress fast', 'connects you to peak awareness'],
    bestFor: 'Peak meditation & spiritual elevation',
    heroHook: 'Higher Consciousness Tone',
    hookVariants: ['Higher Consciousness Tone', '963 Hz Crown Elevation', 'Rise Above Every Stress'],
    benefitLine: 'This Frequency Elevates Your Energy Into Pure Stillness and Clarity',
    benefitVariants: [
      'This Frequency Elevates Your\nEnergy Into Pure Stillness',
      'Play 963 Hz to Dissolve Noise\nand Enter Peak Awareness',
      'Connect to Effortless Clarity\nand Spacious Inner Power',
    ],
    affirmations: ['Breathe slowly.\nRise above the noise.', 'I am connected to\nclarity, peace and expansion.', 'Everything aligns when\nI rest in stillness.'],
    defaultMotif: 'wealth-mandala',
    defaultBeat: 'theta',
    keyword: 'CROWN',
  },
];

export type ViralFrequencyStack = {
  id: string;
  title: string;
  template: 'frequency-loop' | 'vortex-affirmation';
  hz: number;
  secondaryHz: number;
  beat: 'delta' | 'theta' | 'alpha';
  motif: LoopMotifId;
  theme: BrandThemeId;
  kicker: string;
  hookText: string;
  benefitLine: string;
  affirmations: string[];
  ctaText: string;
  keyword: string;
};

export const VIRAL_FREQUENCY_STACKS: ViralFrequencyStack[] = [
  {
    id: 'billionaire-frequency',
    title: 'Billionaire Frequency · 528 + 888 Hz',
    template: 'frequency-loop',
    hz: 528,
    secondaryHz: 888,
    beat: 'theta',
    motif: 'wealth-mandala',
    theme: 'obsidian',
    kicker: '7Hz Theta Waves +\n528Hz + 888Hz Wealth Frequency',
    hookText: 'Billionaire Frequency',
    benefitLine: 'This Frequency Unlocks\nWealth, Confidence and Abundance',
    affirmations: [],
    ctaText: 'Save for later · Comment "WEALTH" to lock it in',
    keyword: 'WEALTH',
  },
  {
    id: 'luckiest-week-777',
    title: '777 Hz · Make This Your Luckiest Week',
    template: 'frequency-loop',
    hz: 777,
    secondaryHz: 0,
    beat: 'theta',
    motif: 'octagram',
    theme: 'cosmic',
    kicker: '7Hz Theta Waves +\n777Hz Luck Frequency',
    hookText: 'Make This Your Luckiest Week',
    benefitLine: 'This Frequency Brings\nLuck, Good News and Wins All Week',
    affirmations: [],
    ctaText: 'Save this & play whenever you need a win',
    keyword: 'LUCKY',
  },
  {
    id: 'promoted-fast-888',
    title: '888 Hz · Get Promoted Fast',
    template: 'frequency-loop',
    hz: 888,
    secondaryHz: 0,
    beat: 'alpha',
    motif: 'crown',
    theme: 'cosmic',
    kicker: '10Hz Alpha Waves +\n888Hz Abundance Frequency',
    hookText: 'Get Promoted Fast',
    benefitLine: 'This Frequency Attracts\nPromotion, Recognition and Higher Pay',
    affirmations: [],
    ctaText: 'Play this daily & watch what shows up',
    keyword: 'CROWN',
  },
  {
    id: 'money-magnet-vortex',
    title: 'Money Magnet · 888 Hz Vortex',
    template: 'vortex-affirmation',
    hz: 888,
    secondaryHz: 0,
    beat: 'theta',
    motif: 'wealth-mandala',
    theme: 'obsidian',
    kicker: 'ABUNDANCE AFFIRMATION',
    hookText: 'Money Magnet',
    benefitLine: 'Headphones on · Volume low',
    affirmations: [
      'Breathe slowly.\nSet your intention.',
      'I am open to new\nfinancial opportunities.',
      'I turn intention\ninto abundant action.',
      'Wealth flows to me\nwith calm certainty.',
    ],
    ctaText: 'Save this listening moment to return to later',
    keyword: 'MAGNET',
  },
];

export type BreathRhythmId = 'box' | '4-7-8' | 'coherent' | 'sigh';

export type BreathPhaseSpec = {
  kind: 'inhale' | 'hold-in' | 'exhale' | 'hold-out';
  label: string;
  seconds: number;
};

export type BreathRhythmSpec = {
  id: BreathRhythmId;
  title: string;
  subtitle: string;
  benefit: string;
  theme: BrandThemeId;
  pairedHz: number;
  phases: BreathPhaseSpec[];
  defaultCycles: number;
};

export const BREATH_RHYTHMS: Record<BreathRhythmId, BreathRhythmSpec> = {
  box: {
    id: 'box',
    title: 'Box Breathing · 4-4-4-4',
    subtitle: 'Four equal counts to steady focus & calm acute stress',
    benefit: 'Balances alertness and calm in under a minute',
    theme: 'cosmic',
    pairedHz: 528,
    phases: [
      { kind: 'inhale', label: 'INHALE', seconds: 4 },
      { kind: 'hold-in', label: 'HOLD', seconds: 4 },
      { kind: 'exhale', label: 'EXHALE', seconds: 4 },
      { kind: 'hold-out', label: 'HOLD', seconds: 4 },
    ],
    defaultCycles: 3,
  },
  '4-7-8': {
    id: '4-7-8',
    title: '4-7-8 Calm Breath',
    subtitle: 'Extended exhale timer for sleep & anxiety downshift',
    benefit: 'Activates the parasympathetic rest-and-digest response',
    theme: 'obsidian',
    pairedHz: 432,
    phases: [
      { kind: 'inhale', label: 'INHALE', seconds: 4 },
      { kind: 'hold-in', label: 'HOLD', seconds: 7 },
      { kind: 'exhale', label: 'EXHALE SLOWLY', seconds: 8 },
    ],
    defaultCycles: 3,
  },
  coherent: {
    id: 'coherent',
    title: 'Coherent Breath · 5-5',
    subtitle: 'Six breaths per minute for heart-rate coherence',
    benefit: 'Smooth, continuous rhythm with zero breath holds',
    theme: 'sanctuary',
    pairedHz: 639,
    phases: [
      { kind: 'inhale', label: 'INHALE', seconds: 5 },
      { kind: 'exhale', label: 'EXHALE', seconds: 5 },
    ],
    defaultCycles: 4,
  },
  sigh: {
    id: 'sigh',
    title: 'Physiological Sigh · 3-1-6',
    subtitle: 'Double inhale + long exhale for rapid nervous system relief',
    benefit: 'Fastest real-time tool to offload tension',
    theme: 'cosmic',
    pairedHz: 396,
    phases: [
      { kind: 'inhale', label: 'INHALE + TOP-OFF', seconds: 3 },
      { kind: 'hold-in', label: 'PAUSE', seconds: 1 },
      { kind: 'exhale', label: 'LONG EXHALE', seconds: 6 },
    ],
    defaultCycles: 4,
  },
};

export function breathRhythmCycleDuration(id: BreathRhythmId) {
  return BREATH_RHYTHMS[id].phases.reduce((sum, p) => sum + p.seconds, 0);
}

export type NumerologyPath = {
  number: number;
  archetype: string;
  tagline: string;
  excelsAt: string[];
  strugglesWith: string[];
  coreLesson: string;
  pairedHz: number;
  color: string;
};

export const NUMEROLOGY_PATHS: NumerologyPath[] = [
  {
    number: 1,
    archetype: 'The Pioneer',
    tagline: 'Independent builder & original thinker',
    excelsAt: ['leading from the front', 'starting from zero', 'decisive action', 'unshakable self-reliance'],
    strugglesWith: ['asking for help', 'impatience with slow pace', 'carrying everything alone'],
    coreLesson: 'True leadership includes *receiving* support, not doing it all alone.',
    pairedHz: 396,
    color: '#ff5a5f',
  },
  {
    number: 2,
    archetype: 'The Harmonizer',
    tagline: 'Intuitive peacemaker & quiet strategist',
    excelsAt: ['reading emotional rooms', 'deep loyalty & diplomacy', 'building lasting partnerships', 'healing tension'],
    strugglesWith: ['people-pleasing', 'absorbing others’ moods', 'hesitating on bold choices'],
    coreLesson: 'Your peace matters *just* as much as keeping everyone else comfortable.',
    pairedHz: 639,
    color: '#4be38a',
  },
  {
    number: 3,
    archetype: 'The Creator',
    tagline: 'Expressive communicator & magnetic catalyst',
    excelsAt: ['storytelling & expression', 'lifting the energy in a room', 'creative problem solving', 'seeing possibility'],
    strugglesWith: ['scattered focus', 'finishing what you start', 'hiding real feelings behind humor'],
    coreLesson: 'Channel your *expression* into one clear craft and watch it compound.',
    pairedHz: 741,
    color: '#34e7ff',
  },
  {
    number: 4,
    archetype: 'The Architect',
    tagline: 'Disciplined builder of lasting foundations',
    excelsAt: ['systems & consistency', 'turning chaos into order', 'unmatched reliability', 'long-term mastery'],
    strugglesWith: ['rigidity under change', 'overworking for safety', 'being overly self-critical'],
    coreLesson: 'Structure is meant to *free* you, not lock you inside a cage.',
    pairedHz: 174,
    color: '#e8c98e',
  },
  {
    number: 5,
    archetype: 'The Freedom Seeker',
    tagline: 'Adaptable explorer & catalyst of change',
    excelsAt: ['adapting fast to change', 'magnetism & communication', 'spotting new opportunities', 'living with curiosity'],
    strugglesWith: ['restlessness & boredom', 'avoiding routine', 'committing to one lane'],
    coreLesson: 'Discipline is not the enemy of *freedom* — it is what funds it.',
    pairedHz: 417,
    color: '#ff9642',
  },
  {
    number: 6,
    archetype: 'The Nurturer',
    tagline: 'Devoted protector, healer & aesthetic guide',
    excelsAt: ['creating warmth & beauty', 'fierce loyalty to loved ones', 'mentoring & guiding', 'steadying a home'],
    strugglesWith: ['over-responsibility', 'perfectionism', 'neglecting your own needs'],
    coreLesson: 'You cannot pour from an *empty* cup — guard your own rest first.',
    pairedHz: 639,
    color: '#5ce0a8',
  },
  {
    number: 7,
    archetype: 'The Seeker',
    tagline: 'Deep analyst, mystic & truth investigator',
    excelsAt: ['seeing beneath the surface', 'deep research & intuition', 'independent wisdom', 'calm solitude'],
    strugglesWith: ['overthinking & isolation', 'trusting easily', 'staying in your head'],
    coreLesson: 'Wisdom becomes real when you *share* it, not when you hide it.',
    pairedHz: 852,
    color: '#8b7dff',
  },
  {
    number: 8,
    archetype: 'The Powerhouse',
    tagline: 'Strategic manifestor of material & spiritual abundance',
    excelsAt: ['big-picture execution', 'building wealth & scale', 'resilience under pressure', 'commanding respect'],
    strugglesWith: ['control & burnout', 'tying worth to output', 'struggling to soften'],
    coreLesson: 'Real power is *calm* — it does not need to force every outcome.',
    pairedHz: 528,
    color: '#ffd859',
  },
  {
    number: 9,
    archetype: 'The Old Soul',
    tagline: 'Compassionate visionary & cycle completer',
    excelsAt: ['deep empathy & perspective', 'artistic & spiritual depth', 'inspiring large groups', 'seeing the bigger picture'],
    strugglesWith: ['holding onto the past', 'weak personal boundaries', 'feeling misunderstood'],
    coreLesson: 'Your gift grows when you *release* what has already run its course.',
    pairedHz: 963,
    color: '#d9a7ff',
  },
  {
    number: 11,
    archetype: 'The Intuitive Visionary',
    tagline: 'Master number · high sensitivity & illumination',
    excelsAt: ['uncanny intuition', 'inspiring others effortlessly', 'bridging logic & spirit', 'creative foresight'],
    strugglesWith: ['nervous system overwhelm', 'self-doubt', 'absorbing ambient stress'],
    coreLesson: 'Ground your *body* daily so your intuition stays clear, not anxious.',
    pairedHz: 852,
    color: '#a78bfa',
  },
  {
    number: 22,
    archetype: 'The Master Builder',
    tagline: 'Master number · turning huge visions into reality',
    excelsAt: ['scaling visionary ideas', 'practical leadership', 'building legacy systems', 'combining spirit & execution'],
    strugglesWith: ['crushing self-pressure', 'fear of failing big', 'impatience with small steps'],
    coreLesson: 'Build the *vision* one steady brick at a time.',
    pairedHz: 528,
    color: '#f0cc80',
  },
  {
    number: 33,
    archetype: 'The Master Teacher',
    tagline: 'Master number · uplifting through compassion & craft',
    excelsAt: ['healing through presence', 'creative teaching', 'unconditional warmth', 'elevating communities'],
    strugglesWith: ['martyrdom & burnout', 'carrying everyone’s pain', 'hiding your own needs'],
    coreLesson: 'Teach by *living* in peace, not by sacrificing yourself.',
    pairedHz: 963,
    color: '#f4a9ff',
  },
];
