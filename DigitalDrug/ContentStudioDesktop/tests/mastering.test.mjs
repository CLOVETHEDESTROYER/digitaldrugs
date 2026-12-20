import test from 'node:test';
import assert from 'node:assert/strict';
import { integratedLoudness, masterShort, narrationGain } from '../src/shorts/mastering.ts';

const reference = amplitude => Float32Array.from({ length: 44100 }, (_, i) =>
  amplitude * Math.sin(2 * Math.PI * 1000 * i / 44100));

test('voice balancing accounts for mono playback in stereo and ignores silence', () => {
  const silent = reference(0);
  assert.equal(narrationGain([silent]), 1);
  assert.equal(masterShort([silent, silent.slice()], -16).lufs, -Infinity);
  for (const amplitude of [.006, .6]) {
    const voice = reference(amplitude);
    const gain = narrationGain([voice]);
    const balanced = voice.map(x => x * gain);
    assert.ok(Math.abs(integratedLoudness([balanced, balanced]) + 17) < .1);
  }
});

test('shorts control peaks without changing stereo ratios or sample count', () => {
  const left = reference(.1);
  left[0] = 2;
  left[220] = -3;
  left[left.length - 1] = 2;
  const right = left.map(x => -.5 * x);
  const levels = masterShort([left, right], -16);
  assert.ok(levels.peakDb <= -2);
  assert.equal(left.length, 44100);
  assert.ok(left.every((x, i) => right[i] === -.5 * x));
});

test('manual mix preserves samples and automatic gain targets stereo loudness', () => {
  const left = reference(.1);
  const right = left.slice();
  const before = left.slice();
  assert.ok(Math.abs(masterShort([left, right], undefined).lufs + 20) < .2);
  assert.deepEqual(left, before);
  assert.ok(Math.abs(masterShort([left, right], -16).lufs + 16) < .1);
});
