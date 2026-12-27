import test from 'node:test';
import assert from 'node:assert/strict';
import { actingPose, natural, restoreActing } from '../src/shorts/explainer/acting.ts';
import { restoreArt } from '../src/shorts/storyArt.ts';
import { buildImageRequest } from '../electron/shorts-ai.cjs';
import { restoreCinema, cinematic } from '../src/shorts/explainer/cinema.ts';

test('motion seeks deterministically, with full blinks and a slower exhale', () => {
  const pose = actingPose(1.82);
  assert.equal(pose.blink, 1);
  assert.equal(actingPose(1.6).blink, 0);
  assert.equal(actingPose(2.1).blink, 0);
  assert.ok(actingPose(2).breath > actingPose(4).breath);
  assert.ok(actingPose(4).breath > actingPose(5.5).breath);
  assert.deepEqual(actingPose(1.82), pose);
});
test('character controls are independent and survive reload', () => {
  const settings = { ...natural, head: false, blinking: false };
  const pose = actingPose(1.82, settings);
  assert.equal(pose.tilt, 0);
  assert.equal(pose.nod, 0);
  assert.equal(pose.blink, 0);
  assert.ok(pose.breath > 0);
  assert.equal(actingPose(1.82, { ...natural, breathing: false }).breath, 0);
  assert.equal(restoreActing({ ...natural, strength: 999 }).strength, 100);
  assert.deepEqual(restoreCinema({ ...cinematic, acting: settings }).acting, settings);
});
test('invalid character anchors drop motion without losing depth layers', () => {
  const id = () => crypto.randomUUID();
  const rig = { body: id(), head: id(), eyes: id(), x: 0.5, y: 0.4, size: 0.2 };
  const layers = { subject: id(), background: id(), rig };
  const art = { character: 'Mira', style: 'ink', portrait: id(), frames: [{ id: id(), key: '1', layers }] };
  assert.deepEqual(restoreArt(art), art);
  rig.x = Infinity;
  const restored = restoreArt(art).frames[0].layers;
  assert.equal(restored.rig, undefined);
  assert.equal(restored.subject, layers.subject);
});
test('character preparation requests scene-aligned head and eyelid artwork', () => {
  for (const kind of ['head-mask', 'closed-eyes']) {
    const { body } = buildImageRequest({ kind, reference: 'data:image/jpeg;base64,YWJj' });
    assert.equal(body.input[0].data, 'YWJj');
    assert.match(body.input[1].text, kind === 'head-mask' ? /eyelids solid red/ : /close both eyes/);
    assert.throws(() => buildImageRequest({ kind, reference: 'invalid' }));
  }
});
