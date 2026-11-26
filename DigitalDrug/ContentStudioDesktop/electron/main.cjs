const { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { mkdir } = require('node:fs/promises');
const { ExportJob } = require('./export.cjs');
const ffmpeg = require('ffmpeg-static');
const { registerLive } = require('./live.cjs');
const profile = app.commandLine.getSwitchValue('user-data-dir');
if (profile) app.setPath('userData', path.resolve(profile));

protocol.registerSchemesAsPrivileged([{ scheme: 'zenwave', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const root = path.resolve(__dirname, '../dist');
const jobs = new Map();
let mainWindow, lastExport, startingExport = false;
function trusted(event) {
  const url = new URL(event.senderFrame.url);
  if (event.sender !== mainWindow?.webContents || event.senderFrame !== event.sender.mainFrame || url.protocol !== 'zenwave:' || url.hostname !== 'studio' || url.pathname !== '/index.html') throw new Error('Untrusted studio request.');
}
function owned(id) { const job = jobs.get(id); if (!job) throw new Error('Export session has expired.'); return job; }

app.whenReady().then(async () => {
  const live = registerLive(() => mainWindow, trusted);
  protocol.handle('zenwave', request => {
    const url = new URL(request.url);
    if (url.hostname !== 'studio') return new Response('Not found', { status: 404 });
    let relative;
    try { relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html'; }
    catch { return new Response('Invalid path', { status: 400 }); }
    const target = path.resolve(root, relative);
    if (!target.startsWith(root + path.sep)) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(target).toString());
  });
  ipcMain.handle('studio:begin', async (event, request) => {
    trusted(event);
    if (jobs.size || startingExport) throw new Error('An export is already running.');
    startingExport = true;
    try {
    const destination = path.join(app.getPath('videos'), 'ZenWave Studio');
    await mkdir(destination, { recursive: true });
    const result = await dialog.showOpenDialog(mainWindow, { title: 'Choose an export folder', defaultPath: destination, properties: ['openDirectory', 'createDirectory'] });
    if (result.canceled) return { cancelled: true };
    const selected = result.filePaths[0];
    const executable = ffmpeg.replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
    const job = await ExportJob.create(selected, request, executable);
    jobs.set(job.id, job);
    return { cancelled: false, id: job.id };
    } finally { startingExport = false; }
  });
  ipcMain.handle('studio:frame', async (event, id, frame, index) => { trusted(event); return owned(id).write(frame, index); });
  ipcMain.handle('studio:finish', async (event, id) => {
    trusted(event); const job = owned(id);
    try { lastExport = await job.finish(); return { path: lastExport }; }
    catch (error) { await job.cancel(); throw error; }
    finally { jobs.delete(id); }
  });
  ipcMain.handle('studio:cancel', async (event, id) => { trusted(event); const job = jobs.get(id); if (job) { await job.cancel(); jobs.delete(id); } });
  ipcMain.handle('studio:show', event => { trusted(event); if (lastExport) shell.showItemInFolder(lastExport); });
  function createWindow() {
    mainWindow = new BrowserWindow({ title: 'ZenWave Studio', width: 1440, height: 980, minWidth: 900, minHeight: 680, backgroundColor: '#111315',
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false },
    });
    mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    mainWindow.webContents.on('render-process-gone', () => live.close());
    mainWindow.on('destroyed', () => live.close());
    mainWindow.webContents.on('will-navigate', (event, url) => { if (url !== 'zenwave://studio/index.html') event.preventDefault(); });
    mainWindow.on('close', event => {
      live.close();
      if (!jobs.size) return;
      event.preventDefault();
      Promise.all([...jobs.values()].map(job => job.cancel())).then(() => { jobs.clear(); mainWindow.destroy(); });
    });
    mainWindow.loadURL('zenwave://studio/index.html');
  }
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
