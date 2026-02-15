import React, { useState, useRef, useEffect } from 'react'
import ColorPicker from './ColorPicker'
import RichTextEditor from './RichTextEditor'
import { NOTE_COLORS } from '../App'
import './Note.css'

export interface NoteData {
  id: string
  text: string
  x: number
  y: number
  width: number
  height: number
  color: string
}

interface NoteProps {
  note: NoteData
  onUpdate: (id: string, updates: Partial<NoteData>) => void
  onDelete: (id: string) => void
  onHoverChange: (isHovering: boolean) => void
  isSearchMatch?: boolean
}

function Note({ note, onUpdate, onDelete, onHoverChange, isSearchMatch = true }: NoteProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const noteRef = useRef<HTMLDivElement>(null)

  // Handle color change
  const handleColorChange = (color: string) => {
    onUpdate(note.id, { color })
  }

  // Handle drag start
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.note-delete, .note-resize, .rich-text-editor, .color-picker')) return

    setIsDragging(true)
    setDragOffset({
      x: e.clientX - note.x,
      y: e.clientY - note.y
    })
  }

  // Handle resize start
  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsResizing(true)
  }

  // Handle hover for smart click-through
  const handleMouseEnter = () => {
    onHoverChange(true)
  }

  const handleMouseLeave = () => {
    onHoverChange(false)
  }

  // Handle mouse move
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        onUpdate(note.id, {
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y
        })
      } else if (isResizing) {
        const newWidth = Math.max(150, e.clientX - note.x)
        const newHeight = Math.max(100, e.clientY - note.y)
        onUpdate(note.id, { width: newWidth, height: newHeight })
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
      setIsResizing(false)
    }

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, isResizing, dragOffset, note.id, note.x, note.y, onUpdate])

  return (
    <div
      ref={noteRef}
      className={`note editable ${!isSearchMatch ? 'dimmed' : ''}`}
      style={{
        left: note.x,
        top: note.y,
        width: note.width,
        height: note.height,
        backgroundColor: note.color
      }}
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="note-header">
        <ColorPicker
          colors={NOTE_COLORS}
          currentColor={note.color}
          onColorChange={handleColorChange}
        />
        <button
          className="note-delete"
          onClick={() => onDelete(note.id)}
          title="Delete note"
        >
          ×
        </button>
      </div>

      <RichTextEditor
        value={note.text}
        onChange={(html) => onUpdate(note.id, { text: html })}
        placeholder="Type here..."
      />

      <div
        className="note-resize"
        onMouseDown={handleResizeMouseDown}
        title="Resize"
      />
    </div>
  )
}

export default Note
