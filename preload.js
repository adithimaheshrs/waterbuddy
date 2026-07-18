const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('waterbuddy', {
  onShow: (callback) => ipcRenderer.on('reminder:show', callback),
  onAutoTimeout: (callback) => ipcRenderer.on('reminder:auto-timeout', callback),
  onForceState: (callback) =>
    ipcRenderer.on('debug:force-state', (_event, state) => callback(state)),
  snooze: () => ipcRenderer.send('action:snooze'),
  drankWater: () => ipcRenderer.send('action:drank-water'),
  animationDone: () => ipcRenderer.send('animation:done'),
});
