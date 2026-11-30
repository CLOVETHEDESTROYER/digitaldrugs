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
  update: action => ipcRenderer.invoke('studio:update', action),
  viewReleases: () => ipcRenderer.invoke('studio:releases'),
  storyEngine: input => ipcRenderer.invoke('story:engine', input),
  exportStory: id => ipcRenderer.invoke('story:export', id),
  importStory: metadata => ipcRenderer.invoke('story:import', metadata),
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
