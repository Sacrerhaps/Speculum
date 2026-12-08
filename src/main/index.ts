import { app, BrowserWindow, ipcMain, safeStorage, shell } from 'electron'
import { join } from 'node:path'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { spawn, type ChildProcess } from 'node:child_process'
import type { AskRequest, Health } from '../shared/shell'
import { ask, errorMessage } from './engine'

const keyFile = (): string => join(app.getPath('userData'), 'key.bin')
const spendLog = (): string => join(app.getPath('userData'), 'spend.jsonl')

function readKey(): string | null {
  const path = keyFile()
  if (!existsSync(path) || !safeStorage.isEncryptionAvailable()) return null
  return safeStorage.decryptString(readFileSync(path))
}

function health(): Health {
  return {
    versions: { electron: process.versions.electron, node: process.versions.node, chrome: process.versions.chrome },
    encryption: safeStorage.isEncryptionAvailable(),
    keyStored: existsSync(keyFile()),
    dataDir: app.getPath('userData')
  }
}

// One speaker at a time: a new line cuts the previous one. Uses the system voice on macOS.
const VOICE = process.env.SPECULUM_VOICE || 'Daniel'
let speaker: ChildProcess | null = null
function speak(text: string): void {
  speaker?.kill()
  speaker = null
  if (process.platform !== 'darwin') return
  speaker = spawn('say', ['-v', VOICE, text])
  speaker.on('error', () => {
    speaker = null
  })
}

function openWindow(): void {
  const win = new BrowserWindow({
    width: 1100,
    height: 760,
    show: false,
    backgroundColor: '#05060a',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  if (process.env.SPECULUM_SELFTEST) {
    console.log(JSON.stringify(health()))
    app.quit()
    return
  }

  ipcMain.handle('health', () => health())
  ipcMain.handle('key:save', (_event, key: string) => {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Encrypted storage is not available.')
    writeFileSync(keyFile(), safeStorage.encryptString(key))
    return true
  })
  ipcMain.handle('key:delete', () => {
    if (existsSync(keyFile())) unlinkSync(keyFile())
    return true
  })
  ipcMain.handle('engine:ask', async (event, request: AskRequest) => {
    const key = readKey()
    if (!key) throw new Error('No API key is stored.')
    try {
      return await ask(key, request, (text) => event.sender.send('engine:chunk', text), spendLog())
    } catch (e) {
      throw new Error(errorMessage(e))
    }
  })
  ipcMain.handle('speak', (_event, text: string) => {
    speak(text)
    return true
  })
  ipcMain.handle('hush', () => {
    speaker?.kill()
    speaker = null
    return true
  })

  openWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) openWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
