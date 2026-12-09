import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { parseExplainerScript } from '../src/shorts/explainer/script.ts';
import {
  buildBreathTimerShort,
  buildFrequencyCompareShort,
  buildFrequencyShort,
  buildMoonPhaseShort,
  buildNumerologyShort,
  buildSleepSubliminalShort,
  buildViralStackShort,
  buildZodiacShort,
  CONTENT_PILLARS,
  extractVoiceoverFromScript,
  generateShortDraft,
  IDEA_SPARKS,
  parseAiShortDraft,
} from '../src/shorts/scriptGenerator.ts';
import { FREQUENCY_COMPARE_PAIRS, MOON_PHASES, ZODIAC_SIGNS } from '../src/shorts/zodiacCatalog.ts';
import { BREATH_RHYTHMS, FREQUENCY_PROFILES, LOOP_MOTIFS, NUMEROLOGY_PATHS, VIRAL_FREQUENCY_STACKS } from '../src/shorts/contentCatalog.ts';
import { parseAffirmationSlides } from '../src/shorts/templates/vortexAffirmation.ts';
import { shuffleAll, shuffleSound, shuffleText, shuffleVisual } from '../src/shorts/remix.ts';
import { breathTimerDuration, breathTimerStateAt, breathTimerStateForProject } from '../src/shorts/templates/breathTimer.ts';
import { synthesizeShortMix } from '../src/shorts/mixCore.ts';
import { cloneShortPreset, restoreShortProject } from '../src/shorts/model.ts';

const require = createRequire(import.meta.url);
const { buildPrompt, buildTtsRequest, buildImageRequest, extractInteractionAudio, extractInteractionImage } = require('../electron/shorts-ai.cjs');
import { chladniModesForHz } from '../src/shorts/cymatics.ts';

test('offline script generator produces valid drafts across all pillars and templates', () => {
  for (const pillar of CONTENT_PILLARS) {
    const draft = generateShortDraft({
      topic: 'Why your nervous system fights calm',
      template: 'explainer',
      pillar: pillar.id,
      duration: 40,
      tone: 'scientific',
    });
    const scenes = parseExplainerScript(draft.script);
    assert.ok(scenes.length >= 5, `Expected >= 5 scenes for ${pillar.id}`);
    assert.ok(draft.voiceover.length > 40);
    assert.ok(!draft.voiceover.includes('>'));
    assert.ok(!draft.voiceover.includes('*'));
    assert.ok(draft.ctaText.includes('Comment'));
  }

  for (const spark of IDEA_SPARKS) {
    const draft = generateShortDraft({
      topic: spark.topic,
      template: spark.template,
      pillar: spark.pillar,
      duration: spark.duration,
      tone: 'calm',
    });
    assert.equal(draft.template, spark.template);
    assert.ok(draft.hookText.length > 0);
  }
});

test('extractVoiceoverFromScript strips headers, comments and asterisks', () => {
  const voice = extractVoiceoverFromScript([
    '// internal note',
    '> fork | charcoal | fig. 1 | 5s',
    'Your *attention* sets the tone.',
    '> statement | kraft | 4s',
    'Stay *steady*.',
  ].join('\n'));
  assert.equal(voice, 'Your attention sets the tone. Stay steady.');
});

test('parseAiShortDraft parses fenced JSON and computes explainer duration', () => {
  const input = { topic: 'Morning tuning', template: 'explainer', pillar: 'frequency', duration: 35, tone: 'bold' };
  const fenced = '```json\n' + JSON.stringify({
    title: 'Morning Tuning',
    hookText: 'Tune your *morning* in 20s',
    ctaText: 'Comment "TUNED"',
    ctaSubtext: 'ZenWave',
    script: '> fork | charcoal | fig. 1 | 6s\nStart with *one* clean note.\n\n> statement | kraft | 5s\nHold that *frequency*.',
  }) + '\n```';

  const draft = parseAiShortDraft(fenced, input);
  assert.equal(draft.title, 'Morning Tuning');
  assert.equal(draft.duration, 11);
  assert.equal(draft.voiceover, 'Start with one clean note. Hold that frequency.');

  assert.throws(() => parseAiShortDraft('not json', input), /not valid JSON/);
});

