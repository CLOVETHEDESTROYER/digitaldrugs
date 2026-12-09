import type { BrandThemeId } from './brandTheme.ts';
import {
  BREATH_RHYTHMS,
  breathRhythmCycleDuration,
  FREQUENCY_PROFILES,
  NUMEROLOGY_PATHS,
  VIRAL_FREQUENCY_STACKS,
  type BreathRhythmId,
  type LoopMotifId,
} from './contentCatalog.ts';
import { FREQUENCY_COMPARE_PAIRS, MOON_PHASES, ZODIAC_SIGNS } from './zodiacCatalog.ts';
import { explainerTotal, parseExplainerScript } from './explainer/script.ts';
import type { ShortProject, ShortTemplateId } from './model.ts';

export type ContentPillarId = 'nervous-system' | 'frequency' | 'breath' | 'mindset';
export type ScriptTone = 'scientific' | 'calm' | 'bold';

export type ScriptGeneratorInput = {
  topic: string;
  template: ShortTemplateId;
  pillar: ContentPillarId;
  duration: number;
  tone: ScriptTone;
};

export type GeneratedShortDraft = {
  title: string;
  subtitle: string;
  template: ShortTemplateId;
  duration: number;
  theme: BrandThemeId;
  beat: ShortProject['beat'];
  nature: string;
  captionStyle: ShortProject['captionStyle'];
  hookText: string;
  ctaText: string;
  ctaSubtext: string;
  endQuestion: string;
  endPrompt: string;
  script: string;
  voiceover: string;
  customToneHz?: number;
  secondaryToneHz?: number;
  loopMotif?: LoopMotifId;
  breathRhythm?: BreathRhythmId;
  breathCycles?: number;
};

export const CONTENT_PILLARS: { id: ContentPillarId; label: string; theme: BrandThemeId; beat: ShortProject['beat']; nature: string }[] = [
  { id: 'nervous-system', label: 'Nervous System & Science', theme: 'obsidian', beat: 'alpha', nature: '' },
  { id: 'frequency', label: 'Frequency & Resonance', theme: 'obsidian', beat: 'theta', nature: '' },
  { id: 'breath', label: 'Breath & Somatic Reset', theme: 'cosmic', beat: 'theta', nature: 'forest' },
  { id: 'mindset', label: 'Mindset & Subconscious', theme: 'sanctuary', beat: 'alpha', nature: 'ocean' },
];

export const IDEA_SPARKS: { topic: string; template: ShortTemplateId; pillar: ContentPillarId; duration: number }[] = [
  { topic: 'Why your nervous system fights calm', template: 'explainer', pillar: 'nervous-system', duration: 40 },
  { topic: 'How to tune your morning frequency in 30 seconds', template: 'explainer', pillar: 'frequency', duration: 35 },
  { topic: 'The 4-step reset for an overthinking mind', template: 'explainer', pillar: 'mindset', duration: 40 },
  { topic: 'From inner noise to coherent signal', template: 'explainer', pillar: 'frequency', duration: 35 },
  { topic: 'Can you hold your breath through all 7 chakras?', template: 'breath-challenge', pillar: 'breath', duration: 60 },
  { topic: '35-second vagus nerve exhale reset', template: 'breath-challenge', pillar: 'nervous-system', duration: 35 },
  { topic: '7 sounds to quiet an anxious mind', template: 'frequency-spine', pillar: 'frequency', duration: 24 },
  { topic: '396 Hz to 963 Hz — feel where each sound lands', template: 'frequency-spine', pillar: 'breath', duration: 28 },
];

function cleanTopic(raw: string) {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 120) || 'How to steady your frequency';
}

function accentLastImportantWord(text: string) {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return `*${text.trim()}*`;
  const idx = words.length - 1;
  const clean = words[idx].replace(/[?.!,]+$/, '');
  const punct = words[idx].slice(clean.length);
  words[idx] = `*${clean}*${punct}`;
  return words.join(' ');
}

function ctaKeywordFor(pillar: ContentPillarId) {
  if (pillar === 'frequency') return 'TUNED';
  if (pillar === 'nervous-system') return 'CALM';
  if (pillar === 'breath') return 'BREATHE';
  return 'RESET';
}

/** Strips scene headers and accent markers to produce clean spoken narration text. */
export function extractVoiceoverFromScript(script: string): string {
  return script
    .replace(/\r/g, '')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('>') && !l.startsWith('//'))
    .map(l => l.replace(/\*/g, ''))
    .join(' ');
}

