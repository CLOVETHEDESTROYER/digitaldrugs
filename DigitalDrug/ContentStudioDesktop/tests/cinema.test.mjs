import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cinematic,
  cameras,
  cameraPose,
  sceneEffect,
  atmosphere,
  effects,
} from '../src/shorts/explainer/cinema.ts';
import { restoreShortProject } from '../src/shorts/model.ts';

test('camera paths cover the full frame even at transition boundaries', () => {
  for (const camera of Object.keys(cameras))
    for (const movement of [0, 55, 100])
      for (let i = -1; i <= 101; i++) {
        const { zoom, x, y } = cameraPose(camera, 3, i / 100, movement);
        assert.ok(x <= 0 && y <= 0 && x + zoom >= 1 && y + zoom >= 1);
        if (!movement || camera === 'still') assert.equal(zoom, 1);
      }
  assert.ok(cameraPose('left', 0, 0, 80).x < cameraPose('left', 0, 1, 80).x);
  assert.equal(cameraPose('pull', 0, 1, 100).zoom, 1);
});
test('saved motion preserves overrides when disabled and leaves legacy drafts alone', () => {
  assert.equal(restoreShortProject({}).cinema, undefined);
  const cinema = { ...cinematic, enabled: false, shots: { 2: { effect: 'fog', camera: 'rise' } } };
  assert.deepEqual(restoreShortProject({ cinema }).cinema, cinema);
  const clean = restoreShortProject({
    cinema: { movement: -2, intensity: 150, shots: { 3: { camera: 'invalid' } } },
  }).cinema;
  assert.deepEqual(clean.shots, {});
  assert.equal(clean.movement, 0);
  assert.equal(clean.intensity, 100);
});
test('automatic effects recognize scene notes and caption words', () => {
  for (const [caption, effect] of Object.entries({
    candle: 'embers',
    rainfall: 'rain',
    sunrise: 'rays',
    moonlight: 'fireflies',
    lake: 'fog',
    rainbow: 'off',
  }))
    assert.equal(sceneEffect({ note: '', caption }), effect);
  assert.equal(sceneEffect({ note: 'Storm', caption: 'Home' }), 'rain');
});
test('environment motion reproduces the same drawing commands after seeking', () => {
  function record(effect, t) {
    const calls = [];
    const ctx = new Proxy(
      {},
      {
        get:
          (_, key) =>
          (...args) => {
            calls.push([key, ...args]);
            return { addColorStop() {} };
          },
      },
    );
    atmosphere(ctx, effect, t, 540, 960, 55);
    return calls;
  }
  for (const effect of Object.keys(effects).filter((e) => !['auto', 'off'].includes(e))) {
    const first = record(effect, 3);
    assert.notDeepEqual(record(effect, 5), first);
    assert.deepEqual(record(effect, 3), first);
  }
  assert.deepEqual(record('off', 2), []);
});
