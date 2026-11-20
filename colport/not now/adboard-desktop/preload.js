const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('adboardDesktop', {
  version: '0.1.0'
});
