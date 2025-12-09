import { useState, useCallback } from 'react'

export type ShapeType = 'circle' | 'square' | 'v-line' | 'h-line'
export type LayoutType = 'square' | 'hexagonal' | 'radial'
export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out'
export type PlaybackSpeed = 0.25 | 0.5 | 1 | 2
export type DitherMode = 'phase' | 'scale' | 'position' | 'all' | 'bitmap'
export type AnimationStyle =
  | 'radialOut'
  | 'radialIn'
  | 'waveLeft'
  | 'waveRight'
  | 'waveUp'
  | 'waveDown'
  | 'waveNE'
  | 'waveNW'
  | 'waveSE'
  | 'waveSW'
  | 'vortexCW'
  | 'vortexCCW'
  | 'offCenterVortex'
  | 'spiral'
  | 'spiralCCW'
  | 'noise'
  | 'tideHorizontal'
  | 'tideVertical'
  | 'tideDiagonal'

export interface GridSettings {
  gridX: number
  customYRatio: boolean
  gridY: number
  size: number
  shape: ShapeType
}

export interface LayoutSettings {
  layout: LayoutType
}

export interface GooeySettings {
  enabled: boolean
  blur: number
  threshold: number
}

export type BitmapGradient = 'vertical' | 'horizontal' | 'radialIn' | 'radialOut' | 'diagonalTL' | 'diagonalTR'

export interface DitherSettings {
  enabled: boolean
  amount: number
  mode: DitherMode
  seed: number
  animateNoise: boolean
  noiseSpeed: number
  matrixSize: 2 | 4 | 8  // Bayer matrix size for bitmap mode
  bitmapGradient: BitmapGradient  // Direction of the bitmap density gradient
  bitmapInvert: boolean  // Invert the gradient direction
}

export interface AnimationSettings {
  hold: number
  transition: number
  easing: EasingType
  animateBlur: boolean
}

export interface PlaybackState {
  isPlaying: boolean
  speed: PlaybackSpeed
  animationStyle: AnimationStyle
}

export interface ColorSettings {
  foreground: string  // Hex color for shapes
  background: string  // Hex color for canvas background
}

export interface ViewSettings {
  zoom: number  // 0.25 to 4 (25% to 400%)
}

export interface ImageMaskSettings {
  enabled: boolean
  imageData: number[] | null  // Brightness values 0-1 at fixed resolution
  imageWidth: number  // Width of the stored image data
  imageHeight: number  // Height of the stored image data
  imagePreview: string | null  // Data URL for preview
  threshold: number  // 0-1, controls cutoff for visibility
  invert: boolean  // Invert the mask
}

export interface AppState {
  grid: GridSettings
  layout: LayoutSettings
  gooey: GooeySettings
  dither: DitherSettings
  animation: AnimationSettings
  playback: PlaybackState
  colors: ColorSettings
  view: ViewSettings
  imageMask: ImageMaskSettings
}

const initialState: AppState = {
  grid: {
    gridX: 20,
    customYRatio: false,
    gridY: 20,
    size: 1.0,
    shape: 'circle',
  },
  layout: {
    layout: 'square',
  },
  gooey: {
    enabled: true,
    blur: 4,
    threshold: 19,
  },
  dither: {
    enabled: false,
    amount: 0.5,
    mode: 'phase',
    seed: 42,
    animateNoise: false,
    noiseSpeed: 1,
    matrixSize: 4,
    bitmapGradient: 'vertical',
    bitmapInvert: false,
  },
  animation: {
    hold: 0,
    transition: 0,
    easing: 'ease-out',
    animateBlur: false,
  },
  playback: {
    isPlaying: true,
    speed: 1,
    animationStyle: 'radialOut',
  },
  colors: {
    foreground: '#000000',
    background: '#FFFFFF',
  },
  view: {
    zoom: 1,
  },
  imageMask: {
    enabled: false,
    imageData: null,
    imageWidth: 0,
    imageHeight: 0,
    imagePreview: null,
    threshold: 0.5,
    invert: false,
  },
}

export function useStore() {
  const [state, setState] = useState<AppState>(initialState)

  const updateGrid = useCallback((updates: Partial<GridSettings>) => {
    setState(prev => ({
      ...prev,
      grid: { ...prev.grid, ...updates },
    }))
  }, [])

  const updateLayout = useCallback((updates: Partial<LayoutSettings>) => {
    setState(prev => ({
      ...prev,
      layout: { ...prev.layout, ...updates },
    }))
  }, [])

  const updateGooey = useCallback((updates: Partial<GooeySettings>) => {
    setState(prev => ({
      ...prev,
      gooey: { ...prev.gooey, ...updates },
    }))
  }, [])

  const updateDither = useCallback((updates: Partial<DitherSettings>) => {
    setState(prev => ({
      ...prev,
      dither: { ...prev.dither, ...updates },
    }))
  }, [])

  const updateAnimation = useCallback((updates: Partial<AnimationSettings>) => {
    setState(prev => ({
      ...prev,
      animation: { ...prev.animation, ...updates },
    }))
  }, [])

  const updatePlayback = useCallback((updates: Partial<PlaybackState>) => {
    setState(prev => ({
      ...prev,
      playback: { ...prev.playback, ...updates },
    }))
  }, [])

  const updateColors = useCallback((updates: Partial<ColorSettings>) => {
    setState(prev => ({
      ...prev,
      colors: { ...prev.colors, ...updates },
    }))
  }, [])

  const updateView = useCallback((updates: Partial<ViewSettings>) => {
    setState(prev => ({
      ...prev,
      view: { ...prev.view, ...updates },
    }))
  }, [])

  const updateImageMask = useCallback((updates: Partial<ImageMaskSettings>) => {
    setState(prev => ({
      ...prev,
      imageMask: { ...prev.imageMask, ...updates },
    }))
  }, [])

  const play = useCallback(() => {
    setState(prev => ({
      ...prev,
      playback: { ...prev.playback, isPlaying: true },
    }))
  }, [])

  const pause = useCallback(() => {
    setState(prev => ({
      ...prev,
      playback: { ...prev.playback, isPlaying: false },
    }))
  }, [])

  const stop = useCallback(() => {
    setState(prev => ({
      ...prev,
      playback: { ...prev.playback, isPlaying: false },
    }))
  }, [])

  const setSpeed = useCallback((speed: PlaybackSpeed) => {
    setState(prev => ({
      ...prev,
      playback: { ...prev.playback, speed },
    }))
  }, [])

  const setAnimationStyle = useCallback((animationStyle: AnimationStyle) => {
    setState(prev => ({
      ...prev,
      playback: { ...prev.playback, animationStyle },
    }))
  }, [])

  return {
    state,
    updateGrid,
    updateLayout,
    updateGooey,
    updateDither,
    updateAnimation,
    updatePlayback,
    updateColors,
    updateView,
    updateImageMask,
    play,
    pause,
    stop,
    setSpeed,
    setAnimationStyle,
  }
}

export type Store = ReturnType<typeof useStore>
