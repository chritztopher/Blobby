import { useState } from 'react'
import { Play, Pause, Download, Waves, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ExportModal } from '@/components/ExportModal'
import type { Store, PlaybackSpeed, AnimationStyle } from '@/store/useStore'

interface BottomDockProps {
  store: Store
  svgRef: React.RefObject<SVGSVGElement | null>
}

const speeds: PlaybackSpeed[] = [0.25, 0.5, 1, 2]

const animationStyles: { value: AnimationStyle; label: string; group: string }[] = [
  // Radial
  { value: 'radialOut', label: 'Radial Out', group: 'Radial' },
  { value: 'radialIn', label: 'Radial In', group: 'Radial' },
  // Waves
  { value: 'waveLeft', label: 'Wave Left', group: 'Waves' },
  { value: 'waveRight', label: 'Wave Right', group: 'Waves' },
  { value: 'waveUp', label: 'Wave Up', group: 'Waves' },
  { value: 'waveDown', label: 'Wave Down', group: 'Waves' },
  { value: 'waveNE', label: 'Wave NE', group: 'Waves' },
  { value: 'waveNW', label: 'Wave NW', group: 'Waves' },
  { value: 'waveSE', label: 'Wave SE', group: 'Waves' },
  { value: 'waveSW', label: 'Wave SW', group: 'Waves' },
  // Vortex
  { value: 'vortexCW', label: 'Vortex CW', group: 'Vortex' },
  { value: 'vortexCCW', label: 'Vortex CCW', group: 'Vortex' },
  { value: 'offCenterVortex', label: 'Off-Center Vortex', group: 'Vortex' },
  // Spiral
  { value: 'spiral', label: 'Spiral', group: 'Spiral' },
  { value: 'spiralCCW', label: 'Spiral CCW', group: 'Spiral' },
  // Other
  { value: 'noise', label: 'Noise', group: 'Other' },
  { value: 'tideHorizontal', label: 'Tide Horizontal', group: 'Tides' },
  { value: 'tideVertical', label: 'Tide Vertical', group: 'Tides' },
  { value: 'tideDiagonal', label: 'Tide Diagonal', group: 'Tides' },
]

// Group the animation styles
const groupedStyles = animationStyles.reduce((acc, style) => {
  if (!acc[style.group]) {
    acc[style.group] = []
  }
  acc[style.group].push(style)
  return acc
}, {} as Record<string, typeof animationStyles>)

export function BottomDock({ store, svgRef }: BottomDockProps) {
  const { state, play, pause, setSpeed, setAnimationStyle } = store
  const [exportOpen, setExportOpen] = useState(false)

  const currentStyleLabel = animationStyles.find(s => s.value === state.playback.animationStyle)?.label || 'Radial Out'

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
      <div className="flex items-center gap-2 md:gap-4 bg-white rounded-full shadow-lg border border-gray-200 px-3 py-2 md:px-4">
        {/* Export Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExportOpen(true)}
          className="text-xs gap-1.5 px-2 md:px-3"
        >
          <Download className="h-4 w-4" />
          <span className="hidden sm:inline">Export</span>
        </Button>

        {/* Divider */}
        <div className="w-px h-6 bg-gray-200" />

        {/* Animation Style Selector */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1.5 md:min-w-[120px] justify-start px-2 md:px-3"
            >
              <Waves className="h-4 w-4" />
              <span className="hidden sm:inline">{currentStyleLabel}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-0" align="center" side="top" sideOffset={12}>
            <ScrollArea className="h-[300px]">
              <div className="p-2">
                {Object.entries(groupedStyles).map(([group, styles]) => (
                  <div key={group} className="mb-2">
                    <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {group}
                    </div>
                    {styles.map((style) => (
                      <button
                        key={style.value}
                        onClick={() => setAnimationStyle(style.value)}
                        className="w-full flex items-center justify-between px-2 py-1.5 text-sm rounded hover:bg-gray-100 transition-colors"
                      >
                        <span>{style.label}</span>
                        {state.playback.animationStyle === style.value && (
                          <Check className="h-4 w-4 text-gray-900" />
                        )}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </PopoverContent>
        </Popover>

        {/* Divider */}
        <div className="w-px h-6 bg-gray-200" />

        {/* Playback Controls */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={state.playback.isPlaying ? pause : play}
            className="h-8 w-8"
          >
            {state.playback.isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Divider - hidden on mobile */}
        <div className="w-px h-6 bg-gray-200 hidden sm:block" />

        {/* Speed Controls - hidden on mobile */}
        <ToggleGroup
          type="single"
          value={state.playback.speed.toString()}
          onValueChange={(value) => {
            if (value) {
              setSpeed(parseFloat(value) as PlaybackSpeed)
            }
          }}
          className="gap-0 hidden sm:flex"
        >
          {speeds.map((speed) => (
            <ToggleGroupItem
              key={speed}
              value={speed.toString()}
              className="text-xs px-2 h-7 data-[state=on]:bg-gray-100"
            >
              {speed}x
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <ExportModal
        open={exportOpen}
        onOpenChange={setExportOpen}
        store={store}
        svgRef={svgRef}
      />
    </div>
  )
}
