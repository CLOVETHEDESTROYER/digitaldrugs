import { createRequire } from 'node:module';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-beat-info-'));
const output = process.env.ZENWAVE_QA_DIR ?? folder;
await mkdir(output, { recursive: true });
const packaged = process.argv.includes('--packaged');
const executable = packaged ? path.join(root, 'release', process.platform === 'darwin' ? (process.arch === 'arm64' ? 'mac-arm64' : 'mac') + '/ZenWave Studio.app/Contents/MacOS/ZenWave Studio' : 'win-unpacked/ZenWave Studio.exe') : require('electron');
const app = await _electron.launch({ executablePath: process.env.ZENWAVE_PACKAGED_APP ? path.join(process.env.ZENWAVE_PACKAGED_APP, 'Contents/MacOS/ZenWave Studio') : executable, args: [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')] });
const errors = [];
try {
  const page = await app.firstWindow();
  page.on('pageerror', error => errors.push(error.message));
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.evaluate(() => window.studio.onLiveState(state => { window.liveTestState = state; }));
  await page.getByRole('button', { name: 'Quick Relax LIVE', exact: true }).click();
  await page.waitForFunction(() => window.liveTestState?.status === 'playing', null, { timeout: 30000 });
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('zenwave.live.v1')));
  const frequency = { delta: 3, theta: 7, alpha: 10 }[session.settings.beat];
  const clean = (await app.windows()).find(p => p.url().includes('view=live-output'));
  clean.on('pageerror', error => errors.push(error.message));
  await clean.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const proto = CanvasRenderingContext2D.prototype;
    const drawImage = proto.drawImage, fillText = proto.fillText;
    window.overlayTexts = [];
    proto.drawImage = function(...args) {
      if (this.canvas === canvas) window.overlayTexts = [];
      return drawImage.apply(this, args);
    };
    proto.fillText = function(text, ...args) {
      if (this.canvas === canvas) window.overlayTexts.push(String(text));
      return fillText.call(this, text, ...args);
    };
  });
  await clean.waitForFunction(frequency => window.overlayTexts.some(text => text.startsWith(frequency + ' Hz')), frequency);
  assert.equal((await clean.evaluate(() => window.overlayTexts)).length, 2);
  // Capture at full opacity after the opening fade.
  await clean.waitForTimeout(1300);
  await clean.screenshot({ path: path.join(output, 'frequency-popup.png') });
  const toggle = page.getByRole('checkbox', { name: 'Binaural pop-ups in ambient scenes', exact: true });
  await toggle.uncheck();
  const stale = await page.evaluate(() => ({ ...window.liveTestState, controlRevision: 0, beatInfo: true }));
  await app.evaluate(({ BrowserWindow }, state) => BrowserWindow.getAllWindows().find(w => !w.webContents.getURL().includes('view=live-output')).webContents.send('live:state', state), stale);
  assert.equal(await toggle.isChecked(), false, 'A stale playback report must not undo the host selection.');
  await clean.waitForFunction(() => window.overlayTexts.length === 0);
  assert.ok(await page.getByRole('button', { name: 'Pause session', exact: true }).isEnabled());
  await toggle.check();
  await clean.waitForFunction(() => window.overlayTexts.some(text => text.includes(' Hz')));
  await page.getByRole('slider', { name: /Ambient level/ }).press('Home');
  await clean.waitForFunction(() => window.overlayTexts.length === 0);
  await page.getByRole('slider', { name: /Ambient level/ }).press('End');
  await clean.waitForFunction(() => window.overlayTexts.some(text => text.includes(' Hz')));
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  await clean.waitForFunction(() => window.overlayTexts.length === 0);
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await clean.waitForFunction(() => window.overlayTexts.some(text => text.includes(' Hz')));
  await clean.waitForFunction(() => window.overlayTexts.length === 0, null, { timeout: 15000 });
  await clean.screenshot({ path: path.join(output, 'frequency-popup-hidden.png') });
  assert.deepEqual(errors, []);
  console.log('Live frequency/theme rendering, toggle, mute suppression, pause/resume and twelve-second hide pass. ' + output);
} finally { await app.close(); }
