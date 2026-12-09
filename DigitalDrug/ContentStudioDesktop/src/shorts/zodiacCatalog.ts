export type ZodiacSign = {
  id: string;
  name: string;
  symbol: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  dates: string;
  archetype: string;
  superpowers: string[];
  blindSpots: string[];
  coreTruth: string;
  pairedHz: number;
  color: string;
};

export const ZODIAC_SIGNS: ZodiacSign[] = [
  {
    id: 'aries', name: 'Aries', symbol: '♈', element: 'Fire', dates: 'Mar 21 – Apr 19', archetype: 'The Trailblazer',
    superpowers: ['fearless first-mover energy', 'contagious momentum', 'brutal honesty & courage', 'bouncing back twice as fast'],
    blindSpots: ['impatience with slow people', 'burning out at 100 mph', 'reacting before pausing'],
    coreTruth: 'Your *fire* is unstoppable the moment you pair it with calm patience.',
    pairedHz: 396, color: '#ff5a5f',
  },
  {
    id: 'taurus', name: 'Taurus', symbol: '♉', element: 'Earth', dates: 'Apr 20 – May 20', archetype: 'The Unshakable Builder',
    superpowers: ['rock-solid loyalty & grit', 'magnetism for luxury & wealth', 'calm presence in chaos', 'finishing what others quit'],
    blindSpots: ['holding grudges too long', 'resisting necessary change', 'staying in comfort zones'],
    coreTruth: 'When you *release* what is stagnant, abundance multiplies effortlessly.',
    pairedHz: 528, color: '#4be38a',
  },
  {
    id: 'gemini', name: 'Gemini', symbol: '♊', element: 'Air', dates: 'May 21 – Jun 20', archetype: 'The Quick-Minded Catalyst',
    superpowers: ['electric wit & communication', 'adapting to any room fast', 'connecting dots others miss', 'endless curiosity'],
    blindSpots: ['overthinking at 2 a.m.', 'splitting focus across 10 lanes', 'hiding real depth behind charm'],
    coreTruth: 'Quiet the *noise* for ten minutes a day and your brilliance sharpens.',
    pairedHz: 741, color: '#34e7ff',
  },
  {
    id: 'cancer', name: 'Cancer', symbol: '♋', element: 'Water', dates: 'Jun 21 – Jul 22', archetype: 'The Intuitive Protector',
    superpowers: ['uncanny emotional radar', 'fierce devotion & warmth', 'deep creative memory', 'making people feel truly seen'],
    blindSpots: ['absorbing everyone’s stress', 'retreating into your shell', 'expecting others to read minds'],
    coreTruth: 'Protect your *peace* with the same devotion you give everyone else.',
    pairedHz: 639, color: '#8b7dff',
  },
  {
    id: 'leo', name: 'Leo', symbol: '♌', element: 'Fire', dates: 'Jul 23 – Aug 22', archetype: 'The Radiant Leader',
    superpowers: ['natural spotlight magnetism', 'generous heart & loyalty', 'lifting everyone around you', 'bold creative vision'],
    blindSpots: ['taking silence personally', 'pride blocking vulnerability', 'needing applause to feel enough'],
    coreTruth: 'Your *light* shines brightest when you lead from calm self-certainty.',
    pairedHz: 528, color: '#ffd859',
  },
  {
    id: 'virgo', name: 'Virgo', symbol: '♍', element: 'Earth', dates: 'Aug 23 – Sep 22', archetype: 'The Master Alchemist',
    superpowers: ['razor-sharp pattern recognition', 'turning chaos into systems', 'quiet devotion & excellence', 'spotting every detail'],
    blindSpots: ['relentless inner critic', 'perfectionism causing delay', 'trying to fix everyone'],
    coreTruth: 'Done with *peace* beats perfect with exhaustion every single time.',
    pairedHz: 432, color: '#b6d2b1',
  },
  {
    id: 'libra', name: 'Libra', symbol: '♎', element: 'Air', dates: 'Sep 23 – Oct 22', archetype: 'The Magnetic Harmonizer',
    superpowers: ['effortless grace & diplomacy', 'elite eye for beauty & design', 'seeing every side clearly', 'attracting aligned allies'],
    blindSpots: ['indecision to keep the peace', 'people-pleasing at your expense', 'avoiding needed tension'],
    coreTruth: 'Choosing *yourself* cleanly creates the real harmony you crave.',
    pairedHz: 639, color: '#f4a9ff',
  },
  {
    id: 'scorpio', name: 'Scorpio', symbol: '♏', element: 'Water', dates: 'Oct 23 – Nov 21', archetype: 'The Deep Transformer',
    superpowers: ['x-ray intuition for truth', 'unbreakable willpower', 'magnetic intensity & loyalty', 'rising stronger from every ash'],
    blindSpots: ['guarding your heart too tightly', 'all-or-nothing control', 'testing people in silence'],
    coreTruth: 'Your *power* doubles when you trust your intuition without armor.',
    pairedHz: 852, color: '#a78bfa',
  },
  {
    id: 'sagittarius', name: 'Sagittarius', symbol: '♐', element: 'Fire', dates: 'Nov 22 – Dec 21', archetype: 'The Fearless Visionary',
    superpowers: ['boundless optimism & luck', 'big-picture wisdom', 'magnetic freedom energy', 'inspiring bold leaps'],
    blindSpots: ['restlessness with routine', 'blunt truth without cushioning', 'overcommitting to new quests'],
    coreTruth: 'Anchor your *vision* to one daily habit and watch it take flight.',
    pairedHz: 777, color: '#ff9642',
  },
  {
    id: 'capricorn', name: 'Capricorn', symbol: '♑', element: 'Earth', dates: 'Dec 22 – Jan 19', archetype: 'The Empire Builder',
    superpowers: ['relentless long-term discipline', 'calm command under pressure', 'turning vision into wealth', 'aging like fine wine'],
    blindSpots: ['carrying the world alone', 'tying worth to achievement', 'forgetting to enjoy the climb'],
    coreTruth: 'Rest is not losing *momentum* — it is how empires stay standing.',
    pairedHz: 888, color: '#e8c98e',
  },
  {
    id: 'aquarius', name: 'Aquarius', symbol: '♒', element: 'Air', dates: 'Jan 20 – Feb 18', archetype: 'The Future Architect',
    superpowers: ['original genius thinking', 'seeing trends years early', 'unshakable independence', 'elevating entire communities'],
    blindSpots: ['detaching when things get deep', 'feeling like an outsider', 'living purely in the intellect'],
    coreTruth: 'Drop out of your *head* and into your body — your vision needs both.',
    pairedHz: 963, color: '#34e7ff',
  },
  {
    id: 'pisces', name: 'Pisces', symbol: '♓', element: 'Water', dates: 'Feb 19 – Mar 20', archetype: 'The Mystic Dreamer',
    superpowers: ['deep spiritual & artistic flow', 'boundless empathy', 'vivid intuition & dreams', 'healing presence in any room'],
    blindSpots: ['absorbing others’ heaviness', 'escaping into daydreaming', 'blurred personal boundaries'],
    coreTruth: 'Protect your *energy* first so your gift flows clean and bright.',
    pairedHz: 963, color: '#d9a7ff',
  },
];

