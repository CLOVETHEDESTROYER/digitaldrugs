import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const require = createRequire(path.join(root, 'package.json'));
const { _electron } = require('playwright');
const ffmpeg = require('ffmpeg-static');
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-quantum-'));
const output = path.join(process.env.ZENWAVE_QA_DIR ?? path.join(root, 'output/playwright'), 'quantum-codes');
await mkdir(output, { recursive: true });
const packaged = process.env.ZENWAVE_WINDOWS_EXE || process.env.ZENWAVE_PACKAGED_APP;
const executablePath = process.env.ZENWAVE_WINDOWS_EXE || (process.env.ZENWAVE_PACKAGED_APP
  ? path.join(process.env.ZENWAVE_PACKAGED_APP, 'Contents/MacOS/ZenWave Studio') : require('electron'));
const app = await _electron.launch({ executablePath, args: [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')], cwd: root });
const page = await app.firstWindow();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const byButton = name => page.getByRole('button', { name, exact: true });
const byLabel = name => page.getByLabel(name, { exact: true });
const project = () => page.evaluate(() => JSON.parse(localStorage.getItem('zenwave.shorts.v1')));
const ready = () => page.waitForFunction(() => {
  const button = document.querySelector('.shorts-shell header .export-button');
  return button && !button.disabled;
}, null, { timeout: 30000 });
async function seek(value) {
  await byLabel('Playback position').fill(String(value));
  await page.waitForTimeout(100);
}
async function picker(file) {
  await app.evaluate(({ dialog }, file) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] }); }, file);
}
async function exportShort(prefix) {
  await picker(folder);
  await byButton('Export 30 fps MP4').click();
  await byButton('Show video').waitFor({ timeout: 300000 });
  const name = (await readdir(folder)).find(s => s.startsWith(prefix));
  assert.ok(name);
  const dir = path.join(folder, name), video = path.join(dir, 'ZenWave.mp4');
  const decoded = spawnSync(ffmpeg, ['-v', 'error', '-i', video, '-f', 'null', '-'], { encoding: 'utf8', timeout: 120000 });
  assert.equal(decoded.status, 0, decoded.stderr);
  return {
    receipt: JSON.parse(await readFile(path.join(dir, 'project.json'), 'utf8')),
    srt: await readFile(path.join(dir, 'captions.srt'), 'utf8'),
    post: await readFile(path.join(dir, 'post.txt'), 'utf8'), video,
  };
}
try {
  await page.setViewportSize({ width: 1440, height: 950 });
  assert.equal((await page.evaluate(() => window.studio.appInfo())).version, require('./package.json').version);
  await byButton('Shorts studio').click();
  await byButton('Create repeat-along').click();
  await byLabel('Sequence preset').selectOption('boundary-code');
  await byLabel('Practice visual').selectOption('body');
  await byLabel('Attention point').selectOption('chest');
  await byLabel('Practice duration').selectOption('45');
  await ready(); await seek(8);
  await page.locator('canvas[aria-label="Shorts preview"]').screenshot({ path: path.join(output, 'boundary.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.setViewportSize({ width: 1440, height: 950 });
  await byLabel('Practice voice').selectOption('bundled');
  await ready(); await byButton('Play').click();
  await page.waitForTimeout(1300); await byButton('Pause').click();
  assert.equal((await project()).quantum.voice, 'bundled');
  await byLabel('Sequence preset').selectOption('custom');
  await byLabel('Custom digits').fill('00 12 507');
  await byButton('Save').click();
  assert.equal((await project()).quantum.customDigits, '00 12 507');
  await byButton('Create repeat-along').click();
  await page.locator('.shorts-draft-row button').filter({ hasText: 'Custom Quantum Code' }).click();
  assert.equal(await byLabel('Custom digits').inputValue(), '00 12 507');
  const voice = path.join(folder, 'sample.wav');
  assert.equal(spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=240:duration=3', voice]).status, 0);
  await byLabel('Practice voice').selectOption('recording');
  await picker(voice); await byButton('Import narration audio').click();
  await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('zenwave.shorts.v1')).narrationId);
  await ready();
  await byLabel('Sequence preset').selectOption('gateway-55515');
  await byLabel('Practice duration').selectOption('30');
  await byLabel('Export quality').selectOption('720');
  await ready(); await seek(5.1);
  await page.locator('canvas[aria-label="Shorts preview"]').screenshot({ path: path.join(output, 'gateway-practice.png') });
  const practice = await exportShort('Gateway 55515 ');
  assert.equal(practice.receipt.frames, 900);
  assert.match(practice.srt, /00:00:04,000 --> .*\n55515/);
  assert.match(practice.post, /00788R001700210023-7/);
  await byButton('Open the 55515 explainer').click();
  await byLabel('Export quality').selectOption('720');
  await ready(); await seek(9);
  await page.locator('canvas[aria-label="Shorts preview"]').screenshot({ path: path.join(output, 'gateway-explainer.png') });
  assert.match(await byLabel('Scene script').inputValue(), /Grabovoi/);
  const historical = await exportShort('Where did 55515 come from ');
  assert.equal(historical.receipt.frames, 1050);
  assert.match(historical.srt, /no clinical evidence/);
  assert.match(historical.post, /00788R001700210023-7/);
  assert.deepEqual(errors, []);
  await writeFile(path.join(output, 'result.json'), JSON.stringify({ practice: practice.video, historical: historical.video, errors }, null, 2));
  console.log('Quantum preset controls, longest code, custom save and reopen, bundled and imported voice, both real MP4 exports, source credits and SRT passed. ' + output);
} catch (error) {
  console.error((await page.locator('body').innerText()).slice(-2400), errors);
  await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true });
  throw error;
} finally { await app.close(); }
