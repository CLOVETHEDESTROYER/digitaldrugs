import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { alignScenes, captionsFromWords, closeSceneEnds, draftScenes, sceneMoment } from '../src/core/storyTimeline.ts';
import { queuedStory } from '../src/live/storyPlayback.ts';
import { compileTimeline, momentAt, newBlock, starterSession, parseSession } from '../src/live/model.ts';
const require = createRequire(import.meta.url);
const { StoryLibrary, validateManifest } = require('../electron/library.cjs');
const { readWords } = require('../electron/story-timing.cjs');
const words = [
  { word: 'The', start: .2, end: .4 }, { word: 'river', start: .4, end: .8 }, { word: 'rose.', start: .8, end: 1.2 },
  { word: 'The', start: 3, end: 3.2 }, { word: 'river', start: 3.2, end: 3.6 }, { word: 'settled.', start: 3.6, end: 4.2 },
];
const scene = { id: 's1', start: .2, end: 5, cue: 'The river', theme: 'river', motion: 'drift', pace: 'calm', label: '' };

test('word captions preserve silence, punctuation and original timestamps', () => {
  assert.deepEqual(captionsFromWords(words), [{ start: .2, end: 1.2, text: 'The river rose.' }, { start: 3, end: 4.2, text: 'The river settled.' }]);
  assert.equal(captionsFromWords(words, 2)[0].text, 'The river');
  assert.deepEqual(readWords({ segments: [{ words }] }, 5), words);
  assert.throws(() => readWords({ segments: [{ text: 'No word times' }] }, 5), /word-level/);
  assert.throws(() => readWords({ words: [{ word: 'late', start: 3, end: 8 }] }, 5), /within/);
});

test('cue alignment resolves repeated phrases forward and reports missing cues', () => {
  const scenes = alignScenes([scene, { ...scene, id: 's2' }], words, 5);
  assert.deepEqual(scenes.map(s => [s.start, s.end]), [[.2, 3], [3, 5]]);
  assert.throws(() => alignScenes([{ ...scene, cue: 'missing phrase' }], words, 5), /Could not align/);
  assert.throws(() => closeSceneEnds([{ ...scene, start: 4 }, { ...scene, id: 's2', start: 2 }], 5), /increase/);
  const ancient = [{ word: 'Sumer’s', start: 1, end: 2 }, { word: 'É.DUB.BA', start: 2, end: 3 }];
  assert.equal(alignScenes([{ ...scene, cue: 'Sumers e.dub.ba' }], ancient, 5)[0].start, 1);
});

test('calm drafts use longer scenes and crossfades respect gaps and exclusive ends', () => {
  const cues = Array.from({ length: 20 }, (_, i) => ({ start: i * 4, end: i * 4 + 2, text: 'Cue ' + i }));
  assert.ok(draftScenes(cues, 80, 'calm').length < draftScenes(cues, 80, 'story').length);
  const scenes = [scene, { ...scene, id: 's2', start: 5, end: 10 }];
  assert.equal(sceneMoment(scenes, 0), null);
  assert.equal(sceneMoment(scenes, 5).previous.id, 's1');
  assert.equal(sceneMoment(scenes, 5).blend, 0);
  assert.equal(sceneMoment(scenes, 8).blend, 1);
  assert.equal(sceneMoment(scenes, 10), null);
  assert.equal(sceneMoment([scene, { ...scenes[1], start: 6 }], 6).previous, null);
});

test('story visuals use the narration repeat clock; ambient and caption-off modes stay clean', () => {
  const recording = { id: 'story-test', title: 'Story', cues: captionsFromWords(words), scenes: [scene] };
  const input = { ...starterSession(), blocks: [{ ...newBlock('story', recording.id), repeats: 2, rest: 1 }] };
  const timeline = compileTimeline(input, [recording], { [recording.id]: 5 });
  const repeated = timeline.spans.find(s => s.phase === 'mantra' && s.repeat === 2);
  assert.ok(repeated);
  const story = queuedStory(timeline.session, repeated, repeated.start + .5, [recording]);
  assert.equal(story.time, .5); assert.equal(story.caption, 'The river rose.');
  const noCaptions = parseSession({ ...input, settings: { ...input.settings, captions: false, storyScenes: false } });
  assert.equal(noCaptions.settings.storyScenes, false);
  assert.equal(queuedStory(noCaptions, repeated, repeated.start + .5, [recording]).caption, '');
  const ambient = { ...input, blocks: [newBlock('ambient')] };
  assert.equal(queuedStory(ambient, { ...repeated, block: 0 }, 1, [recording]), null);
  const rest = timeline.spans.find(s => s.phase === 'rest');
  if (rest) assert.equal(queuedStory(input, rest, rest.start, [recording]), null);
  assert.equal(momentAt(timeline, repeated.start + .5).repeat, 2);
});

test('timeline edits survive restart and duplicate imports without changing narration or identity', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'zenwave-timing-test-'));
  try {
    const audio = path.join(root, 'voice.wav');
    assert.equal(spawnSync(require('ffmpeg-static'), ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=5', audio]).status, 0);
    const manifest = { schemaVersion: 1, title: 'River', storyMode: 'original', cues: [] };
    const library = new StoryLibrary(path.join(root, 'library'), require('ffmpeg-static'));
    const original = await library.importAudio(audio, manifest);
    const updated = await library.updateTimeline(original.id, { words, cues: captionsFromWords(words), scenes: [scene] });
    assert.equal(updated.id, original.id); assert.equal(updated.fileName, original.fileName);
    const reopened = new StoryLibrary(library.root, library.ffmpeg);
    assert.deepEqual(await reopened.list(), [updated]);
    assert.deepEqual(await reopened.importAudio(audio, manifest), updated);
    const portable = path.join(root, 'story.json');
    await writeFile(portable, JSON.stringify({ ...manifest, ...updated.metadata, audio: 'voice.wav', cues: updated.cues, words: updated.words, scenes: updated.scenes }));
    assert.deepEqual((await reopened.importManifest(portable)).scenes, [scene]);
    for (const bad of [{ ...scene, id: '../../package' }, { ...scene, theme: 'https://remote' }, { ...scene, end: 6 }]) {
      await assert.rejects(reopened.updateTimeline(original.id, { words, cues: [], scenes: [bad] }));
    }
    assert.throws(() => validateManifest({ ...manifest, scenes: [scene, scene] }), /non-overlapping|unique/);
    assert.deepEqual((await reopened.story(original.id)).scenes, [scene]);
  } finally { await rm(root, { recursive: true, force: true }); }
});
