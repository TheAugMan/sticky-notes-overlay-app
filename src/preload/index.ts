import { contextBridge, ipcRenderer } from 'electron'

export interface NoteData {
  id: string
  text: string
  x: number
  y: number
  width: number
  height: number
  color: string
}

export interface NoteHistoryEntry {
  id: string
  noteId: string
  action: 'created' | 'updated' | 'deleted'
  timestamp: number
  snapshot: NoteData
}

export interface LoadResult {
  success: boolean
  data: NoteData[]
  error?: string
}

export interface SaveResult {
  success: boolean
  error?: string
}

export interface HistoryLoadResult {
  success: boolean
  data: NoteHistoryEntry[]
  error?: string
}

export interface HistorySaveResult {
  success: boolean
  error?: string
}

export interface ExportResult {
  success: boolean
  canceled?: boolean
  filePath?: string
}

export interface ImportResult {
  success: boolean
  canceled?: boolean
  notes?: unknown
  filePath?: string
}

export interface DisplayInfo {
  id: number
  bounds: { x: number; y: number; width: number; height: number }
  workArea: { x: number; y: number; width: number; height: number }
  scaleFactor: number
  rotation: number
  size: { width: number; height: number }
  workAreaSize: { width: number; height: number }
}

export interface TotalBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface ElectronAPI {
  platform: string
  versions: {
    node: string
    chrome: string
    electron: string
  }
  // Window operations
  setClickThrough: (enabled: boolean) => Promise<void>

  // Multi-monitor display operations
  getAllDisplays: () => Promise<DisplayInfo[]>
  getPrimaryDisplay: () => Promise<DisplayInfo>
  getTotalBounds: () => Promise<TotalBounds>
  clampPosition: (x: number, y: number, width: number, height: number) => Promise<{ x: number; y: number }>

  // Keyboard shortcut actions
  onNewNote: (callback: () => void) => () => void
  onToggleVisibility: (callback: () => void) => () => void
  onFocusSearch: (callback: () => void) => () => void
  onDisplayChanged: (callback: () => void) => () => void
  onSaveState: (callback: () => void) => () => void

  // Note persistence operations
  loadNotes: () => Promise<LoadResult>
  saveNotes: (notes: NoteData[]) => Promise<SaveResult>

  // Note backup operations
  exportNotes: (notes: unknown) => Promise<ExportResult>
  importNotes: () => Promise<ImportResult>

  // Note history operations
  loadHistory: () => Promise<HistoryLoadResult>
  saveHistory: (history: NoteHistoryEntry[]) => Promise<HistorySaveResult>
}

// Expose protected methods that allow the renderer to use
// ipcRenderer without exposing the entire module
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  versions: {
    node: process.versions.node,
    chrome: process.versions.chrome,
    electron: process.versions.electron
  },
  // Window operations
  setClickThrough: (enabled: boolean) => ipcRenderer.invoke('window:setClickThrough', enabled),

  // Multi-monitor display operations
  getAllDisplays: () => ipcRenderer.invoke('display:getAll'),
  getPrimaryDisplay: () => ipcRenderer.invoke('display:getPrimary'),
  getTotalBounds: () => ipcRenderer.invoke('display:getTotalBounds'),
  clampPosition: (x: number, y: number, width: number, height: number) =>
    ipcRenderer.invoke('display:clampPosition', x, y, width, height),

  // Note persistence operations
  loadNotes: () => ipcRenderer.invoke('notes:load'),
  saveNotes: (notes: NoteData[]) => ipcRenderer.invoke('notes:save', notes),

  // Keyboard shortcut action listeners
  onNewNote: (callback: () => void) => {
    const listener = () => callback()
    ipcRenderer.on('action:newNote', listener)
    // Return cleanup function
    return () => ipcRenderer.removeListener('action:newNote', listener)
  },
  onToggleVisibility: (callback: () => void) => {
    const listener = () => callback()
    ipcRenderer.on('action:toggleVisibility', listener)
    // Return cleanup function
    return () => ipcRenderer.removeListener('action:toggleVisibility', listener)
  },
  onFocusSearch: (callback: () => void) => {
    const listener = () => callback()
    ipcRenderer.on('action:focusSearch', listener)
    // Return cleanup function
    return () => ipcRenderer.removeListener('action:focusSearch', listener)
  },
  onDisplayChanged: (callback: () => void) => {
    const listener = () => callback()
    ipcRenderer.on('action:displayChanged', listener)
    // Return cleanup function
    return () => ipcRenderer.removeListener('action:displayChanged', listener)
  },
  onSaveState: (callback: () => void) => {
    const listener = () => callback()
    ipcRenderer.on('action:saveState', listener)
    // Return cleanup function
    return () => ipcRenderer.removeListener('action:saveState', listener)
  },

  // Note backup operations
  exportNotes: (notes: unknown) => ipcRenderer.invoke('notes:export', notes),
  importNotes: () => ipcRenderer.invoke('notes:import'),

  // Note history operations
  loadHistory: () => ipcRenderer.invoke('history:load'),
  saveHistory: (history: NoteHistoryEntry[]) => ipcRenderer.invoke('history:save', history)
})

// Type declarations for renderer process
declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
