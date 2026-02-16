import React from 'react'
import { NoteData } from './Note'
import { stripHtmlTags } from '../utils/htmlUtils'
import './History.css'

export interface NoteHistoryEntry {
  id: string
  noteId: string
  action: 'created' | 'updated' | 'deleted'
  timestamp: number
  snapshot: NoteData
}

interface HistoryProps {
  history: NoteHistoryEntry[]
  onClose: () => void
  onRestore: (entry: NoteHistoryEntry) => void
}

function History({ history, onClose, onRestore }: HistoryProps) {
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    // Less than 1 minute
    if (diff < 60000) {
      return 'Just now'
    }

    // Less than 1 hour
    if (diff < 3600000) {
      const mins = Math.floor(diff / 60000)
      return `${mins} ${mins === 1 ? 'minute' : 'minutes'} ago`
    }

    // Less than 24 hours
    if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000)
      return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
    }

    // Less than 7 days
    if (diff < 604800000) {
      const days = Math.floor(diff / 86400000)
      return `${days} ${days === 1 ? 'day' : 'days'} ago`
    }

    // Format as date
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'created': return '✨ Created'
      case 'updated': return '✏️ Updated'
      case 'deleted': return '🗑️ Deleted'
      default: return action
    }
  }

  const getPreviewText = (note: NoteData) => {
    const text = stripHtmlTags(note.text)
    return text.length > 50 ? text.substring(0, 50) + '...' : text || '(empty note)'
  }

  // Sort by most recent first
  const sortedHistory = [...history].sort((a, b) => b.timestamp - a.timestamp)

  return (
    <div className="history-overlay">
      <div className="history-panel">
        <div className="history-header">
          <h2>📜 Note History</h2>
          <button className="history-close" onClick={onClose}>×</button>
        </div>

        <div className="history-content">
          {sortedHistory.length === 0 ? (
            <div className="history-empty">
              <p>No history yet</p>
              <p className="history-empty-hint">Create or edit notes to see history</p>
            </div>
          ) : (
            <div className="history-list">
              {sortedHistory.map((entry) => (
                <div key={entry.id} className="history-item">
                  <div className="history-item-header">
                    <span className="history-action">{getActionLabel(entry.action)}</span>
                    <span className="history-time">{formatTime(entry.timestamp)}</span>
                  </div>
                  <div className="history-item-content">
                    <div
                      className="history-note-color"
                      style={{ backgroundColor: entry.snapshot.color }}
                    />
                    <div className="history-note-preview">
                      {getPreviewText(entry.snapshot)}
                    </div>
                  </div>
                  {entry.action !== 'deleted' && (
                    <button
                      className="history-restore-btn"
                      onClick={() => onRestore(entry)}
                      title="Restore this version"
                    >
                      ↶ Restore
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default History
