import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { newBlock, starterSession, parseSession, compileTimeline } from '../src/live/model.ts';
const require = createRequire(import.meta.url);
const { StoryLibrary, validateManifest } = require('../electron/library.cjs');
const ffmpeg = require('ffmpeg-static');
test('imports are durable, idempotent and keep captions, sources and story kind', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'zenwave-story-test-'));
  try {
    const source = path.join(root, 'voice.wav');
    assert.equal(spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=2', source]).status, 0);
    const input = { schemaVersion: 1, title: 'Flood narrative', storyMode: 'historical_fiction', audio: 'voice.wav', sources: ['https://example.org/tablet'], cues: [{ start: 0, end: 1, text: 'The river rose.' }] };
    const file = path.join(root, 'story.json');
    await writeFile(file, JSON.stringify(input));
    const library = new StoryLibrary(path.join(root, 'library'), ffmpeg);
    const first = await library.importManifest(file);
    assert.equal((await library.importManifest(file)).id, first.id);
    const reopened = new StoryLibrary(path.join(root, 'library'), ffmpeg);
    assert.deepEqual(await reopened.list(), [first]);
    assert.equal(first.metadata.sources[0], input.sources[0]);
    const session = parseSession({ ...starterSession(), blocks: [{ ...newBlock('story', first.id), repeats: 1 }] });
    assert.equal(session.blocks[0].kind, 'story');
    assert.ok(compileTimeline(session, [first], { [first.id]: first.duration }).duration >= 2);
    await writeFile(file, JSON.stringify({ ...input, audio: '../voice.wav' }));
    await assert.rejects(library.importManifest(file), /beside/);
    await assert.rejects(library.media('../voice.wav'), /Unknown/);
    assert.throws(() => validateManifest({ ...input, cues: [{ start: 2, end: 1, text: 'Invalid' }] }));
  } finally { await rm(root, { recursive: true, force: true }); }
});
