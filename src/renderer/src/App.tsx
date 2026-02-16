import React, { useState, useEffect, useRef } from 'react'
import Toolbar from './components/Toolbar'
import Note, { NoteData } from './components/Note'
import History, { NoteHistoryEntry } from './components/History'
import { stripHtmlTags } from './utils/htmlUtils'
import './App.css'

export const NOTE_COLORS = [
  '#FFD54F', // Yellow
  '#81C784', // Green
  '#64B5F6', // Blue
  '#FFB74D', // Orange
  '#E57373', // Red
  '#BA68C8', // Purple
]

// Validation function for imported notes
function isValidNote(obj: unknown): obj is NoteData {
  if (typeof obj !== 'object' || obj === null) {
    return false
  }

  const note = obj as Record<string, unknown>

  return (
    typeof note.id === 'string' &&
    typeof note.text === 'string' &&
    typeof note.x === 'number' &&
    typeof note.y === 'number' &&
    typeof note.width === 'number' &&
    typeof note.height === 'number' &&
    typeof note.color === 'string' &&
    note.width > 0 &&
    note.height > 0
  )
}

function validateImportedNotes(data: unknown): NoteData[] {
  if (!Array.isArray(data)) {
    throw new Error('Invalid format: Expected an array of notes')
  }

  const validNotes: NoteData[] = []
  const errors: string[] = []

  for (let i = 0; i < data.length; i++) {
    if (isValidNote(data[i])) {
      validNotes.push(data[i])
    } else {
      errors.push(`Note at index ${i} is invalid`)
    }
  }

  if (validNotes.length === 0) {
    throw new Error('No valid notes found in the imported file')
  }

  if (errors.length > 0) {
    throw new Error(`Some notes were invalid: ${errors.join(', ')}`)
  }

  return validNotes
}

