import test from 'node:test';
import assert from 'node:assert/strict';
import { looks, reelLook, reelScript, styledScript } from '../src/shorts/explainer/reels.ts';
import { parseExplainerScript, explainerTotal } from '../src/shorts/explainer/script.ts';
import { restoreShortProject } from '../src/shorts/model.ts';

for (const look of Object.keys(looks))
  test('illustrated reel ' + look, () => {
    const script = reelScript(look);
    const project = restoreShortProject({ template: 'explainer', script });
    assert.equal(reelLook(project.script), look);
    const scenes = parseExplainerScript(script);
    assert.equal(explainerTotal(scenes), look === 'hours' ? 12 : look === 'gates' ? 20 : 15);
    assert.ok(scenes.every((s) => s.caption && s.note));
    assert.deepEqual(parseExplainerScript(styledScript(script, 'tide')), scenes);
    assert.equal(reelLook(styledScript(script, '')), undefined);
  });

import { syncReel } from '../src/shorts/explainer/sync.ts';
import { illustrationFor } from '../src/shorts/explainer/reels.ts';
const script = parseExplainerScript('> Moon | 3s\nWait here.\n> Dawn | 4s\nOpen it.');
const pcm = new Float32Array(5000);
pcm.fill(0.25, 200, 1200);
pcm.fill(0.25, 3000, 4000);
test('word spans preserve pauses and set scene boundaries', () => {
  const words = ['Wait', 'here', 'open', 'it'].map((word, i) => ({
    word,
    start: [0.2, 0.9, 3, 3.6][i],
    end: [0.5, 1.2, 3.5, 4][i],
  }));
  const result = syncReel(script, { words, cues: [] }, [pcm], 1000);
  assert.equal(result.mode, 'Word timestamps');
  assert.equal(result.scenes[1].start, 3);
  assert.equal(result.scenes[1].end, 5);
  assert.deepEqual(result.scenes[0].highlights, words.slice(0, 2));
});
test('caption fallback respects gaps and rejects unrelated text', () => {
  const cues = [
    { text: 'Wait here', start: 0.2, end: 1.2 },
    { text: 'Open it', start: 3, end: 4 },
  ];
  assert.match(syncReel(script, { cues }, [pcm], 1000).mode, /Caption cues/);
  cues[0].text = 'Other words';
  const result = syncReel(script, { cues }, [pcm], 1000);
  assert.match(result.mode, /Audio estimate/);
  assert.equal(result.scenes[1].start, 3);
  assert.equal(result.scenes[0].speech.length, 2);
  assert.match(syncReel(script, { cues: [] }, [new Float32Array(5000)], 1000).mode, /no speech/);
});
test('scene text selects an illustration', () => {
  for (const word of ['key', 'door', 'letter', 'hourglass', 'candle'])
    assert.equal(illustrationFor(word), word);
  assert.equal(illustrationFor('Drift along the river'), 'tide');
});
