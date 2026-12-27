import assert from 'node:assert/strict';
import test from 'node:test';
import { NumberOrbit } from '../src/core/NumberOrbit.ts';
import { practiceForCycle, parseSession, quantumBlock, starterSession } from '../src/live/model.ts';
import { defaultQuantum, restoreQuantum } from '../src/shorts/quantum.ts';

test('Repeated digits share geometry but visit alternate hands independently', () => {
  const orbit = new NumberOrbit();
  const cue = { digits: '00123456789', active: 0 };
  orbit.update(cue, 1, 'hands', 0, 1);
  const digits = orbit.scene.children.filter(child => child.isMesh);
  assert.equal(digits.length, 11);
  assert.equal(digits[0].geometry, digits[1].geometry);
  assert.equal(digits[0].position.x, -.47);
  orbit.update({ digits: '00', active: 1 }, 2, 'hands', 0, 1);
  assert.ok(Math.abs(digits[1].position.x - .47) < 1e-9);
  assert.equal(digits.filter(d => d.visible).length, 2);
  orbit.update(cue, 1, 'hands', 0, 1);
  assert.equal(digits.filter(d => d.visible).length, 11);
  orbit.dispose();
});

test('LIVE persists grouped zeroes and rejects incomplete cycles or empty codes', () => {
  const block = quantumBlock();
  Object.assign(block.quantum, { presetId: 'custom', customDigits: '00 13', focus: 'feet' });
  const session = { ...starterSession(), blocks: [block] };
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))).blocks, [block]);
  block.seconds = 31;
  assert.throws(() => parseSession(session), /30-second/);
  block.seconds = 60;
  block.quantum.customDigits = '';
  assert.throws(() => parseSession(session), /digits/);
});

test('Older body drafts retain their original appearance', () => {
  const current = { ...defaultQuantum(), visual: 'cinematic-body' };
  assert.equal(restoreQuantum(current).floating, true);
  delete current.floating;
  assert.equal(restoreQuantum(current).floating, false);
});

test('Rotation starts from the selected preset, keeps pacing and restores the edited intention on wrap', () => {
  const block = quantumBlock();
  block.rotateCodes = true;
  Object.assign(block.quantum, { presetId: 'gateway-55515', intention: 'Take a moment.', pace: 'slow' });
  const saved = parseSession({ ...starterSession(), blocks: [block] }).blocks[0];
  assert.deepEqual(practiceForCycle(saved, 0), block.quantum);
  const next = practiceForCycle(saved, 1);
  assert.equal(next.presetId, 'calm-code');
  assert.equal(next.pace, 'slow');
  assert.equal(next.intention, defaultQuantum().intention);
  assert.deepEqual(practiceForCycle(saved, 9), block.quantum);
  Object.assign(block.quantum, { presetId: 'custom', customDigits: '000' });
  assert.equal(practiceForCycle(block, 1).customDigits, '000');
  assert.equal(parseSession({ ...starterSession(), blocks: [block] }).blocks[0].rotateCodes, undefined);
});

test('Digit flight holds at contact and is reproducible after a seek', () => {
  const orbit = new NumberOrbit();
  const sample = progress => {
    orbit.update({ digits: '54', active: 0, progress }, progress, 'chest', 0, Math.sin(progress*Math.PI)**2);
    return orbit.scene.children.find(c => c.isMesh).position.clone();
  };
  const approach = sample(.2);
  assert.ok(approach.x > 0);
  assert.ok(sample(.42).distanceTo(sample(.58)) < 1e-9);
  assert.deepEqual(sample(.2), approach);
  orbit.update({ digits: '54' }, 3, 'none', 0, 0);
  assert.equal(orbit.scene.children.find(c => c.type === 'Line').visible, false);
  orbit.dispose();
});
