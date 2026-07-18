const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const { Store } = require('./lib/store');

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

const WIN_WIDTH = 250;
const WIN_HEIGHT = 360;
const SCREEN_MARGIN = 20;
const MISSED_TIMEOUT_MS = 5 * 60 * 1000;
const CHECK_INTERVAL_MS = 15 * 1000;

let store;
let mainWindow;
let tray = null;
let missedTimeout = null;
let schedulerHandle = null;

function windowPosition() {
  const { workArea } = screen.getPrimaryDisplay();
  return {
    x: Math.round(workArea.x + workArea.width - WIN_WIDTH - SCREEN_MARGIN),
    y: Math.round(workArea.y + workArea.height - WIN_HEIGHT - SCREEN_MARGIN),
  };
}

function createMainWindow() {
  const { x, y } = windowPosition();
  mainWindow = new BrowserWindow({
    width: WIN_WIDTH,
    height: WIN_HEIGHT,
    x,
    y,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  return mainWindow;
}

function clearMissedTimeout() {
  if (missedTimeout) {
    clearTimeout(missedTimeout);
    missedTimeout = null;
  }
}

function triggerReminder() {
  if (!mainWindow || mainWindow.isVisible()) return;
  const { x, y } = windowPosition();
  mainWindow.setPosition(x, y);
  mainWindow.showInactive();
  mainWindow.webContents.send('reminder:show');

  clearMissedTimeout();
  missedTimeout = setTimeout(() => {
    mainWindow.webContents.send('reminder:auto-timeout');
    const nextReminderAt = Date.now() + store.get('snoozeMinutes') * 60000;
    store.set({ nextReminderAt });
  }, MISSED_TIMEOUT_MS);
}

function startScheduler() {
  if (schedulerHandle) clearInterval(schedulerHandle);
  schedulerHandle = setInterval(() => {
    const paused = store.get('paused');
    const nextReminderAt = store.get('nextReminderAt');
    const isVisible = mainWindow && mainWindow.isVisible();
    if (!paused && !isVisible && Date.now() >= nextReminderAt) {
      triggerReminder();
    }
  }, CHECK_INTERVAL_MS);
}

function buildTrayIcon() {
  return new Promise((resolve) => {
    const forge = new BrowserWindow({
      width: 32,
      height: 32,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'icon-forge', 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    let settled = false;
    const onReady = (event, dataUrl) => finish(nativeImage.createFromDataURL(dataUrl));
    const finish = (icon) => {
      if (settled) return;
      settled = true;
      ipcMain.removeListener('icon-forge:ready', onReady);
      clearTimeout(timeoutHandle);
      resolve(icon);
      if (!forge.isDestroyed()) forge.destroy();
    };

    ipcMain.on('icon-forge:ready', onReady);
    const timeoutHandle = setTimeout(() => finish(null), 4000);

    forge.loadFile(path.join(__dirname, 'icon-forge', 'index.html'));
  });
}

async function createTray() {
  try {
    const icon = await buildTrayIcon();
    tray = new Tray(icon || nativeImage.createEmpty());
    tray.setToolTip('WaterBuddy');
    refreshTrayMenu();
  } catch (err) {
    console.error('waterbuddy: tray unavailable', err);
  }
}

function refreshTrayMenu() {
  if (!tray) return;
  const paused = store.get('paused');
  const menu = Menu.buildFromTemplate([
    { label: '💧 Remind me now', click: () => triggerReminder() },
    { type: 'separator' },
    {
      label: paused ? 'Resume reminders' : 'Pause reminders',
      click: () => {
        store.set({ paused: !paused });
        refreshTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit WaterBuddy',
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

ipcMain.on('action:snooze', () => {
  clearMissedTimeout();
  const nextReminderAt = Date.now() + store.get('snoozeMinutes') * 60000;
  store.set({ nextReminderAt });
});

ipcMain.on('action:drank-water', () => {
  clearMissedTimeout();
  const nextReminderAt = Date.now() + store.get('intervalMinutes') * 60000;
  store.set({ nextReminderAt, lastDrankAt: Date.now() });
});

ipcMain.on('animation:done', () => {
  if (mainWindow) mainWindow.hide();
});

app.on('second-instance', () => {
  if (mainWindow) {
    triggerReminder();
  }
});

app.whenReady().then(async () => {
  if (process.platform === 'darwin' && app.dock) {
    app.dock.hide();
  }

  store = new Store(app.getPath('userData'));
  createMainWindow();
  await createTray();
  startScheduler();

  if (process.env.WATERBUDDY_DEBUG_SCREENSHOT) {
    const outPath = process.env.WATERBUDDY_DEBUG_SCREENSHOT;
    const state = process.env.WATERBUDDY_DEBUG_STATE || 'idle';
    const runCapture = () => {
      setTimeout(() => {
        mainWindow.webContents.send('debug:force-state', state);
        setTimeout(async () => {
          const image = await mainWindow.webContents.capturePage();
          require('fs').writeFileSync(outPath, image.toPNG());
          app.isQuitting = true;
          app.quit();
        }, 1200);
      }, 300);
    };
    if (mainWindow.webContents.isLoading()) {
      mainWindow.webContents.once('did-finish-load', runCapture);
    } else {
      runCapture();
    }
  }
});

app.on('window-all-closed', (event) => {
  event.preventDefault();
});
