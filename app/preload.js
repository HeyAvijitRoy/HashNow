const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  onFiles: (callback) => {
    ipcRenderer.on('files', (_, files) => callback(files));
    ipcRenderer.send('ready');
  },
  read: (id, offset, length) => ipcRenderer.invoke('read', id, offset, length)
});
