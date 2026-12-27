import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compileQuantum,
  quantumSequence,
  defaultQuantum,
  restoreQuantum,
  QUANTUM_PRESETS,
  paces,
  bundledFits,
} from '../src/shorts/quantum.ts';
import { numberRows } from '../src/shorts/templates/numberGuide.ts';
test('guided sequences keep every digit in order and inside each phase', () => {
  for (const id of [...QUANTUM_PRESETS.map((p) => p.id), 'custom'])
    for (const duration of [30, 45, 60])
      for (const pace of Object.keys(paces)) {
        const quantum = { ...defaultQuantum(id), customDigits: '0012345678901234', pace };
        const sequence = quantumSequence(quantum);
        const n = sequence.replaceAll(' ', '').length;
        assert.equal(numberRows(sequence).join('').replaceAll(' ', ''), sequence.replaceAll(' ', ''));
        const timeline = compileQuantum({ quantum, duration });
        for (const p of timeline.phases.filter((p) => p.kind === 'read' || p.kind === 'repeat')) {
          assert.ok(p.digits.length >= n);
          assert.equal(p.digits.length % n, 0);
          for (const [i, d] of p.digits.entries()) {
            assert.equal(d.index, i % n);
            assert.ok(d.start >= p.start - 1e-8 && d.end <= p.end + 1e-8 && d.end > d.start);
            assert.ok(!i || d.start >= p.digits[i - 1].end - 1e-8);
          }
        }
      }
});
test('voice without timestamps stays unmarked until the response, legacy drafts remain self-paced', () => {
  const quantum = defaultQuantum();
  const { phases } = compileQuantum({ quantum, duration: 30 }, { duration: 16 });
  assert.deepEqual(phases[1].digits, []);
  assert.equal(phases[2].digits.length, 7);
  assert.equal(bundledFits('calm-code', 30), false);
  assert.equal(bundledFits('calm-code', 45), true);
  const classic = restoreQuantum({ presetId: 'calm-code' });
  assert.equal(classic.guide, 'classic');
  assert.equal(compileQuantum({ quantum: classic, duration: 30 }).phases[2].digits, undefined);
});
