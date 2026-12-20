const { contextBridge, ipcRenderer } = require('electron');
const subscribe = (channel, callback) => {
  const handler = (_event, value) => callback(value);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
};
if (new URL(location.href).searchParams.get('view') === 'live-output') {
  contextBridge.exposeInMainWorld('liveOutput', {
    ready: () => ipcRenderer.send('live:ready'),
    onPrepare: callback => subscribe('live:prepare-output', callback),
    onCommand: callback => subscribe('live:command-output', callback),
    publish: state => ipcRenderer.send('live:state-output', state),
    preview: frame => ipcRenderer.send('live:frame-output', frame),
  });
} else {
contextBridge.exposeInMainWorld('studio', {
  intelMac: process.platform === 'darwin' && process.arch === 'x64',
  platform: process.platform,
  appInfo: () => ipcRenderer.invoke('studio:info'),
  ready: () => ipcRenderer.send('studio:ready'),
  recover: action => ipcRenderer.invoke('studio:recover', action),
  update: action => ipcRenderer.invoke('studio:update', action),
  viewReleases: () => ipcRenderer.invoke('studio:releases'),
  storyEngine: input => ipcRenderer.invoke('story:engine', input),
  storyTimeline: input => ipcRenderer.invoke('story:timeline', input),
  generateShortScript: input => ipcRenderer.invoke('shorts:generate', input),
  generateShortVoice: input => ipcRenderer.invoke('shorts:voice', input),
  generateShortImage: input => ipcRenderer.invoke('shorts:image', input),
  exportStory: id => ipcRenderer.invoke('story:export', id),
  importStory: metadata => ipcRenderer.invoke('story:import', metadata),
  pickExportFolder: () => ipcRenderer.invoke('studio:pickFolder'),
  beginExport: request => ipcRenderer.invoke('studio:begin', request),
  writeFrame: (id, frame, index) => ipcRenderer.invoke('studio:frame', id, frame, index),
  finishExport: id => ipcRenderer.invoke('studio:finish', id),
  cancelExport: id => ipcRenderer.invoke('studio:cancel', id),
  showExport: () => ipcRenderer.invoke('studio:show'),
  livePrepare: session => ipcRenderer.invoke('live:prepare', session),
  liveOpen: () => ipcRenderer.invoke('live:open'),
  liveCommand: command => ipcRenderer.invoke('live:command', command),
  onLiveState: callback => subscribe('live:state', callback),
  onLiveFrame: callback => subscribe('live:frame', callback),
  saveLive: session => ipcRenderer.invoke('live:save', session),
  loadLive: () => ipcRenderer.invoke('live:load'),
});
}
