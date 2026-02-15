import React, { useState, useEffect, useRef } from 'react'
import Toolbar from './components/Toolbar'
import Note, { NoteData } from './components/Note'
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
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [areNotesVisible, setAreNotesVisible] = useState(true)
  const [isLoadingNotes, setIsLoadingNotes] = useState(true)
  const hoverCountRef = useRef(0)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Load notes on mount
  useEffect(() => {
    const loadSavedNotes = async () => {
      try {
        const result = await window.electronAPI.loadNotes()
        if (result.success && result.data.length > 0) {
          setNotes(result.data)
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('Failed to load notes:', errorMessage)
      } finally {
        setIsLoadingNotes(false)
      }
    }

    loadSavedNotes()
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

  // Smart click-through: enabled by default, disabled when hovering interactive elements
  useEffect(() => {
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

  // Create new note
  const handleNewNote = () => {
    const newNote: NoteData = {
      id: Date.now().toString(),
      text: '',
      x: 100 + notes.length * 30,
      y: 100 + notes.length * 30,
      width: 250,
      height: 200,
      color: NOTE_COLORS[notes.length % NOTE_COLORS.length]
    }
    setNotes([...notes, newNote])
  }

  // Update note
  const handleUpdateNote = (id: string, updates: Partial<NoteData>) => {
    setNotes(notes.map(note =>
      note.id === id ? { ...note, ...updates } : note
    ))
  }

  // Delete note
  const handleDeleteNote = (id: string) => {
    setNotes(notes.filter(note => note.id !== id))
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
    <div className="app-container">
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
          />
        ))}
      </div>
    </div>
  )
}

export default App
