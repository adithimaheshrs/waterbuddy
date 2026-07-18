const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('iconForge', {
  ready: (dataUrl) => ipcRenderer.send('icon-forge:ready', dataUrl),
});
