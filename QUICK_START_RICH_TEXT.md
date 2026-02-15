# Rich Text Editing - Quick Start Guide

## Usage

### Creating Formatted Text

1. **Type text** in any note
2. **Select text** with your mouse or keyboard
3. **Floating toolbar appears** automatically above selection
4. **Click format buttons** or use keyboard shortcuts

### Formatting Options

| Format | Button | Shortcut | Description |
|--------|--------|----------|-------------|
| Bold | **B** | Cmd/Ctrl+B | Make text bold |
| Italic | *I* | Cmd/Ctrl+I | Make text italic |
| Underline | <u>U</u> | Cmd/Ctrl+U | Underline text |
| Bullet List | • | Click button | Create bulleted list |
| Numbered List | 1. | Click button | Create numbered list |

### Tips

- **Keyboard shortcuts**: Fastest way to format
- **Active states**: Buttons highlight when format is applied
- **Paste**: External formatting is automatically stripped
- **Search**: Works with formatted content (searches plain text)

## Development

### Run Development Server
```bash
npm run dev
```

### Build Application
```bash
npm run build
```

### Build for Distribution
```bash
npm run build:mac     # macOS
npm run build:win     # Windows
npm run build:linux   # Linux
```

## Files Structure

```
src/renderer/src/
├── components/
│   ├── RichTextEditor.tsx     # Main editor component
│   ├── RichTextEditor.css     # Editor styles
│   └── Note.tsx               # Uses RichTextEditor
└── utils/
    └── htmlUtils.ts           # HTML utilities (strip/sanitize)
```

## Key Features

✅ Lightweight (no external dependencies)
✅ Fast (native browser APIs)
✅ Secure (XSS prevention)
✅ Search compatible
✅ Keyboard shortcuts
✅ Backward compatible with plain text notes

## Technical Notes

- Content stored as sanitized HTML
- Only safe tags allowed (b, i, u, ul, ol, li)
- All HTML attributes stripped for security
- Search strips HTML before matching

## Troubleshooting

### Toolbar doesn't appear
- Make sure you've selected text
- Try clicking and dragging to select

### Formatting shortcuts don't work
- Ensure the editor is focused
- On Mac use Cmd, on Windows/Linux use Ctrl

### Search not finding formatted text
- Search works on plain text content
- Formatting is automatically stripped during search

## Security

- **XSS Protected**: Only safe HTML tags allowed
- **No Scripts**: Script tags are stripped
- **No Attributes**: onclick, onerror, etc. are removed
- **Paste Safe**: External HTML is stripped on paste
