import test from 'node:test';
import assert from 'node:assert/strict';
import { natureMoment, cueEvents, parseNatureRotation, parseChakraCues, parseMantraSchedule, defaultNatureRotation, defaultChakraCues } from '../src/live/soundPlan.ts';
import { starterSession, parseSession, contentKey } from '../src/live/model.ts';
import { ambientGain } from '../src/core/ambientLevel.ts';

test('twenty-minute nature boundaries crossfade and repeat continuously over an hour', () => {
  const rotation = { enabled: true, interval: 1200, fade: 8, sounds: ['forest', 'ocean'] };
  const at = time => natureMoment(time, 'river', rotation);
  assert.equal(at(1199.999).from, 'river');
  assert.equal(at(1200).from, 'river'); assert.equal(at(1200).to, 'forest'); assert.equal(at(1200).blend, 0);
  assert.equal(at(1204).blend, .5); assert.equal(at(1208).from, 'forest');
  assert.equal(at(2408).from, 'ocean'); assert.equal(at(3608).from, 'river');
  assert.equal(at(1195).remaining, 5);
});
test('chakra cues can begin after one or three minutes and cycle selected recordings', () => {
  assert.deepEqual(cueEvents(0, 60, false, 2), []);
  assert.deepEqual(cueEvents(60, 60, false, 2, 0), [{ slot: 1, index: 0, at: 60 }]);
  assert.deepEqual(cueEvents(120, 60, false, 2, 0), [{ slot: 2, index: 1, at: 120 }]);
  assert.deepEqual(cueEvents(180, 180, false, 2, 0), [{ slot: 1, index: 0, at: 180 }]);
  assert.deepEqual(cueEvents(0, 180, true, 1, 0), [{ slot: 0, index: 0, at: 0 }]);
  assert.equal(cueEvents(100000, 60, true, 7).length, 1);
});
test('legacy sessions keep sound schedules off and new schedules round-trip and invalidate preparation', () => {
  const session = starterSession(), legacy = { ...session };
  delete legacy.natureRotation; delete legacy.chakraCues; delete legacy.mantraSchedule;
  assert.equal(parseSession(legacy).natureRotation.enabled, false);
  assert.equal(parseSession(legacy).chakraCues.enabled, false);
  assert.equal(parseSession(legacy).mantraSchedule.mode, 'queue');
  session.natureRotation.enabled = true; session.chakraCues.enabled = true;
  session.mantraSchedule = { mode: 'interval', interval: 180, atStart: false, recordings: ['love', 'abundance'] };
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))), session);
  assert.notEqual(contentKey(session), contentKey(parseSession(legacy)));
});
test('sound schedules reject invalid media, empty active selections and invalid timing', () => {
  assert.throws(() => parseNatureRotation({ ...defaultNatureRotation(), enabled: true, sounds: [] }));
  assert.throws(() => parseChakraCues({ ...defaultChakraCues(), sounds: ['missing'] }));
  assert.throws(() => parseChakraCues({ ...defaultChakraCues(), interval: NaN }));
  assert.throws(() => parseMantraSchedule({ mode: 'interval', interval: 180, atStart: false, recordings: [] }));
  assert.throws(() => parseMantraSchedule({ mode: 'interval', interval: 0, atStart: false, recordings: ['love'] }));
});
test('quiet ambience receives bounded gain and loud peaks stay below the ceiling', () => {
  assert.equal(ambientGain([new Float32Array(32)]), 1);
  assert.equal(ambientGain([new Float32Array(32).fill(.001)]), 8);
  const samples = new Float32Array(1000).fill(.01); samples[500] = 1;
  assert.ok(ambientGain([samples]) <= .9);
  assert.ok(Math.abs(ambientGain([new Float32Array(32).fill(.1)]) - .75) < 1e-6);
});
