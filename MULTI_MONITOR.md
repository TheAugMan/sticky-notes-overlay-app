# Multi-Monitor Support

## Overview

The sticky notes overlay now supports multiple monitors. The application automatically detects all connected displays and creates a single window that spans across all of them, allowing you to place notes on any monitor.

## Features

### Automatic Display Detection

- **Single Window Approach**: One transparent window spans all monitors
- **Dynamic Bounds Calculation**: Automatically calculates total bounds across all displays
- **Negative Coordinates Support**: Handles monitors positioned to the left/above primary display

### Monitor Configuration Changes

The application automatically handles:
- **Monitor Added**: Window recreates to include new display
- **Monitor Removed**: Window resizes to exclude disconnected display
- **Resolution Changed**: Window adjusts to new display dimensions
- **Rotation Changed**: Window adapts to rotated displays
- **DPI Changes**: Respects different scale factors across monitors

### Position Clamping

- Notes are automatically clamped to stay within display bounds
- Prevents notes from being positioned off-screen
- Uses `clampPosition` API to validate note positions

## Architecture

### Display Manager (`src/main/display-manager.ts`)

Utility module providing multi-monitor functions:

```typescript
// Get all connected displays
getAllDisplays(): DisplayInfo[]

// Calculate total bounds across all monitors
calculateTotalBounds(): TotalBounds

// Get display at specific coordinates
getDisplayAtPoint(x: number, y: number): Display | null

// Check if point is on any display
isPointOnDisplay(x: number, y: number): boolean

// Clamp position to display bounds
clampToDisplayBounds(x, y, width, height): { x, y }
```

### Main Process (`src/main/index.ts`)

- Creates window using `calculateTotalBounds()` instead of primary display only
- Listens to screen events: `display-added`, `display-removed`, `display-metrics-changed`
- Recreates window when display configuration changes
- Exposes display APIs via IPC handlers

### Preload Script (`src/preload/index.ts`)

Exposes display APIs to renderer:

```typescript
interface ElectronAPI {
  // Get all displays with metadata
  getAllDisplays(): Promise<DisplayInfo[]>

  // Get total bounds across all monitors
  getTotalBounds(): Promise<TotalBounds>

  // Clamp position to valid display area
  clampPosition(x, y, width, height): Promise<{ x, y }>

  // Event listeners
  onDisplayChanged(callback): () => void
  onSaveState(callback): () => void
}
```

## Usage in Renderer

### Get Display Information

```typescript
// Get all connected displays
const displays = await window.electronAPI.getAllDisplays()
console.log(`Connected monitors: ${displays.length}`)

// Get total bounds
const totalBounds = await window.electronAPI.getTotalBounds()
console.log(`Total workspace: ${totalBounds.width}x${totalBounds.height}`)
```

### Validate Note Position

```typescript
// Clamp note position to ensure it's on screen
const { x, y } = await window.electronAPI.clampPosition(
  note.x,
  note.y,
  note.width,
  note.height
)

// Update note with clamped position
updateNote(note.id, { x, y })
```

### Handle Display Changes

```typescript
// Listen for display configuration changes
useEffect(() => {
  const cleanup = window.electronAPI.onDisplayChanged(() => {
    console.log('Display configuration changed!')
    // Reload notes, revalidate positions, etc.
  })

  return cleanup // Cleanup listener on unmount
}, [])

// Save state before window recreation
useEffect(() => {
  const cleanup = window.electronAPI.onSaveState(() => {
    // Save current notes to persistent storage
    window.electronAPI.saveNotes(notes)
  })

  return cleanup
}, [notes])
```

## Edge Cases Handled

### Different Resolutions
- Primary: 1920x1080
- Secondary: 2560x1440
- Window spans: 4480x1440

### Vertical Arrangement
- Primary: 1920x1080 at (0, 0)
- Secondary: 1920x1080 at (0, 1080)
- Window spans: 1920x2160

### Negative Coordinates
- Secondary: 1920x1080 at (-1920, 0) [left of primary]
- Primary: 1920x1080 at (0, 0)
- Window spans: 3840x1080 starting at x=-1920

### Different DPI/Scale Factors
- Each `DisplayInfo` includes `scaleFactor`
- Window uses logical pixels (Electron handles scaling automatically)
- Notes positioned in logical coordinates