function buildExplainerScenes(topic: string, pillar: ContentPillarId, duration: number, tone: ScriptTone): string {
  const shortTopic = topic.replace(/[?.!]+$/, '');
  const keyword = ctaKeywordFor(pillar);
  const scale = Math.max(0.6, Math.min(1.8, duration / 40));
  const sec = (base: number) => `${Math.max(3, Math.round(base * scale * 2) / 2)}s`;

  if (pillar === 'nervous-system') {
    return [
      `> magnifier | blueprint | fig. 1 — the loop | ${sec(6)} | transition=fade`,
      `${shortTopic}. Your brain treats *familiarity* as safety — even when it is chaos.`,
      '',
      `> scale | charcoal | fig. 2 — baseline | value=220 | ${sec(7)} | transition=slide`,
      `When stress stays high, *calm* can feel unfamiliar at first.`,
      '',
      `> figure | charcoal | fig. 3 — the body | ${sec(6)} | transition=zoom`,
      `You don't think your way out. You *signal* safety through the body.`,
      '',
      `> checklist | chalkboard | the daily signal | items=drop your shoulders;slow the exhale;soften your gaze;stay 30 seconds | ${sec(8)} | transition=iris`,
      `Four quiet cues tell the *vagus nerve* the threat has passed.`,
      '',
      `> wave | blueprint | noise to signal | ${sec(7)} | transition=whip`,
      `Within breaths, scattered *noise* settles into a steady wave.`,
      '',
      `> statement | kraft | remember this | ${sec(6)} | transition=fade`,
      tone === 'bold'
        ? `Calm is not a mood. It is a *trained* baseline. Comment "${keyword}".`
        : `Calm is a *practiced* signal. Give your body thirty seconds to hear it.`,
    ].join('\n');
  }

  if (pillar === 'frequency') {
    return [
      `> fork | charcoal | fig. 1 — resonance | ${sec(6)} | transition=fade`,
      `${shortTopic}. Like a tuning fork, your attention sets the *tone*.`,
      '',
      `> scale | charcoal | fig. 2 — emotional scale | value=540 | ${sec(7)} | transition=slide`,
      `Fear pulls the dial *down*. Coherence and gratitude pull it *up*.`,
      '',
      `> oscilloscope | blueprint | fig. 3 — coherence | ${sec(7)} | transition=zoom`,
      `When breath and focus align, competing waves lock into *one* clean line.`,
      '',
      `> checklist | chalkboard | how to tune | items=name one gratitude;lengthen the exhale;hold the feeling;speak from it | ${sec(8)} | transition=iris`,
      `Four steps every morning before you check a *single* screen.`,
      '',
      `> figure | charcoal | fig. 4 — the anchor | ${sec(6)} | transition=whip`,
      `Hold the *frequency* in your chest until the room feels lighter.`,
      '',
      `> statement | kraft | tuned. | ${sec(6)} | transition=fade`,
      `What you practice *consistently* becomes your default state.`,
    ].join('\n');
  }

  if (pillar === 'breath') {
    return [
      `> figure | charcoal | fig. 1 — the anchor | ${sec(6)} | transition=fade`,
      `${shortTopic}. Start by letting your *shoulders* drop an inch.`,
      '',
      `> wave | blueprint | fig. 2 — the rhythm | ${sec(7)} | transition=slide`,
      `A slow exhale is the *fastest* brake pedal your nervous system has.`,
      '',
      `> checklist | chalkboard | 3-cycle reset | items=inhale 4 seconds;soft hold 4 seconds;exhale 7 seconds | ${sec(8)} | transition=zoom`,
      `Three cycles change your *heart-rate* rhythm in real time.`,
      '',
      `> magnifier | blueprint | why it works | ${sec(7)} | transition=iris`,
      `Longer exhales tell the *brainstem* there is nothing to run from.`,
      '',
      `> oscilloscope | blueprint | settled. | ${sec(6)} | transition=whip`,
      `Notice how the static turns into a *steady* signal.`,
      '',
      `> statement | kraft | save this | ${sec(6)} | transition=fade`,
      `Save this for the next moment your mind starts *racing*.`,
    ].join('\n');
  }

  // mindset
  return [
    `> statement | kraft | start here | ${sec(6)} | transition=fade`,
    `${shortTopic}. Most people try to *force* a new result with an old state.`,
    '',
    `> fork | charcoal | fig. 1 — the broadcast | ${sec(6)} | transition=slide`,
    `Every habit is a *broadcast* you repeat without noticing.`,
    '',
    `> scale | charcoal | fig. 2 — the shift | value=600 | ${sec(7)} | transition=zoom`,
    `Move from *urgency* to certainty, and your decisions change automatically.`,
    '',
    `> checklist | chalkboard | morning protocol | items=quiet for 60s;choose one intention;feel it as done;take one calm step | ${sec(8)} | transition=iris`,
    `Keep it *simple* enough that you never skip a day.`,
    '',
    `> wave | blueprint | coherence | ${sec(7)} | transition=whip`,
    `Clarity is what happens when mental *noise* drops away.`,
    '',
    `> figure | charcoal | tuned. | ${sec(6)} | transition=fade`,
    `Carry the *state* first. Let the outcome catch up.`,
  ].join('\n');
}

