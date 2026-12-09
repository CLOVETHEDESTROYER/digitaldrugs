const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFile, spawn } = require('node:child_process');
const { promisify } = require('node:util');
const { validateBundle } = require('./update-install.cjs');
const run = promisify(execFile);
const REPOSITORY = 'CLOVETHEDESTROYER/digitaldrugs';
const PREFIX = 'zenwave-studio-v';
const RELEASES = `https://github.com/${REPOSITORY}/releases`;
const MAX_SIZE = 600 * 1024 * 1024;
function version(value) { return typeof value === 'string' && /^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(value) ? value.split('.').map(Number) : null; }
function compare(a, b) { const x = version(a), y = version(b); if (!x || !y) throw new Error('Unrecognized studio version.'); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }
function selectRelease(releases, current, arch, platform = 'darwin') {
  if (!version(current) || !['arm64', 'x64'].includes(arch)) throw new Error('Unsupported studio version or architecture.');
  const name = platform === 'darwin' ? `ZenWave-Studio-Mac-${arch}.zip` : 'ZenWave-Studio-Windows-x64.zip';
  return releases.flatMap(release => {
    if (release.draft || release.prerelease || !release.tag_name?.startsWith(PREFIX)) return [];
    const next = release.tag_name.slice(PREFIX.length);
    if (!version(next) || compare(next, current) <= 0 || release.html_url !== `${RELEASES}/tag/${release.tag_name}`) return [];
    const asset = release.assets?.find(item => item.name === name && item.state === 'uploaded' && Number.isSafeInteger(item.size) && item.size > 0 && item.size <= MAX_SIZE && /^sha256:[a-f\d]{64}$/i.test(item.digest) && item.browser_download_url === `${RELEASES}/download/${release.tag_name}/${name}`);
    return asset ? [{ version: next, url: release.html_url, notes: String(release.body ?? '').slice(0, 12000), asset }] : [];
  }).sort((a, b) => compare(b.version, a.version))[0] ?? null;
}
function validateEntries(entries) {
  if (!entries.length || entries.length > 30000 || entries.some(name => !name.startsWith('ZenWave Studio.app/') || name.includes('\\') || name.split('/').includes('..') || name.startsWith('/'))) throw new Error('Unexpected update archive layout.');
}
class StudioUpdates {
  constructor(app, busy) {
    this.app = app; this.busy = busy; this.available = null; this.prepared = null; this.locked = false; this.installing = false;
    this.cache = path.join(app.getPath('cache'), 'ZenWaveStudio', 'Updates');
    this.state = { current: app.getVersion(), platform: process.platform, canInstall: process.platform === 'darwin' && !!app.isPackaged, phase: 'idle', message: 'Check for a new studio release.', version: null, notes: '', url: RELEASES };
  }
  async action(action) {
    if (action === 'status') return this.state;
    if (this.locked) throw new Error('An update operation is already in progress.');
    this.locked = true;
    try {
      if (action === 'check') {
        this.state.phase = 'checking';
        const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ZenWave-Studio' }, signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error('Could not check GitHub releases. Try again later.');
        this.available = selectRelease(await response.json(), this.app.getVersion(), process.arch, process.platform);
        this.prepared = null;
        this.state = { ...this.state, phase: this.available ? 'available' : 'idle', version: this.available?.version ?? null, notes: this.available?.notes ?? '', message: this.available ? (this.state.canInstall ? 'An update is available. Downloading keeps playback running.' : 'An update is available. Open View releases to download the application for this computer.') : 'You have the latest published studio release.', url: this.available?.url ?? RELEASES };
      } else if (action === 'download') {
        if (!this.available) throw new Error('Check for an update first.');
        if (process.platform !== 'darwin') throw new Error('Use View releases to download and replace the Windows application folder.');
        if (!this.app.isPackaged) throw new Error('Install a packaged studio to use app updates.');
        this.state.phase = 'downloading';
        await this.download();
        this.state.phase = 'prepared'; this.state.message = 'Download verified. Pause LIVE playback and finish exports before installing.';
      } else if (action === 'install') {
        if (!this.prepared) throw new Error('Download the update first.');
        if (this.busy()) throw new Error('Pause LIVE playback and finish exports or story requests before installing.');
        this.installing = true;
        try { await this.install(); } catch (error) { this.installing = false; throw error; }
      } else throw new Error('Unknown update action.');
    } catch (error) { this.state.phase = this.prepared ? 'prepared' : this.available ? 'available' : 'idle'; this.state.message = error.message; throw error; }
    finally { this.locked = false; }
    return this.state;
  }
  async download() {
    await fs.mkdir(this.cache, { recursive: true, mode: 0o700 });
    const stage = await fs.mkdtemp(path.join(this.cache, 'update-'));
    try {
      const space = await fs.statfs(stage); if (space.bavail * space.bsize < 2500000000) throw new Error('Free at least 2.5 GB before updating.');
      const response = await fetch(this.available.asset.browser_download_url, { signal: AbortSignal.timeout(300000) });
      if (!response.ok) throw new Error('The update could not be downloaded.');
      const archive = path.join(stage, 'update.zip'), hash = createHash('sha256'); let size = 0;
      const handle = await fs.open(archive, 'wx');
      try {
        for await (const chunk of response.body) {
          size += chunk.length; if (size > this.available.asset.size) throw new Error('Update size did not match GitHub.');
          hash.update(chunk); await handle.write(chunk);
        }
      } finally { await handle.close(); }
      if (size !== this.available.asset.size || 'sha256:' + hash.digest('hex') !== this.available.asset.digest.toLowerCase()) throw new Error('Update checksum did not match GitHub.');
      const listing = await run('/usr/bin/zipinfo', ['-1', archive], { maxBuffer: 8 * 1024 * 1024 });
      validateEntries(listing.stdout.trim().split('\n'));
      const details = (await run('/usr/bin/zipinfo', ['-l', archive], { maxBuffer: 8 * 1024 * 1024 })).stdout;
      for (const line of details.split('\n').filter(line => line.startsWith('l'))) {
        const name = line.slice(line.indexOf('ZenWave Studio.app/'));
        const target = (await run('/usr/bin/unzip', ['-p', archive, name], { maxBuffer: 4096 })).stdout;
        const resolved = path.posix.resolve('/', path.posix.dirname(name), target);
        if (path.posix.isAbsolute(target) || !resolved.startsWith('/ZenWave Studio.app/')) throw new Error('The update archive contains an unsafe link.');
      }
      const totals = (await run('/usr/bin/zipinfo', ['-t', archive])).stdout.match(/(\d+) bytes uncompressed/);
      if (!totals || Number(totals[1]) > 2000000000) throw new Error('The update expands beyond the supported size.');
      const unpacked = path.join(stage, 'Unpacked'); await fs.mkdir(unpacked);
      await run('/usr/bin/ditto', ['-x', '-k', archive, unpacked]);
      const bundle = path.join(unpacked, 'ZenWave Studio.app');
      await validateBundle(bundle, this.available.version, process.arch);
      if (this.prepared) await fs.rm(this.prepared.stage, { recursive: true, force: true });
      this.prepared = { stage, bundle, version: this.available.version };
    } catch (error) { await fs.rm(stage, { recursive: true, force: true }); throw error; }
  }
  async install() {
    const target = this.app.getAppPath().split('/Contents/Resources/')[0];
    if (path.extname(target) !== '.app' || (await fs.lstat(target)).isSymbolicLink()) throw new Error('Move ZenWave Studio into your Applications folder before updating.');
    await fs.access(target, fs.constants.W_OK); await fs.access(path.dirname(target), fs.constants.W_OK);
    const suffix = Date.now() + '-' + process.pid;
    const incoming = path.join(path.dirname(target), '.ZenWave-update-' + suffix + '.app');
    const backup = path.join(path.dirname(target), 'ZenWave Studio Previous-' + suffix + '.app');
    await run('/usr/bin/ditto', [this.prepared.bundle, incoming]);
    await validateBundle(incoming, this.prepared.version, process.arch);
    const plan = { target, incoming, backup, pid: process.pid, profile: this.app.commandLine.getSwitchValue('user-data-dir'), arch: process.arch, version: this.prepared.version, confirmation: path.join(this.prepared.stage, 'launch-confirm.json'), ready: path.join(this.prepared.stage, 'helper-ready'), receipt: path.join(this.cache, 'last-update.json') };
    const helper = path.join(this.prepared.stage, 'install.cjs'), planFile = path.join(this.prepared.stage, 'plan.json');
    await fs.copyFile(path.join(__dirname, 'update-install.cjs'), helper); await fs.writeFile(planFile, JSON.stringify(plan));
    const log = await fs.open(path.join(this.prepared.stage, 'install.log'), 'a');
    const child = spawn(process.execPath, [helper, planFile], { detached: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: ['ignore', log.fd, log.fd] });
    let spawnError; child.on('error', error => { spawnError = error; });
    child.unref(); await log.close();
    for (let n = 0; n < 150; n++) {
      if (spawnError) throw spawnError;
      try { await fs.access(plan.ready); this.state.phase = 'installing'; this.app.quit(); return; } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    child.kill(); await fs.rm(incoming, { recursive: true, force: true });
    throw new Error('The update helper could not start. The installed app is unchanged.');
  }
}
module.exports = { StudioUpdates, selectRelease, compare, validateEntries, PREFIX, RELEASES };
