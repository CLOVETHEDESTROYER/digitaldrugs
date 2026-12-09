import { createRequire } from 'node:module';
import { mkdtemp, writeFile, readFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { starterSession, newBlock } from '../src/live/model.ts';
const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const output = await mkdtemp(path.join(os.tmpdir(), 'zenwave-story-qa-'));
const profile = path.join(output, 'profile');
const audio = path.join(output, 'chapter.wav');
const ffmpeg = require('ffmpeg-static');
assert.equal(spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=180:duration=6', audio]).status, 0);
const fixture = path.join(output, 'story.json');
await writeFile(fixture, JSON.stringify({
  schemaVersion: 1, title: 'River story test', audio: 'chapter.wav', storyMode: 'historical_fiction',
  author: 'QA fixture', rights: 'Original test audio', sources: ['https://example.org/source'],
  cues: [{ start: 0, end: 5.8, text: 'The river rose beneath a sky of stars.' }],
}));
let app;
const errors = [];
async function launch() {
  app = await _electron.launch({ executablePath: require('electron'), args: [root, '--user-data-dir=' + profile], cwd: root });
  const page = await app.firstWindow();
  page.on('pageerror', e => errors.push(e.message));
  await page.getByRole('button', { name: 'Stories & books', exact: true }).waitFor();
  return page;
}
async function pick(file) {
  await app.evaluate(({ dialog }, file) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] }); }, file);
}
try {
  let page = await launch();
  for (let i = 0; i < 2; i++) {
    await pick(fixture);
    await page.getByRole('button', { name: 'Stories & books', exact: true }).click();
    await page.getByRole('button', { name: 'Import story package', exact: true }).click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
  }
  assert.equal(await page.locator('.recording').filter({ hasText: 'River story test' }).count(), 1);
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled);
  await app.close();
  page = await launch();
  await page.getByRole('button', { name: /River story test/ }).click();
  await page.getByRole('combobox', { name: 'Visual', exact: true }).selectOption('three-emerald-spiral');
  await page.getByRole('combobox', { name: 'Export quality', exact: true }).selectOption('720');
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  assert.match(await page.locator('.time').innerText(), /0:01/);
  await pick(output);
  await page.getByRole('button', { name: 'Export MP4', exact: true }).click();
  await page.getByRole('button', { name: 'Show video', exact: true }).waitFor({ timeout: 120000 });
  const folder = (await readdir(output)).find(s => s.startsWith('River story test '));
  assert.ok(folder);
  const receipt = JSON.parse(await readFile(path.join(output, folder, 'project.json')));
  assert.equal(receipt.recording.metadata.storyMode, 'historical_fiction');
  assert.match(await readFile(path.join(output, folder, 'captions.srt'), 'utf8'), /river rose/);
  const id = await page.evaluate(async () => (await (await fetch('./library/catalog.json')).json())[0].id);
  const session = { ...starterSession(), name: 'Story rehearsal', narration: true, loop: false, blocks: [newBlock('story', id)] };
  const file = path.join(output, 'session.json');
  await writeFile(file, JSON.stringify(session));
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await pick(file);
  await page.getByRole('button', { name: 'Open session', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent === 'Play session' && !b.disabled));
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  const clean = (await app.windows()).find(p => p.url().includes('view=live-output'));
  assert.ok(clean);
  await clean.screenshot({ path: path.join(output, 'story-live.png') });
  await page.waitForFunction(() => document.querySelector('.live-feedback').textContent.includes('Session complete'), null, { timeout: 12000 });
  assert.deepEqual(errors, []);
  console.log('Story import, duplicate import, restart persistence, playback, actual MP4, metadata, SRT and LIVE completion pass. ' + output);
} finally { await app?.close(); }
