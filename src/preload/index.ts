import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
  getNotificationSettings: () => ipcRenderer.invoke('get-notification-settings'),
  setNotificationSettings: (settings: unknown) =>
    ipcRenderer.invoke('set-notification-settings', settings)
})
