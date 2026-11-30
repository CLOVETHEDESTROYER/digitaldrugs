import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, BEATS } from '../src/core/model.ts';
import { beatInfo, beatPopupOpacity } from '../src/live/beatInfo.ts';
import { quickRelaxSession } from '../src/live/quickRelax.ts';
import { starterSession, parseSession, contentKey } from '../src/live/model.ts';

test('frequency labels match the generated stereo frequency difference', () => {
  for (const beat of ['delta', 'theta', 'alpha']) {
    const info = beatInfo({ ...DEFAULT_SETTINGS, beat }, .7);
    assert.equal(info.frequency, BEATS[beat][1] - BEATS[beat][0]);
    assert.ok(info.caption);
  }
  assert.equal(beatInfo({ ...DEFAULT_SETTINGS, beat: 'off' }, .7), null);
  assert.equal(beatInfo({ ...DEFAULT_SETTINGS, beatLevel: 0 }, .7), null);
  assert.equal(beatInfo(DEFAULT_SETTINGS, 0), null);
});
test('pop-ups fade over twelve seconds and recur once per minute', () => {
  assert.equal(beatPopupOpacity(0), 0);
  assert.equal(beatPopupOpacity(.5), .5);
  assert.equal(beatPopupOpacity(3), 1);
  assert.equal(beatPopupOpacity(11.5), .5);
  assert.equal(beatPopupOpacity(12), 0);
  assert.equal(beatPopupOpacity(59), 0);
  assert.equal(beatPopupOpacity(60.5), .5);
  assert.equal(beatPopupOpacity(65), 1);
});
test('quick relaxation enables the overlay; legacy sessions default off', () => {
  assert.equal(quickRelaxSession(['one']).beatInfo, true);
  const original = starterSession();
  const legacy = { ...original }; delete legacy.beatInfo;
  assert.equal(parseSession(legacy).beatInfo, false);
  assert.equal(contentKey(original), contentKey({ ...original, beatInfo: true }));
  assert.throws(() => parseSession({ ...original, beatInfo: 'yes' }));
});
