import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, rmdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { wavBytes } from '../src/core/pcm.ts';
import { breathPhaseAt, cloneShortPreset, restoreShortProject, SHORT_PRESETS, spineStepAt } from '../src/shorts/model.ts';
import { interpolateWordTimings, parseAccentMarkup } from '../src/shorts/typography.ts';
import { synthesizeShortMix } from '../src/shorts/mixCore.ts';

const require = createRequire(import.meta.url);
const ffmpeg = require('ffmpeg-static');
const { ExportJob, validateRequest } = require('../electron/export.cjs');

test('parseAccentMarkup and interpolateWordTimings split words cleanly', () => {
  const spans = parseAccentMarkup('Say these 7 sounds *slowly*, with me.');
  assert.deepEqual(spans, [
    { text: 'Say these 7 sounds ', accent: false },
    { text: 'slowly', accent: true },
    { text: ', with me.', accent: false },
  ]);

  const words = interpolateWordTimings('Listen *deeply* now', 1, 4);
  assert.equal(words.length, 3);
  assert.equal(words[1].text, 'deeply');
  assert.equal(words[1].accent, true);
  assert.ok(Math.abs(words[0].start - 1) < 1e-6);
  assert.ok(Math.abs(words[2].end - 4) < 1e-6);
  assert.ok(words[0].end <= words[1].start + 1e-6);
});

test('Shorts model presets, step boundaries and sanitization behave deterministically', () => {
  const restored = restoreShortProject({
    template: 'breath-challenge',
    theme: 'invalid-theme',
    fps: 60,
    duration: 999,
    beatLevel: 5,
    hookText: 'CAN YOU REACH THE *CROWN*?',
  });
  assert.equal(restored.template, 'breath-challenge');
  assert.equal(restored.theme, 'obsidian');
  assert.equal(restored.fps, 60);
  assert.equal(restored.duration, 180);
  assert.equal(restored.beatLevel, 0.15);

  const first = spineStepAt(0, 21);
  const last = spineStepAt(20.99, 21);
  assert.equal(first.index, 0);
  assert.equal(first.chakra.hz, 396);
  assert.equal(last.index, 6);
  assert.equal(last.chakra.hz, 963);

  const challenge = cloneShortPreset('breath-challenge-60');
  const inhale = breathPhaseAt(1, challenge);
  const hold = breathPhaseAt(30, challenge);
  const exhale = breathPhaseAt(58, challenge);
  assert.equal(inhale.phase, 'inhale');
  assert.equal(hold.phase, 'hold');
  assert.ok(hold.holdProgress > 0.4 && hold.holdProgress < 0.7);
  assert.equal(exhale.phase, 'exhale');
  assert.equal(exhale.holdProgress, 1);
});

test('synthesizeShortMix generates bounded 44.1 kHz stereo audio for procedural templates', () => {
  for (const preset of SHORT_PRESETS.filter(p => p.template !== 'sacred-short')) {
    const shortProject = { ...preset, duration: 15, breathCycles: 1 };
    const mix = synthesizeShortMix(shortProject, 44100, null, null);
    assert.equal(mix.full.length, 2);
    assert.equal(mix.full[0].length, Math.ceil(mix.duration * 44100));
    let peak = 0;
    for (let i = 0; i < mix.full[0].length; i += 37) {
      peak = Math.max(peak, Math.abs(mix.full[0][i]), Math.abs(mix.full[1][i]));
    }
    assert.ok(peak > 0.01 && peak <= 0.98, `Expected audible bounded mix for ${preset.id}, got peak ${peak}`);
  }
});

test('export pipeline supports 60 fps MP4 exports alongside default 30 fps', async () => {
  const baseRequest = {
    duration: 2 / 60,
    width: 720,
    height: 1280,
    fps: 60,
    audio: wavBytes([new Float32Array(1470), new Float32Array(1470)], 44100),
    recording: { id: 'bija-7-sounds', title: '7 Chakra Bija Sounds', fileName: 'bija.wav', timing: 'timed' },
    settings: { fps: 60 },
    srt: '',
  };
  assert.throws(() => validateRequest({ ...baseRequest, fps: 120 }));
  assert.doesNotThrow(() => validateRequest(baseRequest));

  const root = await mkdtemp(path.join(os.tmpdir(), 'zenwave-shorts-export-'));
  let job;
  try {
    const image = spawnSync(
      ffmpeg,
      ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=720x1280', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'mjpeg', 'pipe:1'],
      { windowsHide: true, maxBuffer: 4000000 },
    );
    assert.equal(image.status, 0, image.stderr.toString());
    const jpeg = Uint8Array.from(image.stdout).buffer;
    job = await ExportJob.create(root, baseRequest, ffmpeg);
    await job.write(jpeg, 0);
    await job.write(jpeg, 1);
    const video = await job.finish();
    assert.ok((await readFile(video)).length > 1000);
    const meta = JSON.parse(await readFile(path.join(job.directory, 'project.json'), 'utf8'));
    assert.equal(meta.fps, 60);
    assert.equal(meta.frames, 2);
    for (const file of await readdir(job.directory)) await rm(path.join(job.directory, file));
    await rmdir(job.directory);
  } finally {
    await job?.cancel();
    await rmdir(root);
  }
});
