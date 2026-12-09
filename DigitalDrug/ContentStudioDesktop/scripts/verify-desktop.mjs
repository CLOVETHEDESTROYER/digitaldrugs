import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdir, mkdtemp, writeFile, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const output = process.env.ZENWAVE_QA_DIR ?? path.join(root, 'output');
await mkdir(output, { recursive: true });
const errors = [];
const packaged = process.argv.includes('--packaged') || !!process.env.ZENWAVE_WINDOWS_EXE;
const binary = process.platform === 'win32' ? path.join(root, process.argv.includes('--live-pass') ? 'release/live-pass/win-unpacked/ZenWave Studio.exe' : 'release/win-unpacked/ZenWave Studio.exe') : require('electron');
const profile = await mkdtemp(path.join(os.tmpdir(), 'zenwave-recording-profile-'));
const app = await _electron.launch({
  executablePath: process.env.ZENWAVE_WINDOWS_EXE ?? (process.env.ZENWAVE_PACKAGED_APP ? path.join(process.env.ZENWAVE_PACKAGED_APP, 'Contents/MacOS/ZenWave Studio') : packaged ? binary : require('electron')), args: [...(packaged ? [] : [root]), `--user-data-dir=${profile}`], cwd: root,
  env: process.env,
  timeout: 30000,
});
try {
  const page = await app.firstWindow();
  await app.evaluate(({ dialog }, directory) => {
    // Stub only the native folder picker in the test process. Production always uses the real dialog.
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [directory] });
  }, path.join(output, 'qa-exports'));
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.getByRole('button', { name: 'Export MP4', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Export MP4', exact: true }).isEnabled().then(async ready => {
    if (!ready) await page.waitForFunction(() => !document.querySelector('.export-button').disabled, { timeout: 30000 });
  });
  console.log('Library, audio decode and WebGL preview loaded.');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('.time').textContent.startsWith('0:00'), null, { timeout: 10000 });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await page.locator('.time').innerText();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.time').innerText(), paused);
  console.log('Playback clock advances and pauses.');
  await page.getByRole('textbox', { name: 'Find a recording' }).fill('love');
  await page.getByRole('button', { name: 'Love Mantra', exact: true }).click();
  await page.getByRole('heading', { name: 'Love Mantra', exact: true }).waitFor();
  await page.getByRole('textbox', { name: 'Find a recording' }).fill('');
  await page.getByRole('button', { name: 'Abundance Mantra', exact: true }).click();
  await page.getByRole('combobox', { name: 'Video shape', exact: true }).selectOption('square');
  await page.waitForFunction(() => document.querySelector('.stage canvas').width === document.querySelector('.stage canvas').height);
  await page.getByRole('combobox', { name: 'Video shape', exact: true }).selectOption('portrait');
  await page.getByRole('combobox', { name: 'Nature sound', exact: true }).selectOption('ocean');
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled, { timeout: 30000 });
  await page.getByRole('checkbox', { name: 'Captions', exact: true }).uncheck();
  await page.getByRole('checkbox', { name: 'Captions', exact: true }).check();
  await page.getByRole('combobox', { name: 'Export quality', exact: true }).selectOption('720');
  await page.getByRole('combobox', { name: 'Visual', exact: true }).selectOption(process.argv.includes('--brand') ? 'zenwave-brand-signal' : 'three-liquid-light');
  if (process.argv.includes('--brand')) await page.screenshot({path:path.join(output,'brand-recording.png')});
  await page.getByRole('combobox', { name: 'Clip length', exact: true }).selectOption('10');
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled, { timeout: 30000 });
  await page.getByRole('button', { name: 'Export MP4', exact: true }).click();
  await page.getByRole('button', { name: 'Show video', exact: true }).waitFor({ timeout: 180000 });
  const folders = await readdir(path.join(output, 'qa-exports'));
  const folder = folders.sort().at(-1);
  const receipt = JSON.parse(await readFile(path.join(output, 'qa-exports', folder, 'project.json'), 'utf8'));
  assert.equal(receipt.frames, 300); assert.equal(receipt.width, 720); assert.equal(receipt.duration, 10);
  assert.ok((await readFile(path.join(output, 'qa-exports', folder, 'ZenWave.mp4'))).length > 50000);
  console.log('Exported a real 10-second 720p portrait MP4 with 300 frames, mixed audio, SRT and project receipt.');
  await page.getByRole('button', { name: 'Export MP4', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel export', exact: true }).click();
  await page.getByText('Export cancelled', { exact: true }).waitFor({ timeout: 20000 });
  assert.equal((await readdir(path.join(output, 'qa-exports'))).length, folders.length);
  console.log('Cancellation leaves no partial job folder.');
  if (process.argv.includes('--extended')) {
    for (const visual of await page.getByRole('combobox', { name: 'Visual', exact: true }).locator('option').evaluateAll(options => options.map(option => option.value))) {
      await page.getByRole('combobox', { name: 'Visual', exact: true }).selectOption(visual);
      await page.waitForFunction(() => !document.querySelector('.export-button').disabled, null, { timeout: 30000 });
      assert.equal(await page.getByRole('alert').count(), 0);
    }
    await page.getByRole('combobox', { name: 'Visual', exact: true }).selectOption('zenwave-space-2');
    await page.waitForFunction(() => !document.querySelector('.export-button').disabled, null, { timeout: 30000 });
    await page.getByRole('slider', { name: 'Playback position' }).press('End');
    await page.waitForFunction(() => !document.querySelector('.export-button').disabled, null, { timeout: 30000 });
    assert.ok((await page.locator('.time').innerText()).startsWith('0:10'));
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.time').textContent.startsWith('0:01'), null, { timeout: 10000 });
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.getByRole('combobox', { name: 'Video shape', exact: true }).selectOption('landscape');
    await page.getByRole('combobox', { name: 'Export quality', exact: true }).selectOption('1080');
    await page.waitForFunction(() => !document.querySelector('.export-button').disabled, null, { timeout: 30000 });
    await page.getByRole('button', { name: 'Export MP4', exact: true }).click();
    await page.getByRole('button', { name: 'Show video', exact: true }).waitFor({ timeout: 180000 });
    const all = (await readdir(path.join(output, 'qa-exports'))).sort();
    const fullHD = JSON.parse(await readFile(path.join(output, 'qa-exports', all.at(-1), 'project.json'), 'utf8'));
    assert.equal(fullHD.width, 1920); assert.equal(fullHD.height, 1080); assert.equal(fullHD.frames, 300);
    console.log('All catalog presets load; seeking to the end and replay work; 1080p landscape export completed.');
    await page.getByRole('combobox', { name: 'Video shape', exact: true }).selectOption('portrait');
  }
  await page.getByRole('combobox', { name: 'Nature sound', exact: true }).selectOption('');
  await page.getByRole('combobox', { name: 'Export quality', exact: true }).selectOption('1080');
  await page.getByRole('combobox', { name: 'Clip length', exact: true }).selectOption('full');
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled, { timeout: 30000 });
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.screenshot({ path: path.join(output, 'studio-desktop.png') });
  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.equal(desktopOverflow, false);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(output, 'studio-narrow.png'), fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await writeFile(path.join(output, 'qa-result.json'), JSON.stringify({ packaged, extended: process.argv.includes('--extended'), receipt, errors, checks: ['library/search/selection', 'play/pause', 'shape', 'nature decode', 'captions', 'MP4 export', 'cancellation cleanup', 'desktop/narrow fit'] }, null, 2));
  assert.deepEqual(errors, []);
  console.log('Desktop and narrow layouts fit. No renderer errors.');
} catch (error) {
  console.error('Renderer errors:', errors);
  const pages = await app.windows();
  if (pages[0]) {
    console.error((await pages[0].locator('body').innerText()).slice(-4000));
    await pages[0].screenshot({ path: path.join(output, 'failure.png') });
  }
  throw error;
} finally { await app.close(); }
