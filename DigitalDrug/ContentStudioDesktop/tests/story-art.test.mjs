import test from 'node:test';
import assert from 'node:assert/strict';
import { buildImageRequest } from '../electron/shorts-ai.cjs';
import { frameKey } from '../src/shorts/storyArt.ts';
import { restoreShortProject } from '../src/shorts/model.ts';

test('story images reuse a single portrait across distinct scene prompts', () => {
  const character = 'Mira, silver braid, amber coat';
  const portrait = buildImageRequest({ kind: 'portrait', character, shape: 'square' }).body;
  assert.equal(portrait.response_format.aspect_ratio, '1:1');
  assert.equal(portrait.input.length, 1);
  for (const scene of ['Looking at the lake', 'Lighting the candle']) {
    const { body } = buildImageRequest({
      kind: 'scene',
      scene,
      character,
      reference: 'data:image/jpeg;base64,YWJj',
      style: 'Ink',
    });
    assert.deepEqual(body.input[0], { type: 'image', mime_type: 'image/jpeg', data: 'YWJj' });
    for (const detail of [scene, character, 'Ink']) assert.ok(body.input[1].text.includes(detail));
    assert.equal(body.response_format.aspect_ratio, '9:16');
  }
  assert.throws(
    () => buildImageRequest({ kind: 'scene', character, reference: 'https://example.com/a.jpg' }),
    /portrait/,
  );
});
test('draft art survives retiming but does not carry over to different content or aspect ratios', () => {
  const s = { note: 'Sunset', caption: 'At dusk', index: 0 };
  const key = frameKey(s, 'portrait');
  assert.equal(key, frameKey({ ...s, start: 3 }, 'portrait'));
  assert.notEqual(key, frameKey({ ...s, caption: 'At dawn' }, 'portrait'));
  assert.notEqual(key, frameKey(s, 'square'));
  const storyArt = {
    character: 'Mira',
    style: 'Ink',
    portrait: crypto.randomUUID(),
    frames: [{ key, id: crypto.randomUUID() }],
  };
  assert.deepEqual(restoreShortProject({ storyArt }).storyArt, storyArt);
  assert.deepEqual(restoreShortProject({ storyArt: { ...storyArt, portrait: 'bad' } }).storyArt.frames, []);
});
