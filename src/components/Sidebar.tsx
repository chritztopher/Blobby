import { useCallback, useRef, useEffect } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Upload, X } from 'lucide-react'
import type { Store, ShapeType, LayoutType, EasingType, DitherMode, BitmapGradient } from '@/store/useStore'

interface SidebarProps {
  store: Store
  isOpen: boolean
  onClose: () => void
}

export function Sidebar({ store, isOpen, onClose }: SidebarProps) {
  const { state, updateGrid, updateLayout, updateGooey, updateDither, updateAnimation, updateImageMask } = store
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Process uploaded image to extract brightness values at a fixed resolution
  // This resolution is independent of the grid size so the mask stays static
  const MASK_RESOLUTION = 256

  const processImage = useCallback((file: File) => {
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => {
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        // Use fixed resolution for the mask - independent of grid size
        canvas.width = MASK_RESOLUTION
        canvas.height = MASK_RESOLUTION

        // Draw image scaled to fixed resolution
        ctx.drawImage(img, 0, 0, MASK_RESOLUTION, MASK_RESOLUTION)

        // Extract brightness values
        const imageData = ctx.getImageData(0, 0, MASK_RESOLUTION, MASK_RESOLUTION)
        const brightnessValues: number[] = []

        for (let y = 0; y < MASK_RESOLUTION; y++) {
          for (let x = 0; x < MASK_RESOLUTION; x++) {
            const i = (y * MASK_RESOLUTION + x) * 4
            const r = imageData.data[i]
            const g = imageData.data[i + 1]
            const b = imageData.data[i + 2]
            // Calculate relative luminance
            const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255
            brightnessValues.push(brightness)
          }
        }

        updateImageMask({
          imageData: brightnessValues,
          imageWidth: MASK_RESOLUTION,
          imageHeight: MASK_RESOLUTION,
          imagePreview: e.target?.result as string,
          enabled: true,
        })
      }
      img.src = e.target?.result as string
    }

    reader.readAsDataURL(file)
  }, [updateImageMask])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      processImage(file)
    }
    // Reset input so same file can be selected again
    e.target.value = ''
  }, [processImage])

  const clearImageMask = useCallback(() => {
    updateImageMask({
      imageData: null,
      imageWidth: 0,
      imageHeight: 0,
      imagePreview: null,
      enabled: false,
    })
  }, [updateImageMask])

  // Close sidebar on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        w-[300px] min-w-[300px] h-screen bg-white border-r border-gray-200 flex flex-col
        fixed md:relative z-50 md:z-auto
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h1 className="text-sm font-semibold tracking-tight">Blobby</h1>
          {/* Mobile close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 md:hidden"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <ScrollArea className="flex-1">
        <div className="p-4">
          <Accordion type="multiple" defaultValue={['grid-shape', 'grid-layout', 'gooey', 'dither', 'animation']} className="space-y-0">
            {/* Section A: Grid & Shape */}
            <AccordionItem value="grid-shape">
              <AccordionTrigger className="text-xs uppercase tracking-wider text-muted-foreground">
                Grid & Shape
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                {/* Grid X */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="grid-x">Grid X</Label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {state.grid.gridX}
                    </span>
                  </div>
                  <Slider
                    id="grid-x"
                    min={1}
                    max={100}
                    step={1}
                    value={[state.grid.gridX]}
                    onValueChange={([value]) => updateGrid({ gridX: value })}
                  />
                </div>

                {/* Custom Y Ratio */}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="custom-y"
                    checked={state.grid.customYRatio}
                    onCheckedChange={(checked) =>
                      updateGrid({ customYRatio: checked === true })
                    }
                  />
                  <Label htmlFor="custom-y" className="cursor-pointer">
                    Custom Y ratio
                  </Label>
                </div>

                {/* Grid Y (conditional) */}
                {state.grid.customYRatio && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="grid-y">Grid Y</Label>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {state.grid.gridY}
                      </span>
                    </div>
                    <Slider
                      id="grid-y"
                      min={1}
                      max={100}
                      step={1}
                      value={[state.grid.gridY]}
                      onValueChange={([value]) => updateGrid({ gridY: value })}
                    />
                  </div>
                )}

                {/* Size */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="size">Size</Label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {state.grid.size.toFixed(1)}
                    </span>
                  </div>
                  <Slider
                    id="size"
                    min={0.1}
                    max={5}
                    step={0.1}
                    value={[state.grid.size]}
                    onValueChange={([value]) => updateGrid({ size: value })}
                  />
                </div>

                {/* Shape Select */}
                <div className="space-y-2">
                  <Label htmlFor="shape">Shape</Label>
                  <Select
                    value={state.grid.shape}
                    onValueChange={(value) => updateGrid({ shape: value as ShapeType })}
                  >
                    <SelectTrigger id="shape">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="circle">Circle</SelectItem>
                      <SelectItem value="square">Square</SelectItem>
                      <SelectItem value="v-line">V-Line</SelectItem>
                      <SelectItem value="h-line">H-Line</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section B: Grid Layout */}
            <AccordionItem value="grid-layout">
              <AccordionTrigger className="text-xs uppercase tracking-wider text-muted-foreground">
                Grid Layout
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="layout">Layout</Label>
                  <Select
                    value={state.layout.layout}
                    onValueChange={(value) => updateLayout({ layout: value as LayoutType })}
                  >
                    <SelectTrigger id="layout">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="square">Square Grid</SelectItem>
                      <SelectItem value="hexagonal">Hexagonal</SelectItem>
                      <SelectItem value="radial">Radial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section C: Gooey Effect */}
            <AccordionItem value="gooey">
              <AccordionTrigger className="text-xs uppercase tracking-wider text-muted-foreground">
                Gooey Effect
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                {/* Toggle */}
                <div className="flex items-center justify-between">
                  <Label htmlFor="gooey-toggle">Enable Gooey</Label>
                  <Switch
                    id="gooey-toggle"
                    checked={state.gooey.enabled}
                    onCheckedChange={(checked) => updateGooey({ enabled: checked })}
                  />
                </div>

                {/* Blur */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="blur">Blur</Label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {state.gooey.blur}px
                    </span>
                  </div>
                  <Slider
                    id="blur"
                    min={0}
                    max={20}
                    step={1}
                    value={[state.gooey.blur]}
                    onValueChange={([value]) => updateGooey({ blur: value })}
                    disabled={!state.gooey.enabled}
                  />
                </div>

                {/* Threshold */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="threshold">Threshold</Label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {state.gooey.threshold}
                    </span>
                  </div>
                  <Slider
                    id="threshold"
                    min={1}
                    max={50}
                    step={1}
                    value={[state.gooey.threshold]}
                    onValueChange={([value]) => updateGooey({ threshold: value })}
                    disabled={!state.gooey.enabled}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section D: Dither */}
            <AccordionItem value="dither">
              <AccordionTrigger className="text-xs uppercase tracking-wider text-muted-foreground">
                Dither
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                {/* Toggle */}
                <div className="flex items-center justify-between">
                  <Label htmlFor="dither-toggle">Enable Dither</Label>
                  <Switch
                    id="dither-toggle"
                    checked={state.dither.enabled}
                    onCheckedChange={(checked) => updateDither({ enabled: checked })}
                  />
                </div>

                {/* Mode */}
                <div className="space-y-2">
                  <Label htmlFor="dither-mode">Mode</Label>
                  <Select
                    value={state.dither.mode}
                    onValueChange={(value) => updateDither({ mode: value as DitherMode })}
                    disabled={!state.dither.enabled}
                  >
                    <SelectTrigger id="dither-mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="phase">Phase</SelectItem>
                      <SelectItem value="scale">Scale</SelectItem>
                      <SelectItem value="position">Position</SelectItem>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="bitmap">Bitmap (Ordered)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Bitmap mode options */}
                {state.dither.mode === 'bitmap' && (
                  <>
                    {/* Matrix Size */}
                    <div className="space-y-2">
                      <Label htmlFor="matrix-size">Matrix Size</Label>
                      <Select
                        value={state.dither.matrixSize.toString()}
                        onValueChange={(value) => updateDither({ matrixSize: parseInt(value) as 2 | 4 | 8 })}
                        disabled={!state.dither.enabled}
                      >
                        <SelectTrigger id="matrix-size">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="2">2x2 (Coarse)</SelectItem>
                          <SelectItem value="4">4x4 (Medium)</SelectItem>
                          <SelectItem value="8">8x8 (Fine)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Gradient Direction */}
                    <div className="space-y-2">
                      <Label htmlFor="bitmap-gradient">Gradient</Label>
                      <Select
                        value={state.dither.bitmapGradient}
                        onValueChange={(value) => updateDither({ bitmapGradient: value as BitmapGradient })}
                        disabled={!state.dither.enabled}
                      >
                        <SelectTrigger id="bitmap-gradient">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="vertical">Vertical</SelectItem>
                          <SelectItem value="horizontal">Horizontal</SelectItem>
                          <SelectItem value="radialOut">Radial Out</SelectItem>
                          <SelectItem value="radialIn">Radial In</SelectItem>
                          <SelectItem value="diagonalTL">Diagonal ↘</SelectItem>
                          <SelectItem value="diagonalTR">Diagonal ↙</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Invert */}
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="bitmap-invert"
                        checked={state.dither.bitmapInvert}
                        onCheckedChange={(checked) =>
                          updateDither({ bitmapInvert: checked === true })
                        }
                        disabled={!state.dither.enabled}
                      />
                      <Label htmlFor="bitmap-invert" className="cursor-pointer">
                        Invert Gradient
                      </Label>
                    </div>
                  </>
                )}

                {/* Amount */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="dither-amount">Amount</Label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {(state.dither.amount * 100).toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    id="dither-amount"
                    min={0}
                    max={1}
                    step={0.01}
                    value={[state.dither.amount]}
                    onValueChange={([value]) => updateDither({ amount: value })}
                    disabled={!state.dither.enabled}
                  />
                </div>

                {/* Seed */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="dither-seed">Seed</Label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {state.dither.seed}
                    </span>
                  </div>
                  <Slider
                    id="dither-seed"
                    min={1}
                    max={100}
                    step={1}
                    value={[state.dither.seed]}
                    onValueChange={([value]) => updateDither({ seed: value })}
                    disabled={!state.dither.enabled}
                  />
                </div>

                {/* Animate Noise */}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="animate-noise"
                    checked={state.dither.animateNoise}
                    onCheckedChange={(checked) =>
                      updateDither({ animateNoise: checked === true })
                    }
                    disabled={!state.dither.enabled}
                  />
                  <Label htmlFor="animate-noise" className="cursor-pointer">
                    Animate Noise
                  </Label>
                </div>

                {/* Noise Speed */}
                {state.dither.animateNoise && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="noise-speed">Noise Speed</Label>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {state.dither.noiseSpeed.toFixed(1)}x
                      </span>
                    </div>
                    <Slider
                      id="noise-speed"
                      min={0.1}
                      max={5}
                      step={0.1}
                      value={[state.dither.noiseSpeed]}
                      onValueChange={([value]) => updateDither({ noiseSpeed: value })}
                      disabled={!state.dither.enabled}
                    />
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Section E: Image Mask */}
            <AccordionItem value="image-mask">
              <AccordionTrigger className="text-xs uppercase tracking-wider text-muted-foreground">
                Image Mask
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {/* Upload / Clear buttons */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Image
                  </Button>
                  {state.imageMask.imageData && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearImageMask}
                      className="px-2"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {state.imageMask.imageData && (
                  <>
                    {/* Image Preview */}
                    {state.imageMask.imagePreview && (
                      <div className="relative rounded-lg overflow-hidden border border-gray-200">
                        <img
                          src={state.imageMask.imagePreview}
                          alt="Mask preview"
                          className="w-full h-auto object-contain max-h-32"
                        />
                      </div>
                    )}

                    {/* Enable toggle */}
                    <div className="flex items-center justify-between">
                      <Label htmlFor="mask-toggle">Enable Mask</Label>
                      <Switch
                        id="mask-toggle"
                        checked={state.imageMask.enabled}
                        onCheckedChange={(checked) => updateImageMask({ enabled: checked })}
                      />
                    </div>

                    {/* Threshold */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="mask-threshold">Threshold</Label>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {(state.imageMask.threshold * 100).toFixed(0)}%
                        </span>
                      </div>
                      <Slider
                        id="mask-threshold"
                        min={0}
                        max={1}
                        step={0.01}
                        value={[state.imageMask.threshold]}
                        onValueChange={([value]) => updateImageMask({ threshold: value })}
                        disabled={!state.imageMask.enabled}
                      />
                    </div>

                    {/* Invert */}
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="mask-invert"
                        checked={state.imageMask.invert}
                        onCheckedChange={(checked) =>
                          updateImageMask({ invert: checked === true })
                        }
                        disabled={!state.imageMask.enabled}
                      />
                      <Label htmlFor="mask-invert" className="cursor-pointer">
                        Invert Mask
                      </Label>
                    </div>
                  </>
                )}

                {!state.imageMask.imageData && (
                  <p className="text-xs text-muted-foreground">
                    Upload an image to use as a mask. Dark areas will hide shapes, light areas will show them.
                  </p>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Section F: Animation */}
            <AccordionItem value="animation">
              <AccordionTrigger className="text-xs uppercase tracking-wider text-muted-foreground">
                Animation
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                {/* Hold */}
                <div className="space-y-2">
                  <Label htmlFor="hold">Hold (seconds)</Label>
                  <Input
                    id="hold"
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={state.animation.hold}
                    onChange={(e) =>
                      updateAnimation({ hold: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>

                {/* Transition */}
                <div className="space-y-2">
                  <Label htmlFor="transition">Transition (seconds)</Label>
                  <Input
                    id="transition"
                    type="number"
                    min={0}
                    max={5}
                    step={0.1}
                    value={state.animation.transition}
                    onChange={(e) =>
                      updateAnimation({ transition: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>

                {/* Easing */}
                <div className="space-y-2">
                  <Label htmlFor="easing">Easing</Label>
                  <Select
                    value={state.animation.easing}
                    onValueChange={(value) =>
                      updateAnimation({ easing: value as EasingType })
                    }
                  >
                    <SelectTrigger id="easing">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="linear">Linear</SelectItem>
                      <SelectItem value="ease-in">Ease In</SelectItem>
                      <SelectItem value="ease-out">Ease Out</SelectItem>
                      <SelectItem value="ease-in-out">Ease In Out</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Animate Blur */}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="animate-blur"
                    checked={state.animation.animateBlur}
                    onCheckedChange={(checked) =>
                      updateAnimation({ animateBlur: checked === true })
                    }
                  />
                  <Label htmlFor="animate-blur" className="cursor-pointer">
                    Animate Blur
                  </Label>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </ScrollArea>
    </aside>
    </>
  )
}
