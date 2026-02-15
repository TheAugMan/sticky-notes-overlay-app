import React, { useRef, useEffect, useState, useCallback } from 'react'
import { sanitizeHtml } from '../utils/htmlUtils'
import './RichTextEditor.css'

interface RichTextEditorProps {
  value: string
  onChange: (html: string) => void
  placeholder?: string
}

interface ToolbarPosition {
  x: number
  y: number
}

function RichTextEditor({ value, onChange, placeholder = 'Type here...' }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const [showToolbar, setShowToolbar] = useState(false)
  const [toolbarPosition, setToolbarPosition] = useState<ToolbarPosition>({ x: 0, y: 0 })
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set())

  // Initialize editor content
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value
    }
  }, [value])

  // Handle content changes
  const handleInput = useCallback(() => {
    if (editorRef.current) {
      const html = sanitizeHtml(editorRef.current.innerHTML)
      onChange(html)
    }
  }, [onChange])

  // Handle text selection
  const handleSelectionChange = useCallback(() => {
    const selection = window.getSelection()

    if (!selection || selection.isCollapsed || !editorRef.current?.contains(selection.anchorNode)) {
      setShowToolbar(false)
      return
    }

    const range = selection.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    const editorRect = editorRef.current.getBoundingClientRect()

    // Position toolbar above selection
    setToolbarPosition({
      x: rect.left + (rect.width / 2) - editorRect.left,
      y: rect.top - editorRect.top - 40
    })
    setShowToolbar(true)

    // Update active formats
    const formats = new Set<string>()
    if (document.queryCommandState('bold')) formats.add('bold')
    if (document.queryCommandState('italic')) formats.add('italic')
    if (document.queryCommandState('underline')) formats.add('underline')
    if (document.queryCommandState('insertUnorderedList')) formats.add('ul')
    if (document.queryCommandState('insertOrderedList')) formats.add('ol')
    setActiveFormats(formats)
  }, [])

  // Listen for selection changes
  useEffect(() => {
    document.addEventListener('selectionchange', handleSelectionChange)
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange)
    }
  }, [handleSelectionChange])

  // Execute formatting command
  const executeCommand = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value)
    editorRef.current?.focus()
    handleSelectionChange()
    handleInput()
  }, [handleInput, handleSelectionChange])

  // Handle paste - strip external formatting
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text/plain')
    document.execCommand('insertText', false, text)
  }, [])

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey) {
      switch (e.key.toLowerCase()) {
        case 'b':
          e.preventDefault()
          executeCommand('bold')
          break
        case 'i':
          e.preventDefault()
          executeCommand('italic')
          break
        case 'u':
          e.preventDefault()
          executeCommand('underline')
          break
      }
    }
  }, [executeCommand])

  return (
    <div className="rich-text-editor-container">
      {showToolbar && (
        <div
          className="formatting-toolbar"
          style={{
            left: `${toolbarPosition.x}px`,
            top: `${toolbarPosition.y}px`
          }}
          onMouseDown={(e) => e.preventDefault()} // Prevent losing selection
        >
          <button
            className={`toolbar-btn ${activeFormats.has('bold') ? 'active' : ''}`}
            onClick={() => executeCommand('bold')}
            title="Bold (Cmd+B)"
          >
            <strong>B</strong>
          </button>
          <button
            className={`toolbar-btn ${activeFormats.has('italic') ? 'active' : ''}`}
            onClick={() => executeCommand('italic')}
            title="Italic (Cmd+I)"
          >
            <em>I</em>
          </button>
          <button
            className={`toolbar-btn ${activeFormats.has('underline') ? 'active' : ''}`}
            onClick={() => executeCommand('underline')}
            title="Underline (Cmd+U)"
          >
            <span style={{ textDecoration: 'underline' }}>U</span>
          </button>
          <div className="toolbar-divider" />
          <button
            className={`toolbar-btn ${activeFormats.has('ul') ? 'active' : ''}`}
            onClick={() => executeCommand('insertUnorderedList')}
            title="Bullet List"
          >
            •
          </button>
          <button
            className={`toolbar-btn ${activeFormats.has('ol') ? 'active' : ''}`}
            onClick={() => executeCommand('insertOrderedList')}
            title="Numbered List"
          >
            1.
          </button>
        </div>
      )}

      <div
        ref={editorRef}
        className="rich-text-editor"
        contentEditable
        onInput={handleInput}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        data-placeholder={placeholder}
        suppressContentEditableWarning
      />
    </div>
  )
}

export default RichTextEditor