export type MoonPhaseSpec = {
  id: 'new-moon' | 'first-quarter' | 'full-moon' | 'waning-release';
  name: string;
  tagline: string;
  ritualSteps: string[];
  closingLine: string;
  pairedHz: number;
};

export const MOON_PHASES: MoonPhaseSpec[] = [
  {
    id: 'new-moon',
    name: 'New Moon Intention Reset',
    tagline: 'Plant one clear seed before the next 28-day cycle builds',
    ritualSteps: ['clear 5 minutes of silence', 'write 1 bold intention', 'feel it already done', 'take 1 calm step tomorrow'],
    closingLine: 'What you plant in *stillness* tonight shapes the entire month.',
    pairedHz: 528,
  },
  {
    id: 'first-quarter',
    name: 'First Quarter Momentum Shift',
    tagline: 'Turn quiet intention into decisive, aligned action',
    ritualSteps: ['drop 1 distraction today', 'commit to your top move', 'breathe through friction', 'keep momentum steady'],
    closingLine: 'Clarity grows when you *move*, not when you wait for perfect.',
    pairedHz: 741,
  },
  {
    id: 'full-moon',
    name: 'Full Moon Energy Release',
    tagline: 'Peak illumination — release heavy noise & claim your wins',
    ritualSteps: ['name what drained you', 'exhale it completely', 'celebrate 3 real wins', 'sleep in 432 Hz peace'],
    closingLine: 'Release what is *heavy* so new abundance has room to land.',
    pairedHz: 963,
  },
  {
    id: 'waning-release',
    name: 'Waning Moon Deep Rest',
    tagline: 'Slow down, declutter your mind & restore your nervous system',
    ritualSteps: ['silence notifications early', 'lengthen every exhale', 'forgive one lingering weight', 'rest without guilt'],
    closingLine: 'Deep *rest* is the quiet reset before your next breakthrough.',
    pairedHz: 432,
  },
];

export type FrequencyComparePair = {
  id: string;
  title: string;
  hzA: number;
  labelA: string;
  hzB: number;
  labelB: string;
  hook: string;
  question: string;
};

export const FREQUENCY_COMPARE_PAIRS: FrequencyComparePair[] = [
  {
    id: '440-vs-432',
    title: '440 Hz vs 432 Hz · Hear the Difference',
    hzA: 440,
    labelA: 'Standard Tuning',
    hzB: 432,
    labelB: 'Natural Harmony',
    hook: '440 Hz vs 432 Hz\nCan You Hear the Shift?',
    question: 'Which felt calmer? Comment 440 or 432',
  },
  {
    id: '396-vs-528',
    title: '396 Hz vs 528 Hz · Release vs Miracle',
    hzA: 396,
    labelA: 'Fear Clearing',
    hzB: 528,
    labelB: 'Miracle Tone',
    hook: '396 Hz vs 528 Hz\nFeel the Shift in Your Chest',
    question: 'Which one hit harder? Comment 396 or 528',
  },
  {
    id: '528-vs-888',
    title: '528 Hz vs 888 Hz · Miracle vs Abundance',
    hzA: 528,
    labelA: 'Transformation',
    hzB: 888,
    labelB: 'Abundance Flow',
    hook: '528 Hz vs 888 Hz\nWhich Energy Do You Need?',
    question: 'Comment 528 or 888 to claim yours',
  },
  {
    id: '432-vs-963',
    title: '432 Hz vs 963 Hz · Grounded vs Crown',
    hzA: 432,
    labelA: 'Deep Peace',
    hzB: 963,
    labelB: 'Crown Awakening',
    hook: '432 Hz vs 963 Hz\nClose Your Eyes & Listen',
    question: 'Which resonated more? Comment 432 or 963',
  },
];