/** Deterministic offline Shorts script generator (requires zero network or API keys). */
export function generateShortDraft(input: ScriptGeneratorInput): GeneratedShortDraft {
  const topic = cleanTopic(input.topic);
  const pillarSpec = CONTENT_PILLARS.find(p => p.id === input.pillar) ?? CONTENT_PILLARS[0];
  const keyword = ctaKeywordFor(input.pillar);
  const duration = Math.min(90, Math.max(15, Math.round(input.duration)));

  if (input.template === 'explainer') {
    const script = buildExplainerScenes(topic, input.pillar, duration, input.tone);
    const scenes = parseExplainerScript(script);
    const actualDuration = Math.max(15, Math.round(explainerTotal(scenes)));
    const hook = accentLastImportantWord(topic);
    return {
      title: topic,
      subtitle: `${pillarSpec.label} · ${scenes.length} scenes`,
      template: 'explainer',
      duration: actualDuration,
      theme: pillarSpec.theme,
      beat: pillarSpec.beat,
      nature: pillarSpec.nature,
      captionStyle: 'pill',
      hookText: hook,
      ctaText: `Comment "${keyword}" for the full practice`,
      ctaSubtext: 'ZenWave · Daily Reset',
      endQuestion: '',
      endPrompt: '',
      script,
      voiceover: extractVoiceoverFromScript(script),
    };
  }

  if (input.template === 'breath-challenge') {
    return {
      title: topic,
      subtitle: `${duration}s guided breath hold · ${pillarSpec.label}`,
      template: 'breath-challenge',
      duration,
      theme: pillarSpec.theme === 'obsidian' ? 'cosmic' : pillarSpec.theme,
      beat: pillarSpec.beat,
      nature: pillarSpec.nature || 'forest',
      captionStyle: 'editorial',
      hookText: topic.toUpperCase().includes('?') ? accentLastImportantWord(topic.toUpperCase()) : `${accentLastImportantWord(topic.toUpperCase())}`,
      ctaText: 'Breathe in. Hold gently. Follow the rising light.',
      ctaSubtext: `${duration}s Breath Challenge`,
      endQuestion: 'Which chakra did you reach?',
      endPrompt: 'Comment 1 to 7',
      script: '',
      voiceover: `Breathe in fully. Hold gently and follow the light as it rises. ${topic}. Exhale slowly.`,
    };
  }

  if (input.template === 'frequency-spine') {
    return {
      title: topic,
      subtitle: `${duration}s 7-chakra frequency ladder`,
      template: 'frequency-spine',
      duration,
      theme: 'obsidian',
      beat: 'theta',
      nature: '',
      captionStyle: 'editorial',
      hookText: `${accentLastImportantWord(topic)}\n*slowly*, with me.`,
      ctaText: `Comment "${keyword}" for the full sound`,
      ctaSubtext: '7 Chakra Frequencies · ZenWave',
      endQuestion: '',
      endPrompt: '',
      script: '',
      voiceover: `${topic}. Listen slowly as each frequency rises from root to crown.`,
    };
  }

  if (input.template === 'breath-timer') {
    return buildBreathTimerShort('box', 3, topic);
  }
  if (input.template === 'frequency-loop') {
    return buildFrequencyShort(777, 'frequency-loop', 0, topic);
  }
  if (input.template === 'vortex-affirmation') {
    return buildFrequencyShort(888, 'vortex-affirmation', 0, topic);
  }

  if (input.template === 'frequency-compare') {
    return buildFrequencyCompareShort('440-vs-432');
  }

  // sacred-short
  return {
    title: topic,
    subtitle: `${duration}s mantra & sacred geometry short`,
    template: 'sacred-short',
    duration,
    theme: pillarSpec.theme,
    beat: pillarSpec.beat,
    nature: pillarSpec.nature,
    captionStyle: 'pill',
    hookText: accentLastImportantWord(topic),
    ctaText: `Comment "${keyword}" for the full track`,
    ctaSubtext: 'ZenWave Audio',
    endQuestion: '',
    endPrompt: '',
    script: '',
    voiceover: topic,
  };
}

