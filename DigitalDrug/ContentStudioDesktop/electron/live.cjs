const { app, BrowserWindow, dialog, globalShortcut, ipcMain, powerSaveBlocker } = require('electron');
const { readFile, writeFile, stat } = require('node:fs/promises');
const path = require('node:path');

function checkSession(value) {
  const json = JSON.stringify(value);
  if (!value || value.schemaVersion !== 1 || !Array.isArray(value.blocks) || value.blocks.length < 1 || value.blocks.length > 30 || json.length > 100000) throw new Error('Choose a version 1 ZenWave LIVE session with 1–30 blocks.');
  return json;
}
function checkCommand(command) {
  if (!command || !['play', 'pause', 'toggle', 'restart', 'next', 'natural', 'narration', 'beatInfo', 'ambience', 'guides', 'layout'].includes(command.type)) throw new Error('Invalid LIVE command.');
  if (['narration', 'beatInfo', 'guides'].includes(command.type) && typeof command.value !== 'boolean') throw new Error('Invalid LIVE switch.');
  if (command.type === 'ambience' && (!Number.isFinite(command.value) || command.value < 0 || command.value > 1)) throw new Error('Invalid ambient level.');
  if (command.type === 'layout' && (!command.value || typeof command.value !== 'object' || !['right', 'bottom'].every(key => Number.isInteger(command.value[key]) && command.value[key] >= 0 && command.value[key] <= 35))) throw new Error('Use output margins between 0 and 35 percent.');
  if (command.controlRevision !== undefined && (!Number.isSafeInteger(command.controlRevision) || command.controlRevision < 1 || command.controlRevision > 1000000000)) throw new Error('Invalid LIVE control revision.');
  return { type: command.type, value: command.value, ...(command.controlRevision === undefined ? {} : { controlRevision: command.controlRevision }) };
}
function registerLive(getMain, trustedHost) {
  let output, ready, resolveReady, rejectReady, sleepBlock, missingShortcuts = false;
  let lastState = { controlRevision: 0, status: 'closed', time: 0, duration: 0, block: 0, title: '', phase: 'Breathe naturally', countdown: 0, cycle: 0, pendingNext: false, narration: false, beatInfo: false, ambientLevel: .7, message: 'Prepare a session to open the clean output.', loopCount: 0 };
  const shortcuts = { 'CommandOrControl+Alt+Space': 'toggle', 'CommandOrControl+Alt+N': 'next', 'CommandOrControl+Alt+B': 'natural', 'CommandOrControl+Alt+R': 'restart' };
  const sendHost = (channel, value) => { const main = getMain(); if (main && !main.isDestroyed()) main.webContents.send(channel, value); };
  const stopSleepBlock = () => { if (sleepBlock !== undefined && powerSaveBlocker.isStarted(sleepBlock)) powerSaveBlocker.stop(sleepBlock); sleepBlock = undefined; };
  const forward = command => { if (output && !output.isDestroyed()) output.webContents.send('live:command-output', checkCommand(command)); };
  const isOutput = event => {
    if (!output || event.sender !== output.webContents || event.senderFrame !== output.webContents.mainFrame) throw new Error('Untrusted LIVE output request.');
  };
  async function ensureOutput() {
    if (output && !output.isDestroyed()) { output.show(); await ready; return; }
    ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; }); ready.catch(() => {});
    const timeout = setTimeout(() => rejectReady?.(new Error('The clean output did not start. Close it and prepare again.')), 15000);
    ready.finally(() => clearTimeout(timeout)).catch(() => {});
    output = new BrowserWindow({ title: 'ZenWave Live Output', width: 450, height: 800, useContentSize: true, minWidth: 270, minHeight: 480, backgroundColor: '#080d12', autoHideMenuBar: true,
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' },
    });
    output.setAspectRatio(9 / 16);
    output.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    output.webContents.on('will-navigate', (event, url) => { if (url !== 'zenwave://studio/index.html?view=live-output') event.preventDefault(); });
    output.webContents.on('render-process-gone', () => { if (output && !output.isDestroyed()) output.destroy(); });
    output.on('closed', () => {
      rejectReady?.(new Error('The clean output was closed.'));
      output = undefined; stopSleepBlock();
      Object.keys(shortcuts).forEach(shortcut => globalShortcut.unregister(shortcut));
      lastState = { ...lastState, status: 'closed', phase: 'Breathe naturally', countdown: 0, pendingNext: false, message: 'Output closed. Prepare to open it again.' };
      sendHost('live:state', lastState); sendHost('live:frame', '');
    });
    missingShortcuts = false;
    for (const [shortcut, type] of Object.entries(shortcuts)) {
      try { if (!globalShortcut.register(shortcut, () => forward({ type }))) missingShortcuts = true; }
      catch { missingShortcuts = true; }
    }
    await output.loadURL('zenwave://studio/index.html?view=live-output');
    await ready;
  }
  ipcMain.on('live:ready', event => { try { isOutput(event); resolveReady?.(); } catch { /* Ignore another renderer. */ } });
  ipcMain.handle('live:prepare', async (event, session) => { trustedHost(event); checkSession(session); await ensureOutput(); output.webContents.send('live:prepare-output', session); });
  ipcMain.handle('live:open', async event => { trustedHost(event); await ensureOutput(); sendHost('live:state', lastState); });
  ipcMain.handle('live:command', (event, command) => { trustedHost(event); forward(command); });
  ipcMain.on('live:state-output', (event, state) => {
    try {
      isOutput(event);
      if (!state || !['preparing', 'ready', 'playing', 'paused', 'finished', 'error'].includes(state.status) || JSON.stringify(state).length > 12000 || !Number.isFinite(state.time) || !Number.isFinite(state.duration)) return;
      lastState = { ...state, message: String(state.message ?? '').slice(0, 2000) + (missingShortcuts ? ' Some global hotkeys are unavailable; use the host buttons.' : '') };
      if (state.status === 'playing') { if (sleepBlock === undefined) sleepBlock = powerSaveBlocker.start('prevent-display-sleep'); } else stopSleepBlock();
      sendHost('live:state', lastState);
    } catch { /* Ignore another renderer. */ }
  });
  ipcMain.on('live:frame-output', (event, frame) => {
    try { isOutput(event); if (typeof frame === 'string' && frame.length < 400000 && frame.startsWith('data:image/jpeg;base64,')) sendHost('live:frame', frame); }
    catch { /* Ignore another renderer. */ }
  });
  ipcMain.handle('live:save', async (event, session) => {
    trustedHost(event); const json = checkSession(session);
    const result = await dialog.showSaveDialog(getMain(), { title: 'Save LIVE session', defaultPath: path.join(app.getPath('documents'), 'ZenWave LIVE.zenwave.json'), filters: [{ name: 'ZenWave LIVE session', extensions: ['json'] }] });
    if (result.canceled || !result.filePath) return false;
    await writeFile(result.filePath, json, 'utf8'); return true;
  });
  ipcMain.handle('live:load', async event => {
    trustedHost(event);
    const result = await dialog.showOpenDialog(getMain(), { title: 'Open LIVE session', properties: ['openFile'], filters: [{ name: 'ZenWave LIVE session', extensions: ['json'] }] });
    if (result.canceled) return null;
    if ((await stat(result.filePaths[0])).size > 100000) throw new Error('That session file is too large.');
    const session = JSON.parse(await readFile(result.filePaths[0], 'utf8')); checkSession(session); return session;
  });
  return { close() { output?.destroy(); stopSleepBlock(); }, snapshot: () => lastState };
}
module.exports = { registerLive, checkCommand, checkSession };
