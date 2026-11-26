import test from 'node:test';
import assert from 'node:assert/strict';
import { captionAt, DEFAULT_SETTINGS, dimensions, restoreSettings, subtitles } from '../src/core/model.ts';
import { mixPCM, wavBytes } from '../src/core/pcm.ts';

test('voice is audible but physically absent from visual analysis', () => {
  const voice = { channels: [new Float32Array(44100).fill(0.8)], rate: 44100 };
  const result = mixPCM(voice, null, { ...DEFAULT_SETTINGS, beat: 'off' }, 1);
  assert.ok(result.full[0][1000] > 0.5);
  assert.equal(Math.max(...result.background[0]), 0);
  assert.deepEqual(result.background[0], result.background[1]);
});
test('theta uses separate 200/207 Hz channels and does not change with narration', () => {
  const samples = 44100 * 2;
  const blank = { channels: [new Float32Array(samples)], rate: 44100 };
  const voice = { channels: [new Float32Array(samples).fill(0.5)], rate: 44100 };
  const a = mixPCM(blank, null, DEFAULT_SETTINGS, 2);
  const b = mixPCM(voice, null, DEFAULT_SETTINGS, 2);
  assert.deepEqual(a.background, b.background);
  const crossings = channel => { let count = 0; for (let i = 22051; i < 66150; i++) if (channel[i - 1] <= 0 && channel[i] > 0) count++; return count; };
  assert.ok(Math.abs(crossings(a.background[0]) - 200) <= 1);
  assert.ok(Math.abs(crossings(a.background[1]) - 207) <= 1);
});
test('gain budget leaves headroom with all layers at maximum', () => {
  const voice = { channels: [new Float32Array(44100).fill(1)], rate: 44100 };
  const mixed = mixPCM(voice, voice, { ...DEFAULT_SETTINGS, beatLevel: 0.15, natureLevel: 0.3 }, 1);
  for (const channel of mixed.full) for (const sample of channel) assert.ok(sample <= 0.981 && sample >= -0.981);
});
test('WAV is stereo, interleaved, length-correct and clips only at the boundary', () => {
  const bytes = wavBytes([new Float32Array([1, -1, 2]), new Float32Array([0.5, -0.5, -2])], 44100);
  const view = new DataView(bytes);
  assert.equal(bytes.byteLength, 56); assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getInt16(44, true), 32767); assert.equal(view.getInt16(46, true), 16384);
  assert.equal(view.getInt16(54, true), -32768);
});
test('captions and SRT respect cue gaps, exclusive ends and trimmed clips', () => {
  const cues = [{ start: 1, end: 3, text: 'First' }, { start: 5, end: 9, text: 'Second' }];
  assert.equal(captionAt(cues, 0), ''); assert.equal(captionAt(cues, 1), 'First'); assert.equal(captionAt(cues, 3), '');
  assert.equal(subtitles(cues, 2), '1\n00:00:01,000 --> 00:00:02,000\nFirst\n');
  assert.ok(!subtitles(cues, 4).includes('Second'));
});
test('shape sizes are encoder-safe and malformed saved settings fall back', () => {
  assert.deepEqual(dimensions('portrait', 1080), [1080, 1920]);
  assert.deepEqual(dimensions('landscape', 720), [1280, 720]);
  assert.deepEqual(dimensions('square', 1080), [1080, 1080]);
  const restored = restoreSettings({ quality: 99999, beat: '__proto__', beatLevel: Infinity, natureLevel: -12, captions: 'false' });
  assert.equal(restored.quality, 1080); assert.equal(restored.beat, 'theta');
  assert.equal(restored.beatLevel, DEFAULT_SETTINGS.beatLevel); assert.equal(restored.natureLevel, 0); assert.equal(restored.captions, true);
});
