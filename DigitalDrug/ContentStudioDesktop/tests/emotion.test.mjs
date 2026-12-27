import test from 'node:test';
import assert from 'node:assert/strict';
import { expression, neutralFace } from '../src/shorts/explainer/emotion.ts';
import { cinematic, restoreCinema } from '../src/shorts/explainer/cinema.ts';
import { syncReel } from '../src/shorts/explainer/sync.ts';
import { buildImageRequest } from '../electron/shorts-ai.cjs';
const line = { start: 0, duration: 8, end: 8, index: 0, caption: 'Remember hope.' };
test('narrated reactions wait for the word timestamp and let go during pauses', () => {
  const words = [
    { word: 'Remember', start: 1, end: 2 },
    { word: 'hope', start: 5, end: 6 },
  ];
  const {
    scenes: [s],
  } = syncReel([line], { words, cues: [] }, [new Float32Array(8000)], 1000);
  assert.deepEqual(expression(s, 0.9), neutralFace());
  assert.ok(expression(s, 1.2).reflect > 0 && expression(s, 1.2).reflect < 1);
  assert.equal(expression(s, 1.5).reflect, 1);
  assert.deepEqual(expression(s, 3), neutralFace());
  assert.equal(expression(s, 5.5).hope, 1);
  assert.deepEqual(expression(s, 7), neutralFace());
  assert.equal(expression(s, 1.5).reflect, 1);
});
test('automatic cues, negation, audio silence and manual direction', () => {
  for (const [caption, m] of Object.entries({
    afraid: 'concern',
    grateful: 'hope',
    suddenly: 'surprise',
    breathe: 'calm',
    remember: 'reflect',
  })) {
    assert.equal(expression({ ...line, caption }, 1)[m], 1);
  }
  assert.deepEqual(expression({ ...line, caption: 'Not afraid' }, 5), neutralFace());
  assert.deepEqual(expression({ ...line, speech: [{ start: 0, end: 0.3 }] }, 1), neutralFace());
  assert.equal(expression(line, 1, 'concern').concern, 1);
  assert.deepEqual(expression(line, 1, 'neutral'), neutralFace());
});
test('overlapping cues blend within unit intensity', () => {
  const s = { ...line, caption: 'afraid surprised grateful', duration: 1, end: 1 };
  for (let i = 0; i <= 100; i++) {
    const total = Object.values(expression(s, i / 100)).reduce((a, b) => a + b, 0);
    assert.ok(total >= 0 && total <= 1.00001);
  }
});
test('draft saves scene expressions, older drafts stay neutral', () => {
  const value = { ...cinematic, shots: { 1: { mood: 'surprise' } } };
  assert.deepEqual(restoreCinema(value), value);
  assert.equal(restoreCinema({ enabled: true }).mood, 'neutral');
  assert.deepEqual(restoreCinema({ shots: { 2: { mood: 'invalid' } } }).shots, {});
});
test('expression images require a supported emotion and reference', () => {
  const request = { kind: 'expression', emotion: 'hope', reference: 'data:image/jpeg;base64,YWJj' };
  assert.match(buildImageRequest(request).body.input[1].text, /hopeful smile/);
  assert.throws(() => buildImageRequest({ ...request, emotion: 'unknown' }));
  assert.throws(() => buildImageRequest({ ...request, reference: '' }));
});
