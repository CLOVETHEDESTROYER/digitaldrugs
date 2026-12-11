import test from 'node:test';
import assert from 'node:assert/strict';
import { chakraBlockSession, chakraPlaybackCues, convertChakraToQueue, queuedChakra, segmentGuideEvents, segmentToneEvents, narrationOutsideChakra } from '../src/live/chakraSegments.ts';
import { compileTimeline, newBlock, nextBoundary, parseSession, starterSession, resumePoint } from '../src/live/model.ts';
import { chakraJourneySession } from '../src/live/chakraSession.ts';
const focus = (seconds = 10) => { const b = newBlock('chakra'); return { ...b, seconds, journey: { ...b.journey, mode: 'focus', focus: 'heart', repeat: 60 } }; };
const mixed = () => ({ ...starterSession(), loop: true, blocks: [{ ...newBlock('ambient'), seconds: 5 }, focus(), { ...newBlock('reflection'), seconds: 5 }] });

test('chakra blocks round-trip with independent modes, duration and tone settings', () => {
  const session = mixed();
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))), session);
  assert.equal(chakraBlockSession({ ...session, narration: true }, session.blocks[1]).narration, false);
  const other = { ...focus(20), id: 'second-focus', journey: { ...focus().journey, focus: 'crown' } };
  const timeline = compileTimeline({ ...session, blocks: [...session.blocks, other] }, [], {});
  assert.deepEqual(timeline.titles.slice(1, 2), ['Chakra Focus · Heart · 639 Hz']);
  for (const block of [
    { ...focus(), seconds: NaN }, { ...focus(), seconds: 4 },
    { ...focus(), journey: { ...focus().journey, enabled: false } },
    { ...focus(), tones: { ...focus().tones, sounds: ['root'] } },
    { ...newBlock('chakra'), seconds: 1199 },
  ]) assert.throws(() => parseSession({ ...session, blocks: [block] }));
  assert.throws(() => parseSession({ ...chakraJourneySession(), blocks: [newBlock('chakra')] }), /Convert/);
});

test('legacy journeys stay unchanged until explicit conversion and keep all settings', () => {
  for (const mode of ['guided', 'focus', 'ambient']) {
    const old = chakraJourneySession(mode); old.chakraJourney.motion = .25;
    assert.deepEqual(parseSession(JSON.parse(JSON.stringify(old))), old);
    const queued = convertChakraToQueue(old);
    assert.equal(queued.blocks[0].kind, 'chakra'); assert.equal(queued.blocks[0].id, old.blocks[0].id);
    assert.deepEqual(queued.blocks[0].journey, old.chakraJourney);
    assert.deepEqual(queued.blocks[0].tones, old.chakraCues);
    assert.equal(queued.chakraJourney.enabled, false); assert.equal(queued.chakraCues.enabled, false);
    assert.deepEqual(queued.settings, old.settings);
    assert.deepEqual(parseSession(queued), queued);
    assert.equal(old.chakraJourney.enabled, true);
  }
});

test('local chakra clock resets on entry and loop; audio pre-roll lands exactly at the boundary', () => {
  const timeline = compileTimeline(mixed(), [], {});
  assert.equal(queuedChakra(timeline, 4.999), null);
  assert.equal(queuedChakra(timeline, 5).time, 0);
  assert.equal(queuedChakra(timeline, 14.5).time, 9.5);
  assert.equal(queuedChakra(timeline, 15), null);
  assert.equal(chakraPlaybackCues(timeline, 1.9).length, 0);
  assert.equal(chakraPlaybackCues(timeline, 2)[0].time, -3);
  assert.equal(chakraPlaybackCues(timeline, 15).length, 0);
  assert.equal(chakraPlaybackCues(timeline, 22)[0].time, -3);
  assert.notEqual(chakraPlaybackCues(timeline, 2)[0].key, chakraPlaybackCues(timeline, 22)[0].key);
  assert.equal(chakraPlaybackCues({ ...timeline, session: { ...timeline.session, loop: false } }, 22).length, 0);
  assert.equal(chakraPlaybackCues(timeline, 2, 4).length, 0);
  assert.equal(resumePoint(timeline, 8.5), 8.5);
});

test('tone and guidance events cannot leak into the following story or relaxation block', () => {
  const block = focus(5);
  assert.deepEqual(segmentToneEvents(block, 0).map(e => [e.at, e.duration]), [[0, 5]]);
  assert.ok(segmentToneEvents(block, 4.9).every(e => e.at + e.duration <= 5));
  const guided = newBlock('chakra');
  assert.ok(segmentToneEvents(guided, -3).every(e => e.at >= 0));
  assert.deepEqual(segmentGuideEvents(guided, -3, Array(10).fill(20)).map(e => [e.at, e.duration]), [[0, 20]]);
  assert.equal(segmentGuideEvents(guided, 1199, Array(10).fill(200))[0].duration, 120);
  assert.equal(segmentGuideEvents({ ...guided, journey: { ...guided.journey, voice: false } }, 0, Array(10).fill(20)).length, 0);
  assert.equal(segmentGuideEvents(block, 0, Array(10).fill(20)).length, 0);
  for (let t = 0; t < 1200; t += 3) for (const e of segmentToneEvents(guided, t)) assert.ok(e.at + e.duration <= 1200);
});

test('Next finishes a chakra section and audio look-ahead honors the queued skip', () => {
  const input = { ...mixed(), blocks: [newBlock('chakra'), { ...newBlock('ambient'), seconds: 5 }] };
  const timeline = compileTimeline(input, [], {});
  assert.deepEqual(nextBoundary(timeline, 18), { at: 120, target: 1200 });
  assert.deepEqual(nextBoundary(timeline, 960), { at: 1080, target: 1200 });
  const cue = chakraPlaybackCues(timeline, 118, 120)[0];
  assert.equal(cue.block.seconds, 120);
  assert.equal(segmentToneEvents(cue.block, cue.time).filter(e => e.at >= 120).length, 0);
});

test('timed mantras are suppressed in chakra blocks and fade out before entering one', () => {
  const timeline = compileTimeline(mixed(), [], {});
  const schedule = { mode: 'interval', interval: 20, atStart: true, recordings: ['a'] };
  const before = narrationOutsideChakra(timeline, 0, 0, schedule, [10]);
  assert.equal(before[0].duration, 5);
  assert.equal(narrationOutsideChakra(timeline, 8, 0, schedule, [10]).length, 0);
});
