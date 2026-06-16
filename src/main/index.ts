import { app, BrowserWindow, ipcMain, Notification } from 'electron'
import { join } from 'path'
import schedule from 'node-schedule'

let mainWindow: BrowserWindow | null = null
let morningJob: schedule.Job | null = null
let eveningJob: schedule.Job | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 720,
    minWidth: 360,
    minHeight: 600,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function scheduleNotifications(): void {
  morningJob = schedule.scheduleJob('0 8 * * *', () => {
    new Notification({
      title: 'DadBodBot',
      body: 'Morning workout? 10 min of push-ups & squats 💪'
    }).show()
  })

  eveningJob = schedule.scheduleJob('0 18 * * *', () => {
    new Notification({
      title: 'DadBodBot',
      body: 'Evening session? Crush those reps before dinner 🔥'
    }).show()
  })
}

function cancelNotifications(): void {
  morningJob?.cancel()
  eveningJob?.cancel()
  morningJob = null
  eveningJob = null
}

const defaultSettings = {
  morningEnabled: true,
  morningTime: '08:00',
  eveningEnabled: true,
  eveningTime: '18:00'
}

ipcMain.handle('get-notification-settings', () => {
  return { ...defaultSettings }
})

ipcMain.handle('set-notification-settings', (_event, settings) => {
  Object.assign(defaultSettings, settings)
  return { ...defaultSettings }
})

app.whenReady().then(() => {
  createWindow()
  scheduleNotifications()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  cancelNotifications()
})
