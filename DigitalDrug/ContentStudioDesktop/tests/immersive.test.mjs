import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_VISUAL_DESIGN, ENVIRONMENTS, IMMERSIVE_VISUALS, restoreVisualDesign, VISUAL_PALETTES } from '../src/core/visualDesign.ts';
import { restoreRotation } from '../src/core/visualRotation.ts';
import { immersivePreset } from '../src/core/immersivePresets.ts';
import { DEFAULT_SETTINGS, restoreSettings } from '../src/core/model.ts';
import { starterSession, parseSession } from '../src/live/model.ts';
import { restoreShortProject } from '../src/shorts/model.ts';
import { buildMultiAspectQueueItems } from '../src/shorts/drafts.ts';

test('eight permanent identities cover shader, dimensional and feedback engines', () => {
  assert.equal(IMMERSIVE_VISUALS.length, 8);
  assert.equal(new Set(IMMERSIVE_VISUALS.map(v => v.id)).size, 8);
  assert.deepEqual(IMMERSIVE_VISUALS.map(v => v.engine), ['shader','shader','three','shader','butterchurn','butterchurn','shader','butterchurn']);
  assert.equal(VISUAL_PALETTES.length, 6);
  const presets=IMMERSIVE_VISUALS.filter(v=>v.engine==='butterchurn').map(v=>immersivePreset(v.id,DEFAULT_VISUAL_DESIGN));
  assert.equal(new Set(presets.map(p=>p.comp)).size,3);
  for(const preset of presets){assert.ok(preset.warp.includes('sampler_main'));assert.ok(preset.warp.includes('max(fps,1.0)'));}
});
test('portable controls bound malformed imports and preserve old visual choices', () => {
  assert.deepEqual(restoreVisualDesign(null), DEFAULT_VISUAL_DESIGN);
  assert.deepEqual(restoreVisualDesign({speed:NaN,depth:Infinity,movement:-9,response:99,palette:'missing',detail:'bad'}), {...DEFAULT_VISUAL_DESIGN,movement:0,response:2});
  assert.equal(restoreSettings(DEFAULT_SETTINGS).visual,DEFAULT_SETTINGS.visual);
  assert.equal(restoreSettings(DEFAULT_SETTINGS).visualDesign,undefined);
  const design={palette:'ember',speed:.5,depth:1.75,movement:1.3,response:0,detail:'light'};
  const session=starterSession();session.settings.visualDesign=design;session.settings.visual=IMMERSIVE_VISUALS[0].id;
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))).settings.visualDesign,design);
  const short=restoreShortProject({visualDesign:design,visualId:IMMERSIVE_VISUALS[4].id,backdropVisual:IMMERSIVE_VISUALS[0].id});
  assert.deepEqual(short.visualDesign,design);
  for(const entry of buildMultiAspectQueueItems(short)) assert.deepEqual(entry.project.visualDesign,design);
});

test('rotation retains a growing full library without silently dropping the last scenes', () => {
  const ids=Array.from({length:35},(_,i)=>'visual-'+i);
  assert.deepEqual(restoreRotation({visuals:ids}).visuals,ids);
});

test('environment selections survive LIVE, chakra, Shorts and Quantum project reloads', () => {
  for (const { id } of ENVIRONMENTS) {
    const session = starterSession();
    session.settings.visual = id;
    session.chakraJourney.background = id;
    const saved = parseSession(JSON.parse(JSON.stringify(session)));
    assert.equal(saved.settings.visual, id);
    assert.equal(saved.chakraJourney.background, id);
    assert.equal(restoreShortProject({ template: 'frequency-spine', backdropVisual: id }).backdropVisual, id);
    assert.equal(restoreShortProject({ template: 'quantum-code', quantum: { visual: id } }).quantum.visual, id);
  }
});
