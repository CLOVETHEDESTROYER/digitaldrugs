import { createRequire } from 'node:module';
import { mkdtemp, readFile, writeFile, mkdir, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url), { _electron } = require('playwright'), run = promisify(execFile);
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const version = JSON.parse(await readFile(path.join(root, 'package.json'))).version;
const folder = await realpath(await mkdtemp(path.join(os.tmpdir(), 'zenwave-real-update-')));
const source = process.env.ZENWAVE_PACKAGED_APP ?? path.join(root, 'release', process.arch === 'arm64' ? 'mac-arm64' : 'mac', 'ZenWave Studio.app');
const archive = path.join(root, 'release', `ZenWave-Studio-Mac-${process.arch}.zip`);
const target = path.join(folder, 'ZenWave Studio.app'), profile = path.join(folder, 'profile');
await run('/usr/bin/ditto', [source, target]);
await mkdir(profile); await writeFile(path.join(profile, 'keep-this.txt'), 'Saved studio data');
const app = await _electron.launch({ executablePath: path.join(target, 'Contents/MacOS/ZenWave Studio'), args: ['--user-data-dir=' + profile] });
let cache;
try {
  const page = await app.firstWindow();
  const bytes = await readFile(archive), digest = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
  cache = await app.evaluate(({ app }) => app.getPath('cache'));
  await app.evaluate(({ app }, fixture) => {
    const base = 'https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases', tag = 'zenwave-studio-v' + fixture.version, name = 'ZenWave-Studio-Mac-' + process.arch + '.zip';
    app.getVersion = () => '0.0.0';
    global.fetch = async url => url.includes('api.github.com') ? new Response(JSON.stringify([{ tag_name: tag, html_url: base + '/tag/' + tag, draft: false, prerelease: false, assets: [{ name, state: 'uploaded', size: fixture.size, digest: fixture.digest, browser_download_url: base + '/download/' + tag + '/' + name }] }]), { headers: { 'Content-Type': 'application/json' } }) : new Response(process.getBuiltinModule('node:fs').createReadStream(fixture.archive));
  }, { archive, size: bytes.length, digest, version });
  await page.getByRole('button', { name: 'Updates', exact: true }).click();
  await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
  await page.getByRole('button', { name: 'Download update', exact: true }).click();
  await page.waitForFunction(() => !!document.querySelector('.update-dialog [role=alert]') || [...document.querySelectorAll('button')].some(b => b.textContent === 'Install & restart'), null, { timeout: 60000 });
  assert.equal(await page.getByRole('dialog', { name: 'Studio updates', exact: true }).getByRole('alert').count(), 0, await page.locator('body').innerText());
  await page.getByRole('button', { name: 'Install & restart', exact: true }).click();
  const receiptFile = path.join(cache, 'ZenWaveStudio/Updates/last-update.json');
  let receipt;
  for (let n = 0; n < 450; n++) {
    try { const parsed = JSON.parse(await readFile(receiptFile)); if (parsed.previousApp?.startsWith(folder) || parsed.status === 'rolled-back') { receipt = parsed; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.equal(receipt?.status, 'installed', JSON.stringify(receipt));
  assert.equal(await readFile(path.join(profile, 'keep-this.txt'), 'utf8'), 'Saved studio data');
  await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', target]);
  console.log('Real packaged update: checksum, app identity/signature, detached install, automatic relaunch, startup confirmation, retained previous app and saved-data preservation pass. ' + folder);
} finally {
  try { await app.close(); } catch {}
  const { stdout } = await run('/bin/ps', ['-axo', 'pid=,comm=']);
  for (const line of stdout.split('\n')) { const match = line.trim().match(/^(\d+)\s+(.+)$/); if (match && match[2] === path.join(target, 'Contents/MacOS/ZenWave Studio')) { try { process.kill(Number(match[1]), 'SIGTERM'); } catch {} } }
}