/** Parses AI-generated JSON (even if wrapped in markdown fences) and falls back safely. */
export function parseAiShortDraft(raw: string, input: ScriptGeneratorInput): GeneratedShortDraft {
  const fallback = generateShortDraft(input);
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    throw new Error('The AI response was not valid JSON. Try generating again.');
  }
  const str = (key: string, max: number, def: string) =>
    typeof parsed[key] === 'string' && parsed[key].trim() ? parsed[key].trim().slice(0, max) : def;

  const script = str('script', 8000, fallback.script);
  const scenes = input.template === 'explainer' ? parseExplainerScript(script) : [];
  const duration = scenes.length ? Math.max(7, Math.min(180, Math.round(explainerTotal(scenes)))) : fallback.duration;
  const voiceover = str('voiceover', 4000, script ? extractVoiceoverFromScript(script) : fallback.voiceover);

  return {
    ...fallback,
    title: str('title', 120, fallback.title),
    hookText: str('hookText', 200, fallback.hookText),
    ctaText: str('ctaText', 200, fallback.ctaText),
    ctaSubtext: str('ctaSubtext', 120, fallback.ctaSubtext),
    endQuestion: str('endQuestion', 160, fallback.endQuestion),
    endPrompt: str('endPrompt', 160, fallback.endPrompt),
    script: scenes.length ? script : fallback.script,
    voiceover,
    duration,
  };
}

