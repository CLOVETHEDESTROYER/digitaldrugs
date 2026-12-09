import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdir, mkdtemp, writeFile, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { starterSession, newBlock } from '../src/live/model.ts';
const require = createRequire(import.meta.url), { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const output = path.resolve(process.env.ZENWAVE_QA_DIR ?? path.join(os.tmpdir(), 'zenwave-live-qa'));
await mkdir(output, { recursive: true });
const profile = await mkdtemp(path.join(os.tmpdir(), 'zenwave-live-profile-'));
const packaged = process.argv.includes('--packaged');
const executablePath = packaged ? path.join(root, 'release/live-pass/win-unpacked/ZenWave Studio.exe') : require('electron');
const app = await _electron.launch({ executablePath: process.env.ZENWAVE_PACKAGED_APP ? path.join(process.env.ZENWAVE_PACKAGED_APP, 'Contents/MacOS/ZenWave Studio') : executablePath, args: [...(packaged ? [] : [root]), `--user-data-dir=${profile}`], cwd: root, timeout: 30000 });
const errors = [];
const watch = page => { page.on('pageerror', error => errors.push(error.message)); page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); }); };
const page = await app.firstWindow(); watch(page);
let clean;
const fixture = { ...starterSession(), loop: false, name: 'LIVE verification', blocks: [
  { ...newBlock('breathing'), visual: 'three-emerald-spiral', preset: 'custom', cycles: 2, inhale: 2, hold: 1, exhale: 2, pause: 1 },
  { ...newBlock('mantra'), repeats: 2, rest: 1 }, { ...newBlock('reflection'), seconds: 5, prompt: 'A moment of gratitude.' },
] };
const fixturePath = path.join(output, 'fixture.zenwave.json'), savePath = path.join(output, 'saved.zenwave.json');
await writeFile(fixturePath, JSON.stringify(fixture));
async function load(value) {
  await writeFile(fixturePath, JSON.stringify(value));
  await app.evaluate(({ dialog }, file) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] }); }, fixturePath);
  await page.getByRole('button', { name: 'Open session', exact: true }).click();
}
async function prepare() {
  await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
  await page.getByRole('button', { name: 'Play session', exact: true }).waitFor({ state: 'visible' });
  await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent === 'Play session'); return b && !b.disabled; }, null, { timeout: 30000 });
  clean = (await app.windows()).find(window => window.url().includes('view=live-output')); assert.ok(clean); watch(clean);
}
try {
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.getByRole('heading', { name: 'Session queue' }).waitFor();
  await page.getByRole('button', { name: 'Duplicate block 1', exact: true }).click();
  assert.equal(await page.locator('.session-queue>li').count(), 5);
  await page.getByRole('button', { name: 'Move block 2 down', exact: true }).click();
  await page.getByRole('button', { name: 'Remove block 3', exact: true }).click();
  assert.equal(await page.locator('.session-queue>li').count(), 4);
  await page.getByRole('button', { name: '+ Reflection', exact: true }).click();
  assert.equal(await page.locator('.session-queue>li').count(), 5);
  console.log('Queue add, duplicate, reorder and remove work.');
  await load(fixture);
  await app.evaluate(({ dialog }, file) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: file }); }, savePath);
  await page.getByRole('button', { name: 'Save session', exact: true }).click();
  await page.getByText('Session saved.', { exact: true }).waitFor();
  assert.deepEqual(JSON.parse(await readFile(savePath, 'utf8')), fixture);
  await prepare();
  const shortcutsRegistered = await app.evaluate(({ globalShortcut }) => ['CommandOrControl+Alt+Space', 'CommandOrControl+Alt+N', 'CommandOrControl+Alt+B', 'CommandOrControl+Alt+R'].every(key => globalShortcut.isRegistered(key)));
  if (process.env.CI) assert.equal(shortcutsRegistered, true);
  if (!shortcutsRegistered) {
    await page.getByText(/Some global hotkeys are unavailable; use the host buttons/).waitFor();
    console.log('Another desktop app owns a hotkey; the host-button fallback is visible.');
  }
  assert.equal(await clean.locator('button,input,select').count(), 0);
  assert.equal(await clean.evaluate(() => !!window.studio), false);
  assert.equal(await page.evaluate(() => !!window.liveOutput), false);
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.live-current strong').textContent === 'Hold gently', null, { timeout: 18000 });
  await page.getByRole('button', { name: 'Breathe naturally · pause now', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.live-current strong').textContent === 'Breathe naturally');
  assert.ok(await page.getByRole('button', { name: 'Play session', exact: true }).isEnabled());
  await clean.screenshot({ path: path.join(output, 'natural-output.png') });
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.live-current strong').textContent === 'Breathe in');
  await page.getByRole('button', { name: 'Next block', exact: true }).click();
  await page.getByRole('button', { name: 'Next queued…', exact: true }).waitFor();
  assert.equal(await page.locator('.session-queue>li.queue-active small').innerText(), 'BREATHING');
  await page.waitForFunction(() => document.querySelector('.live-current strong').textContent === 'Manifestation', null, { timeout: 12000 });
  await page.getByRole('checkbox', { name: 'Play recorded mantras', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Play recorded mantras', exact: true }).uncheck();
  console.log('Session file round-trip, isolated clean output, hold interruption, gentle resume and cycle-boundary Next pass.');
  await page.getByRole('button', { name: 'Next block', exact: true }).click();
  await page.getByRole('button', { name: 'Next queued…', exact: true }).waitFor();
  await page.waitForTimeout(1000);
  assert.equal(await page.locator('.session-queue>li.queue-active small').innerText(), 'MANIFESTATION');
  await page.waitForFunction(() => document.querySelector('.live-current strong').textContent === 'Reflection', null, { timeout: 43000 });
  await page.waitForFunction(() => document.querySelector('.live-feedback').textContent.includes('Session complete'), null, { timeout: 10000 });
  console.log('Next preserves the complete mantra; non-looping session finishes.');
  await load({ ...starterSession(), name: 'Loop verification', blocks: [{ ...newBlock('reflection'), seconds: 5 }] });
  await prepare();
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await page.waitForTimeout(6200);
  assert.ok(await page.getByRole('button', { name: 'Pause session', exact: true }).isEnabled());
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  await page.getByRole('button', { name: 'Play session', exact: true }).waitFor();
  const frozen = await page.locator('.live-current span').innerText();
  await page.waitForTimeout(400); assert.equal(await page.locator('.live-current span').innerText(), frozen);
  await page.getByRole('checkbox', { name: 'Show layout guides', exact: true }).check();
  await page.getByRole('spinbutton', { name: 'Right margin (%)', exact: true }).fill('20');
  await page.getByRole('spinbutton', { name: 'Bottom margin (%)', exact: true }).fill('25');
  assert.equal(await page.getByRole('button', { name: 'Play session', exact: true }).isEnabled(), true);
  await page.getByRole('checkbox', { name: 'Show layout guides', exact: true }).uncheck();
  await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows().find(w => w.getTitle() === 'ZenWave Live Output').close(); });
  await page.getByText('Output closed. Prepare to open it again.', { exact: true }).waitFor();
  assert.equal(await app.evaluate(({ globalShortcut }) => ['CommandOrControl+Alt+Space', 'CommandOrControl+Alt+N', 'CommandOrControl+Alt+B', 'CommandOrControl+Alt+R'].some(key => globalShortcut.isRegistered(key))), false);
  assert.ok(await page.getByRole('button', { name: 'Play session', exact: true }).isDisabled());
  await load({ ...fixture, schemaVersion: 99 });
  await page.getByRole('alert').waitFor();
  assert.equal(await page.locator('.session-queue>li').count(), 1);
  await load({ ...starterSession(), name: 'Breathe & manifest' }); await prepare();
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.live-current strong').textContent === 'Breathe in', null, { timeout: 14000 });
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.screenshot({ path: path.join(output, 'live-editor.png') });
  await clean.screenshot({ path: path.join(output, 'live-output.png') });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.getByRole('button', { name: 'Breathe naturally · pause now', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(output, 'live-narrow.png'), fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.getByRole('button', { name: 'Recordings', exact: true }).click();
  await page.getByRole('button', { name: 'Export MP4', exact: true }).waitFor();
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled, null, { timeout: 30000 });
  assert.deepEqual(errors, []);
  console.log('Looping, pause, layout guides, close/reopen, desktop/narrow layouts and return to recording mode pass. No renderer errors.');
} catch (error) {
  console.error('Renderer errors:', errors);
  console.error((await page.locator('body').innerText()).slice(-6500));
  await page.screenshot({ path: path.join(output, 'live-failure.png') });
  throw error;
} finally { await app.close(); }
