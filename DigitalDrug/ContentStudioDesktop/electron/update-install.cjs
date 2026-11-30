const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile, spawn } = require('node:child_process');
const { promisify } = require('node:util');
const run = promisify(execFile);
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function validateBundle(bundle, version, arch) {
  const info = path.join(bundle, 'Contents/Info.plist');
  const read = async key => (await run('/usr/libexec/PlistBuddy', ['-c', 'Print :' + key, info])).stdout.trim();
  if (await read('CFBundleIdentifier') !== 'com.zenwave.contentstudio.desktop' || await read('CFBundleShortVersionString') !== version || await read('CFBundleExecutable') !== 'ZenWave Studio') throw new Error('The update app identity or version is incorrect.');
  const binary = path.join(bundle, 'Contents/MacOS/ZenWave Studio');
  // Read Mach-O headers directly so the destination Mac needs no developer tools.
  const handle = await fs.open(binary, 'r');
  const bytes = Buffer.alloc(4096); const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0); await handle.close();
  const cpus = [];
  if (bytesRead >= 8 && bytes.readUInt32BE(0) === 0xcffaedfe) cpus.push(bytes.readUInt32LE(4));
  else if (bytesRead >= 8 && [0xcafebabe, 0xcafebabf].includes(bytes.readUInt32BE(0))) {
    const count = bytes.readUInt32BE(4), stride = bytes.readUInt32BE(0) === 0xcafebabf ? 32 : 20;
    if (count > 32 || bytesRead < 8 + count * stride) throw new Error('Invalid update executable.');
    for (let n = 0; n < count; n++) cpus.push(bytes.readUInt32BE(8 + n * stride));
  }
  if (!cpus.includes(arch === 'arm64' ? 0x0100000c : 0x01000007)) throw new Error('The update does not support this Mac.');
  const root = await fs.realpath(bundle);
  async function walk(folder) {
    for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isSymbolicLink()) {
        const resolved = await fs.realpath(file);
        if (!resolved.startsWith(root + path.sep)) throw new Error('The update contains an unsafe link.');
      } else if (entry.isDirectory()) await walk(file);
    }
  }
  await walk(bundle);
  await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle]);
}

async function installTransaction(plan, { launch, confirm }) {
  let moved = false, installed = false;
  try {
    await fs.rename(plan.target, plan.backup); moved = true;
    await fs.rename(plan.incoming, plan.target); installed = true;
    await launch(plan.target, plan.confirmation);
    await confirm(plan.confirmation);
    await fs.writeFile(plan.receipt, JSON.stringify({ version: plan.version, status: 'installed', previousApp: plan.backup }));
  } catch (error) {
    if (installed) await fs.rm(plan.target, { recursive: true, force: true });
    if (moved) await fs.rename(plan.backup, plan.target);
    await fs.writeFile(plan.receipt, JSON.stringify({ version: plan.version, status: 'rolled-back', message: error.message }));
    if (moved) await launch(plan.target);
    throw error;
  }
}
async function main() {
  const plan = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
  await validateBundle(plan.incoming, plan.version, plan.arch);
  await fs.writeFile(plan.ready, 'ready');
  for (let n = 0; ; n++) {
    try { process.kill(plan.pid, 0); } catch (error) { if (error.code === 'ESRCH') break; throw error; }
    if (n >= 1200) throw new Error('Studio did not close; update cancelled.');
    await delay(100);
  }
  await installTransaction(plan, {
    launch: async (target, confirmation) => {
      const args = [...(plan.profile ? ['--user-data-dir=' + plan.profile] : []), ...(confirmation ? ['--confirm-update=' + confirmation] : [])];
      const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
      await new Promise((resolve, reject) => {
        const child = spawn(path.join(target, 'Contents/MacOS/ZenWave Studio'), args, { detached: true, env, stdio: 'ignore' });
        child.once('error', reject); child.once('spawn', () => { child.unref(); resolve(); });
      });
    },
    confirm: async file => {
      for (let n = 0; n < 300; n++) {
        try { const data = JSON.parse(await fs.readFile(file)); if (data.success) return; } catch {}
        await delay(200);
      }
      // Stop this installed copy before restoring the previous bundle.
      const executable = path.join(plan.target, 'Contents/MacOS/ZenWave Studio');
      const { stdout } = await run('/bin/ps', ['-axo', 'pid=,comm=']);
      for (const line of stdout.split('\n')) {
        const match = line.trim().match(/^(\d+)\s+(.+)$/);
        if (match && match[2] === executable) { try { process.kill(Number(match[1]), 'SIGTERM'); } catch {} }
      }
      await delay(1000);
      throw new Error('The new studio did not confirm startup; the previous version was restored.');
    },
  });
}
if (require.main === module) main().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
module.exports = { validateBundle, installTransaction };
