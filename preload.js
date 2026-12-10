const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  compress: (folder, level) => ipcRenderer.invoke('compress', folder, level),
  onProgress: (cb) => ipcRenderer.on('progress', (_, data) => cb(data)),
});