test('electron shorts-ai buildPrompt includes scene syntax for explainers and rejects empty topics', () => {
  assert.throws(() => buildPrompt({ topic: '   ', template: 'explainer' }), /Enter a topic/);
  const prompt = buildPrompt({ topic: 'Vagus nerve reset', template: 'explainer', pillar: 'nervous-system', duration: 40, tone: 'scientific' });
  assert.ok(prompt.includes('Vagus nerve reset'));
  assert.ok(prompt.includes('Allowed props:'));
});

test('frequency, breath timer, and numerology builders produce valid timelines and bounded audio', () => {
  for (const freq of FREQUENCY_PROFILES) {
    const draft = buildFrequencyShort(freq.hz, 'overview');
    assert.equal(draft.customToneHz, freq.hz);
    assert.equal(draft.template, 'explainer');
    assert.ok(parseExplainerScript(draft.script).length >= 4);
  }

  for (const rhythm of Object.values(BREATH_RHYTHMS)) {
    const draft = buildBreathTimerShort(rhythm.id, 2);
    assert.equal(draft.template, 'breath-timer');
    assert.equal(draft.breathRhythm, rhythm.id);
    assert.equal(draft.breathCycles, 2);
    const start = breathTimerStateAt(0.1, rhythm.id, 2);
    assert.equal(start.cycle, 1);
    assert.equal(start.phase.kind, 'inhale');
    assert.equal(start.countdown, rhythm.phases[0].seconds);
    const done = breathTimerStateAt(draft.duration + 1, rhythm.id, 2);
    assert.equal(done.finished, true);
  }

  const boxPreset = cloneShortPreset('box-breath-timer');
  const boxMix = synthesizeShortMix({ ...boxPreset, breathCycles: 1 }, 8000, null, null);
  assert.equal(boxMix.duration, 16);
  let peak = 0;
  for (let i = 0; i < boxMix.full[0].length; i += 17) peak = Math.max(peak, Math.abs(boxMix.full[0][i]));
  assert.ok(peak > 0.01 && peak <= 0.98);

  for (const path of NUMEROLOGY_PATHS) {
    const full = buildNumerologyShort(path.number, 'full');
    assert.equal(full.customToneHz, path.pairedHz);
    assert.ok(full.title.includes(String(path.number)));
    assert.ok(parseExplainerScript(full.script).length >= 4);
    assert.ok(parseExplainerScript(buildNumerologyShort(path.number, 'strengths').script).length >= 4);
    assert.ok(parseExplainerScript(buildNumerologyShort(path.number, 'shadow').script).length >= 4);
  }

  const restored = restoreShortProject({ template: 'breath-timer', customToneHz: 528, breathRhythm: '4-7-8', breathCycles: 4 });
  assert.equal(restored.template, 'breath-timer');
  assert.equal(restored.customToneHz, 528);
  assert.equal(restored.breathRhythm, '4-7-8');
  assert.equal(restored.breathCycles, 4);
});

test('Gemini TTS request builder and audio extractor validate payload and decode WAV bytes', () => {
  assert.throws(() => buildTtsRequest({ text: 'hi' }), /between 3 and 4,000/);
  const req = buildTtsRequest({ text: 'Breathe slowly and feel 528 Hz.', voice: 'Aoede', style: 'meditative' });
  assert.equal(req.body.model, 'gemini-3.8-flash-tts');
  assert.equal(req.body.response_format.type, 'audio');
  assert.equal(req.body.generation_config.speech_config[0].voice, 'Aoede');
  assert.equal(req.body.input[0].content[0].annotations[0].type, 'speech_metadata');

  // Custom voice_... IDs are preserved; unknown strings fall back to Kore
  assert.equal(buildTtsRequest({ text: 'Hello world', voice: 'voice_zenwave_01' }).voice, 'voice_zenwave_01');
  assert.equal(buildTtsRequest({ text: 'Hello world', voice: 'not-a-voice' }).voice, 'Kore');

  const sample = Buffer.from('RIFFdemoWAVEdata').toString('base64');
  const fromSteps = extractInteractionAudio({
    steps: [{ type: 'model_output', content: [{ type: 'audio', data: sample }] }],
  });
  assert.equal(fromSteps.toString('utf8'), 'RIFFdemoWAVEdata');
  assert.throws(() => extractInteractionAudio({ steps: [] }), /did not return audio/);
});

