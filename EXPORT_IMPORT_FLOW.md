# Export/Import Data Flow

## Export Flow

```
┌─────────────┐
│   User      │
│  clicks     │
│  Export     │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Renderer Process (App.tsx)                  │
│                                             │
│  handleExport()                             │
│  └─> window.electronAPI.exportNotes(notes) │
└──────────────────────┬──────────────────────┘
                       │
                       │ IPC: notes:export
                       │
                       ▼
┌─────────────────────────────────────────────┐
│ Main Process (index.ts)                     │
│                                             │
│  1. dialog.showSaveDialog()                 │
│     └─> User selects location               │
│  2. fs.writeFile(filePath, JSON)            │
│     └─> Write formatted JSON                │
│  3. Return { success, filePath }            │
└──────────────────────┬──────────────────────┘
                       │
                       │ Return result
                       │
                       ▼
┌─────────────────────────────────────────────┐
│ Renderer Process (App.tsx)                  │
│                                             │
│  Display success alert with file path       │
└─────────────────────────────────────────────┘
```

## Import Flow

```
┌─────────────┐
│   User      │
│  clicks     │
│  Import     │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Renderer Process (App.tsx)                  │
│                                             │
│  handleImport()                             │
│  └─> window.electronAPI.importNotes()      │
└──────────────────────┬──────────────────────┘
                       │
                       │ IPC: notes:import
                       │
                       ▼
┌─────────────────────────────────────────────┐
│ Main Process (index.ts)                     │
│                                             │
│  1. dialog.showOpenDialog()                 │
│     └─> User selects JSON file              │
│  2. fs.readFile(filePath)                   │
│     └─> Read file contents                  │
│  3. JSON.parse(content)                     │
│     └─> Parse JSON                          │
│  4. Return { success, notes, filePath }     │
└──────────────────────┬──────────────────────┘
                       │
                       │ Return result
                       │
                       ▼
┌─────────────────────────────────────────────┐
│ Renderer Process (App.tsx)                  │
│                                             │
│  1. validateImportedNotes(result.notes)     │
│     ├─> Check array structure               │
│     ├─> Validate each note fields           │
│     ├─> Check types and values              │
│     └─> Throw if invalid                    │
│                                             │
│  2. confirm("Merge or Replace?")            │
│     ├─> OK: Merge with existing             │
│     │   ├─> Regenerate IDs                  │
│     │   ├─> Offset positions                │
│     │   └─> Combine arrays                  │
│     └─> Cancel: Replace all                 │
│         └─> Use imported notes only         │
│                                             │
│  3. setNotes(newNotes)                      │
│     └─> Update state                        │
│                                             │
│  4. Display success alert with count        │
└─────────────────────────────────────────────┘
```

## Error Handling Flow

```
┌─────────────────────────────────────────────┐
│ Error Scenarios                             │
└─────────────────────────────────────────────┘
       │
       ├─> User cancels dialog
       │   └─> Return { success: false, canceled: true }
       │       └─> No error message shown
       │
       ├─> File read/write error
       │   └─> Throw error with message
       │       └─> Alert with error details
       │
       ├─> Invalid JSON format
       │   └─> JSON.parse() throws
       │       └─> Alert: "Failed to import notes"
       │
       └─> Validation fails
           └─> validateImportedNotes() throws
               └─> Alert with validation error
```

## Data Validation Flow

```
┌─────────────────────────────────────────────┐
│ validateImportedNotes(data)                 │
└─────────────────────────────────────────────┘
       │
       ├─> Check if array
       │   └─> If not: throw "Expected an array"
       │
       ├─> For each item in array
       │   │
       │   ├─> isValidNote(item)
       │   │   │
       │   │   ├─> Check typeof obj === 'object'
       │   │   ├─> Check obj !== null
       │   │   ├─> Check typeof id === 'string'
       │   │   ├─> Check typeof text === 'string'
       │   │   ├─> Check typeof x === 'number'
       │   │   ├─> Check typeof y === 'number'
       │   │   ├─> Check typeof width === 'number'
       │   │   ├─> Check typeof height === 'number'
       │   │   ├─> Check typeof color === 'string'
       │   │   ├─> Check width > 0
       │   │   └─> Check height > 0
       │   │
       │   ├─> If valid: add to validNotes[]
       │   └─> If invalid: add to errors[]
       │
       ├─> If no valid notes
       │   └─> Throw "No valid notes found"
       │
       ├─> If any errors
       │   └─> Throw with error list
       │
       └─> Return validNotes[]
```

## Merge vs Replace Logic

```
┌─────────────────────────────────────────────┐
│ User chooses Merge (OK button)              │
└─────────────────────────────────────────────┘
       │
       ├─> Keep existing notes
       ├─> Process imported notes:
       │   ├─> Generate new ID: `${Date.now()}-${Math.random()}`
       │   ├─> Offset position: x = x + 30, y = y + 30
       │   └─> Keep other properties as-is
       │
       └─> Combine: [...existingNotes, ...processedNotes]

┌─────────────────────────────────────────────┐
│ User chooses Replace (Cancel button)        │
└─────────────────────────────────────────────┘
       │
       ├─> Discard existing notes
       └─> Use imported notes as-is
```
