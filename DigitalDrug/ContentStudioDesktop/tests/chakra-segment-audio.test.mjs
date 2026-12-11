import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { chakraOrder } from '../src/live/chakraJourney.ts';
import { chakraPlaybackCues, segmentGuideEvents, segmentToneEvents } from '../src/live/chakraSegments.ts';
import { compileTimeline, newBlock, starterSession } from '../src/live/model.ts';
import { CHAKRAS, cueEvents } from '../src/live/soundPlan.ts';
import { sustainPCM } from '../src/live/sustain.ts';
const code = file => ts.transpileModule(readFileSync(new URL('../src/live/' + file, import.meta.url), 'utf8').replace(/^import .*;\r?\n/gm, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/\bexport /g, '');
const TimedClips = new Function('cueEvents', code('timedClips.ts') + '\nreturn TimedClips;')(cueEvents);
const audio = decode => new Function('decode', 'chakraOrder', 'segmentGuideEvents', 'segmentToneEvents', 'CHAKRAS', 'RITUAL_GUIDES', 'sustainPCM', 'TimedClips', code('chakraSegmentAudio.ts') + '\nreturn { ChakraSegmentAudio, prepareChakraSegments };')(decode, chakraOrder, segmentGuideEvents, segmentToneEvents, CHAKRAS, [], sustainPCM, TimedClips);
function context() {
  const nodes = [], starts = [];
  const ctx = { currentTime: 0, destination: {}, nodes, starts,
    createGain: () => ({ connect() {}, disconnect() {}, gain: { value: 1, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} } }),
    createBufferSource() { const node = { stopped: false, connect() {}, disconnect() {}, stop() { this.stopped = true; }, start(at, offset, duration) { this.end = at + duration; starts.push({ at, offset, duration, id: this.buffer.id }); } }; nodes.push(node); return node; },
    createBuffer(channels, length, rate) { return { duration: length / rate, sampleRate: rate, numberOfChannels: channels, copyToChannel() {} }; },
    tick(time) { this.currentTime = time; for (const n of nodes) if (!n.stopped && n.end <= time) { n.stopped = true; n.onended?.(); } },
  }; return ctx;
}

test('queued audio schedules exact entry, resumes offsets, and stops every source at exit/pause', () => {
  const ctx = context(), block = newBlock('chakra');
  const timeline = compileTimeline({ ...starterSession(), blocks: [{ ...newBlock('ambient'), seconds: 5 }, block, { ...newBlock('ambient'), seconds: 5 }] }, [], {});
  const originals = new Map(CHAKRAS.map(c => [c.id, { id: c.id, duration: 45 }]));
  const { ChakraSegmentAudio } = audio(() => {});
  const player = new ChakraSegmentAudio(ctx, originals, new Map(), Array.from({ length: 10 }, (_, i) => ({ id: 'guide-' + i, duration: 20 })), 1);
  ctx.tick(2); player.sync(chakraPlaybackCues(timeline, 2), true);
  assert.deepEqual(ctx.starts.slice(0, 2).map(s => [s.id, s.at]), [['root', 5], ['guide-0', 5]]);
  ctx.tick(8); player.sync([], false);
  assert.ok(ctx.nodes.every(n => n.stopped));
  ctx.tick(100); player.sync(chakraPlaybackCues(timeline, 8), true);
  assert.deepEqual(ctx.starts.slice(-2).map(s => s.offset), [3, 3]);
  ctx.tick(101); player.stop(); const previousStarts = ctx.starts.length;
  player.sync(chakraPlaybackCues(timeline, 123, 125), true);
  assert.equal(ctx.starts.length, previousStarts);
  player.sync([], true); assert.ok(ctx.nodes.every(n => n.stopped));
  assert.equal(player.players.size, 0);
  player.dispose();
});

test('queued focus segments share decoded tones and the largest sustained buffer', async () => {
  const ctx = context(), base = newBlock('chakra'), calls = [];
  const blocks = [30, 90, 45].map((sustain, i) => ({ ...base, id: 'focus-' + i, seconds: 120, journey: { ...base.journey, mode: 'focus', focus: 'heart', sustain } }));
  const { prepareChakraSegments } = audio(async (folder, file) => {
    calls.push([folder, file]); return { id: file, sampleRate: 10, numberOfChannels: 1, duration: 4, getChannelData: () => new Float32Array(40).fill(.1) };
  });
  const player = await prepareChakraSegments(ctx, blocks, 1);
  assert.deepEqual(calls, [['Chakra', 'heart_639.m4a']]);
  assert.equal(player.held.size, 1); assert.equal(player.held.get('heart').duration, 90);
  player.dispose();
});

test('Next cancels scheduled future tones while leaving the current sound uninterrupted', () => {
  const ctx = context(), player = new TimedClips(ctx, {}, [{ id: 'tone', duration: 60 }], 60, true, .2);
  player.sync(0, true);
  ctx.tick(58); player.sync(58, true);
  assert.equal(ctx.nodes.length, 2);
  player.cancelFrom(60);
  assert.equal(ctx.nodes[0].stopped, false);
  assert.equal(ctx.nodes[1].stopped, true);
  player.stop();
});
