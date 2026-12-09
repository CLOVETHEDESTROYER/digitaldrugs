import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, mkdir, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-windows-qa-'));
const output = process.env.ZENWAVE_QA_DIR ?? folder;
await mkdir(output, { recursive: true });
const packaged = !!process.env.ZENWAVE_WINDOWS_EXE;
const executablePath = process.env.ZENWAVE_WINDOWS_EXE ?? require('electron');
const args = [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')];
const app = await _electron.launch({ executablePath, args, cwd: root });
try {
  const page = await app.firstWindow();
  await page.getByRole('button', { name: 'Export MP4', exact: true }).waitFor();
  const info = await page.evaluate(() => window.studio.appInfo());
  assert.equal(info.version, JSON.parse(await readFile(path.join(root, 'package.json'))).version);
  await page.getByText('Version ' + info.version, { exact: true }).waitFor();
  await app.evaluate(({ app, BrowserWindow }) => { global.secondLaunches = 0; app.on('second-instance', () => global.secondLaunches++); BrowserWindow.getAllWindows()[0].minimize(); });
  const second = spawn(executablePath, args, { cwd: root, windowsHide: true, stdio: 'ignore' });
  try {
    const code = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { second.kill(); reject(new Error('Second launch did not exit')); }, 15000);
      second.once('error', error => { clearTimeout(timer); reject(error); });
      second.once('exit', code => { clearTimeout(timer); resolve(code); });
    });
    assert.equal(code, 0);
    assert.deepEqual(await app.evaluate(({ BrowserWindow }) => ({ count: BrowserWindow.getAllWindows().length, minimized: BrowserWindow.getAllWindows()[0].isMinimized(), second: global.secondLaunches })), { count: 1, minimized: false, second: 1 });
  } finally { if (second.exitCode === null) second.kill(); }
  await app.evaluate(() => { global.fetch = async () => new Response(JSON.stringify([{
    tag_name: 'zenwave-studio-v999.0.0', html_url: 'https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases/tag/zenwave-studio-v999.0.0',
    assets: [{ name: 'ZenWave-Studio-Windows-x64.zip', state: 'uploaded', size: 123, digest: 'sha256:' + 'a'.repeat(64), browser_download_url: 'https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases/download/zenwave-studio-v999.0.0/ZenWave-Studio-Windows-x64.zip' }],
  }]), { status: 200 }); });
  await page.getByRole('button', { name: 'Updates', exact: true }).click();
  await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
  await page.getByText('999.0.0', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Download update', exact: true }).count(), 0);
  await page.getByText(/Windows updates are installed manually/).waitFor();
  await page.screenshot({ path: path.join(output, 'windows-updates.png') });
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.evaluate(() => { Object.defineProperty(window, 'ZenWavePresets', { configurable: true, get() { throw new Error('QA render failure'); } }); });
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.getByRole('heading', { name: 'Let’s reopen the studio' }).waitFor();
  await page.screenshot({ path: path.join(output, 'windows-recovery.png') });
  await page.getByRole('button', { name: 'Reload studio', exact: true }).click();
  await page.getByRole('button', { name: 'Export MP4', exact: true }).waitFor();
  await page.getByText('Version ' + info.version, { exact: true }).waitFor();
  await page.screenshot({ path: path.join(output, 'windows-ready.png') });
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.getByRole('button', { name: 'Quick Relax LIVE', exact: true }).click();
  await page.getByRole('button', { name: 'Pause session', exact: true }).waitFor();
  assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 2);
  await app.evaluate(async ({ dialog, BrowserWindow }) => {
    global.recoveryDialogs = 0;
    dialog.showMessageBox = async () => { global.recoveryDialogs++; return { response: 0 }; };
    const contents = BrowserWindow.getAllWindows().find(window => window.webContents.getURL() === 'zenwave://studio/index.html').webContents;
    const reloaded = new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('Controller did not recover')), 20000); contents.once('did-finish-load', () => { clearTimeout(timer); resolve(); }); });
    contents.forcefullyCrashRenderer();
    await reloaded;
  });
  assert.equal(await app.evaluate(() => global.recoveryDialogs), 1);
  const log = await readFile(path.join(folder, 'profile/logs/studio.log'), 'utf8');
  assert.match(log, /Interface process stopped/);
  const recovered = await app.evaluate(async ({ BrowserWindow }) => {
    const contents = BrowserWindow.getAllWindows().find(window => window.webContents.getURL() === 'zenwave://studio/index.html').webContents;
    for (let attempt = 0; attempt < 100; attempt++) {
      const text = await contents.executeJavaScript('document.body.innerText');
      if (text.includes('Export MP4') && text.includes('Version ')) return true;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return false;
  });
  assert.equal(recovered, true);
  assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 1);
  assert.match(log, /React interface render failed/);
  console.log('Version identification, duplicate launch/restore, Windows update controls, renderer-crash recovery and React recovery/reload pass.');
} finally { await app.close(); }
