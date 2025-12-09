import { useState, useRef, useEffect, useCallback } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ColorPickerProps {
  color: string
  onChange: (color: string) => void
  label?: string
}

// Convert hex to HSV
function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min

  let h = 0
  const s = max === 0 ? 0 : d / max
  const v = max

  if (d !== 0) {
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }

  return { h, s, v }
}

// Convert HSV to hex
function hsvToHex(h: number, s: number, v: number): string {
  const i = Math.floor(h * 6)
  const f = h * 6 - i
  const p = v * (1 - s)
  const q = v * (1 - f * s)
  const t = v * (1 - (1 - f) * s)

  let r = 0, g = 0, b = 0
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break
    case 1: r = q; g = v; b = p; break
    case 2: r = p; g = v; b = t; break
    case 3: r = p; g = q; b = v; break
    case 4: r = t; g = p; b = v; break
    case 5: r = v; g = p; b = q; break
  }

  const toHex = (n: number) => {
    const hex = Math.round(n * 255).toString(16)
    return hex.length === 1 ? '0' + hex : hex
  }

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

export function ColorPicker({ color, onChange, label }: ColorPickerProps) {
  const [hsv, setHsv] = useState(() => hexToHsv(color))
  const [hexInput, setHexInput] = useState(color.toUpperCase())
  const [open, setOpen] = useState(false)
  const saturationRef = useRef<HTMLDivElement>(null)
  const hueRef = useRef<HTMLDivElement>(null)
  const isDraggingSat = useRef(false)
  const isDraggingHue = useRef(false)

  // Update internal state when external color changes
  useEffect(() => {
    if (!isDraggingSat.current && !isDraggingHue.current) {
      setHsv(hexToHsv(color))
      setHexInput(color.toUpperCase())
    }
  }, [color])

  const updateColor = useCallback((newHsv: { h: number; s: number; v: number }) => {
    setHsv(newHsv)
    const newHex = hsvToHex(newHsv.h, newHsv.s, newHsv.v)
    setHexInput(newHex)
    onChange(newHex)
  }, [onChange])

  const handleSaturationMouseDown = (e: React.MouseEvent) => {
    isDraggingSat.current = true
    handleSaturationMove(e)
  }

  const handleSaturationMove = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!saturationRef.current) return
    const rect = saturationRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    updateColor({ ...hsv, s: x, v: 1 - y })
  }, [hsv, updateColor])

  const handleHueMouseDown = (e: React.MouseEvent) => {
    isDraggingHue.current = true
    handleHueMove(e)
  }

  const handleHueMove = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!hueRef.current) return
    const rect = hueRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    updateColor({ ...hsv, h: x })
  }, [hsv, updateColor])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingSat.current) handleSaturationMove(e)
      if (isDraggingHue.current) handleHueMove(e)
    }

    const handleMouseUp = () => {
      isDraggingSat.current = false
      isDraggingHue.current = false
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [handleSaturationMove, handleHueMove])

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.toUpperCase()
    if (!value.startsWith('#')) {
      value = '#' + value
    }
    setHexInput(value)

    // Validate and apply
    if (/^#[0-9A-F]{6}$/i.test(value)) {
      onChange(value)
      setHsv(hexToHsv(value))
    }
  }

  const hueColor = hsvToHex(hsv.h, 1, 1)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="flex items-center gap-2 px-2 py-1.5 rounded-md border border-gray-200 hover:border-gray-300 transition-colors"
        >
          <div
            className="w-6 h-6 rounded border border-gray-300"
            style={{ backgroundColor: color }}
          />
          {label && <span className="text-xs text-gray-600">{label}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="end" sideOffset={8}>
        <div className="space-y-3">
          {/* Saturation/Brightness Area */}
          <div
            ref={saturationRef}
            className="relative w-full h-40 rounded cursor-crosshair"
            style={{
              background: `linear-gradient(to bottom, transparent, black), linear-gradient(to right, white, ${hueColor})`,
            }}
            onMouseDown={handleSaturationMouseDown}
          >
            {/* Picker circle */}
            <div
              className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md pointer-events-none"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: color,
              }}
            />
          </div>

          {/* Hue Slider */}
          <div
            ref={hueRef}
            className="relative w-full h-3 rounded cursor-pointer"
            style={{
              background: 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
            }}
            onMouseDown={handleHueMouseDown}
          >
            {/* Slider thumb */}
            <div
              className="absolute w-3 h-5 -translate-x-1/2 -translate-y-1/4 rounded border-2 border-white shadow-md pointer-events-none"
              style={{
                left: `${hsv.h * 100}%`,
                backgroundColor: hueColor,
              }}
            />
          </div>

          {/* Hex Input */}
          <div className="flex items-center gap-2">
            <Label className="text-xs text-gray-500 w-8">Hex</Label>
            <Input
              value={hexInput}
              onChange={handleHexChange}
              className="h-8 text-sm font-mono"
              maxLength={7}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