function App() {
  const [notes, setNotes] = useState<NoteData[]>([])
  const [history, setHistory] = useState<NoteHistoryEntry[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [areNotesVisible, setAreNotesVisible] = useState(true)
  const [isLoadingNotes, setIsLoadingNotes] = useState(true)
  const [primaryDisplayOffset, setPrimaryDisplayOffset] = useState({ x: 0, y: 0 })
  const [primaryDisplaySize, setPrimaryDisplaySize] = useState({ width: 1512, height: 982 })
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight })
  const hoverCountRef = useRef(0)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const historyTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Calculate primary display offset and window size for positioning
  useEffect(() => {
    const calculateOffset = async () => {
      const primaryDisplay = await window.electronAPI.getPrimaryDisplay()
      const totalBounds = await window.electronAPI.getTotalBounds()

      // Calculate offset from window origin to primary display
      const offset = {
        x: primaryDisplay.bounds.x - totalBounds.x,
        y: primaryDisplay.bounds.y - totalBounds.y
      }

      setPrimaryDisplayOffset(offset)
      setPrimaryDisplaySize({ width: primaryDisplay.bounds.width, height: primaryDisplay.bounds.height })
      setWindowSize({ width: totalBounds.width, height: totalBounds.height })
    }

    calculateOffset()

    // Recalculate when displays change
    const cleanup = window.electronAPI.onDisplayChanged(() => {
      calculateOffset()
    })

    return cleanup
  }, [])

  // Load notes and history on mount
  useEffect(() => {
    const loadSavedData = async () => {
      try {
        const [notesResult, historyResult] = await Promise.all([
          window.electronAPI.loadNotes(),
          window.electronAPI.loadHistory()
        ])

        if (notesResult.success && notesResult.data.length > 0) {
          setNotes(notesResult.data)
        }

        if (historyResult.success && historyResult.data.length > 0) {
          setHistory(historyResult.data)
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('Failed to load data:', errorMessage)
      } finally {
        setIsLoadingNotes(false)
      }
    }

    loadSavedData()
  }, [])

  // Auto-save notes whenever they change (with debounce)
  useEffect(() => {
    // Skip auto-save during initial load
    if (isLoadingNotes) {
      return
    }

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    // Debounce save to avoid excessive writes
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        const result = await window.electronAPI.saveNotes(notes)
        if (!result.success && result.error) {
          console.error('Failed to save notes:', result.error)
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('Failed to save notes:', errorMessage)
      }
    }, 500) // 500ms debounce

    // Cleanup timeout on unmount
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [notes, isLoadingNotes])

  // Auto-save history whenever it changes (with debounce)
  useEffect(() => {
    // Skip auto-save during initial load
    if (isLoadingNotes) {
      return
    }

    // Clear existing timeout
    if (historyTimeoutRef.current) {
      clearTimeout(historyTimeoutRef.current)
    }

    // Debounce save to avoid excessive writes
    historyTimeoutRef.current = setTimeout(async () => {
      try {
        const result = await window.electronAPI.saveHistory(history)
        if (!result.success && result.error) {
          console.error('Failed to save history:', result.error)
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('Failed to save history:', errorMessage)
      }
    }, 500) // 500ms debounce

    // Cleanup timeout on unmount
    return () => {
      if (historyTimeoutRef.current) {
        clearTimeout(historyTimeoutRef.current)
      }
    }
  }, [history, isLoadingNotes])

  // Smart click-through: disabled when hovering interactive elements, enabled otherwise
  useEffect(() => {
    // When hovering interactive elements (toolbar, notes): disable click-through
    // When not hovering: enable click-through to allow interaction with apps below
    window.electronAPI.setClickThrough(!isHoveringInteractive)
  }, [isHoveringInteractive])

  // Register keyboard shortcut listeners
  useEffect(() => {
    const cleanupNewNote = window.electronAPI.onNewNote(() => {
      handleNewNote()
    })

    const cleanupToggleVisibility = window.electronAPI.onToggleVisibility(() => {
      setAreNotesVisible(prev => !prev)
    })

    const cleanupFocusSearch = window.electronAPI.onFocusSearch(() => {
      // Focus search input if available
      if (searchInputRef.current) {
        searchInputRef.current.focus()
      }
    })

    // Cleanup listeners on unmount
    return () => {
      cleanupNewNote()
      cleanupToggleVisibility()
      cleanupFocusSearch()
    }
  }, [])

  // Handle hover state from toolbar or notes
  const handleHoverChange = (isHovering: boolean) => {
    // Track hover count to handle multiple elements
    if (isHovering) {
      hoverCountRef.current += 1
    } else {
      hoverCountRef.current = Math.max(0, hoverCountRef.current - 1)
    }
    setIsHoveringInteractive(hoverCountRef.current > 0)
  }

  // Add entry to history
  const addToHistory = (noteId: string, action: 'created' | 'updated' | 'deleted', snapshot: NoteData) => {
    const entry: NoteHistoryEntry = {
      id: `${Date.now()}-${Math.random()}`,
      noteId,
      action,
      timestamp: Date.now(),
      snapshot: { ...snapshot }
    }
    setHistory([...history, entry])
  }

  // Create new note on primary display
  const handleNewNote = () => {
    const newNote: NoteData = {
      id: Date.now().toString(),
      text: '',
      // Position on primary display (offset from window origin + base position)
      x: primaryDisplayOffset.x + 100 + notes.length * 30,
      y: primaryDisplayOffset.y + 100 + notes.length * 30,
      width: 250,
      height: 200,
      color: NOTE_COLORS[notes.length % NOTE_COLORS.length],
      isPinned: true // New notes start pinned
    }
    setNotes([...notes, newNote])
    addToHistory(newNote.id, 'created', newNote)
  }

  // Update note with boundary clamping to primary display
  const handleUpdateNote = (id: string, updates: Partial<NoteData>) => {
    setNotes(notes.map(note => {
      if (note.id !== id) return note

      const updated = { ...note, ...updates }

      // Skip boundary clamping if note is unpinned (falling)
      const shouldClamp = updated.isPinned !== false

      // Clamp position to primary display bounds to prevent disappearing (unless falling)
      if (shouldClamp && (updates.x !== undefined || updates.y !== undefined)) {
        // Use current note dimensions for boundary calculation
        const noteWidth = updated.width
        const noteHeight = updated.height

        // Primary display boundaries (relative to window coordinate system)
        const minX = primaryDisplayOffset.x
        const maxX = primaryDisplayOffset.x + primaryDisplaySize.width - noteWidth
        const minY = primaryDisplayOffset.y
        const maxY = primaryDisplayOffset.y + primaryDisplaySize.height - noteHeight

        // Clamp x position
        if (updated.x !== undefined) {
          updated.x = Math.max(minX, Math.min(updated.x, maxX))
        }

        // Clamp y position
        if (updated.y !== undefined) {
          updated.y = Math.max(minY, Math.min(updated.y, maxY))
        }
      }

      // Track text changes in history (not position/size changes)
      if (updates.text !== undefined && updates.text !== note.text) {
        addToHistory(id, 'updated', updated)
      }

      return updated
    }))
  }

  // Delete note
  const handleDeleteNote = (id: string) => {
    const noteToDelete = notes.find(note => note.id === id)
    if (noteToDelete) {
      addToHistory(id, 'deleted', noteToDelete)
    }
    setNotes(notes.filter(note => note.id !== id))
  }

  // Delete all notes
  const handleDeleteAllNotes = () => {
    notes.forEach(note => {
      addToHistory(note.id, 'deleted', note)
    })
    setNotes([])
  }

  // Restore note from history
  const handleRestoreFromHistory = (entry: NoteHistoryEntry) => {
    const existingNote = notes.find(n => n.id === entry.noteId)

    if (existingNote) {
      // Update existing note with historical version
      setNotes(notes.map(note =>
        note.id === entry.noteId ? { ...entry.snapshot } : note
      ))
    } else {
      // Recreate deleted note
      setNotes([...notes, { ...entry.snapshot }])
    }

    addToHistory(entry.noteId, 'updated', entry.snapshot)
    setShowHistory(false)
  }

  // Reset all notes to primary display
  const handleResetNotesPosition = () => {
    setNotes(notes.map((note, index) => ({
      ...note,
      x: primaryDisplayOffset.x + 100 + index * 30,
      y: primaryDisplayOffset.y + 100 + index * 30
    })))
  }

  // Quit app
  const handleQuit = () => {
    window.close()
  }

  // Search functionality
  const handleSearchChange = (query: string) => {
    setSearchQuery(query)
  }

  // Export notes to JSON file
  const handleExport = async () => {
    try {
      const result = await window.electronAPI.exportNotes(notes)

      if (result.success && result.filePath) {
        alert(`Notes exported successfully to:\n${result.filePath}`)
      } else if (result.canceled) {
        // User canceled, do nothing
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      alert(`Failed to export notes:\n${errorMessage}`)
    }
  }

  // Import notes from JSON file
  const handleImport = async () => {
    try {
      const result = await window.electronAPI.importNotes()

      if (!result.success) {
        if (result.canceled) {
          // User canceled, do nothing
          return
        }
        throw new Error('Import failed')
      }

      // Validate imported notes
      const importedNotes = validateImportedNotes(result.notes)

      // Ask user: merge or replace
      const shouldMerge = confirm(
        `Import ${importedNotes.length} note(s).\n\n` +
        `Click OK to MERGE with existing notes (${notes.length} note(s)).\n` +
        `Click Cancel to REPLACE all existing notes.`
      )

      if (shouldMerge) {
        // Merge: combine existing and imported notes
        // Regenerate IDs to avoid conflicts
        const mergedNotes = [
          ...notes,
          ...importedNotes.map(note => ({
            ...note,
            id: `${Date.now()}-${Math.random()}`,
            x: note.x + 30,
            y: note.y + 30
          }))
        ]
        setNotes(mergedNotes)
        alert(`Successfully imported and merged ${importedNotes.length} note(s)`)
      } else {
        // Replace: use imported notes only
        setNotes(importedNotes)
        alert(`Successfully imported ${importedNotes.length} note(s) (replaced existing notes)`)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      alert(`Failed to import notes:\n${errorMessage}`)
    }
  }

  // Filter notes based on search query
  const filteredNotes = searchQuery.trim() === ''
    ? notes.map(note => ({ ...note, isSearchMatch: true }))
    : notes.map(note => {
        const plainText = stripHtmlTags(note.text)
        return {
          ...note,
          isSearchMatch: plainText.toLowerCase().includes(searchQuery.toLowerCase())
        }
      })

  const matchCount = filteredNotes.filter(note => note.isSearchMatch).length

  return (
    <div
      className="app-container"
      style={{
        width: `${windowSize.width}px`,
        height: `${windowSize.height}px`,
        position: 'fixed',
        top: 0,
        left: 0
      }}
    >
      <Toolbar
        onNewNote={handleNewNote}
        onQuit={handleQuit}
        onHoverChange={handleHoverChange}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        matchCount={searchQuery.trim() !== '' ? matchCount : undefined}
        searchInputRef={searchInputRef}
        onExport={handleExport}
        onImport={handleImport}
        onDeleteAll={handleDeleteAllNotes}
        onResetPositions={handleResetNotesPosition}
        onShowHistory={() => setShowHistory(true)}
      />

      <div className="content-area">
        {areNotesVisible && filteredNotes.map(note => (
          <Note
            key={note.id}
            note={note}
            onUpdate={handleUpdateNote}
            onDelete={handleDeleteNote}
            onHoverChange={handleHoverChange}
            isSearchMatch={note.isSearchMatch}
            primaryDisplayBottom={primaryDisplayOffset.y + primaryDisplaySize.height}
          />
        ))}
      </div>

      {showHistory && (
        <History
          history={history}
          onClose={() => setShowHistory(false)}
          onRestore={handleRestoreFromHistory}
        />
      )}
    </div>
  )
}

export default App
