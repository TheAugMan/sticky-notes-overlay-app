# Export/Import Feature Documentation

## Overview
This feature allows users to backup and restore their sticky notes by exporting them to a JSON file and importing them back when needed.

## Implementation Details

### 1. Main Process (src/main/index.ts)
- **Export Handler (`notes:export`)**:
  - Shows a native save dialog to choose export location
  - Default filename: `sticky-notes-backup-YYYY-MM-DD.json`
  - Writes notes as formatted JSON (with indentation)
  - Returns success status and file path

- **Import Handler (`notes:import`)**:
  - Shows a native open dialog to select JSON file
  - Reads and parses the JSON file
  - Returns parsed notes data for validation in renderer

### 2. Preload Script (src/preload/index.ts)
- **Interfaces**:
  - `ExportResult`: Contains success status, canceled flag, and file path
  - `ImportResult`: Contains success status, canceled flag, notes data, and file path

- **Exposed Methods**:
  - `exportNotes(notes: unknown)`: Invokes export handler
  - `importNotes()`: Invokes import handler

### 3. Renderer Process

#### App.tsx
- **Validation Functions**:
  - `isValidNote()`: Type guard to validate individual note structure
  - `validateImportedNotes()`: Validates entire array of imported notes
  - Ensures all required fields are present and valid types
  - Validates positive width/height values

- **Export Handler (`handleExport`)**:
  - Calls `window.electronAPI.exportNotes(notes)`
  - Shows success/error alerts with file path
  - Handles user cancellation gracefully

- **Import Handler (`handleImport`)**:
  - Calls `window.electronAPI.importNotes()`
  - Validates imported data using `validateImportedNotes()`
  - Presents user with merge or replace options:
    - **Merge**: Combines existing notes with imported notes
      - Regenerates IDs to avoid conflicts
      - Offsets position slightly (x+30, y+30)
    - **Replace**: Replaces all existing notes with imported ones
  - Shows success/error alerts with count

#### Toolbar.tsx
- **UI Components**:
  - Backup button (💾 icon)
  - Dropdown menu with Export/Import options
  - Menu closes after selection or on Escape key

- **Styling** (Toolbar.css):
  - `.backup-btn`: Backup button with icon
  - `.backup-dropdown`: Dropdown menu container
  - `.backup-dropdown-item`: Individual menu items
  - Hover effects and transitions

## Security Features

### Input Validation
- ✅ All imported data is validated before use
- ✅ Type checking for all note fields
- ✅ Positive number validation for dimensions
- ✅ Array validation for notes collection
- ✅ Comprehensive error messages

### Error Handling
- ✅ Try-catch blocks in all async operations
- ✅ Proper error propagation from main to renderer
- ✅ User-friendly error messages
- ✅ Graceful handling of malformed JSON

## User Experience

### Export Flow
1. User clicks backup button (💾)
2. User clicks "Export Notes"
3. Native save dialog appears
4. User chooses location and filename
5. Success message shows file path

### Import Flow
1. User clicks backup button (💾)
2. User clicks "Import Notes"
3. Native open dialog appears
4. User selects JSON file
5. System validates file contents
6. User chooses merge or replace
7. Success message shows count of imported notes

### Error Cases
- Invalid JSON format → Clear error message
- Missing required fields → Validation error
- User cancels dialog → No error, silent return
- File read errors → Error message with details

## File Format

### Example Export File
```json
[
  {
    "id": "1707123456789",
    "text": "My first note",
    "x": 100,
    "y": 100,
    "width": 250,
    "height": 200,
    "color": "#FFD54F"
  },
  {
    "id": "1707123456790",
    "text": "Another note",
    "x": 130,
    "y": 130,
    "width": 250,
    "height": 200,
    "color": "#81C784"
  }
]
```

## Testing Checklist

- [ ] Export with 0 notes
- [ ] Export with multiple notes
- [ ] Export and verify JSON format
- [ ] Import valid JSON file (merge)
- [ ] Import valid JSON file (replace)
- [ ] Import invalid JSON (should show error)
- [ ] Import non-JSON file (should show error)
- [ ] Cancel export dialog (should not error)
- [ ] Cancel import dialog (should not error)
- [ ] Import with missing fields (should show error)
- [ ] Import with invalid types (should show error)
- [ ] Backup menu closes on selection
- [ ] Backup menu closes on Escape key

## Code Quality

### Adherence to Coding Standards
- ✅ Immutability: All state updates use spread operators
- ✅ Error Handling: Try-catch blocks with proper error messages
- ✅ Input Validation: Comprehensive validation before use
- ✅ No console.log statements in production code
- ✅ Type safety: TypeScript interfaces for all data structures
- ✅ No hardcoded values: Uses constants and computed values

### Security Review
- ✅ No secrets or credentials
- ✅ Input validation prevents injection attacks
- ✅ Proper error handling prevents information leakage
- ✅ File paths sanitized by Electron's dialog API
- ✅ JSON parsing in try-catch to prevent crashes

## Future Enhancements

1. **Auto-backup**: Periodic automatic backups
2. **Cloud sync**: Sync notes across devices
3. **Version history**: Keep multiple backup versions
4. **Selective import**: Choose specific notes to import
5. **Encryption**: Encrypt backup files with password
6. **Drag & drop**: Drop JSON file to import
