# Sticky Notes Overlay

A desktop sticky notes application with a transparent overlay that stays on top of all windows. Built with Electron, React, and TypeScript.

## Features

### Core Features
- **Always-on-top overlay** - Notes stay visible over all applications
- **Transparent window** - Seamless integration with your desktop
- **System tray integration** - Easy access via menu bar icon (📝)
- **Rich text editing** - Bold, italic, underline, and lists
- **Color customization** - Choose from 6 vibrant note colors
- **Multi-monitor support** - Spans across all displays with primary display positioning
- **Persistent storage** - Notes and history auto-save and persist across sessions
- **Search and filter** - Quickly find notes by content
- **Export/Import** - Backup and restore notes as JSON

### Advanced Features
- **Pin/Unpin Animation** - Unpin notes to watch them fall with realistic gravity physics before deletion
- **Note History** - Complete tracking of all created, updated, and deleted notes with timestamps
- **History Restore** - Bring back any previous version of a note from history
- **Smart Click-Through** - Automatically enables click-through when not hovering over notes
- **Boundary Clamping** - Notes stay on primary display to ensure visibility

### Global Shortcuts
- `Cmd+N` / `Ctrl+N` - Create new note
- `Cmd+H` / `Ctrl+H` - Hide/show all notes
- `Cmd+Q` / `Ctrl+Q` - Hide window (quit via tray menu)
- `Cmd+F` / `Ctrl+F` - Focus search

## Installation

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build
```

## Usage

### Creating Notes
- Click the "New Note" button in the toolbar
- Or use the keyboard shortcut `Cmd+N` / `Ctrl+N`
- Notes are created pinned (📍) on your primary display

### Managing Notes
- **Drag** to move notes around (only when pinned)
- **Resize** using the corner handle in the bottom-right
- **Edit** by clicking inside the note
- **Change color** by clicking the color picker
- **Pin/Unpin** by clicking the pin button:
  - 📍 Pinned - Note is draggable and stays in place
  - 📌 Unpinned - Note falls with gravity and deletes at the bottom

### Note History
- Click the 📜 button in the toolbar to view note history
- See all created, updated, and deleted notes with timestamps
- Click "Restore" on any history entry to bring back a previous version
- History automatically saves and persists across sessions

### System Tray Menu
The 📝 icon in your menu bar provides:
- Create New Note
- Show/Hide Window
- Show/Hide All Notes
- Quit

### Search
Use the search box in the toolbar (top-right corner) to filter notes by content. Press `Cmd+F` / `Ctrl+F` to focus the search.

### Export/Import
Click the 💾 icon in the toolbar to:
- **Export** - Save all notes to a JSON file
- **Import** - Load notes from a JSON file (merge or replace)

## Architecture

```
sticky-notes-overlay/
├── src/
│   ├── main/              # Electron main process
│   │   ├── index.ts       # Window management, IPC handlers
│   │   └── display-manager.ts  # Multi-monitor utilities
│   ├── preload/           # Preload scripts
│   │   └── index.ts       # IPC bridge with type safety
│   └── renderer/          # React frontend
│       └── src/
│           ├── components/
│           │   ├── Toolbar.tsx     # Top-right menu bar
│           │   ├── Note.tsx        # Individual note with pin/unpin
│           │   ├── History.tsx     # Note history panel
│           │   ├── ColorPicker.tsx # Color selection
│           │   └── RichTextEditor.tsx  # Rich text editing
│           ├── utils/
│           │   └── htmlUtils.ts    # HTML sanitization
│           └── App.tsx    # Main React component
├── electron.vite.config.ts  # Vite configuration
└── package.json
```

## Tech Stack

- **Electron** - Desktop app framework
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool with HMR
- **electron-store** - Persistent data storage
- **electron-vite** - Official Electron + Vite integration

## Development

The app uses Hot Module Replacement (HMR) for fast development:
- Main process changes require restart
- Renderer changes update instantly
- DevTools open automatically in development mode

## Known Limitations

- **Cross-Display Rendering**: Due to Chromium rendering limitations, notes cannot be displayed on secondary monitors. Notes are constrained to the primary display to ensure visibility.
- **Always-on-Top Level**: Some window managers or fullscreen applications may not respect the always-on-top setting.

## Data Storage

Notes and history are automatically saved to:
- **macOS**: `~/Library/Application Support/sticky-notes-overlay/`
- **Windows**: `%APPDATA%/sticky-notes-overlay/`
- **Linux**: `~/.config/sticky-notes-overlay/`

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License