/** Builds a bold, direct Sound Frequency Short in Cosmic Hook, Binaural Vortex, or Explainer format. */
export function buildFrequencyShort(
  hz: number,
  format: 'frequency-loop' | 'vortex-affirmation' | 'explainer' | 'overview' | 'benefits' | 'ritual' = 'frequency-loop',
  secondaryHz = 0,
  customHook?: string,
): GeneratedShortDraft {
  const profile = FREQUENCY_PROFILES.find(f => f.hz === hz) ?? FREQUENCY_PROFILES[5]; // default 528 Hz
  const beatLabel = profile.defaultBeat === 'delta' ? '3Hz Delta Waves' : profile.defaultBeat === 'alpha' ? '10Hz Alpha Waves' : '7Hz Theta Waves';
  const hzStack = secondaryHz > 0 && secondaryHz !== profile.hz ? `${profile.hz}Hz + ${secondaryHz}Hz` : `${profile.hz}Hz`;

  if (format === 'frequency-loop') {
    return {
      title: `${hzStack} · ${customHook || profile.heroHook}`,
      subtitle: `${profile.tagline} · Cosmic Frequency Hook`,
      template: 'frequency-loop',
      duration: 24,
      theme: profile.hz === 777 || profile.hz === 888 ? 'cosmic' : 'obsidian',
      beat: profile.defaultBeat,
      nature: '',
      captionStyle: 'editorial',
      hookText: customHook || profile.heroHook,
      ctaText: profile.benefitLine,
      ctaSubtext: `${beatLabel} +\n${hzStack} ${profile.name}`,
      endQuestion: '',
      endPrompt: '',
      script: '',
      voiceover: `${customHook || profile.heroHook}. ${profile.benefitLine.replace(/\n/g, ' ')}.`,
      customToneHz: profile.hz,
      secondaryToneHz: secondaryHz > 0 && secondaryHz !== profile.hz ? secondaryHz : 0,
      loopMotif: profile.defaultMotif,
    };
  }

  if (format === 'vortex-affirmation') {
    const slides = profile.affirmations.join('\n\n');
    return {
      title: `${profile.hz} Hz · ${customHook || profile.name}`,
      subtitle: `Minimalist golden vortex + cycling affirmations · ${hzStack}`,
      template: 'vortex-affirmation',
      duration: 24,
      theme: 'obsidian',
      beat: profile.defaultBeat,
      nature: '',
      captionStyle: 'editorial',
      hookText: customHook || profile.heroHook,
      ctaText: 'Headphones on · Volume low',
      ctaSubtext: `${profile.name.toUpperCase()} AFFIRMATION`,
      endQuestion: '',
      endPrompt: '',
      script: slides,
      voiceover: profile.affirmations.map(s => s.replace(/\n/g, ' ')).join(' '),
      customToneHz: profile.hz,
      secondaryToneHz: secondaryHz > 0 && secondaryHz !== profile.hz ? secondaryHz : 0,
      loopMotif: profile.defaultMotif,
    };
  }

  const items = profile.claims.join(';');
  const script = [
    `> fork | charcoal | ${hzStack} — ${profile.name.toLowerCase()} | 6s | transition=fade`,
    `Turn your sound *up*. You are listening to *${hzStack}* — ${profile.name}.`,
    '',
    `> oscilloscope | blueprint | ${profile.chakra.toLowerCase()} | 7s | transition=slide`,
    `${profile.tagline}. Let this frequency reset your entire *energy*.`,
    '',
    `> checklist | chalkboard | what ${profile.hz} Hz unlocks | items=${items} | 8s | transition=zoom`,
    `Play *${hzStack}* daily for *${profile.bestFor.toLowerCase()}*.`,
    '',
    `> figure | charcoal | feel it now | 6s | transition=iris`,
    `Drop your shoulders and let *${profile.hz} Hz* lock in for thirty seconds.`,
    '',
    `> statement | kraft | ${hzStack} · ZenWave | 6s | transition=fade`,
    `Save this sound and comment "${profile.keyword}" for the full track.`,
  ].join('\n');

  const scenes = parseExplainerScript(script);
  return {
    title: `${hzStack} · ${profile.name}`,
    subtitle: `${profile.tagline} · paired with live ${hzStack} harmonic tone`,
    template: 'explainer',
    duration: Math.max(15, Math.round(explainerTotal(scenes))),
    theme: 'obsidian',
    beat: profile.defaultBeat,
    nature: '',
    captionStyle: 'pill',
    hookText: customHook || profile.heroHook,
    ctaText: `Comment "${profile.keyword}" for the full ${profile.hz} Hz track`,
    ctaSubtext: `${hzStack} · ${profile.chakra}`,
    endQuestion: '',
    endPrompt: '',
    script,
    voiceover: extractVoiceoverFromScript(script),
    customToneHz: profile.hz,
    secondaryToneHz: secondaryHz > 0 && secondaryHz !== profile.hz ? secondaryHz : 0,
    loopMotif: profile.defaultMotif,
  };
}

/** Builds a one-click viral stacked frequency Short (Billionaire Frequency, 777Hz Luck, Money Magnet, etc.). */
export function buildViralStackShort(stackId: string): GeneratedShortDraft {
  const stack = VIRAL_FREQUENCY_STACKS.find(s => s.id === stackId) ?? VIRAL_FREQUENCY_STACKS[0];
  const script = stack.affirmations.join('\n\n');
  return {
    title: stack.title,
    subtitle: `${stack.kicker.replace(/\n/g, ' ')} · ZenWave`,
    template: stack.template,
    duration: 24,
    theme: stack.theme,
    beat: stack.beat,
    nature: '',
    captionStyle: 'editorial',
    hookText: stack.hookText,
    ctaText: stack.template === 'vortex-affirmation' ? stack.benefitLine : stack.benefitLine,
    ctaSubtext: stack.kicker,
    endQuestion: '',
    endPrompt: '',
    script,
    voiceover: stack.affirmations.length ? stack.affirmations.map(s => s.replace(/\n/g, ' ')).join(' ') : `${stack.hookText}. ${stack.benefitLine.replace(/\n/g, ' ')}.`,
    customToneHz: stack.hz,
    secondaryToneHz: stack.secondaryHz,
    loopMotif: stack.motif,
  };
}

