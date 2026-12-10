import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { starterSession, newBlock } from '../src/live/model.ts';
import { SACRED_VISUALS } from '../src/core/visualCatalog.ts';
const require = createRequire(import.meta.url), { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-visuals-'));
const output = process.env.ZENWAVE_QA_DIR ?? folder;
await mkdir(output, { recursive: true });
const packaged = !!process.env.ZENWAVE_WINDOWS_EXE;
const app = await _electron.launch({ executablePath: process.env.ZENWAVE_WINDOWS_EXE ?? require('electron'), args: [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')], cwd: root });
const errors = [];
const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
const pixels = page => page.locator('canvas').evaluate(canvas => {
  const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let lit = 0, max = 0, hash = 2166136261;
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.max(data[i], data[i + 1], data[i + 2]);
    if (value > 40) lit++;
    max = Math.max(max, value);
    hash = Math.imul(hash ^ data[i] ^ (data[i + 1] << 8) ^ (data[i + 2] << 16), 16777619);
  }
  return { lit: lit / (data.length / 4), max, hash };
});
try {
  const page = await app.firstWindow(); watch(page);
  await page.getByRole('button', { name: 'Export MP4', exact: true }).waitFor();
  const catalog = await page.evaluate(() => window.ZenWavePresets.map(({ id, title, collection }) => ({ id, title, collection })));
  assert.equal(catalog.length, 35); assert.equal(new Set(catalog.map(v => v.id)).size, 35);
  const added = catalog.filter(v => v.collection === 'sacred' || v.collection === 'showcase' || v.collection === 'brand' || v.collection === 'immersive');
  assert.equal(added.length, 23);
  assert.equal(await page.getByRole('combobox', { name: 'Visual', exact: true }).locator('option').count(), 35);
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.getByRole('button', { name: 'Use sacred geometry playlist', exact: true }).click();
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('zenwave.live.v1')));
  assert.equal(draft.settings.visual, SACRED_VISUALS[0].id);
  assert.equal(draft.settings.rotation.enabled, true);
  assert.deepEqual(draft.settings.rotation.visuals, SACRED_VISUALS.slice(1).map(v => v.id));
  const savedFile = path.join(folder, 'saved.json');
  await app.evaluate(({ dialog }, file) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: file }); }, savedFile);
  await page.getByRole('button', { name: 'Save session', exact: true }).click();
  await page.getByText('Session saved.', { exact: true }).waitFor();
  assert.deepEqual(JSON.parse(await readFile(savedFile)).settings.rotation, draft.settings.rotation);
  const file = path.join(folder, 'session.json');
  const session = { ...starterSession(), name: 'Sacred geometry rehearsal', narration: false, beatInfo: false, loop: true };
  session.settings = { ...session.settings, beat: 'off', nature: '', branding: false, captions: false, rotation: { enabled: false, interval: 6, fade: 2, visuals: [] } };
  let clean;
  async function prepare() {
    await writeFile(file, JSON.stringify(session));
    await app.evaluate(({ dialog }, file) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] }); }, file);
    await page.getByRole('button', { name: 'Open session', exact: true }).click();
    await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
    await page.getByRole('button', { name: 'Play session', exact: true }).waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent === 'Play session' && !b.disabled));
    if (!clean) { clean = (await app.windows()).find(p => p.url().includes('view=live-output')); watch(clean); }
  }
  const results = [];
  for (const visual of added) {
    session.settings.visual = visual.id; session.blocks = [newBlock('ambient', undefined, visual.id)];
    await prepare();
    await page.getByRole('button', { name: 'Play session', exact: true }).click();
    await clean.waitForTimeout(650);
    const frame = await pixels(clean);
    assert.ok(frame.lit > .001 && frame.max > 50, visual.title + ' must produce visible geometry/light');
    await clean.locator('canvas').screenshot({ path: path.join(output, visual.id + '.png') });
    if (visual.id === SACRED_VISUALS[0].id) await page.screenshot({ path: path.join(output, 'sacred-live-editor.png') });
    await page.getByRole('button', { name: 'Pause session', exact: true }).click();
    results.push({ ...visual, ...frame });
  }
  assert.equal(new Set(results.filter(v => v.collection === 'sacred').map(v => v.hash)).size, 6);
  session.settings.visual = SACRED_VISUALS[0].id;
  session.blocks = [newBlock('ambient', undefined, session.settings.visual)];
  session.settings.rotation = { enabled: true, interval: 6, fade: 2, visuals: ['zenwave-showcase-1', 'zenwave-brand-signal'] };
  await prepare();
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await clean.waitForTimeout(1000);
  const sacredFrame = await pixels(clean);
  await clean.waitForTimeout(8000);
  await clean.screenshot({ path: path.join(output, 'sacred-to-showcase.png') });
  const showcaseFrame = await pixels(clean);
  assert.ok(showcaseFrame.lit > .001);
  assert.notEqual(showcaseFrame.hash, sacredFrame.hash);
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  const paused = await pixels(clean); await clean.waitForTimeout(1200);
  assert.equal((await pixels(clean)).hash, paused.hash);
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await clean.waitForTimeout(5000);
  assert.ok((await pixels(clean)).lit > .001);
  await clean.screenshot({ path: path.join(output, 'showcase-to-story.png') });
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  await page.getByRole('button', { name: 'Quick Relax LIVE', exact: true }).click();
  await page.getByRole('button', { name: 'Pause session', exact: true }).waitFor();
  const quick = await page.evaluate(() => JSON.parse(localStorage.getItem('zenwave.live.v1')));
  const quickVisuals = new Set([quick.settings.visual, ...quick.settings.rotation.visuals]);
  assert.equal(quickVisuals.size, 29);
  for (const visual of added) assert.ok(quickVisuals.has(visual.id));
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: path.join(output, 'sacred-live-narrow.png'), fullPage: true });
  assert.deepEqual(errors, []);
  await writeFile(path.join(output, 'visuals-result.json'), JSON.stringify(results, null, 2));
  console.log('35 catalog visuals, all 23 extended LIVE effects including the 3D brand model, sacred playlist/save, mixed-engine rotation, pause/resume and narrow layout pass without renderer errors. ' + output);
} finally { await app.close(); }
