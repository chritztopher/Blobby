import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Store } from '@/store/useStore'

interface ZoomControlsProps {
  store: Store
}

const ZOOM_LEVELS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]

export function ZoomControls({ store }: ZoomControlsProps) {
  const { state, updateView } = store
  const currentZoom = state.view.zoom

  const zoomIn = () => {
    const currentIndex = ZOOM_LEVELS.findIndex(z => z >= currentZoom)
    const nextIndex = Math.min(currentIndex + 1, ZOOM_LEVELS.length - 1)
    updateView({ zoom: ZOOM_LEVELS[nextIndex] })
  }

  const zoomOut = () => {
    const currentIndex = ZOOM_LEVELS.findIndex(z => z >= currentZoom)
    const prevIndex = Math.max(currentIndex - 1, 0)
    updateView({ zoom: ZOOM_LEVELS[prevIndex] })
  }

  const resetZoom = () => {
    updateView({ zoom: 1 })
  }

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-40 flex items-center gap-1 bg-white rounded-lg shadow-lg border border-gray-200 px-1.5 py-1 sm:px-2">
      <Button
        variant="ghost"
        size="icon"
        onClick={zoomOut}
        disabled={currentZoom <= ZOOM_LEVELS[0]}
        className="h-6 w-6 sm:h-7 sm:w-7"
      >
        <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </Button>

      <button
        onClick={resetZoom}
        className="min-w-[40px] sm:min-w-[52px] px-1.5 sm:px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded transition-colors"
      >
        {Math.round(currentZoom * 100)}%
      </button>

      <Button
        variant="ghost"
        size="icon"
        onClick={zoomIn}
        disabled={currentZoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
        className="h-6 w-6 sm:h-7 sm:w-7"
      >
        <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </Button>

      <div className="w-px h-4 bg-gray-200 mx-0.5 sm:mx-1 hidden sm:block" />

      <Button
        variant="ghost"
        size="icon"
        onClick={resetZoom}
        className="h-6 w-6 sm:h-7 sm:w-7 hidden sm:flex"
        title="Reset to 100%"
      >
        <Maximize2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
      </Button>
    </div>
  )
}
