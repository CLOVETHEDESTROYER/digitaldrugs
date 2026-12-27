import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCharacter,
  parseLibrary,
  saveCharacter,
  styles,
  styleName,
} from '../src/shorts/characterStore.ts';
import { emptyArt } from '../src/shorts/storyArt.ts';

const art = {
  ...emptyArt,
  portrait: crypto.randomUUID(),
  character: 'Mira in amber',
  frames: [{ key: '1', id: crypto.randomUUID() }],
};
test('a library entry preserves identity and style independently of scene images', () => {
  const entries = saveCharacter([], ' Mira ', art);
  const [saved] = parseLibrary(JSON.parse(JSON.stringify(entries)));
  assert.equal(saved.name, 'Mira');
  assert.equal(saved.frames, undefined);
  assert.deepEqual(applyCharacter(emptyArt, saved), { ...art, frames: [] });
  assert.deepEqual(applyCharacter(art, saved), art);
  assert.deepEqual(applyCharacter(art, { ...saved, style: 'Charcoal' }).frames, []);
  assert.deepEqual(applyCharacter(art, { ...saved, portrait: crypto.randomUUID() }).frames, []);
  assert.equal(art.frames.length, 1);
  assert.throws(() => saveCharacter(entries, 'mira', art));
  assert.throws(() => saveCharacter([], 'Mira', emptyArt));
  assert.throws(() => parseLibrary([{ ...saved, portrait: 'bad' }]));
});
test('each art preset has a distinct editable prompt that fits the generation request', () => {
  assert.equal(styles.length, 6);
  for (const [name, prompt] of styles) {
    assert.equal(styleName(prompt), name);
    assert.ok(prompt.length > 0 && prompt.length <= 250);
    assert.equal(styleName(prompt + ' extra'), 'Custom');
  }
});
