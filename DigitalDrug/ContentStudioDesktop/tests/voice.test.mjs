import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeVoice, delivery, resting, validMouth } from '../src/shorts/explainer/voice.ts';
import { syncReel } from '../src/shorts/explainer/sync.ts';
import { actingPose, natural, restoreActing } from '../src/shorts/explainer/acting.ts';

const rate = 16000;
const samples = Float32Array.from({ length: rate * 4 }, (_, i) => {
  const t = i / rate;
  return t < 1 || t > 3
    ? (t > 3 ? 0.65 : 0.18) * Math.sin(2 * Math.PI * (t > 3 ? 230 : 130) * t)
    : t >= 2
      ? 0.3 * Math.sin(2 * Math.PI * 170 * t)
      : 0;
});
test('pitch, emphasis and jaw follow isolated stereo voice with a silent pause', () => {
  const a = analyzeVoice([samples, samples.map((x) => -x)], rate);
  assert.ok(a[25].pitch < 0);
  assert.ok(a[175].pitch > 0);
  assert.ok(a[175].accent > a[25].accent);
  assert.ok(a[175].open > a[25].open);
  assert.deepEqual(a[75], resting);
  assert.ok(a.every((frame) => Object.values(frame).every(Number.isFinite)));
});
test('matching timestamp words guide lip closures and round and wide vowels', () => {
  const words = [
    { word: 'moon', start: 0.1, end: 0.9 },
    { word: 'see', start: 2, end: 2.85 },
  ];
  const {
    scenes: [s],
  } = syncReel([{ caption: 'Moon see', index: 0 }], { words, cues: [] }, [samples], rate);
  assert.equal(delivery(s, 0.12).open, 0);
  assert.ok(delivery(s, 0.5).round > 0.5);
  assert.ok(delivery(s, 2.45).spread > 0.5);
  assert.equal(delivery(s, 3.4).open, 0);
  assert.equal(delivery({}, 1).open, 0);
  assert.deepEqual(delivery(s, 1.5), resting);
});
test('inflection controls emphasis independently of mouth and baseline motion', () => {
  const voice = { ...resting, accent: 0.8, pitch: -0.4 };
  assert.notEqual(actingPose(1, { ...natural, voice }).nod, actingPose(1).nod);
  assert.deepEqual(actingPose(1, { ...natural, inflection: false, voice }), actingPose(1));
  assert.deepEqual(actingPose(1, { ...natural, lips: false, voice }), actingPose(1, { ...natural, voice }));
  assert.equal(restoreActing({ strength: 65 }).lips, false);
  assert.ok(validMouth({ left: 0.4, right: 0.6, y: 0.42 }));
  assert.ok(!validMouth({ left: 0.4, right: 0.2, y: 0.42 }));
});