test('viral frequency stacks, frequency-loop, vortex-affirmation, and dual-Hz synthesis work cleanly', () => {
  assert.ok(FREQUENCY_PROFILES.some(f => f.hz === 777));
  assert.ok(FREQUENCY_PROFILES.some(f => f.hz === 888));

  for (const stack of VIRAL_FREQUENCY_STACKS) {
    const draft = buildViralStackShort(stack.id);
    assert.equal(draft.customToneHz, stack.hz);
    assert.equal(draft.secondaryToneHz, stack.secondaryHz);
    assert.equal(draft.template, stack.template);
    assert.ok(draft.hookText.length > 0);
  }

  const stacked = buildFrequencyShort(528, 'frequency-loop', 888);
  assert.equal(stacked.template, 'frequency-loop');
  assert.equal(stacked.customToneHz, 528);
  assert.equal(stacked.secondaryToneHz, 888);

  const vortex = buildFrequencyShort(888, 'vortex-affirmation');
  assert.equal(vortex.template, 'vortex-affirmation');
  const slides = parseAffirmationSlides(vortex.script, []);
  assert.ok(slides.length >= 3);

  const billionaire = cloneShortPreset('billionaire-frequency-loop');
  const mix = synthesizeShortMix({ ...billionaire, duration: 8 }, 8000, null, null);
  let peak = 0;
  for (let i = 0; i < mix.full[0].length; i += 19) peak = Math.max(peak, Math.abs(mix.full[0][i]));
  assert.ok(peak > 0.02 && peak <= 0.98);
});

test('Shuffle Remix engine swaps visuals, text, sound and full presets independently', () => {
  assert.equal(LOOP_MOTIFS.length, 15);
  const start = cloneShortPreset('luckiest-week-777');
  const visuals = ['zenwave-space-1', 'zenwave-space-2', 'sacred-flower-of-life'];

  const visNext = shuffleVisual(start, visuals, () => 0.7);
  assert.equal(visNext.hookText, start.hookText);
  assert.equal(visNext.ctaText, start.ctaText);
  assert.notEqual(visNext.loopMotif, start.loopMotif);
  assert.notEqual(visNext.theme, start.theme);

  const txtNext = shuffleText(start, () => 0.5);
  assert.equal(txtNext.loopMotif, start.loopMotif);
  assert.equal(txtNext.theme, start.theme);
  assert.notEqual(txtNext.hookText, start.hookText);

  const sndNext = shuffleSound(start, () => 0.2);
  assert.equal(sndNext.hookText, start.hookText);
  assert.equal(sndNext.loopMotif, start.loopMotif);
  assert.notEqual(sndNext.beat, start.beat);

  const fullA = shuffleAll(start, visuals, () => 0.1);
  const fullB = shuffleAll(start, visuals, () => 0.65);
  const fullC = shuffleAll(start, visuals, () => 0.85);
  const fullD = shuffleAll(start, visuals, () => 0.96);
  assert.equal(fullA.template, 'frequency-loop');
  assert.equal(fullB.template, 'vortex-affirmation');
  assert.equal(fullC.template, 'breath-timer');
  assert.equal(fullD.template, 'explainer');
});

test('custom breath phase timings and pace multiplier stay exact to wall-clock seconds', () => {
  const sun = cloneShortPreset('calm-breath-sun-478');
  assert.equal(sun.breathVisual, 'sun-vessel');
  assert.equal(breathTimerDuration(sun), 57); // (4 + 7 + 8) * 3

  // Exact 1.0x wall-clock second countdowns: 4 -> 3 -> 2 -> 1 -> Hold 7
  assert.equal(breathTimerStateForProject(0.0, sun).countdown, 4);
  assert.equal(breathTimerStateForProject(0.99, sun).countdown, 4);
  assert.equal(breathTimerStateForProject(1.01, sun).countdown, 3);
  assert.equal(breathTimerStateForProject(3.01, sun).countdown, 1);
  const holdStart = breathTimerStateForProject(4.01, sun);
  assert.equal(holdStart.phase.kind, 'hold-in');
  assert.equal(holdStart.countdown, 7);

  // 1.5x slower pace stretches 4s inhale into 6.0 real seconds
  const slow = { ...sun, breathPace: 1.5, breathCycles: 1 };
  assert.equal(breathTimerDuration(slow), 28.5);
  assert.equal(breathTimerStateForProject(5.5, slow).phase.kind, 'inhale');
  assert.equal(breathTimerStateForProject(6.1, slow).phase.kind, 'hold-in');

  // Sacred geometry preset & breath visual shuffle
  const sacred = cloneShortPreset('sacred-geometry-528');
  assert.equal(sacred.backdropVisual, 'sacred-flower-of-life');
  const nextBreathVis = shuffleVisual(sun, ['sacred-flower-of-life', 'sacred-metatron'], () => 0.5);
  assert.notEqual(nextBreathVis.breathVisual, sun.breathVisual);
});

