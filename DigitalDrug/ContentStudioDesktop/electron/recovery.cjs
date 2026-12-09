const fs = require('node:fs');
const path = require('node:path');

function registerRecovery({ app, dialog, shell, getWindow, stopWork }) {
  const directory = path.join(app.getPath('userData'), 'logs');
  const file = path.join(directory, 'studio.log');
  let prompting = false;
  function log(stage) {
    try {
      fs.mkdirSync(directory, { recursive: true });
      if (fs.existsSync(file) && fs.statSync(file).size > 128 * 1024) { fs.rmSync(file + '.previous', { force: true }); fs.renameSync(file, file + '.previous'); }
      fs.appendFileSync(file, `${new Date().toISOString()} ${app.getVersion()} ${String(stage).replace(/[\r\n]/g, ' ').slice(0, 500)}\n`);
    } catch { /* A logging failure must not prevent recovery. */ }
  }
  async function openLogs() {
    log('Diagnostics opened');
    const error = await shell.openPath(directory);
    if (error) throw new Error('Could not open diagnostics. Logs are in ' + directory);
  }
  async function reload() {
    await stopWork();
    const window = getWindow();
    if (window && !window.isDestroyed()) await window.loadURL('zenwave://studio/index.html');
  }
  async function failed(stage) {
    log(stage);
    if (prompting) return;
    const window = getWindow();
    if (!window || window.isDestroyed()) return;
    prompting = true;
    try {
      await stopWork();
      while (!window.isDestroyed()) {
        const { response } = await dialog.showMessageBox(window, {
          type: 'error', title: 'ZenWave Studio needs to reload',
          message: 'The studio could not display its interface.',
          detail: 'Playback and unfinished exports have stopped. Reload to try again. Saved sessions and imported stories are kept. You can also open the diagnostics folder.',
          buttons: ['Reload studio', 'Open diagnostics', 'Close studio'], defaultId: 0, cancelId: 2,
        });
        if (response === 0) { await reload(); break; }
        if (response === 1) { await openLogs(); continue; }
        window.close(); break;
      }
    } catch { log('Recovery action failed'); }
    finally { prompting = false; }
  }
  log('Starting studio');
  return { log, openLogs, reload, failed, stop: stopWork };
}
module.exports = { registerRecovery };
