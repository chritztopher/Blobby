import { ColorPicker } from '@/components/ColorPicker'
import type { Store } from '@/store/useStore'

interface ColorControlsProps {
  store: Store
}

export function ColorControls({ store }: ColorControlsProps) {
  const { state, updateColors } = store

  return (
    <div className="fixed top-4 right-4 z-40 flex items-center gap-2 bg-white rounded-lg shadow-lg border border-gray-200 px-2 py-1.5 md:px-3 md:py-2">
      <ColorPicker
        color={state.colors.foreground}
        onChange={(color) => updateColors({ foreground: color })}
        label="Fill"
      />
      <div className="w-px h-5 md:h-6 bg-gray-200" />
      <ColorPicker
        color={state.colors.background}
        onChange={(color) => updateColors({ background: color })}
        label="BG"
      />
    </div>
  )
}