test('Cymatics Chladni modes, 3D presets, atmosphere restore, and Gemini image payload work cleanly', () => {
  assert.notDeepEqual(chladniModesForHz(432), chladniModesForHz(528));
  assert.notDeepEqual(chladniModesForHz(528), chladniModesForHz(888));

  const cym = cloneShortPreset('cymatics-432-live');
  assert.equal(cym.loopMotif, 'cymatics-plate');
  assert.equal(cym.backdropVisual, 'cymatics-live');
  assert.equal(cym.atmosphere, 'embers');

  const signal3d = cloneShortPreset('zenwave-3d-528');
  assert.equal(signal3d.loopMotif, '3d-zenwave-signal');
  assert.equal(signal3d.atmosphere, 'aurora');

  assert.equal(restoreShortProject({ atmosphere: 'spectrum' }).atmosphere, 'spectrum');
  assert.equal(restoreShortProject({ atmosphere: 'bogus' }).atmosphere, 'none');

  const imgReq = buildImageRequest({ topic: '528 Hz Miracle', shape: 'portrait' });
  assert.equal(imgReq.body.model, 'gemini-nano-banana-2.1');
  assert.equal(imgReq.body.response_format.aspect_ratio, '9:16');
  const b64 = Buffer.from('jpegbytes').toString('base64');
  const url = extractInteractionImage({
    steps: [{ type: 'model_output', content: [{ type: 'image', mime_type: 'image/jpeg', data: b64 }] }],
  });
  assert.equal(url, `data:image/jpeg;base64,${b64}`);
});

test('A/B frequency compare, Zodiac signs, Moon phases, and Sleep subliminals build and mix cleanly', () => {
  assert.equal(ZODIAC_SIGNS.length, 12);
  assert.equal(MOON_PHASES.length, 4);

  for (const pair of FREQUENCY_COMPARE_PAIRS) {
    const draft = buildFrequencyCompareShort(pair.id);
    assert.equal(draft.template, 'frequency-compare');
    assert.equal(draft.customToneHz, pair.hzA);
    assert.equal(draft.secondaryToneHz, pair.hzB);
  }

  const cmp = cloneShortPreset('compare-440-vs-432');
  const mix = synthesizeShortMix({ ...cmp, duration: 8 }, 8000, null, null);
  let peakA = 0;
  let peakB = 0;
  for (let i = 4000; i < 20000; i += 17) peakA = Math.max(peakA, Math.abs(mix.full[0][i]));
  for (let i = 44000; i < 60000; i += 17) peakB = Math.max(peakB, Math.abs(mix.full[0][i]));
  assert.ok(peakA > 0.02 && peakA <= 0.98);
  assert.ok(peakB > 0.02 && peakB <= 0.98);

  for (const sign of ZODIAC_SIGNS) {
    const full = buildZodiacShort(sign.id, 'full');
    assert.equal(full.customToneHz, sign.pairedHz);
    assert.ok(parseExplainerScript(full.script).length >= 4);
    assert.ok(parseExplainerScript(buildZodiacShort(sign.id, 'superpowers').script).length >= 4);
    assert.ok(parseExplainerScript(buildZodiacShort(sign.id, 'blindspots').script).length >= 4);
  }

  for (const moon of MOON_PHASES) {
    const m = buildMoonPhaseShort(moon.id);
    assert.equal(m.customToneHz, moon.pairedHz);
    assert.ok(parseExplainerScript(m.script).length >= 4);
  }

  const sleep = buildSleepSubliminalShort(432, 'Deep Sleep Reset');
  assert.equal(sleep.template, 'vortex-affirmation');
  assert.equal(sleep.beat, 'delta');
  assert.ok(parseAffirmationSlides(sleep.script, []).length >= 4);
});
