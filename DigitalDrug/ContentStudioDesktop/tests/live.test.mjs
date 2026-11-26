import test from 'node:test';
import assert from 'node:assert/strict';
import { applyRhythm, compileTimeline, contentKey, momentAt, newBlock, nextBoundary, parseSession, resumePoint, starterSession } from '../src/live/model.ts';
const library = [{ id: 'abundance', title: 'Abundance', timing: 'timed' }, { id: 'love', title: 'Love', timing: 'estimated' }];
function session(blocks) { return { ...starterSession(), blocks }; }
test('named breathing phases use exact seconds, whole cycles, settle-in and finish', () => {
  const block = { ...applyRhythm(newBlock('breathing'), 'box'), cycles: 2 };
  const timeline = compileTimeline(session([block]), library, {});
  assert.equal(timeline.duration, 42);
  assert.deepEqual(timeline.spans.map(s => s.phase), ['settle', 'inhale', 'hold', 'exhale', 'pause', 'inhale', 'hold', 'exhale', 'pause', 'finish']);
  for (const time of [0, 1.1, 5.99, 6, 9.999, 10, 18, 21.99, 22, 37.99, 38, 42]) {
    const span = momentAt(timeline, time);
    assert.ok(span.start <= Math.min(time, 41.99999));
    assert.ok(span.end > Math.min(time, 41.99999));
  }
  assert.equal(momentAt(timeline, 10).phase, 'hold');
  assert.equal(momentAt(timeline, 38).phase, 'finish');
});
test('pausing in every active breathing phase resumes at the current cycle inhale', () => {
  const timeline = compileTimeline(session([{ ...applyRhythm(newBlock('breathing'), 'box'), cycles: 2 }]), library, {});
  for (const time of [7, 11, 15, 19]) assert.equal(resumePoint(timeline, time), 6);
  for (const time of [23, 27, 31, 35]) assert.equal(resumePoint(timeline, time), 22);
});
test('Next waits for the current breathing cycle or full recording, then changes block', () => {
  const timeline = compileTimeline(session([{ ...applyRhythm(newBlock('breathing'), 'box'), cycles: 2 }, { ...newBlock('mantra'), repeats: 2, rest: 8 }, newBlock('reflection')]), library, { abundance: 37.251 });
  assert.deepEqual(nextBoundary(timeline, 11), { at: 22, target: 42 });
  assert.equal(nextBoundary(timeline, 44).at, 79.251);
  assert.ok(Math.abs(nextBoundary(timeline, 44).target - 124.502) < 1e-8);
  assert.equal(nextBoundary(timeline, 81).at, 81);
  assert.ok(Math.abs(nextBoundary(timeline, 81).target - 124.502) < 1e-8);
  assert.equal(timeline.spans.filter(s => s.phase === 'mantra').length, 2);
  assert.equal(timeline.spans.filter(s => s.phase === 'rest').length, 1);
});
test('no-hold presets do not insert retention phases; boundaries are independent of frame rate', () => {
  const timeline = compileTimeline(session([{ ...applyRhythm(newBlock('breathing'), 'release'), cycles: 3 }]), library, {});
  assert.equal(timeline.duration, 40);
  assert.ok(!timeline.spans.some(s => s.phase === 'hold' || s.phase === 'pause'));
  for (const fps of [5, 24, 30, 60]) {
    assert.equal(momentAt(timeline, 10 * fps / fps).phase, 'exhale');
    assert.equal(momentAt(timeline, 16 * fps / fps).phase, 'inhale');
  }
});
test('session JSON round-trips and dynamic host switches do not invalidate prepared content', () => {
  const original = starterSession();
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(original))), original);
  assert.equal(contentKey(original), contentKey({ ...original, narration: true, ambientLevel: .1, guides: true }));
  assert.equal(contentKey(original), contentKey({ ...original, layout: { right: 25, bottom: 30 } }));
  const legacy = { ...original }; delete legacy.layout;
  assert.deepEqual(parseSession(legacy).layout, { right: 8, bottom: 12 });
  assert.notEqual(contentKey(original), contentKey({ ...original, loop: !original.loop }));
});
test('rejects invalid imports, duplicate IDs, altered named rhythms, missing media and oversized sessions', () => {
  const original = starterSession();
  assert.throws(() => parseSession({ ...original, schemaVersion: 2 }));
  assert.throws(() => parseSession({ ...original, blocks: [] }));
  assert.throws(() => parseSession({ ...original, narration: 'yes' }));
  assert.throws(() => parseSession({ ...original, ambientLevel: Infinity }));
  assert.throws(() => parseSession({ ...original, layout: { right: 99, bottom: 0 } }));
  assert.throws(() => parseSession(session([original.blocks[0], original.blocks[0]])));
  assert.throws(() => parseSession(session([{ ...newBlock('breathing'), inhale: 8 }])));
  assert.throws(() => compileTimeline(session([newBlock('mantra', 'missing')]), library, {}));
  assert.throws(() => compileTimeline(session([{ ...newBlock('mantra'), repeats: 20 }]), library, { abundance: 600 }), /one hour/);
});
