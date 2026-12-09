import { createRequire } from 'node:module';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-updates-qa-'));
const packaged = process.argv.includes('--packaged');
const executable = packaged ? path.join(root, 'release', process.platform === 'darwin' ? 'mac-' + (process.arch === 'x64' ? '' : process.arch) + '/ZenWave Studio.app/Contents/MacOS/ZenWave Studio' : 'win-unpacked/ZenWave Studio.exe') : require('electron');
// electron-builder uses "mac" for x64 and "mac-arm64" for arm64.
const executablePath = executable.replace('release/mac-/', 'release/mac/');
const app = await _electron.launch({ executablePath: process.env.ZENWAVE_PACKAGED_APP ? path.join(process.env.ZENWAVE_PACKAGED_APP, 'Contents/MacOS/ZenWave Studio') : executablePath, args: [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')] });
try {
  const page = await app.firstWindow();
  await app.evaluate(() => { global.fetch = async () => new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } }); });
  await page.getByRole('button', { name: 'Updates', exact: true }).click();
  await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
  await page.getByText('You have the latest published studio release.', { exact: true }).waitFor();
  await app.evaluate(() => { global.fetch = async () => new Response('{}', { status: 403 }); });
  await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Could not check GitHub releases' }).waitFor();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.getByRole('button', { name: 'Updates', exact: true }).click();
  await page.getByRole('dialog', { name: 'Studio updates', exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Install & restart', exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  const output = process.env.ZENWAVE_QA_DIR ?? folder; await mkdir(output, { recursive: true });
  await page.screenshot({ path: path.join(output, 'studio-updates-controls.png') });
  console.log('Update controls in both workspaces, no-update response, offline/API error recovery and install gating pass.');
} finally { await app.close(); }
