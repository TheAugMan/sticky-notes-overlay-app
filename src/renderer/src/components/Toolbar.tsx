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
  onDeleteAll?: () => void
  onResetPositions?: () => void
  onShowHistory?: () => void
  searchInputRef?: React.MutableRefObject<HTMLInputElement | null>
}

function Toolbar({ onNewNote, onQuit, onHoverChange, searchQuery, onSearchChange, matchCount, onExport, onImport, onDeleteAll, onResetPositions, onShowHistory, searchInputRef }: ToolbarProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showBackupMenu, setShowBackupMenu] = useState(false)
  const [toolbarStyle, setToolbarStyle] = useState<React.CSSProperties>({})

  // Position toolbar on primary display
  useEffect(() => {
    const positionToolbar = async () => {
      const primaryDisplay = await window.electronAPI.getPrimaryDisplay()
      const totalBounds = await window.electronAPI.getTotalBounds()

      // Calculate position: 20px from right edge of primary display
      // Window starts at totalBounds.x in screen coords
      // Primary display starts at primaryDisplay.bounds.x in screen coords
      // Convert to window-relative coordinates
      const primaryRightInWindow = (primaryDisplay.bounds.x - totalBounds.x) + primaryDisplay.bounds.width - 60

      setToolbarStyle({
        position: 'fixed',
        top: '20px',
        left: `${primaryRightInWindow}px`,
        right: 'auto'
      })
    }

    positionToolbar()

    // Re-position when display configuration changes
    const cleanup = window.electronAPI.onDisplayChanged(() => {
      positionToolbar()
    })

    return cleanup
  }, [])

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

  const handleDeleteAll = () => {
    if (onDeleteAll && window.confirm('Delete all notes? This cannot be undone.')) {
      setShowBackupMenu(false)
      onDeleteAll()
    }
  }

  const handleResetPositions = () => {
    if (onResetPositions) {
      setShowBackupMenu(false)
      onResetPositions()
    }
  }

  const toggleBackupMenu = () => {
    setShowBackupMenu(!showBackupMenu)
  }

  return (
    <div
      className={`toolbar-container ${isExpanded ? 'expanded' : ''}`}
      style={toolbarStyle}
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

        {onShowHistory && (
          <button
            className="history-btn"
            onClick={onShowHistory}
            title="View note history"
          >
            📜
          </button>
        )}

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
              {onResetPositions && (
                <button
                  className="backup-dropdown-item"
                  onClick={handleResetPositions}
                  title="Move all notes to main display"
                >
                  Reset Positions
                </button>
              )}
              {onDeleteAll && (
                <button
                  className="backup-dropdown-item"
                  onClick={handleDeleteAll}
                  title="Delete all notes"
                  style={{ color: '#ff3b30' }}
                >
                  Delete All Notes
                </button>
              )}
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
