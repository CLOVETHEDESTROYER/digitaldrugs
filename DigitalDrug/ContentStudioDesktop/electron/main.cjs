const { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { mkdir, mkdtemp, copyFile, writeFile, rm } = require('node:fs/promises');
const { ExportJob } = require('./export.cjs');
const ffmpeg = require('ffmpeg-static');
const { StoryEngine } = require('./story-engine.cjs');
const { generateShortsScript, generateShortsVoice, generateShortsImage } = require('./shorts-ai.cjs');
const { StoryLibrary } = require('./library.cjs');
const { registerLive } = require('./live.cjs');
const { StudioUpdates } = require('./updates.cjs');
const { registerRecovery } = require('./recovery.cjs');
const profile = app.commandLine.getSwitchValue('user-data-dir');
if (profile) app.setPath('userData', path.resolve(profile));

protocol.registerSchemesAsPrivileged([{ scheme: 'zenwave', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const root = path.resolve(__dirname, '../dist');
const jobs = new Map();
let mainWindow, lastExport, batchExportFolder = null, startingExport = false;
const primaryInstance = app.requestSingleInstanceLock();
if (!primaryInstance) app.quit();
app.on('second-instance', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show(); mainWindow.focus();
});
function trusted(event) {
  const url = new URL(event.senderFrame.url);
  if (event.sender !== mainWindow?.webContents || event.senderFrame !== event.sender.mainFrame || url.protocol !== 'zenwave:' || url.hostname !== 'studio' || url.pathname !== '/index.html') throw new Error('Untrusted studio request.');
}
function owned(id) { const job = jobs.get(id); if (!job) throw new Error('Export session has expired.'); return job; }

if (primaryInstance) app.whenReady().then(async () => {
  let storyRequests = 0;
  const trackStoryWork = async action => { if (updates.installing) throw new Error('Studio is installing an update.'); storyRequests++; try { return await action(); } finally { storyRequests--; } };
  const library = new StoryLibrary(path.join(app.getPath('userData'), 'stories'), ffmpeg.replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep));
  ipcMain.handle('story:export', async (event, id) => { trusted(event); return trackStoryWork(async () => {
    trusted(event);
    const recording = (await library.list()).find(r => r.id === id);
    if (!recording) throw new Error('Choose an imported story.');
    const selected = await dialog.showOpenDialog(mainWindow, { title: 'Save portable story package', properties: ['openDirectory', 'createDirectory'] });
    if (selected.canceled) return null;
    const folder = await mkdtemp(path.join(selected.filePaths[0], 'ZenWave-story-'));
    try {
      await copyFile(await library.media(recording.fileName), path.join(folder, 'narration.wav'));
      await writeFile(path.join(folder, 'story.json'), JSON.stringify({ schemaVersion: 1, title: recording.title, audio: 'narration.wav', cues: recording.cues, words: recording.words, scenes: recording.scenes, ...recording.metadata }, null, 2));
      return folder;
    } catch (error) { await rm(folder, { recursive: true, force: true }); throw error; }
  }); });
  const storyEngine = new StoryEngine(library);
  ipcMain.handle('story:timeline', async (event, input) => { trusted(event); return trackStoryWork(async () => {
    if (input?.action === 'save') return library.updateTimeline(input.id, input);
    if (input?.action === 'transcribe') return library.transcribe(input.id);
    if (input?.action === 'importWords') {
      const selected = await dialog.showOpenDialog(mainWindow, { title: 'Import Whisper word timings', properties: ['openFile'], filters: [{ name: 'Word timings JSON', extensions: ['json'] }] });
      return selected.canceled ? null : library.timingWords(input.id, selected.filePaths[0]);
    }
    throw new Error('Unknown story timeline action.');
  }); });
  ipcMain.handle('story:engine', async (event, input) => { trusted(event); if (updates.installing) throw new Error('Studio is installing an update.'); storyRequests++; try { return await storyEngine.action(input); } finally { storyRequests--; } });
  ipcMain.handle('shorts:generate', async (event, input) => { trusted(event); if (updates.installing) throw new Error('Studio is installing an update.'); return generateShortsScript(input); });
  ipcMain.handle('shorts:voice', async (event, input) => { trusted(event); if (updates.installing) throw new Error('Studio is installing an update.'); return trackStoryWork(() => generateShortsVoice(input, library)); });
  ipcMain.handle('shorts:image', async (event, input) => { trusted(event); if (updates.installing) throw new Error('Studio is installing an update.'); return generateShortsImage(input); });
  ipcMain.handle('story:import', async (event, metadata) => { trusted(event); return trackStoryWork(async () => {
    trusted(event);
    const selected = await dialog.showOpenDialog(mainWindow, { title: metadata ? 'Choose narration audio' : 'Choose a story manifest', properties: ['openFile'], filters: [{ name: metadata ? 'Audio' : 'Story', extensions: metadata ? ['mp3', 'wav', 'm4a', 'flac', 'ogg'] : ['json'] }] });
    if (selected.canceled) return null;
    return metadata ? library.importAudio(selected.filePaths[0], metadata) : library.importManifest(selected.filePaths[0]);
  }); });
  const live = registerLive(() => mainWindow, event => { trusted(event); if (updates.installing) throw new Error('Studio is installing an update.'); });
  const updates = new StudioUpdates(app, () => jobs.size > 0 || startingExport || storyRequests > 0 || ['playing', 'preparing'].includes(live.snapshot().status));
  const recovery = registerRecovery({ app, dialog, shell, getWindow: () => mainWindow, stopWork: async () => {
    live.close();
    await Promise.all([...jobs.values()].map(job => job.cancel())); jobs.clear();
  } });
  ipcMain.handle('studio:info', event => { trusted(event); return { version: app.getVersion(), platform: process.platform }; });
  ipcMain.handle('studio:recover', (event, action) => {
    trusted(event);
    if (action === 'logs') return recovery.openLogs();
    if (action === 'reload') return recovery.reload();
    if (action === 'render-failed') { recovery.log('React interface render failed'); return recovery.stop(); }
    throw new Error('Unknown recovery action.');
  });
  ipcMain.handle('studio:update', (event, action) => { trusted(event); return updates.action(action); });
  ipcMain.handle('studio:releases', event => { trusted(event); return shell.openExternal(updates.state.url); });
  protocol.handle('zenwave', async request => {
    const url = new URL(request.url);
    if (url.hostname !== 'studio') return new Response('Not found', { status: 404 });
    if (url.pathname === '/library/catalog.json') return Response.json(await library.list());
    if (url.pathname.startsWith('/library/')) {
      try { return net.fetch(pathToFileURL(await library.media(decodeURIComponent(url.pathname.slice(9)))).toString()); }
      catch { return new Response('Missing story audio', { status: 404 }); }
    }
    let relative;
    try { relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html'; }
    catch { return new Response('Invalid path', { status: 400 }); }
    const target = path.resolve(root, relative);
    if (!target.startsWith(root + path.sep)) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(target).toString());
  });
  ipcMain.handle('studio:pickFolder', async event => {
    trusted(event);
    const destination = path.join(app.getPath('videos'), 'ZenWave Studio');
    await mkdir(destination, { recursive: true });
    const result = await dialog.showOpenDialog(mainWindow, { title: 'Choose a batch export folder', defaultPath: destination, properties: ['openDirectory', 'createDirectory'] });
    if (result.canceled) return { cancelled: true };
    batchExportFolder = result.filePaths[0];
    return { cancelled: false, folder: batchExportFolder };
  });
  ipcMain.handle('studio:begin', async (event, request) => {
    trusted(event);
    if (updates.installing) throw new Error('Studio is installing an update.');
    if (jobs.size || startingExport) throw new Error('An export is already running.');
    startingExport = true;
    try {
    let selected;
    if (request?.useBatchFolder && batchExportFolder) {
      selected = batchExportFolder;
    } else {
      const destination = path.join(app.getPath('videos'), 'ZenWave Studio');
      await mkdir(destination, { recursive: true });
      const result = await dialog.showOpenDialog(mainWindow, { title: 'Choose an export folder', defaultPath: destination, properties: ['openDirectory', 'createDirectory'] });
      if (result.canceled) return { cancelled: true };
      selected = result.filePaths[0];
    }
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
    mainWindow = new BrowserWindow({ title: `ZenWave Studio ${app.getVersion()}`, width: 1440, height: 980, minWidth: 900, minHeight: 680, backgroundColor: '#111315',
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false },
    });
    mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    let readyTimer;
    const clearReadyTimer = () => clearTimeout(readyTimer);
    const onReady = event => { try { trusted(event); clearReadyTimer(); } catch {} };
    ipcMain.on('studio:ready', onReady);
    mainWindow.webContents.on('did-start-loading', () => {
      clearReadyTimer();
      readyTimer = setTimeout(() => void recovery.failed('Interface did not become ready within 30 seconds'), 30000);
    });
    mainWindow.webContents.on('did-fail-load', (_event, code, _description, _url, isMainFrame) => {
      if (isMainFrame && code !== -3) { clearReadyTimer(); void recovery.failed('Interface load failed: ' + code); }
    });
    mainWindow.webContents.on('render-process-gone', (_event, details) => {
      clearReadyTimer(); void recovery.failed('Interface process stopped: ' + details.reason);
    });
    mainWindow.on('closed', () => { clearReadyTimer(); ipcMain.removeListener('studio:ready', onReady); });
    mainWindow.on('destroyed', () => live.close());
    mainWindow.webContents.on('will-navigate', (event, url) => { if (url !== 'zenwave://studio/index.html') event.preventDefault(); });
    mainWindow.on('close', event => {
      live.close();
      if (!jobs.size) return;
      event.preventDefault();
      Promise.all([...jobs.values()].map(job => job.cancel())).then(() => { jobs.clear(); mainWindow.destroy(); });
    });
    mainWindow.webContents.once('did-finish-load', async () => {
      const confirmation = app.commandLine.getSwitchValue('confirm-update');
      if (!confirmation) return;
      const resolved = path.resolve(confirmation), cache = path.resolve(updates.cache);
      if (resolved.startsWith(cache + path.sep) && path.basename(resolved) === 'launch-confirm.json') {
        try { await library.list(); await writeFile(resolved, JSON.stringify({ success: true, version: app.getVersion() })); } catch {}
      }
    });
    void mainWindow.loadURL('zenwave://studio/index.html').catch(() => recovery.failed('Interface navigation failed'));
  }
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
}).catch(() => {
  dialog.showErrorBox('ZenWave Studio could not start', 'The studio could not initialize. Close other copies and try again. Your saved sessions and imported stories have not been removed.');
  app.quit();
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
