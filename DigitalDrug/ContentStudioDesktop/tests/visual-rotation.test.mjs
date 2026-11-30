import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, restoreSettings } from '../src/core/model.ts';
import { DEFAULT_ROTATION, restoreRotation, visualRotationAt } from '../src/core/visualRotation.ts';
import { starterSession, parseSession } from '../src/live/model.ts';

const catalog = ['wormhole', 'spiral', 'liquid'];
const rotation = { enabled: true, interval: 240, fade: 12, visuals: ['spiral', 'liquid'] };
const at = time => visualRotationAt(time, 'wormhole', rotation, catalog);
test('four-minute change starts exactly at 240 seconds and fades continuously', () => {
  assert.equal(at(237).from, 'wormhole');
  assert.equal(at(239).warm, 'spiral');
  assert.deepEqual(at(240), { from: 'wormhole', to: 'spiral', blend: 0, warm: null });
  assert.equal(at(246).blend, .5);
  assert.equal(at(252).from, 'spiral');
  assert.equal(at(480).to, 'liquid');
  assert.equal(at(720).to, 'wormhole');
  assert.ok(at(251.99).blend > .999);
});
test('unknown and duplicate IDs are filtered, and a single visual stays stable', () => {
  const selected = { ...rotation, visuals: ['unknown', 'spiral', 'spiral', 'wormhole'] };
  assert.equal(visualRotationAt(480, 'wormhole', selected, catalog).to, 'wormhole');
  assert.equal(visualRotationAt(500, 'wormhole', { ...rotation, visuals: [] }, catalog).from, 'wormhole');
  assert.equal(visualRotationAt(500, 'wormhole', { ...rotation, enabled: false }, catalog).from, 'wormhole');
});
test('saved sessions restore rotation and older files keep rotation disabled', () => {
  const legacy = { ...DEFAULT_SETTINGS }; delete legacy.rotation;
  assert.equal(restoreSettings(legacy).rotation.enabled, false);
  assert.equal(restoreSettings(legacy).rotation.interval, 240);
  const session = starterSession();
  session.settings.rotation = rotation;
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))).settings.rotation, rotation);
  const invalid = restoreRotation({ enabled: true, interval: 6, fade: 30, visuals: [null, 'spiral', 'spiral'] });
  assert.equal(invalid.fade, 3);
  assert.deepEqual(invalid.visuals, ['spiral']);
  assert.equal(restoreRotation({ interval: NaN }).interval, DEFAULT_ROTATION.interval);
});
