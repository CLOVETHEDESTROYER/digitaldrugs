import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, rmdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { wavBytes } from '../src/core/pcm.ts';
const require = createRequire(import.meta.url);
const ffmpeg = require('ffmpeg-static');
const { ExportJob, validateRequest } = require('../electron/export.cjs');
function request() {
  return { duration: 2 / 30, width: 720, height: 1280, audio: wavBytes([new Float32Array(2940), new Float32Array(2940)], 44100),
    recording: { id: 'fixture', title: 'Export fixture', fileName: 'fixture.wav', timing: 'timed', words: [{ word: 'Test', start: 0, end: .06 }], scenes: [{ id: 's1', start: 0, end: .06, cue: 'Test', label: '', theme: 'river', motion: 'drift', pace: 'calm' }] }, settings: {}, srt: '1\n00:00:00,000 --> 00:00:00,060\nTest\n' };
}
test('rejects malformed export audio, geometry and duration', () => {
  assert.throws(() => validateRequest({ ...request(), duration: NaN }));
  assert.throws(() => validateRequest({ ...request(), width: 3 }));
  assert.throws(() => validateRequest({ ...request(), audio: new ArrayBuffer(45) }));
  assert.throws(() => validateRequest({ ...request(), duration: 10 }));
});
test('real encoder exports ordered frames, writes companions and cleans cancelled jobs', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'zenwave-export-test-'));
  let job;
  try {
    const image = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=teal:s=720x1280', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'mjpeg', 'pipe:1'], { windowsHide: true, maxBuffer: 4000000 });
    assert.equal(image.status, 0, image.stderr.toString());
    const jpeg = Uint8Array.from(image.stdout).buffer;
    job = await ExportJob.create(root, request(), ffmpeg);
    await assert.rejects(job.write(jpeg, 1), /timeline order/);
    await assert.rejects(job.finish(), /incomplete/);
    await job.write(jpeg, 0); await job.write(jpeg, 1);
    const video = await job.finish();
    assert.ok((await readFile(video)).length > 1000);
    const receipt = JSON.parse(await readFile(path.join(job.directory, 'project.json'), 'utf8'));
    assert.equal(receipt.frames, 2);
    assert.deepEqual(receipt.recording.words, request().recording.words);
    assert.deepEqual(receipt.recording.scenes, request().recording.scenes);
    assert.ok((await readFile(path.join(job.directory, 'captions.srt'), 'utf8')).includes('Test'));
    assert.deepEqual((await readdir(job.directory)).sort(), ['ZenWave.mp4', 'captions.srt', 'project.json']);
    for (const file of await readdir(job.directory)) await rm(path.join(job.directory, file));
    await rmdir(job.directory);
    job = await ExportJob.create(root, request(), ffmpeg);
    await job.write(jpeg, 0); await job.cancel();
    await assert.rejects(job.write(jpeg, 1), /no longer running/);
    assert.deepEqual(await readdir(root), []);
  } finally {
    await job?.cancel();
    await rmdir(root);
  }
});