/** Builds a real-time guided breathing timer Short with exact phase countdowns. */
export function buildBreathTimerShort(rhythmId: BreathRhythmId, cycles?: number, customHook?: string): GeneratedShortDraft {
  const rhythm = BREATH_RHYTHMS[rhythmId] ?? BREATH_RHYTHMS.box;
  const count = Math.max(1, Math.min(8, Math.round(cycles ?? rhythm.defaultCycles)));
  const duration = breathRhythmCycleDuration(rhythm.id) * count;
  const phaseSummary = rhythm.phases.map(p => `${p.seconds}s ${p.label.toLowerCase()}`).join(', ');
  return {
    title: `${rhythm.title} (${count} Cycles)`,
    subtitle: `${rhythm.subtitle} · ${duration}s real-time timer`,
    template: 'breath-timer',
    duration,
    theme: rhythm.theme,
    beat: 'theta',
    nature: rhythm.id === '4-7-8' ? 'ocean' : 'forest',
    captionStyle: 'editorial',
    hookText: customHook || `Follow this *real-time* ${rhythm.title.split('·')[0].trim()}`,
    ctaText: rhythm.benefit,
    ctaSubtext: rhythm.title,
    endQuestion: 'Notice your shoulders drop?',
    endPrompt: 'Save this timer & comment "CALM" if you finished',
    script: '',
    voiceover: `${rhythm.title}. ${count} cycles: ${phaseSummary}. Follow the real-time timer on screen.`,
    customToneHz: rhythm.pairedHz,
    breathRhythm: rhythm.id,
    breathCycles: count,
  };
}

/** Builds a Numerology Life Path explainer Short (excels at, struggles with & core lesson). */
export function buildNumerologyShort(lifePath: number, focus: 'full' | 'strengths' | 'shadow' = 'full'): GeneratedShortDraft {
  const path = NUMEROLOGY_PATHS.find(p => p.number === lifePath) ?? NUMEROLOGY_PATHS[8]; // default Life Path 9
  const excels = path.excelsAt.join(';');
  const struggles = path.strugglesWith.join(';');

  const script =
    focus === 'strengths'
      ? [
          `> statement | kraft | numerology · life path ${path.number} | 6s | transition=fade`,
          `What a Life Path *${path.number}* (${path.archetype}) naturally excels at.`,
          '',
          `> checklist | chalkboard | natural strengths | items=${excels} | 9s | transition=slide`,
          `${path.tagline}. These four traits come *effortlessly* to a ${path.number}.`,
          '',
          `> figure | charcoal | your edge | 6s | transition=zoom`,
          `When a *${path.number}* stays grounded, people feel it before they speak.`,
          '',
          `> statement | kraft | life path ${path.number} | 6s | transition=fade`,
          `${path.coreLesson}`,
        ].join('\n')
      : focus === 'shadow'
      ? [
          `> magnifier | blueprint | life path ${path.number} · blind spots | 6s | transition=fade`,
          `The hidden traps every Life Path *${path.number}* has to outgrow.`,
          '',
          `> checklist | chalkboard | struggles with | items=${struggles} | 9s | transition=slide`,
          `Even *${path.archetype}* gets tripped up when their gift goes into overdrive.`,
          '',
          `> wave | blueprint | back to balance | 7s | transition=iris`,
          `Awareness turns a *blind spot* into your cleanest source of clarity.`,
          '',
          `> statement | kraft | core lesson | 6s | transition=fade`,
          `${path.coreLesson}`,
        ].join('\n')
      : [
          `> statement | kraft | numerology · life path ${path.number} | 6s | transition=fade`,
          `Life Path *${path.number}* — ${path.archetype}. What they excel at, and what trips them up.`,
          '',
          `> checklist | chalkboard | excels at | items=${excels} | 8s | transition=slide`,
          `${path.tagline}. A *${path.number}* shines brightest in these four lanes.`,
          '',
          `> magnifier | blueprint | struggles with | 7s | transition=zoom`,
          `Where they struggle: *${path.strugglesWith[0]}*, ${path.strugglesWith.slice(1).join(', ')}.`,
          '',
          `> figure | charcoal | how to balance it | 6s | transition=iris`,
          `Paired with *${path.pairedHz} Hz* to steady your energy and stay centered.`,
          '',
          `> statement | kraft | life path ${path.number} lesson | 6s | transition=fade`,
          `${path.coreLesson}`,
        ].join('\n');

  const scenes = parseExplainerScript(script);
  return {
    title: `Life Path ${path.number} · ${path.archetype}`,
    subtitle: `Numerology breakdown · strengths, blind spots & ${path.pairedHz} Hz tone`,
    template: 'explainer',
    duration: Math.max(15, Math.round(explainerTotal(scenes))),
    theme: 'obsidian',
    beat: 'off',
    nature: '',
    captionStyle: 'pill',
    hookText: `Life Path *${path.number}* — ${focus === 'strengths' ? 'what they excel at' : focus === 'shadow' ? 'hidden blind spots' : 'strengths & shadow'}`,
    ctaText: `Comment your Life Path number for yours next`,
    ctaSubtext: `Life Path ${path.number} · ${path.pairedHz} Hz`,
    endQuestion: '',
    endPrompt: '',
    script,
    voiceover: extractVoiceoverFromScript(script),
    customToneHz: path.pairedHz,
  };
}

