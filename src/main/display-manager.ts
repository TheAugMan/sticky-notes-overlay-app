import { screen, Display } from 'electron'

export interface DisplayInfo {
  id: number
  bounds: { x: number; y: number; width: number; height: number }
  workArea: { x: number; y: number; width: number; height: number }
  scaleFactor: number
  rotation: number
  size: { width: number; height: number }
  workAreaSize: { width: number; height: number }
}

export interface TotalBounds {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Get information about all connected displays
 */
export function getAllDisplays(): DisplayInfo[] {
  const displays = screen.getAllDisplays()
  return displays.map(display => ({
    id: display.id,
    bounds: display.bounds,
    workArea: display.workArea,
    scaleFactor: display.scaleFactor,
    rotation: display.rotation,
    size: display.size,
    workAreaSize: display.workAreaSize
  }))
}

/**
 * Calculate the bounding rectangle that encompasses all displays
 * This allows a window to span across multiple monitors
 *
 * Handles edge cases:
 * - Monitors with different resolutions
 * - Monitors with different DPI/scale factors
 * - Monitors arranged vertically or horizontally
 * - Negative coordinates (monitors to the left/above primary)
 */
export function calculateTotalBounds(): TotalBounds {
  const displays = screen.getAllDisplays()

  if (displays.length === 0) {
    // Fallback to primary display if no displays detected
    const primaryDisplay = screen.getPrimaryDisplay()
    return primaryDisplay.bounds
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const display of displays) {
    const { x, y, width, height } = display.bounds
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x + width)
    maxY = Math.max(maxY, y + height)
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  }
}

/**
 * Get the display that contains the given point
 * Useful for determining which monitor a note is on
 */
export function getDisplayAtPoint(x: number, y: number): Display | null {
  return screen.getDisplayNearestPoint({ x, y })
}

/**
 * Check if a point is within any display bounds
 * Useful for validating note positions
 */
export function isPointOnDisplay(x: number, y: number): boolean {
  const display = screen.getDisplayNearestPoint({ x, y })
  if (!display) {
    return false
  }

  const { x: dx, y: dy, width, height } = display.bounds
  return x >= dx && x <= dx + width && y >= dy && y <= dy + height
}

/**
 * Get the primary display information
 * The primary display is the one with the menu bar / taskbar
 */
export function getPrimaryDisplay(): DisplayInfo {
  const display = screen.getPrimaryDisplay()
  return {
    id: display.id,
    bounds: display.bounds,
    workArea: display.workArea,
    scaleFactor: display.scaleFactor,
    rotation: display.rotation,
    size: display.size,
    workAreaSize: display.workAreaSize
  }
}

/**
 * Clamp a position to be within display bounds
 * Prevents notes from being positioned off-screen
 */
export function clampToDisplayBounds(
  x: number,
  y: number,
  width: number,
  height: number
): { x: number; y: number } {
  const totalBounds = calculateTotalBounds()

  const clampedX = Math.max(
    totalBounds.x,
    Math.min(x, totalBounds.x + totalBounds.width - width)
  )

  const clampedY = Math.max(
    totalBounds.y,
    Math.min(y, totalBounds.y + totalBounds.height - height)
  )

  return { x: clampedX, y: clampedY }
}
