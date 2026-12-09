import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, rmdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { wavBytes } from '../src/core/pcm.ts';
import { restoreShortProject } from '../src/shorts/model.ts';
import { buildSocialPostCopy } from '../src/shorts/postCopy.ts';
import { parseSavedDrafts, upsertDraft, buildMultiAspectQueueItems } from '../src/shorts/drafts.ts';

const createDefaultShortProject = () => restoreShortProject({});

const require = createRequire(import.meta.url);
const ffmpeg = require('ffmpeg-static');
const { ExportJob, validateRequest } = require('../electron/export.cjs');

test('buildSocialPostCopy formats clean captions and tailored hashtags per template', () => {
  const freq = createDefaultShortProject();
  freq.template = 'frequency-loop';
  freq.title = '528 Hz Miracle Repair';
  freq.hookText = 'LISTEN TO *528 HZ*\nFOR 60 SECONDS';
  freq.customToneHz = 528;
  freq.secondaryToneHz = 888;
  freq.beat = 'theta';
  const freqCopy = buildSocialPostCopy(freq);
  assert.ok(!freqCopy.includes('*'));
  assert.ok(freqCopy.includes('528 Hz + 888 Hz + theta binaural waves'));
  assert.ok(freqCopy.includes('#528hz'));
  assert.ok(freqCopy.includes('#888hz'));
  assert.ok(freqCopy.includes('#thetawaves'));

  const breath = createDefaultShortProject();
  breath.template = 'breath-timer';
  breath.title = '4-7-8 Deep Sleep Reset';
  breath.breathRhythm = '4-7-8';
  breath.breathCycles = 3;
  const breathCopy = buildSocialPostCopy(breath);
  assert.ok(breathCopy.includes('Guided Breath Timer:'));
  assert.ok(breathCopy.includes('(3 cycles)'));
  assert.ok(breathCopy.includes('#breathwork'));

  const compare = createDefaultShortProject();
  compare.template = 'frequency-compare';
  compare.customToneHz = 440;
  compare.secondaryToneHz = 432;
  const compareCopy = buildSocialPostCopy(compare);
  assert.ok(compareCopy.includes('440 Hz vs 432 Hz'));
  assert.ok(compareCopy.includes('#432hzvs440hz'));

  const numerology = createDefaultShortProject();
  numerology.template = 'explainer-scene';
  numerology.title = 'Life Path 9: The Old Soul';
  numerology.subtitle = 'Numerology breakdown';
  assert.ok(buildSocialPostCopy(numerology).includes('#numerology'));

  const zodiac = createDefaultShortProject();
  zodiac.template = 'explainer-scene';
  zodiac.title = '♏ Scorpio Frequency';
  assert.ok(buildSocialPostCopy(zodiac).includes('#zodiac'));
});

test('drafts helpers parse, upsert, deduplicate and build 3-shape multi-aspect queues', () => {
  const base = createDefaultShortProject();
  base.id = 'draft-alpha';
  base.title = '777 Hz Angelic Luck';

  const first = upsertDraft([], base, '2026-01-01T00:00:00.000Z');
  assert.equal(first.length, 1);
  assert.equal(first[0].id, 'draft-alpha');

  const secondProject = { ...base, id: 'draft-beta', title: '888 Hz Abundance' };
  const two = upsertDraft(first, secondProject, '2026-01-02T00:00:00.000Z');
  assert.deepEqual(two.map(d => d.id), ['draft-beta', 'draft-alpha']);

  const updated = upsertDraft(two, { ...base, title: '777 Hz Updated' }, '2026-01-03T00:00:00.000Z');
  assert.deepEqual(updated.map(d => d.id), ['draft-alpha', 'draft-beta']);
  assert.equal(updated[0].project.title, '777 Hz Updated');

  const parsed = parseSavedDrafts([
    { id: 'draft-alpha', savedAt: '2026-01-03T00:00:00.000Z', project: { title: 'Restored', fps: 60 } },
    null,
    { missingId: true },
  ]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].project.title, 'Restored');
  assert.equal(parsed[0].project.fps, 60);

  const queue = buildMultiAspectQueueItems({ ...base, fps: 60 });
  assert.equal(queue.length, 3);
  assert.deepEqual(queue.map(q => q.project.shape), ['portrait', 'square', 'landscape']);
  assert.ok(queue[0].label.includes('9:16'));
  assert.ok(queue[1].label.includes('1:1'));
  assert.ok(queue[2].label.includes('16:9'));
});

test('export pipeline validates encoder/postText and writes post.txt alongside video', async () => {
  const baseReq = {
    duration: 2 / 30,
    width: 720,
    height: 1280,
    audio: wavBytes([new Float32Array(2940), new Float32Array(2940)], 44100),
    recording: { id: 'short-1', title: 'Post Copy Test', fileName: 'short.wav', timing: 'timed' },
    settings: {},
    srt: '1\n00:00:00,000 --> 00:00:00,060\nTest\n',
    encoder: 'cpu',
    postText: '528 Hz Miracle\n\n#zenwave #528hz\n',
  };

  assert.equal(validateRequest(baseReq).encoder, 'cpu');
  assert.equal(validateRequest({ ...baseReq, encoder: 'gpu' }).encoder, 'gpu');
  assert.throws(() => validateRequest({ ...baseReq, encoder: 'invalid-enc' }));
  assert.throws(() => validateRequest({ ...baseReq, postText: 12345 }));

  const root = await mkdtemp(path.join(os.tmpdir(), 'zenwave-postcopy-test-'));
  let job;
  try {
    const image = spawnSync(ffmpeg, [
      '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=navy:s=720x1280',
      '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'mjpeg', 'pipe:1',
    ], { windowsHide: true, maxBuffer: 4000000 });
    assert.equal(image.status, 0, image.stderr.toString());
    const jpeg = Uint8Array.from(image.stdout).buffer;

    job = await ExportJob.create(root, baseReq, ffmpeg);
    await job.write(jpeg, 0);
    await job.write(jpeg, 1);
    const video = await job.finish();
    assert.ok((await readFile(video)).length > 1000);

    const files = (await readdir(job.directory)).sort();
    assert.deepEqual(files, ['ZenWave.mp4', 'captions.srt', 'post.txt', 'project.json']);
    const postTxt = await readFile(path.join(job.directory, 'post.txt'), 'utf8');
    assert.ok(postTxt.includes('#528hz'));
    const meta = JSON.parse(await readFile(path.join(job.directory, 'project.json'), 'utf8'));
    assert.equal(meta.encoder, 'libx264');

    for (const file of files) await rm(path.join(job.directory, file));
    await rmdir(job.directory);

    // Cancelled job cleans up post.txt too
    job = await ExportJob.create(root, baseReq, ffmpeg);
    await job.write(jpeg, 0);
    await job.cancel();
    assert.deepEqual(await readdir(root), []);
  } finally {
    await job?.cancel();
    await rmdir(root);
  }
});
