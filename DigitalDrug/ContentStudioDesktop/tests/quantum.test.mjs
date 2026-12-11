import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseSavedDrafts } from '../src/shorts/drafts.ts';
import { explainerTotal, parseExplainerScript } from '../src/shorts/explainer/script.ts';
import { quantumShortPreset, restoreShortProject } from '../src/shorts/model.ts';
import { buildSocialPostCopy } from '../src/shorts/postCopy.ts';
import { compileQuantum, defaultQuantum, GATEWAY_SOURCE_URL, QUANTUM_DURATIONS, QUANTUM_PRESETS, spokenDigitCues, validQuantumDigits } from '../src/shorts/quantum.ts';

test('Quantum Codes mirror the iOS catalog and all sequences fit the pacing windows', () => {
  const swift = readFileSync(new URL('../../Models/GuidedRitualModels.swift', import.meta.url), 'utf8');
  assert.equal(QUANTUM_PRESETS.length, 9);
  for (const preset of QUANTUM_PRESETS) {
    if (preset.id !== 'gateway-55515') {
      const declaration = swift.split('\n').find(line => line.includes('quantum(id: "' + preset.id + '"'));
      assert.ok(declaration?.includes('codes: ["' + preset.digits + '"]'), preset.id);
    }
    for (const duration of QUANTUM_DURATIONS) {
      const timeline = compileQuantum({ duration, quantum: defaultQuantum(preset.id) });
      assert.equal(timeline.sequence, preset.digits);
      assert.equal(timeline.phases[0].start, 0);
      assert.equal(timeline.phases.at(-1).end, duration);
      assert.ok(timeline.phases.every((p, i) => p.end > p.start && (i === 0 || p.start === timeline.phases[i - 1].end)));
      assert.ok(timeline.phases.filter(p => p.kind === 'repeat').every(p => p.end - p.start >= 4));
      assert.equal(timeline.phases[1].digits.length, preset.digits.replace(/ /g, '').length);
    }
  }
});

test('custom zero-prefixed groups survive draft and export settings round trips', () => {
  const project = quantumShortPreset('practice');
  project.quantum = { ...defaultQuantum('custom'), customDigits: '00 12 507', visual: 'body', focus: 'hands' };
  const [draft] = parseSavedDrafts([{ id: project.id, project: JSON.parse(JSON.stringify(project)) }]);
  assert.deepEqual(draft.project.quantum, project.quantum);
  assert.equal(compileQuantum(draft.project).sequence, '00 12 507');
  assert.match(buildSocialPostCopy(draft.project), /00 12 507/);
  assert.equal(validQuantumDigits('11111111111111111'), false);
  assert.equal(validQuantumDigits('12x'), false);
  assert.equal(restoreShortProject({ template: 'explainer' }).quantum, undefined);
});

test('voice highlights require the exact ordered per-digit cues and shared clock offset', () => {
  const project = { duration: 30, quantum: defaultQuantum('gateway-55515') };
  const words = ['the', 'Five', 'five,', '5', 'one.', 'five'].map((word, index) => ({ word, start: index * .5, end: index * .5 + .3 }));
  const timed = compileQuantum(project, { duration: 8, words });
  assert.deepEqual(timed.phases[1].digits.map(cue => cue.start), [4.5, 5, 5.5, 6, 6.5]);
  assert.equal(timed.phases[1].end, 12);
  assert.deepEqual(spokenDigitCues('55515', [{ word: '55515', start: 0, end: 2 }], 8), []);
  assert.deepEqual(compileQuantum(project, { duration: 8 }).phases[1].digits, []);
  assert.throws(() => compileQuantum(project, { duration: 24 }), /longer short/);
});

test('the historical explainer keeps its source through drafts and post copy', () => {
  const historical = restoreShortProject(quantumShortPreset('historical'));
  assert.equal(explainerTotal(parseExplainerScript(historical.script)), 35);
  assert.equal(historical.historicalSource, 'gateway-55515');
  assert.match(historical.script, /Grabovoi/);
  assert.match(historical.script, /no clinical evidence/);
  const practice = { ...quantumShortPreset('practice'), quantum: defaultQuantum('gateway-55515') };
  for (const project of [historical, practice]) {
    const copy = buildSocialPostCopy(project);
    assert.ok(copy.includes(GATEWAY_SOURCE_URL));
    assert.ok(!copy.includes('#soundhealing'));
  }
});