### Monitor Rotation
- Rotation property (0, 90, 180, 270 degrees)
- Window recreates when rotation changes
- Bounds update to reflect rotated dimensions

## Testing

### Manual Testing

1. **Single Monitor**
   - Verify window covers full screen
   - Create notes at different positions

2. **Dual Monitor - Horizontal**
   - Connect second monitor to the right
   - Verify window spans both displays
   - Create notes on each monitor
   - Drag notes between monitors

3. **Dual Monitor - Vertical**
   - Arrange monitors vertically
   - Verify window spans correctly
   - Test note positioning on top/bottom monitor

4. **Monitor Disconnect**
   - Create notes on second monitor
   - Disconnect second monitor
   - Verify notes remain accessible (may be repositioned)

5. **Monitor Reconnect**
   - Reconnect monitor
   - Verify window expands to include it
   - Verify existing notes are preserved

6. **Resolution Change**
   - Change monitor resolution
   - Verify window resizes appropriately

7. **DPI Scaling**
   - Test with monitors at different scale factors (100%, 125%, 150%)
   - Verify notes render correctly on each monitor

### Automated Testing

Future implementation:
- Mock Electron screen API
- Test `calculateTotalBounds()` with various configurations
- Test `clampToDisplayBounds()` edge cases
- Test event handler cleanup

## Performance Considerations

- Window recreation is debounced (100ms delay)
- State is saved before recreation
- Event listeners properly cleaned up on app quit
- No polling - uses event-driven approach

## Limitations

- **Single Window**: All monitors share one overlay window
  - Pro: Simpler architecture, easier note management
  - Con: Cannot have different z-order per monitor

- **Window Recreation**: Changing display config recreates window
  - Pro: Ensures correct bounds
  - Con: Brief flicker (mitigated by 100ms delay)

- **Coordinate System**: Uses OS-reported coordinates
  - May have gaps in certain multi-monitor arrangements
  - Relies on OS display configuration

## Future Enhancements

1. **Monitor Awareness**: Show which monitor each note is on
2. **Monitor Selector**: Toolbar to jump to specific monitor
3. **Per-Monitor Settings**: Different note colors per monitor
4. **Display Labels**: Show monitor names/numbers in UI
5. **Smart Positioning**: Distribute new notes across monitors
6. **Monitor Boundaries**: Visual indicators at monitor edges
7. **Per-Window Approach**: One window per display (complex but cleaner)

## Troubleshooting

### Notes Appear Off-Screen
- Use `clampPosition` API to reposition notes
- Check note coordinates against `getTotalBounds()`

### Window Doesn't Span All Monitors
- Check OS display settings
- Verify monitors are detected: `getAllDisplays()`
- Restart application

### Display Change Not Detected
- Check event listeners are registered
- Verify `handleDisplayChange()` is called
- Check console for errors

### Performance Issues with Many Monitors
- Window size may become very large
- Consider limiting to active workspace
- May need per-window approach for 3+ monitors

## Technical Details

### Coordinate System

```
Monitor 1 (Secondary)    Monitor 2 (Primary)
1920x1080 at (-1920, 0)  1920x1080 at (0, 0)

Window Bounds:
  x: -1920
  y: 0
  width: 3840
  height: 1080

Note at (-100, 500) is on Monitor 1
Note at (100, 500) is on Monitor 2
```

### Display Metrics

Each display provides:
- `bounds`: Full display area
- `workArea`: Area excluding taskbar/dock
- `scaleFactor`: DPI scaling (1.0, 1.25, 1.5, 2.0, etc.)
- `rotation`: 0, 90, 180, or 270 degrees
- `size`: Physical dimensions
- `workAreaSize`: Work area dimensions

### Event Flow

1. User connects/disconnects monitor
2. OS fires display event
3. Electron screen emits `display-added`/`display-removed`/`display-metrics-changed`
4. `handleDisplayChange()` called
5. Renderer notified via `action:saveState`
6. Window closed
7. 100ms delay
8. `createWindow()` called with new bounds
9. Renderer notified via `action:displayChanged`
10. Application state restored

## References

- [Electron Screen API](https://www.electronjs.org/docs/latest/api/screen)
- [Electron Display Object](https://www.electronjs.org/docs/latest/api/structures/display)
- [BrowserWindow Bounds](https://www.electronjs.org/docs/latest/api/browser-window#winsetboundsbounds-animate)
