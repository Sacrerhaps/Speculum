import { contextBridge, ipcRenderer } from 'electron'
import type { ShellApi } from '../shared/shell'

const api: ShellApi = {
  health: () => ipcRenderer.invoke('health'),
  saveKey: (key) => ipcRenderer.invoke('key:save', key),
  deleteKey: () => ipcRenderer.invoke('key:delete'),
  ask: (request) => ipcRenderer.invoke('engine:ask', request),
  onChunk: (listen) => {
    const handler = (_event: unknown, text: string) => listen(text)
    ipcRenderer.on('engine:chunk', handler)
    return () => ipcRenderer.removeListener('engine:chunk', handler)
  },
  speak: (text) => ipcRenderer.invoke('speak', text),
  hush: () => ipcRenderer.invoke('hush')
}

contextBridge.exposeInMainWorld('speculum', api)