/** Builds a "Hear the Difference" live A/B frequency comparison Short. */
export function buildFrequencyCompareShort(pairId: string): GeneratedShortDraft {
  const pair = FREQUENCY_COMPARE_PAIRS.find(p => p.id === pairId) ?? FREQUENCY_COMPARE_PAIRS[0];
  return {
    title: pair.title,
    subtitle: `Live A/B audio crossfade · ${pair.hzA} Hz → ${pair.hzB} Hz`,
    template: 'frequency-compare',
    duration: 24,
    theme: 'obsidian',
    beat: 'off',
    nature: '',
    captionStyle: 'editorial',
    hookText: pair.hook,
    ctaText: pair.question,
    ctaSubtext: 'Headphones recommended · Live A/B Test',
    endQuestion: '',
    endPrompt: '',
    script: '',
    voiceover: `${pair.hzA} hertz versus ${pair.hzB} hertz. Close your eyes and feel the shift when the frequency switches.`,
    customToneHz: pair.hzA,
    secondaryToneHz: pair.hzB,
  };
}

/** Builds a Zodiac Sign breakdown explainer Short (Superpowers, Blind Spots & Core Truth). */
export function buildZodiacShort(signId: string, focus: 'full' | 'superpowers' | 'blindspots' = 'full'): GeneratedShortDraft {
  const sign = ZODIAC_SIGNS.find(s => s.id === signId) ?? ZODIAC_SIGNS[7]; // Scorpio default
  const powers = sign.superpowers.join(';');
  const shadows = sign.blindSpots.join(';');
  const script =
    focus === 'superpowers'
      ? [
          `> statement | kraft | ${sign.symbol} ${sign.name.toLowerCase()} · ${sign.element.toLowerCase()} | 6s | transition=fade`,
          `What *${sign.name}* (${sign.archetype}) naturally dominates at.`,
          '',
          `> checklist | chalkboard | ${sign.name} superpowers | items=${powers} | 9s | transition=slide`,
          `Nobody matches a *${sign.name}* when they are locked into their element.`,
          '',
          `> figure | charcoal | ${sign.pairedHz} Hz alignment | 6s | transition=iris`,
          `Paired with *${sign.pairedHz} Hz* to amplify ${sign.name}’s natural frequency.`,
          '',
          `> statement | kraft | ${sign.symbol} ${sign.name} truth | 6s | transition=fade`,
          `${sign.coreTruth}`,
        ].join('\n')
      : focus === 'blindspots'
      ? [
          `> magnifier | blueprint | ${sign.symbol} ${sign.name.toLowerCase()} · blind spots | 6s | transition=fade`,
          `The hidden habits that hold *${sign.name}* back the most.`,
          '',
          `> checklist | chalkboard | ${sign.name} traps | items=${shadows} | 9s | transition=slide`,
          `Every *${sign.name}* knows these three patterns — awareness breaks them fast.`,
          '',
          `> wave | blueprint | back to power | 7s | transition=iris`,
          `Shift out of noise and back into *${sign.pairedHz} Hz* clarity.`,
          '',
          `> statement | kraft | ${sign.symbol} ${sign.name} truth | 6s | transition=fade`,
          `${sign.coreTruth}`,
        ].join('\n')
      : [
          `> statement | kraft | ${sign.symbol} ${sign.name.toLowerCase()} (${sign.dates}) | 6s | transition=fade`,
          `*${sign.name}* — ${sign.archetype}. Their rare superpowers and hidden blind spots.`,
          '',
          `> checklist | chalkboard | excels at | items=${powers} | 8s | transition=slide`,
          `When a *${sign.name}* is aligned, their energy is impossible to ignore.`,
          '',
          `> magnifier | blueprint | blind spots | 7s | transition=zoom`,
          `Where they trip up: *${sign.blindSpots[0]}*, ${sign.blindSpots.slice(1).join(', ')}.`,
          '',
          `> statement | kraft | ${sign.symbol} ${sign.name} truth | 6s | transition=fade`,
          `${sign.coreTruth}`,
        ].join('\n');

  const scenes = parseExplainerScript(script);
  return {
    title: `${sign.symbol} ${sign.name} · ${sign.archetype}`,
    subtitle: `${sign.element} sign (${sign.dates}) · paired with ${sign.pairedHz} Hz`,
    template: 'explainer',
    duration: Math.max(15, Math.round(explainerTotal(scenes))),
    theme: 'obsidian',
    beat: 'off',
    nature: '',
    captionStyle: 'pill',
    hookText: `${sign.symbol} *${sign.name}* — ${focus === 'superpowers' ? 'rare superpowers' : focus === 'blindspots' ? 'hidden blind spots' : 'strengths & shadow'}`,
    ctaText: `Drop your Zodiac sign in the comments for yours next`,
    ctaSubtext: `${sign.name} · ${sign.pairedHz} Hz`,
    endQuestion: '',
    endPrompt: '',
    script,
    voiceover: extractVoiceoverFromScript(script),
    customToneHz: sign.pairedHz,
  };
}

