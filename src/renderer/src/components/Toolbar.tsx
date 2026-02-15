import React, { useState, useEffect } from 'react'
import './Toolbar.css'

interface ToolbarProps {
  onNewNote: () => void
  onQuit: () => void
  onHoverChange: (isHovering: boolean) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  matchCount?: number
  onExport: () => void
  onImport: () => void
  searchInputRef?: React.MutableRefObject<HTMLInputElement | null>
}

function Toolbar({ onNewNote, onQuit, onHoverChange, searchQuery, onSearchChange, matchCount, onExport, onImport, searchInputRef }: ToolbarProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showBackupMenu, setShowBackupMenu] = useState(false)

  // Handle Escape key to collapse toolbar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isExpanded) {
        setIsExpanded(false)
        setShowBackupMenu(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isExpanded])

  const handleMouseEnter = () => {
    setIsExpanded(true)
    onHoverChange(true)
  }

  const handleMouseLeave = () => {
    setIsExpanded(false)
    onHoverChange(false)
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSearchChange(e.target.value)
  }

  const handleClearSearch = () => {
    onSearchChange('')
  }

  const handleExport = () => {
    setShowBackupMenu(false)
    onExport()
  }

  const handleImport = () => {
    setShowBackupMenu(false)
    onImport()
  }

  const toggleBackupMenu = () => {
    setShowBackupMenu(!showBackupMenu)
  }

  return (
    <div
      className={`toolbar-container ${isExpanded ? 'expanded' : ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Minimal trigger tab */}
      <div className="toolbar-trigger">
        <span className="trigger-icon">📝</span>
      </div>

      {/* Expanded toolbar */}
      <div className="toolbar-content">
        <div className="search-container">
          <input
            ref={searchInputRef}
            type="text"
            className="search-input"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={handleSearchChange}
            title="Search notes (Cmd+F / Ctrl+F)"
          />
          {searchQuery && (
            <>
              <button
                className="clear-search-btn"
                onClick={handleClearSearch}
                title="Clear search"
              >
                ×
              </button>
              {matchCount !== undefined && (
                <span className="match-count">{matchCount}</span>
              )}
            </>
          )}
        </div>

        <button
          className="new-note-btn"
          onClick={onNewNote}
          title="Create new note (Cmd+N / Ctrl+N)"
        >
          + New
        </button>

        <div className="backup-menu-container">
          <button
            className="backup-btn"
            onClick={toggleBackupMenu}
            title="Backup & Restore"
          >
            💾
          </button>
          {showBackupMenu && (
            <div className="backup-dropdown">
              <button
                className="backup-dropdown-item"
                onClick={handleExport}
                title="Export all notes to JSON file"
              >
                Export Notes
              </button>
              <button
                className="backup-dropdown-item"
                onClick={handleImport}
                title="Import notes from JSON file"
              >
                Import Notes
              </button>
            </div>
          )}
        </div>

        <button
          className="quit-btn"
          onClick={onQuit}
          title="Quit (Cmd+Q / Ctrl+Q)"
        >
          ×
        </button>
      </div>
    </div>
  )
}

export default Toolbar
