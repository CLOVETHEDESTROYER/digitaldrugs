import { createRequire } from 'node:module';
import { mkdtemp, mkdir, writeFile, readdir, readFile, copyFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { starterSession, newBlock } from '../src/live/model.ts';
const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-rotation-qa-'));
const output = process.env.ZENWAVE_QA_DIR ?? folder;
await mkdir(output, { recursive: true });
const audio = path.join(folder, 'quiet.wav');
assert.equal(spawnSync(require('ffmpeg-static'), ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '30', audio]).status, 0);
const manifest = path.join(folder, 'story.json');
await writeFile(manifest, JSON.stringify({ schemaVersion: 1, title: 'Visual transitions', audio: 'quiet.wav', storyMode: 'original', rights: 'Original silent test fixture', cues: [] }));
const app = await _electron.launch({ executablePath: require('electron'), args: [root, '--user-data-dir=' + path.join(folder, 'profile')] });
const errors = [];
try {
  const page = await app.firstWindow();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const pick = async file => app.evaluate(({ dialog }, file) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] }); }, file);
  if (!process.argv.includes('--live-only')) {
  await pick(manifest);
  await page.getByRole('button', { name: 'Stories & books', exact: true }).click();
  await page.getByRole('button', { name: 'Import story package', exact: true }).click();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.getByRole('checkbox', { name: 'Rotate animations automatically', exact: true }).check();
  assert.equal(await page.getByLabel('Minutes between transitions', { exact: true }).inputValue(), '4');
  await page.getByLabel('Minutes between transitions', { exact: true }).fill('0.1');
  await page.getByLabel('Crossfade seconds', { exact: true }).fill('2');
  await page.getByRole('combobox', { name: 'Export quality', exact: true }).selectOption('720');
  await page.getByRole('combobox', { name: 'Nature sound', exact: true }).selectOption('river');
  await page.getByRole('checkbox', { name: 'Captions', exact: true }).uncheck();
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForTimeout(7100);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.screenshot({ path: path.join(output, 'preview-transition.png') });
  await pick(output);
  await page.getByRole('button', { name: 'Export MP4', exact: true }).click();
  await page.getByRole('button', { name: 'Show video', exact: true }).waitFor({ timeout: 180000 });
  const rendered = (await readdir(output)).find(name => name.startsWith('Visual transitions '));
  assert.ok(rendered);
  const receipt = JSON.parse(await readFile(path.join(output, rendered, 'project.json'), 'utf8'));
  assert.equal(receipt.settings.rotation.interval, 6);
  assert.equal(receipt.frames, 900);
  await copyFile(path.join(output, rendered, 'ZenWave.mp4'), path.join(output, 'visual-transitions.mp4'));
  console.log('Preview and real 30-second mixed-engine MP4 export pass.');
  }
  const session = { ...starterSession(), name: 'Rotation verification', loop: true, settings: { ...starterSession().settings, visual: 'three-emerald-spiral', beat: 'off', rotation: { enabled: true, interval: 6, fade: 2, visuals: ['three-liquid-light'] } }, blocks: [
    { ...newBlock('reflection'), seconds: 5, prompt: 'A quiet moment.' },
    { ...newBlock('reflection'), seconds: 5, prompt: 'Another quiet moment.' },
  ] };
  const sessionFile = path.join(folder, 'session.json');
  await writeFile(sessionFile, JSON.stringify(session));
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await pick(sessionFile);
  await page.getByRole('button', { name: 'Open session', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent === 'Play session' && !b.disabled));
  const clean = (await app.windows()).find(p => p.url().includes('view=live-output'));
  clean.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const greenFraction = () => clean.locator('canvas').evaluate(canvas => {
    const data = canvas.getContext('2d').getImageData(100, 300, 500, 150).data;
    let greenDots = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 1] > 14 && data[i + 1] > data[i + 2] * 1.6) greenDots++;
    return greenDots / (data.length / 4);
  });
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await page.waitForTimeout(8700);
  assert.ok(await greenFraction() < .01, 'Liquid Light should have arrived after six seconds.');
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  const before = await greenFraction();
  await page.waitForTimeout(2500);
  assert.ok(Math.abs(await greenFraction() - before) < .001, 'Paused rotation must stay frozen.');
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await page.waitForTimeout(1900);
  assert.ok(await greenFraction() < .01, 'Looping the queue must not reset rotation.');
  await clean.screenshot({ path: path.join(output, 'live-after-queue-loop.png') });
  await clean.waitForFunction(() => {
    const canvas = document.querySelector('canvas');
    const data = canvas.getContext('2d').getImageData(100, 300, 500, 150).data;
    let greenDots = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 1] > 14 && data[i + 1] > data[i + 2] * 1.6) greenDots++;
    return greenDots / (data.length / 4) > .025;
  }, null, { timeout: 8000 });
  await clean.screenshot({ path: path.join(output, 'live-return-to-spiral.png') });
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  assert.deepEqual(errors, []);
  console.log('LIVE transitions cross blocks and session loops, freeze on pause, and resume without renderer errors. ' + output);
} finally { await app.close(); }