/** Builds a Moon Phase Reset explainer Short. */
export function buildMoonPhaseShort(phaseId: string): GeneratedShortDraft {
  const moon = MOON_PHASES.find(m => m.id === phaseId) ?? MOON_PHASES[0];
  const script = [
    `> statement | kraft | lunar reset · ${moon.pairedHz} Hz | 6s | transition=fade`,
    `*${moon.name}*. ${moon.tagline}.`,
    '',
    `> checklist | chalkboard | tonight's ritual | items=${moon.ritualSteps.join(';')} | 9s | transition=slide`,
    `Four simple steps to align with this *lunar* shift tonight.`,
    '',
    `> figure | charcoal | ${moon.pairedHz} Hz reset | 6s | transition=iris`,
    `Let *${moon.pairedHz} Hz* settle your nervous system before sleep.`,
    '',
    `> statement | kraft | save for tonight | 6s | transition=fade`,
    `${moon.closingLine}`,
  ].join('\n');
  const scenes = parseExplainerScript(script);
  return {
    title: moon.name,
    subtitle: `${moon.tagline} · ${moon.pairedHz} Hz`,
    template: 'explainer',
    duration: Math.max(15, Math.round(explainerTotal(scenes))),
    theme: 'cosmic',
    beat: 'theta',
    nature: 'ocean',
    captionStyle: 'pill',
    hookText: `*${moon.name}*`,
    ctaText: `Save this ritual for tonight · Comment "MOON"`,
    ctaSubtext: `${moon.pairedHz} Hz · Lunar Reset`,
    endQuestion: '',
    endPrompt: '',
    script,
    voiceover: extractVoiceoverFromScript(script),
    customToneHz: moon.pairedHz,
  };
}

/** Builds a midnight Sleep & Subliminal Affirmation Vortex Short. */
export function buildSleepSubliminalShort(hz = 432, themeTitle = 'Deep Sleep Reset'): GeneratedShortDraft {
  const affirmations = [
    'Close your eyes.\nToday is complete.',
    'My nervous system\nis safe to rest deeply.',
    'Every breath slows\ninto effortless sleep.',
    'I wake up restored,\nclear and energized.',
  ];
  return {
    title: `${themeTitle} · ${hz} Hz + 3 Hz Delta`,
    subtitle: `Subliminal bedtime vortex · ${hz} Hz + 3 Hz Delta + Ocean`,
    template: 'vortex-affirmation',
    duration: 32,
    theme: 'obsidian',
    beat: 'delta',
    nature: 'ocean',
    captionStyle: 'editorial',
    hookText: themeTitle,
    ctaText: 'Save for tonight · Volume low',
    ctaSubtext: 'SUBLIMINAL SLEEP AFFIRMATIONS',
    endQuestion: '',
    endPrompt: '',
    script: affirmations.join('\n\n'),
    voiceover: affirmations.map(s => s.replace(/\n/g, ' ')).join(' '),
    customToneHz: hz,
    secondaryToneHz: 0,
  };
}
