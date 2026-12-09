import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
const require = createRequire(import.meta.url);
const { selectRelease, validateEntries, compare, StudioUpdates } = require('../electron/updates.cjs');
const { installTransaction } = require('../electron/update-install.cjs');
function release(v, arch = 'arm64') {
  const tag = 'zenwave-studio-v' + v, base = 'https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases';
  const name = 'ZenWave-Studio-Mac-' + arch + '.zip';
  return { tag_name: tag, html_url: base + '/tag/' + tag, draft: false, prerelease: false, assets: [{ name, size: 123, state: 'uploaded', digest: 'sha256:' + 'a'.repeat(64), browser_download_url: base + '/download/' + tag + '/' + name }] };
}
test('desktop releases are numeric, architecture specific, scoped and require GitHub checksums', () => {
  const old = release('0.3.0'), newest = release('0.10.0');
  assert.equal(selectRelease([old, newest, release('9.0.0', 'x64')], '0.2.0', 'arm64').version, '0.10.0');
  assert.equal(selectRelease([old], '0.3.0', 'arm64'), null);
  for (const edit of [r => r.draft = true, r => r.prerelease = true, r => r.tag_name = 'content-studio-v9.0.0', r => r.assets[0].digest = null, r => r.assets[0].browser_download_url = 'https://example.com/app.zip', r => r.assets[0].size = 1e10]) {
    const candidate = release('9.0.0'); edit(candidate); assert.equal(selectRelease([candidate], '0.2.0', 'arm64'), null);
  }
  assert.throws(() => compare('foo', '0.3.0'));
});
test('archives reject traversal and foreign top-level files', () => {
  validateEntries(['ZenWave Studio.app/', 'ZenWave Studio.app/Contents/Info.plist']);
  for (const name of ['../escape', 'ZenWave Studio.app/../../escape', '/ZenWave Studio.app/', 'Other.app/file', 'ZenWave Studio.app/Contents/..\\escape']) assert.throws(() => validateEntries([name]));
});
test('install is blocked during LIVE and exports', async () => {
  const app = { getPath: () => os.tmpdir(), getVersion: () => '0.3.0' };
  const updater = new StudioUpdates(app, () => true); updater.prepared = {};
  await assert.rejects(updater.action('install'), /Pause LIVE/); assert.equal(updater.installing, false);
});
test('update capabilities describe the actual platform and packaged installation', async () => {
  for (const packaged of [false, true]) {
    const updater = new StudioUpdates({ getPath: () => os.tmpdir(), getVersion: () => '0.3.6', isPackaged: packaged }, () => false);
    const state = await updater.action('status');
    assert.equal(state.platform, process.platform);
    assert.equal(state.canInstall, process.platform === 'darwin' && packaged);
  }
});
for (const fail of [false, true]) test(fail ? 'failed startup restores the previous bundle' : 'confirmed startup retains previous bundle and saves receipt', async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-update-transaction-'));
  try {
    const plan = { target: path.join(folder, 'Studio.app'), incoming: path.join(folder, 'Incoming.app'), backup: path.join(folder, 'Previous.app'), receipt: path.join(folder, 'receipt.json'), confirmation: path.join(folder, 'confirmed'), version: '0.3.0' };
    for (const [dir, contents] of [[plan.target, 'old'], [plan.incoming, 'new']]) { await mkdir(dir); await writeFile(path.join(dir, 'version'), contents); }
    const launches = [];
    const action = installTransaction(plan, { launch: async target => launches.push(await readFile(path.join(target, 'version'), 'utf8')), confirm: async () => { if (fail) throw new Error('startup failed'); } });
    if (fail) await assert.rejects(action, /startup failed/); else await action;
    assert.equal(await readFile(path.join(plan.target, 'version'), 'utf8'), fail ? 'old' : 'new');
    assert.deepEqual(launches, fail ? ['new', 'old'] : ['new']);
    assert.equal(JSON.parse(await readFile(plan.receipt)).status, fail ? 'rolled-back' : 'installed');
    if (!fail) assert.equal(await readFile(path.join(plan.backup, 'version'), 'utf8'), 'old');
  } finally { await rm(folder, { recursive: true, force: true }); }
});
