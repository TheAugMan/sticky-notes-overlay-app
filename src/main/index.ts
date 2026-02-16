import { app, BrowserWindow, screen, ipcMain, globalShortcut, dialog, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { promises as fs } from 'fs'
import Store from 'electron-store'
import {
  getAllDisplays,
  getPrimaryDisplay,
  calculateTotalBounds,
  clampToDisplayBounds
} from './display-manager'

interface NoteData {
  id: string
  text: string
  x: number
  y: number
  width: number
  height: number
  color: string
}

interface NoteHistoryEntry {
  id: string
  noteId: string
  action: 'created' | 'updated' | 'deleted'
  timestamp: number
  snapshot: NoteData
}

interface StoreSchema {
  notes: NoteData[]
  history: NoteHistoryEntry[]
  version: number
}

// Initialize electron-store with schema and defaults
const store = new Store<StoreSchema>({
  defaults: {
    notes: [],
    history: [],
    version: 1
  },
  migrations: {
    // Future migration example: handle schema version changes
    '>=2.0.0': (store) => {
      // Add migration logic when schema changes
      const notes = store.get('notes', [])
      store.set('notes', notes)
    }
  }
})

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

// IPC Handlers
ipcMain.handle('window:setClickThrough', (_, enabled: boolean) => {
  if (mainWindow) {
    if (enabled) {
      mainWindow.setIgnoreMouseEvents(true, { forward: true })
    } else {
      mainWindow.setIgnoreMouseEvents(false)
    }
  }
})

ipcMain.on('shortcut:newNote', () => {
  if (mainWindow) {
    mainWindow.webContents.send('action:newNote')
  }
})

ipcMain.on('shortcut:toggleVisibility', () => {
  if (mainWindow) {
    mainWindow.webContents.send('action:toggleVisibility')
  }
})

ipcMain.on('shortcut:quit', () => {
  // Hide instead of quit - use tray menu to fully quit
  if (mainWindow) {
    mainWindow.hide()
  }
})

// Multi-monitor display handlers
ipcMain.handle('display:getAll', () => {
  return getAllDisplays()
})

ipcMain.handle('display:getPrimary', () => {
  return getPrimaryDisplay()
})

ipcMain.handle('display:getTotalBounds', () => {
  return calculateTotalBounds()
})

ipcMain.handle('display:clampPosition', (_, x: number, y: number, width: number, height: number) => {
  return clampToDisplayBounds(x, y, width, height)
})

// Notes persistence handlers
ipcMain.handle('notes:load', () => {
  try {
    const notes = store.get('notes', [])
    return { success: true, data: notes }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return {
      success: false,
      data: [],
      error: `Failed to load notes: ${errorMessage}`
    }
  }
})

ipcMain.handle('notes:save', (_, notes: NoteData[]) => {
  try {
    // Validate notes data before saving
    if (!Array.isArray(notes)) {
      throw new Error('Notes must be an array')
    }

    // Validate each note has required fields
    for (const note of notes) {
      if (!note.id || typeof note.x !== 'number' || typeof note.y !== 'number') {
        throw new Error('Invalid note data structure')
      }
    }

    store.set('notes', notes)
    return { success: true }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return {
      success: false,
      error: `Failed to save notes: ${errorMessage}`
    }
  }
})

// Export notes to JSON file
ipcMain.handle('notes:export', async (_, notes: unknown) => {
  if (!mainWindow) {
    throw new Error('Main window not available')
  }

  try {
    // Show save dialog
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Notes',
      defaultPath: `sticky-notes-backup-${new Date().toISOString().split('T')[0]}.json`,
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    })

    if (canceled || !filePath) {
      return { success: false, canceled: true }
    }

    // Write notes to file
    await fs.writeFile(filePath, JSON.stringify(notes, null, 2), 'utf-8')

    return { success: true, filePath }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error occurred'
    throw new Error(`Failed to export notes: ${message}`)
  }
})

// Import notes from JSON file
ipcMain.handle('notes:import', async () => {
  if (!mainWindow) {
    throw new Error('Main window not available')
  }

  try {
    // Show open dialog
    const { filePaths, canceled } = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Notes',
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    })

    if (canceled || filePaths.length === 0) {
      return { success: false, canceled: true }
    }

    // Read and parse JSON file
    const fileContent = await fs.readFile(filePaths[0], 'utf-8')
    const notes = JSON.parse(fileContent)

    return { success: true, notes, filePath: filePaths[0] }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error occurred'
    throw new Error(`Failed to import notes: ${message}`)
  }
})

// History persistence handlers
ipcMain.handle('history:load', () => {
  try {
    const history = store.get('history', [])
    return { success: true, data: history }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return {
      success: false,
      data: [],
      error: `Failed to load history: ${errorMessage}`
    }
  }
})

ipcMain.handle('history:save', (_, history: NoteHistoryEntry[]) => {
  try {
    // Validate history data
    if (!Array.isArray(history)) {
      throw new Error('History must be an array')
    }

    // Keep only last 1000 entries to prevent unlimited growth
    const trimmedHistory = history.slice(-1000)
    store.set('history', trimmedHistory)
    return { success: true }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return {
      success: false,
      error: `Failed to save history: ${errorMessage}`
    }
  }
})

/**
 * Recreate window when display configuration changes
 * (monitor added/removed, resolution changed, rotation changed)
 */
