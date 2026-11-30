import test from 'node:test';
import assert from 'node:assert/strict';
import { quickRelaxSession } from '../src/live/quickRelax.ts';
import { parseSession, compileTimeline, momentAt } from '../src/live/model.ts';
import { NATURE } from '../src/core/model.ts';

test('quick relaxation creates an ambient-only, looping session without voice media', () => {
  const session = quickRelaxSession(['one', 'two', 'three'], () => .25);
  assert.equal(session.loop, true);
  assert.equal(session.narration, false);
  assert.equal(session.guides, false);
  assert.equal(session.settings.branding, false);
  assert.equal(session.blocks[0].kind, 'ambient');
  assert.ok(NATURE.some(n => n.id === session.settings.nature && n.file));
  assert.ok(['delta', 'theta', 'alpha'].includes(session.settings.beat));
  assert.equal(session.settings.rotation.interval, 240);
  assert.equal(session.settings.rotation.fade, 12);
  assert.equal(new Set([session.settings.visual, ...session.settings.rotation.visuals]).size, 3);
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))), session);
  const timeline = compileTimeline(session, [], {});
  assert.equal(timeline.duration, 3600);
  assert.equal(momentAt(timeline, 3599.9).phase, 'ambient');
});
test('random picks include all beats and never select the empty nature option', () => {
  const beats = new Set();
  for (const number of [0, .5, .9999]) {
    const session = quickRelaxSession(['one', 'two'], () => number);
    beats.add(session.settings.beat);
    assert.ok(session.settings.nature);
  }
  assert.equal(beats.size, 3);
  assert.throws(() => quickRelaxSession([]), /No relaxation visuals/);
});
test('ambient blocks reject invalid durations and accept short test loops', () => {
  const session = quickRelaxSession(['one']);
  session.blocks[0].seconds = 5;
  assert.equal(compileTimeline(session, [], {}).duration, 5);
  session.blocks[0].seconds = -1;
  assert.throws(() => parseSession(session));
});
