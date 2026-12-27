import assert from 'node:assert/strict';
import test from 'node:test';
import { bodyChannels, flowTarget } from '../src/core/bodyFlow.ts';
import { ATTENTION_POINTS } from '../src/core/energyBody.ts';
import { defaultQuantum, restoreQuantum } from '../src/shorts/quantum.ts';
import { starterSession, quantumBlock, parseSession, practiceForCycle } from '../src/live/model.ts';

test('Paired regions follow the same digit ordinal as the orbit, even for repeated digits', () => {
  for (const focus of ['hands', 'shoulders', 'feet', 'chest', 'head']) {
    const points = ATTENTION_POINTS[focus];
    for (let i = 0; i < 16; i++) assert.deepEqual(flowTarget(focus, i), points[i % points.length]);
  }
  assert.equal(flowTarget('none'), undefined);
});

test('Body channels stay continuous and deterministic at both detail levels', () => {
  for (const light of [true, false]) {
    const { points, lines } = bodyChannels(light);
    const { position, channel } = points.attributes;
    assert.equal(position.count, channel.count);
    assert.ok(position.array.every(Number.isFinite));
    assert.deepEqual(position.array, bodyChannels(light).points.attributes.position.array);
    const edges = lines.index.array;
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i],
        b = edges[i + 1];
      assert.equal(channel.getY(a), channel.getY(b));
      assert.equal(channel.getZ(a), channel.getZ(b));
      assert.ok(channel.getX(a) < channel.getX(b));
    }
  }
  assert.ok(
    bodyChannels(true).points.attributes.position.count <
      bodyChannels(false).points.attributes.position.count,
  );
});

test('Short drafts and rotating LIVE blocks preserve flow independently of floating numbers', () => {
  for (const flow of ['radiant', 'soft', 'off']) {
    const q = restoreQuantum({ ...defaultQuantum(), flow, floating: false });
    assert.equal(q.flow, flow);
    assert.equal(q.floating, false);
    const block = quantumBlock();
    block.quantum.flow = flow;
    block.rotateCodes = true;
    const saved = parseSession({ ...starterSession(), blocks: [block] });
    assert.equal(practiceForCycle(saved.blocks[0], 1).flow, flow);
  }
});

test('Existing practices retain the previous look until flow is selected', () => {
  const saved = defaultQuantum();
  assert.equal(saved.flow, 'radiant');
  delete saved.flow;
  assert.equal(restoreQuantum(saved).flow, 'off');
});
