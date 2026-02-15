import React from 'react'
import './ColorPicker.css'

interface ColorPickerProps {
  colors: string[]
  currentColor: string
  onColorChange: (color: string) => void
}

function ColorPicker({ colors, currentColor, onColorChange }: ColorPickerProps) {
  return (
    <div className="color-picker">
      {colors.map((color) => (
        <button
          key={color}
          className={`color-option ${color === currentColor ? 'active' : ''}`}
          style={{ backgroundColor: color }}
          onClick={(e) => {
            e.stopPropagation()
            onColorChange(color)
          }}
          title={`Change to ${color}`}
          aria-label={`Change color to ${color}`}
        />
      ))}
    </div>
  )
}

export default ColorPicker
