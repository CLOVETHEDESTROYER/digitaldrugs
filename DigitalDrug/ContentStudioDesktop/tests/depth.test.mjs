import test from 'node:test';
import assert from 'node:assert/strict';
import { planePose, splitPixels } from '../src/shorts/explainer/depth.ts';
import { cameras, restoreCinema } from '../src/shorts/explainer/cinema.ts';
import { restoreArt } from '../src/shorts/storyArt.ts';
import { buildImageRequest } from '../electron/shorts-ai.cjs';

test('projected planes stay inside the crop and near objects travel farther', () => {
  for (const mode of Object.keys(cameras))
    for (const plane of [-1, 0, 1])
      for (const t of [-0.5, 0, 0.25, 0.5, 1, 1.2]) {
        const p = planePose(mode, 0, t, 100, 100, plane);
        assert.ok(p.x <= 0 && p.y <= 0 && p.zoom + p.x >= 1 && p.zoom + p.y >= 1);
        assert.deepEqual(planePose(mode, 0, t, 55, 0, plane), planePose(mode, 0, t, 55, 0, 0));
      }
  const [far, subject, near] = [-1, 0, 1].map(
    (z) => planePose('right', 0, 0, 80, 70, z).x - planePose('right', 0, 1, 80, 70, z).x,
  );
  assert.ok(near > subject && subject > far && far > 0);
  assert.equal(restoreCinema({ enabled: true }).depth, 0);
  assert.equal(restoreCinema({ depth: 150 }).depth, 100);
});
test('mask separates original pixels and rejects unusable input', () => {
  const pixels = () => new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255, 7, 8, 9, 255]);
  const source = pixels();
  const front = splitPixels(
    source,
    new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 255]),
  );
  assert.deepEqual([...source], [1, 2, 3, 0, 4, 5, 6, 255, 7, 8, 9, 0]);
  assert.deepEqual([...front], [1, 2, 3, 0, 4, 5, 6, 0, 7, 8, 9, 255]);
  assert.throws(() => splitPixels(pixels(), pixels()), /Unusable/);
});
test('layer ids survive draft restoration, invalid layers preserve the original', () => {
  const id = () => crypto.randomUUID();
  const frame = { key: 'test', id: id(), layers: { background: id(), subject: id(), foreground: id() } };
  const art = { character: 'Mira', style: 'Ink', portrait: id(), frames: [frame] };
  assert.deepEqual(restoreArt(art), art);
  frame.layers.background = 'invalid';
  assert.deepEqual(restoreArt(art).frames, [{ key: 'test', id: frame.id }]);
});
test('both editing requests use the supplied scene and aspect ratio', () => {
  for (const kind of ['depth-mask', 'clean-plate']) {
    const { body } = buildImageRequest({
      kind,
      reference: 'data:image/jpeg;base64,YWJj',
      shape: 'landscape',
    });
    assert.equal(body.input[0].data, 'YWJj');
    assert.equal(body.response_format.aspect_ratio, '16:9');
    assert.match(body.input[1].text, kind === 'depth-mask' ? /segmentation/ : /Inpaint/);
    assert.throws(() => buildImageRequest({ kind, reference: 'http://external' }), /JPEG/);
  }
});
