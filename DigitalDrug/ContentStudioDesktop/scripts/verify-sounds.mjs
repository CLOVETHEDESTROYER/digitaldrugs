import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { starterSession, newBlock } from '../src/live/model.ts';
import { NATURE } from '../src/core/model.ts';
import { CHAKRAS } from '../src/live/soundPlan.ts';
const require = createRequire(import.meta.url), { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-sounds-'));
const output = process.env.ZENWAVE_QA_DIR ?? folder; await mkdir(output, { recursive: true });
const packaged = !!process.env.ZENWAVE_WINDOWS_EXE;
const app = await _electron.launch({ executablePath: process.env.ZENWAVE_WINDOWS_EXE ?? require('electron'), args: [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')], cwd: root });
const errors = [], audit = [];
const watch = p => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
try {
  const page = await app.firstWindow(); watch(page);
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.evaluate(() => window.studio.onLiveState(state => { window.soundQaState = state; }));
  const session = starterSession(); session.name = 'Sound rehearsal'; session.blocks = [newBlock('ambient')];
  session.settings.beat = 'off'; session.settings.natureLevel = .2; session.settings.rotation.enabled = false;
  session.settings.visual = 'sacred-flower-of-life'; session.loop = true;
  const file = path.join(folder, 'session.json');
  await page.evaluate(() => window.studio.liveOpen());
  const clean = (await app.windows()).find(p => p.url().includes('view=live-output')); watch(clean);
  await clean.evaluate(() => {
    window.soundQaEvents = []; window.soundQaAnalysers = [];
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      createAnalyser() { const node = super.createAnalyser(); window.soundQaAnalysers.push(node); return node; }
      createBufferSource() {
        const node = super.createBufferSource(), start = node.start.bind(node), stop = node.stop.bind(node);
        const id = crypto.randomUUID();
        node.start = (...args) => { window.soundQaEvents.push({ action: 'start', id, loop: node.loop, duration: node.buffer?.duration, at: args[0] ?? 0, offset: args[1] ?? 0, length: args[2], now: this.currentTime }); return start(...args); };
        node.stop = (...args) => { window.soundQaEvents.push({ action: 'stop', id, now: this.currentTime }); return stop(...args); };
        return node;
      }
    };
  });
  async function prepare() {
    await writeFile(file, JSON.stringify(session));
    await app.evaluate(({ dialog }, file) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] }); }, file);
    await page.getByRole('button', { name: 'Open session', exact: true }).click();
    await page.evaluate(() => { window.soundQaState = null; });
    await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
    await page.waitForFunction(() => window.soundQaState?.status === 'ready', null, { timeout: 45000 });
    await clean.evaluate(() => { window.soundQaEvents = []; });
  }
  async function play() { await page.getByRole('button', { name: 'Play session', exact: true }).click(); await page.waitForFunction(() => window.soundQaState.status === 'playing'); }
  async function pause() { await page.getByRole('button', { name: 'Pause session', exact: true }).click(); await page.waitForFunction(() => window.soundQaState.status === 'paused'); }
  const level = () => clean.evaluate(() => {
    const analyser = window.soundQaAnalysers.at(-2), data = new Float32Array(1024); analyser.getFloatTimeDomainData(data);
    return Math.sqrt(data.reduce((sum, x) => sum + x*x, 0) / data.length);
  });
  await prepare();
  await page.getByRole('checkbox', { name: 'Play recorded mantras', exact: true }).check();
  assert.equal(await page.getByLabel('Mantra playback timing', { exact: true }).inputValue(), 'interval');
  await page.getByLabel('Minutes between mantras', { exact: true }).fill('3');
  await page.getByRole('checkbox', { name: 'Rotate nature sounds automatically', exact: true }).check();
  assert.equal(await page.getByLabel('Minutes between nature sounds', { exact: true }).inputValue(), '20');
  await page.getByRole('checkbox', { name: 'Play scheduled chakra sounds', exact: true }).check();
  await page.getByRole('button', { name: 'Every minute', exact: true }).click();
  assert.equal(await page.getByLabel('Minutes between chakra sounds', { exact: true }).inputValue(), '1');
  await page.getByRole('button', { name: 'Every 3 minutes', exact: true }).click();
  assert.equal(await page.getByLabel('Minutes between chakra sounds', { exact: true }).inputValue(), '3');
  await page.getByLabel('Minutes between mantras', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(output, 'mantra-settings.png') });
  await page.getByLabel('Minutes between chakra sounds', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(output, 'chakra-nature-settings.png') });
  for (const sound of NATURE.filter(n => n.file)) {
    session.settings.nature = sound.id; await prepare(); await play(); await clean.waitForTimeout(700);
    const rms = await level(); assert.ok(rms > 1e-6, sound.title + ' must produce nature audio');
    audit.push({ kind: 'nature', id: sound.id, rms }); await pause();
  }
  session.settings.nature = '';
  for (const sound of CHAKRAS) {
    session.chakraCues = { enabled: true, interval: 60, volume: .2, sounds: [sound.id], atStart: true };
    await prepare(); await play(); await clean.waitForTimeout(700);
    assert.ok(await level() > 1e-6, sound.title + ' must produce chakra audio');
    const starts = await clean.evaluate(() => window.soundQaEvents.filter(e => e.action === 'start'));
    assert.equal(starts.length, 1); assert.equal(starts[0].loop, false);
    audit.push({ kind: 'chakra', id: sound.id, duration: starts[0].duration }); await pause();
  }
  session.chakraCues.enabled = false;
  session.settings.nature = 'river'; session.natureRotation = { enabled: true, interval: 6, fade: 2, sounds: ['forest', 'ocean'] };
  await prepare(); await play();
  await page.waitForFunction(() => window.soundQaState.nature === 'forest', null, { timeout: 12000 });
  assert.ok(await level() > 1e-6); await pause();
  const frozen = await page.evaluate(() => window.soundQaState.natureChangeIn);
  await clean.waitForTimeout(1300);
  assert.equal(await page.evaluate(() => window.soundQaState.natureChangeIn), frozen);
  const eventCount = await clean.evaluate(() => window.soundQaEvents.length);
  await clean.waitForTimeout(500); assert.equal(await clean.evaluate(() => window.soundQaEvents.length), eventCount);
  await play(); await page.waitForFunction(() => window.soundQaState.nature === 'ocean', null, { timeout: 10000 });
  await pause(); await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await page.waitForFunction(() => window.soundQaState.nature === 'river');
  console.log('All seven nature sounds and seven chakra recordings produce audio; nature rotation, pause/resume and restart pass.');
  session.natureRotation.enabled = false; session.settings.nature = ''; session.narration = true;
  session.mantraSchedule = { mode: 'interval', interval: 60, recordings: ['abundance', 'career'], atStart: true };
  session.chakraCues = { enabled: true, interval: 6, volume: .15, sounds: ['root', 'heart'], atStart: false };
  await prepare();
  await page.getByLabel('Mantra playback timing', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Minutes between mantras', { exact: true }).inputValue(), '1');
  const saved = path.join(folder, 'saved.json');
  await app.evaluate(({ dialog }, file) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: file }); }, saved);
  await page.getByRole('button', { name: 'Save session', exact: true }).click(); await page.getByText('Session saved.', { exact: true }).waitFor();
  const savedSession = JSON.parse(await readFile(saved)); assert.deepEqual(savedSession.mantraSchedule, session.mantraSchedule); assert.deepEqual(savedSession.chakraCues, session.chakraCues);
  await play();
  await clean.waitForTimeout(500);
  assert.ok(await level() < 1e-8, 'Mantra narration must remain absent from background analysis');
  assert.equal(await clean.evaluate(() => window.soundQaEvents.filter(e => e.action === 'start' && !e.loop).length), 1);
  await clean.waitForTimeout(6500);
  const starts = await clean.evaluate(() => window.soundQaEvents.filter(e => e.action === 'start' && !e.loop));
  assert.ok(starts.some(e => e.duration > 36), 'A complete recorded mantra must start immediately');
  assert.ok(starts.some(e => e.duration < 20 && e.at - starts[0].at > 5.8), 'A chakra cue must be scheduled at six seconds');
  await page.screenshot({ path: path.join(output, 'sound-controls.png') });
  await clean.waitForTimeout(54000);
  const allStarts = await clean.evaluate(() => window.soundQaEvents.filter(e => e.action === 'start'));
  const mantras = allStarts.filter(e => e.duration > 30 && !e.loop);
  assert.equal(mantras.length, 2); assert.ok(Math.abs(mantras[1].at - mantras[0].at - 60) < .15);
  assert.ok(mantras[0].length > 37 && mantras[1].length > 32, 'Mantras must not be truncated');
  assert.ok(allStarts.filter(e => e.duration < 20 && !e.loop).length >= 9);
  await pause();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: path.join(output, 'sound-controls-narrow.png'), fullPage: true });
  assert.deepEqual(errors, []);
  await page.setViewportSize({ width: 1440, height: 980 });
  session.mantraSchedule.interval = 30;
  await writeFile(file, JSON.stringify(session));
  await page.getByRole('button', { name: 'Open session', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'longer than the repeat interval' }).waitFor();
  await writeFile(path.join(output, 'sound-audit.json'), JSON.stringify(audit, null, 2));
  console.log('Timed mantras rotate at sixty seconds, chakra cues alternate independently, saved schedules round-trip, and narrow controls fit without renderer errors.');
} finally { await app.close(); }
