import test from 'node:test';
import assert from 'node:assert/strict';
import { explainerTotal, generateScriptFromCues, parseExplainerScript, sceneAt, suggestProp, MAX_SCENES } from '../src/shorts/explainer/script.ts';
import { addSceneChimes, synthesizeExplainerBed } from '../src/shorts/explainer/mix.ts';
import { cloneShortPreset, restoreShortProject, MAX_SCRIPT_LENGTH } from '../src/shorts/model.ts';

const require = (await import('node:module')).createRequire(import.meta.url);
const { validateRequest } = require('../electron/export.cjs');
const { wavBytes } = await import('../src/core/pcm.ts');

test('scene headers are order-free with aliases, durations, key=value options and comments', () => {
  const scenes = parseExplainerScript([
    '// planning note',
    '> fig. 1 — you | 5s | tuning-fork | kraft',
    'How to build a *strong* frequency.',
    '> thermometer | value=9999 | transition=iris',
    'Fear sits low.',
    '> list | items=one; two ;three',
    'Steps.',
  ].join('\n'));
  assert.equal(scenes.length, 3);
  assert.deepEqual([scenes[0].prop, scenes[0].backdrop, scenes[0].note, scenes[0].duration, scenes[0].transition], ['fork', 'kraft', 'fig. 1 — you', 5, 'cut']);
  assert.equal(scenes[1].prop, 'scale');
  assert.equal(scenes[1].value, 700);
  assert.equal(scenes[1].transition, 'iris');
  assert.equal(scenes[1].backdrop, 'charcoal');
  assert.deepEqual(scenes[2].items, ['one', 'two', 'three']);
  assert.equal(scenes[2].backdrop, 'chalkboard');
  assert.equal(scenes[1].start, 5);
  assert.equal(scenes[2].start, scenes[1].end);
  assert.equal(explainerTotal(scenes), scenes[2].end);
});

test('sceneAt maps timeline positions and holds the last scene past the end', () => {
  const scenes = parseExplainerScript('> fork | 4s\nA\n> wave | 6s\nB');
  assert.deepEqual(sceneAt(scenes, 0), { index: 0, local: 0 });
  assert.equal(sceneAt(scenes, 3.99).index, 0);
  assert.deepEqual(sceneAt(scenes, 4.5), { index: 1, local: 0.5 });
  assert.equal(sceneAt(scenes, 99).index, 1);
});

test('demo explainer preset parses into six varied 40-second scenes', () => {
  const preset = cloneShortPreset('frequency-explainer');
  const scenes = parseExplainerScript(preset.script);
  assert.equal(scenes.length, 6);
  assert.equal(explainerTotal(scenes), 40);
  assert.deepEqual(scenes.map(s => s.prop), ['fork', 'scale', 'figure', 'checklist', 'magnifier', 'oscilloscope']);
  assert.equal(new Set(scenes.slice(1).map(s => s.transition)).size, 5);
  assert.equal(scenes[3].items.length, 4);
});

test('captions build an editable script that round-trips to cue timing and caps scene count', () => {
  const cues = [
    { start: 0.6, end: 3, text: 'Your frequency is a tuning fork.' },
    { start: 3.2, end: 6, text: 'Fear keeps the level low.' },
    { start: 6.5, end: 9, text: 'Why does the brain respond?' },
  ];
  const script = generateScriptFromCues(cues, 'Demo');
  const scenes = parseExplainerScript(script);
  assert.equal(scenes.length, 3);
  assert.deepEqual(scenes.map(s => s.prop), ['fork', 'scale', 'magnifier']);
  assert.ok(Math.abs(scenes[1].start - 3.2) < 1e-9);
  assert.ok(Math.abs(scenes[2].start - 6.5) < 1e-9);
  const many = Array.from({ length: 60 }, (_, i) => ({ start: i * 2, end: i * 2 + 1.8, text: `Line ${i}` }));
  assert.equal(parseExplainerScript(generateScriptFromCues(many)).length, MAX_SCENES);
  assert.notEqual(suggestProp('tune your frequency', 'fork', 1), 'fork');
});

test('scene chimes are bounded and land on scene starts; bed honours chime toggle', () => {
  const rate = 8000;
  const ch = [new Float32Array(rate * 4), new Float32Array(rate * 4)];
  addSceneChimes(ch, rate, [0, 2], 0.4);
  let early = 0, chime = 0, peak = 0;
  for (let i = 0; i < ch[0].length; i++) peak = Math.max(peak, Math.abs(ch[0][i]));
  for (let i = Math.floor(1.7 * rate); i < 2 * rate; i++) early = Math.max(early, Math.abs(ch[0][i]));
  for (let i = 2 * rate; i < 2.2 * rate; i++) chime = Math.max(chime, Math.abs(ch[0][i]));
  assert.ok(chime > early * 3, 'chime should start at the scene boundary');
  assert.ok(peak <= 0.98);

  const project = { ...cloneShortPreset('frequency-explainer'), beat: 'off' };
  const quiet = synthesizeExplainerBed({ ...project, sceneChimes: false }, rate, null, [0, 3], 8);
  const chimed = synthesizeExplainerBed(project, rate, null, [0, 3], 8);
  const energy = mix => mix.full[0].reduce((a, v) => a + v * v, 0);
  assert.equal(energy(quiet), 0);
  assert.ok(energy(chimed) > 0);
  assert.equal(chimed.full[0].length, 8 * rate);
});

test('explainer projects persist long scripts and export receipts accept them', () => {
  const long = '> statement\n' + 'calm '.repeat(3000);
  const restored = restoreShortProject({ template: 'explainer', script: long, narrationId: 'abundance', sceneChimes: false });
  assert.equal(restored.template, 'explainer');
  assert.equal(restored.script.length, MAX_SCRIPT_LENGTH);
  assert.equal(restored.narrationId, 'abundance');
  assert.equal(restored.sceneChimes, false);
  assert.doesNotThrow(() => validateRequest({
    duration: 1, width: 1080, height: 1920, fps: 60,
    audio: wavBytes([new Float32Array(44100), new Float32Array(44100)], 44100),
    recording: { id: 'x', title: 'Explainer', fileName: 'x.wav', timing: 'timed' },
    settings: restored, srt: '',
  }));
});