function handleDisplayChange() {
  if (!mainWindow) {
    return
  }

  const previousUrl = mainWindow.webContents.getURL()

  // Notify renderer to save state before recreating window
  mainWindow.webContents.send('action:saveState')

  // Close and recreate window
  mainWindow.close()
  mainWindow = null

  // Small delay to ensure clean window closure
  setTimeout(() => {
    createWindow()

    // Notify renderer about display change
    if (mainWindow) {
      mainWindow.webContents.send('action:displayChanged')

      // Restore previous URL in development mode
      if (previousUrl && process.env['ELECTRON_RENDERER_URL']) {
        mainWindow.loadURL(previousUrl)
      }
    }
  }, 100)
}

function createWindow() {
  console.log('Creating window...')

  // Get total bounds across all displays for multi-monitor support
  const totalBounds = calculateTotalBounds()
  console.log('Total bounds:', totalBounds)

  mainWindow = new BrowserWindow({
    width: totalBounds.width,
    height: totalBounds.height,
    x: totalBounds.x,
    y: totalBounds.y,
    frame: false,              // Frameless window
    transparent: true,         // Transparent background
    alwaysOnTop: true,         // Always on top (base)
    hasShadow: false,          // No window shadow
    resizable: false,          // Prevent accidental resizing
    movable: false,            // Window locked
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,         // Don't show in taskbar
    show: false,               // Don't show yet

    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,  // Security: isolate renderer context
      nodeIntegration: false,  // Security: no node in renderer
      sandbox: false           // Need false for preload script
    }
  })

  // Set window level to screen-saver (above fullscreen apps)
  mainWindow.setAlwaysOnTop(true, 'screen-saver')

  // Make visible on all workspaces/desktops (macOS/Linux)
  if (process.platform !== 'win32') {
    mainWindow.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true
    })
  }

  // Start with click-through DISABLED to allow toolbar interaction
  // Smart mode will enable it when not hovering interactive elements
  mainWindow.setIgnoreMouseEvents(false)

  // Load renderer
  if (process.env['ELECTRON_RENDERER_URL']) {
    // Development: use HMR server
    console.log('Loading URL:', process.env['ELECTRON_RENDERER_URL'])
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    // Production: load built files
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    console.log('Window ready to show!')
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Prevent window from being destroyed when closed - just hide it
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })
}

// Create system tray icon
function createTray() {
  console.log('Creating tray icon...')

  // Create a simple icon (1x1 transparent pixel as fallback, will use emoji-style)
  const icon = nativeImage.createEmpty()

  try {
    tray = new Tray(icon)
    console.log('Tray created successfully')

    // Set a visible title for the tray icon (macOS shows this as text)
    tray.setTitle('📝')
    tray.setToolTip('Sticky Notes Overlay')
    console.log('Tray title and tooltip set')
  } catch (error) {
    console.error('Failed to create tray:', error)
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Create New Note',
      click: () => {
        if (mainWindow) {
          if (!mainWindow.isVisible()) {
            mainWindow.show()
          }
          mainWindow.webContents.send('action:newNote')
        } else {
          createWindow()
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Show Window',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
        } else {
          createWindow()
        }
      }
    },
    {
      label: 'Hide Window',
      click: () => {
        if (mainWindow) {
          mainWindow.hide()
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Show/Hide All Notes (Cmd+H)',
      click: () => {
        if (mainWindow) {
          if (!mainWindow.isVisible()) {
            mainWindow.show()
          }
          mainWindow.webContents.send('action:toggleVisibility')
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.isQuitting = true
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)

  // Click tray icon to toggle visibility
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
      }
    } else {
      createWindow()
    }
  })
}

// Register global shortcuts
function registerGlobalShortcuts() {
  // Determine platform modifier (Cmd on macOS, Ctrl on Windows/Linux)
  const cmdOrCtrl = process.platform === 'darwin' ? 'Command' : 'Control'

  // Cmd+N / Ctrl+N - Create new note
  globalShortcut.register(`${cmdOrCtrl}+N`, () => {
    if (mainWindow) {
      mainWindow.webContents.send('action:newNote')
    }
  })

  // Cmd+Q / Ctrl+Q - Quit app
  globalShortcut.register(`${cmdOrCtrl}+Q`, () => {
    app.quit()
  })

  // Cmd+H / Ctrl+H - Hide/show all notes
  globalShortcut.register(`${cmdOrCtrl}+H`, () => {
    if (mainWindow) {
      mainWindow.webContents.send('action:toggleVisibility')
    }
  })

  // Cmd+F / Ctrl+F - Focus search (reserved for future implementation)
  globalShortcut.register(`${cmdOrCtrl}+F`, () => {
    if (mainWindow) {
      mainWindow.webContents.send('action:focusSearch')
    }
  })
}

// Unregister all shortcuts
function unregisterGlobalShortcuts() {
  globalShortcut.unregisterAll()
}

// App lifecycle
app.whenReady().then(() => {
  createWindow()
  createTray()
  registerGlobalShortcuts()

  // Listen for display configuration changes (multi-monitor support)
  screen.on('display-added', handleDisplayChange)
  screen.on('display-removed', handleDisplayChange)
  screen.on('display-metrics-changed', handleDisplayChange)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
      registerGlobalShortcuts()
    }
  })
})

app.on('window-all-closed', () => {
  // Don't quit - keep running in tray
  // User must use tray menu to quit
})

app.on('will-quit', () => {
  unregisterGlobalShortcuts()

  // Clean up display event listeners
  screen.removeListener('display-added', handleDisplayChange)
  screen.removeListener('display-removed', handleDisplayChange)
  screen.removeListener('display-metrics-changed', handleDisplayChange)

  // Clean up tray
  if (tray) {
    tray.destroy()
  }
})
