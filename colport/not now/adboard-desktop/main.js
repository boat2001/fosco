const { app, BrowserWindow } = require('electron');
const path = require('path');

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    backgroundColor: '#F4F6F8',
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  const adboardUrl = process.env.ADBOARD_URL || 'http://localhost:5174';
  const packagedFile = path.join(__dirname, 'renderer', 'index.html');

  if (process.env.NODE_ENV === 'production') {
    win.loadFile(packagedFile);
  } else {
    win.loadURL(adboardUrl);
  }
};

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
