# Sticky Notes Overlay

A desktop sticky notes application with a transparent overlay that stays on top of all windows. Built with Electron, React, and TypeScript.

## Features

- **Always-on-top overlay** - Notes stay visible over all applications
- **Transparent window** - Seamless integration with your desktop
- **System tray integration** - Easy access via menu bar icon (📝)
- **Rich text editing** - Bold, italic, underline, and lists
- **Color customization** - Choose from multiple note colors
- **Multi-monitor support** - Spans across all displays
- **Persistent storage** - Notes auto-save and persist across sessions
- **Search and filter** - Quickly find notes by content
- **Export/Import** - Backup and restore notes as JSON
- **Global shortcuts**:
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
- Click the 📝 icon in your menu bar and select "Create New Note"
- Or use the keyboard shortcut `Cmd+N` / `Ctrl+N`

### Managing Notes
- **Drag** to move notes around
- **Resize** using the corner handle
- **Edit** by clicking inside the note
- **Change color** by hovering and clicking the color picker
- **Delete** using the × button in the top-right corner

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
│           │   ├── Note.tsx        # Individual note component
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

## License

Private - All rights reserved
