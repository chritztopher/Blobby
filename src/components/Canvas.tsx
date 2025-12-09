import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import type { Store, ShapeType, AnimationStyle } from '@/store/useStore'

// Seeded random number generator (mulberry32)
function createSeededRandom(seed: number) {
  return function() {
    let t = seed += 0x6D2B79F5
    t = Math.imul(t ^ t >>> 15, t | 1)
    t ^= t + Math.imul(t ^ t >>> 7, t | 61)
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

// Simple noise function for animated dither
function noise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453
  return n - Math.floor(n)
}

// Bayer dither matrices for classic bitmap dithering effect
const BAYER_2x2 = [
  [0, 2],
  [3, 1],
]

const BAYER_4x4 = [
  [0,  8,  2,  10],
  [12, 4,  14, 6],
  [3,  11, 1,  9],
  [15, 7,  13, 5],
]

const BAYER_8x8 = [
  [0,  32, 8,  40, 2,  34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4,  36, 14, 46, 6,  38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3,  35, 11, 43, 1,  33, 9,  41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7,  39, 13, 45, 5,  37],
  [63, 31, 55, 23, 61, 29, 53, 21],
]

function getBayerThreshold(col: number, row: number, matrixSize: 2 | 4 | 8): number {
  const matrix = matrixSize === 2 ? BAYER_2x2 : matrixSize === 4 ? BAYER_4x4 : BAYER_8x8
  const maxValue = matrixSize * matrixSize
  const x = col % matrixSize
  const y = row % matrixSize
  return matrix[y][x] / maxValue
}

// Calculate density value based on gradient direction
function getBitmapDensity(
  x: number,
  y: number,
  width: number,
  height: number,
  gradient: 'vertical' | 'horizontal' | 'radialIn' | 'radialOut' | 'diagonalTL' | 'diagonalTR',
  invert: boolean
): number {
  let density = 0
  const nx = x / width  // 0 to 1
  const ny = y / height // 0 to 1
  const cx = 0.5
  const cy = 0.5

  switch (gradient) {
    case 'vertical':
      density = ny
      break
    case 'horizontal':
      density = nx
      break
    case 'radialOut': {
      const dx = nx - cx
      const dy = ny - cy
      density = Math.sqrt(dx * dx + dy * dy) * Math.SQRT2  // Normalize to 0-1
      break
    }
    case 'radialIn': {
      const dx = nx - cx
      const dy = ny - cy
      density = 1 - Math.sqrt(dx * dx + dy * dy) * Math.SQRT2
      break
    }
    case 'diagonalTL':
      density = (nx + ny) / 2
      break
    case 'diagonalTR':
      density = ((1 - nx) + ny) / 2
      break
  }

  return invert ? 1 - density : density
}

// Calculate wave value based on animation style
function calculateWave(
  style: AnimationStyle,
  x: number,
  y: number,
  time: number,
  centerX: number,
  centerY: number,
  maxDistance: number,
  width: number,
  height: number
): number {
  const dx = x - centerX
  const dy = y - centerY
  const distance = Math.sqrt(dx * dx + dy * dy)
  const normalizedDistance = distance / maxDistance
  const angle = Math.atan2(dy, dx)

  // Normalized positions (0-1)
  const nx = x / width
  const ny = y / height

  switch (style) {
    case 'radialOut':
      return Math.sin(time * 3 - normalizedDistance * 6)

    case 'radialIn':
      return Math.sin(time * 3 + normalizedDistance * 6)

    case 'waveLeft':
      return Math.sin(time * 3 + nx * 8)

    case 'waveRight':
      return Math.sin(time * 3 - nx * 8)

    case 'waveUp':
      return Math.sin(time * 3 + ny * 8)

    case 'waveDown':
      return Math.sin(time * 3 - ny * 8)

    case 'waveNE':
      return Math.sin(time * 3 - (nx - ny) * 6)

    case 'waveNW':
      return Math.sin(time * 3 - (-nx - ny) * 6)

    case 'waveSE':
      return Math.sin(time * 3 - (nx + ny) * 6)

    case 'waveSW':
      return Math.sin(time * 3 - (-nx + ny) * 6)

    case 'vortexCW':
      return Math.sin(time * 3 - angle * 2 - normalizedDistance * 4)

    case 'vortexCCW':
      return Math.sin(time * 3 + angle * 2 - normalizedDistance * 4)

    case 'offCenterVortex': {
      const offCenterX = centerX * 0.7
      const offCenterY = centerY * 0.7
      const odx = x - offCenterX
      const ody = y - offCenterY
      const oAngle = Math.atan2(ody, odx)
      const oDistance = Math.sqrt(odx * odx + ody * ody) / maxDistance
      return Math.sin(time * 3 - oAngle * 3 - oDistance * 4)
    }

    case 'spiral':
      return Math.sin(time * 3 - angle * 4 - normalizedDistance * 8)

    case 'spiralCCW':
      return Math.sin(time * 3 + angle * 4 - normalizedDistance * 8)

    case 'noise':
      return Math.sin(
        time * 2 +
        noise(x * 0.02, y * 0.02, Math.floor(time * 2)) * 10
      )

    case 'tideHorizontal':
      return Math.sin(time * 2) * Math.sin(nx * Math.PI * 2 + time)

    case 'tideVertical':
      return Math.sin(time * 2) * Math.sin(ny * Math.PI * 2 + time)

    case 'tideDiagonal':
      return Math.sin(time * 2) * Math.sin((nx + ny) * Math.PI * 2 + time)

    default:
      return Math.sin(time * 3 - normalizedDistance * 6)
  }
}

interface CanvasProps {
  store: Store
  svgRef: React.RefObject<SVGSVGElement | null>
}

interface GridItem {
  x: number
  y: number
  index: number
  distanceFromCenter: number
}

function generateGrid(
  gridX: number,
  gridY: number,
  layout: 'square' | 'hexagonal' | 'radial',
  canvasWidth: number,
  canvasHeight: number,
  padding: number
): GridItem[] {
  const items: GridItem[] = []
  const centerX = canvasWidth / 2
  const centerY = canvasHeight / 2

  // Usable area after padding
  const usableWidth = canvasWidth - padding * 2
  const usableHeight = canvasHeight - padding * 2

  const cellWidth = usableWidth / gridX
  const cellHeight = usableHeight / gridY

  if (layout === 'square') {
    for (let row = 0; row < gridY; row++) {
      for (let col = 0; col < gridX; col++) {
        const x = padding + col * cellWidth + cellWidth / 2
        const y = padding + row * cellHeight + cellHeight / 2
        const dx = x - centerX
        const dy = y - centerY
        const distanceFromCenter = Math.sqrt(dx * dx + dy * dy)
        items.push({
          x,
          y,
          index: row * gridX + col,
          distanceFromCenter,
        })
      }
    }
  } else if (layout === 'hexagonal') {
    const hexWidth = cellWidth
    const hexHeight = cellHeight * 0.866
    for (let row = 0; row < gridY; row++) {
      const offset = row % 2 === 0 ? 0 : hexWidth / 2
      for (let col = 0; col < gridX; col++) {
        const x = padding + col * hexWidth + hexWidth / 2 + offset
        const y = padding + row * hexHeight + hexHeight / 2
        const dx = x - centerX
        const dy = y - centerY
        const distanceFromCenter = Math.sqrt(dx * dx + dy * dy)
        items.push({
          x,
          y,
          index: row * gridX + col,
          distanceFromCenter,
        })
      }
    }
  } else if (layout === 'radial') {
    const totalItems = gridX * gridY
    const maxRadius = Math.min(canvasWidth, canvasHeight) / 2 - padding - 10

    // Pre-calculate ring structure to ensure complete rings only
    const ringStructure: number[] = [1] // Start with center point
    let itemsPlaced = 1
    let ring = 1

    // Build ring structure until we have enough items
    while (itemsPlaced < totalItems) {
      const itemsInRing = Math.max(6, Math.floor(2 * Math.PI * ring * 1.5))
      ringStructure.push(itemsInRing)
      itemsPlaced += itemsInRing
      ring++
    }

    // Adjust the last ring to not exceed totalItems
    const excess = itemsPlaced - totalItems
    if (excess > 0 && ringStructure.length > 1) {
      const lastRingItems = ringStructure[ringStructure.length - 1]
      if (excess >= lastRingItems) {
        // Remove the last ring entirely if it would be mostly empty
        ringStructure.pop()
      } else {
        // Reduce the last ring to fit exactly
        ringStructure[ringStructure.length - 1] = lastRingItems - excess
      }
    }

    const numRings = ringStructure.length - 1 // Exclude center
    const ringSpacing = numRings > 0 ? maxRadius / numRings : maxRadius

    let idx = 0

    // Center point
    items.push({
      x: centerX,
      y: centerY,
      index: idx++,
      distanceFromCenter: 0,
    })

    // Generate complete rings
    for (let r = 1; r < ringStructure.length; r++) {
      const radius = r * ringSpacing
      const itemsInRing = ringStructure[r]

      for (let i = 0; i < itemsInRing; i++) {
        // Start from top (-π/2) and distribute evenly around the full circle
        const angle = -Math.PI / 2 + (i / itemsInRing) * 2 * Math.PI
        const x = centerX + radius * Math.cos(angle)
        const y = centerY + radius * Math.sin(angle)
        items.push({
          x,
          y,
          index: idx,
          distanceFromCenter: radius,
        })
        idx++
      }
    }
  }

  return items
}

function renderShape(
  shape: ShapeType,
  x: number,
  y: number,
  baseSize: number,
  scale: number,
  transition: number,
  easing: string,
  color: string
): React.ReactNode {
  const size = baseSize * scale
  const style = {
    transition: `all ${transition}s ${easing}`,
    transformOrigin: 'center',
  }

  switch (shape) {
    case 'circle':
      return (
        <circle
          cx={x}
          cy={y}
          r={size / 2}
          fill={color}
          style={style}
        />
      )
    case 'square':
      return (
        <rect
          x={x - size / 2}
          y={y - size / 2}
          width={size}
          height={size}
          fill={color}
          style={style}
        />
      )
    case 'v-line':
      return (
        <line
          x1={x}
          y1={y - size / 2}
          x2={x}
          y2={y + size / 2}
          stroke={color}
          strokeWidth={Math.max(1, size / 8)}
          style={style}
        />
      )
    case 'h-line':
      return (
        <line
          x1={x - size / 2}
          y1={y}
          x2={x + size / 2}
          y2={y}
          stroke={color}
          strokeWidth={Math.max(1, size / 8)}
          style={style}
        />
      )
    default:
      return null
  }
}

export function Canvas({ store, svgRef }: CanvasProps) {
  const { state } = store
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 })
  const [time, setTime] = useState(0)
  const animationRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)
  const lastUpdateRef = useRef<number>(0)

  // Handle resize
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const size = Math.min(rect.width - 80, rect.height - 80)
        setDimensions({ width: size, height: size })
      }
    }

    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [])

  // Animation loop - respects transition time for discrete updates
  useEffect(() => {
    const animate = (timestamp: number) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = timestamp
        lastUpdateRef.current = timestamp
      }

      if (state.playback.isPlaying) {
        const transitionMs = state.animation.transition * 1000
        const holdMs = state.animation.hold * 1000
        const updateInterval = Math.max(16, transitionMs + holdMs) // Min 16ms for smooth when transition=0

        const timeSinceLastUpdate = timestamp - lastUpdateRef.current

        if (transitionMs === 0 || timeSinceLastUpdate >= updateInterval) {
          // Continuous animation when transition is 0, or discrete updates otherwise
          const delta = (timestamp - lastTimeRef.current) * state.playback.speed
          setTime((prev) => prev + delta * 0.001)
          lastUpdateRef.current = timestamp
        }
      }

      lastTimeRef.current = timestamp
      animationRef.current = requestAnimationFrame(animate)
    }

    animationRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [state.playback.isPlaying, state.playback.speed, state.animation.transition, state.animation.hold])

  // Calculate grid Y based on aspect ratio if not custom
  const effectiveGridY = state.grid.customYRatio
    ? state.grid.gridY
    : state.grid.gridX

  // Calculate padding needed to keep shapes fully visible
  // Max animation scale is ~1.3 (0.5 + 1 * 0.8), plus dither can add up to 50% more
  const maxAnimationScale = 1.3 * (state.dither.enabled ? 1.5 : 1)

  // Calculate the base cell size first (without padding)
  const rawCellSize = Math.min(
    dimensions.width / state.grid.gridX,
    dimensions.height / effectiveGridY
  )

  // Max shape radius at full scale
  const maxShapeRadius = (rawCellSize * 0.8 * state.grid.size * maxAnimationScale) / 2

  // Padding ensures shapes at edges don't get clipped
  const padding = Math.max(maxShapeRadius, 10)

  // Generate grid items with padding
  const gridItems = useMemo(
    () =>
      generateGrid(
        state.grid.gridX,
        effectiveGridY,
        state.layout.layout,
        dimensions.width,
        dimensions.height,
        padding
      ),
    [state.grid.gridX, effectiveGridY, state.layout.layout, dimensions, padding]
  )

  // Calculate max distance for normalization
  const maxDistance = useMemo(() => {
    return Math.max(...gridItems.map((item) => item.distanceFromCenter), 1)
  }, [gridItems])

  // Base shape size - use the padded area for sizing
  const baseSize = useMemo(() => {
    const usableWidth = dimensions.width - padding * 2
    const usableHeight = dimensions.height - padding * 2
    const cellSize = Math.min(
      usableWidth / state.grid.gridX,
      usableHeight / effectiveGridY
    )
    return cellSize * 0.8 * state.grid.size
  }, [dimensions, state.grid.gridX, effectiveGridY, state.grid.size, padding])

  // Calculate animated blur value
  const animatedBlur = useMemo(() => {
    if (state.animation.animateBlur && state.gooey.enabled) {
      const blurWave = Math.sin(time * 2) * 0.5 + 0.5
      return state.gooey.blur * (0.5 + blurWave * 0.5)
    }
    return state.gooey.blur
  }, [state.animation.animateBlur, state.gooey.enabled, state.gooey.blur, time])

  // Gooey filter matrix
  const gooeyMatrix = `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${state.gooey.threshold} -7`

  // Generate dither values for each item
  const ditherValues = useMemo(() => {
    const random = createSeededRandom(state.dither.seed)
    return gridItems.map(() => ({
      phase: (random() - 0.5) * 2, // -1 to 1
      scale: (random() - 0.5) * 2, // -1 to 1
      posX: (random() - 0.5) * 2,  // -1 to 1
      posY: (random() - 0.5) * 2,  // -1 to 1
    }))
  }, [gridItems.length, state.dither.seed])

  // Calculate dithered values for a given item
  const getDitheredValues = useCallback((
    item: GridItem,
    itemIndex: number,
    baseWave: number,
    baseScale: number,
    col: number,
    row: number
  ) => {
    if (!state.dither.enabled) {
      return { wave: baseWave, scale: baseScale, x: item.x, y: item.y }
    }

    const dither = ditherValues[itemIndex] || { phase: 0, scale: 0, posX: 0, posY: 0 }
    const amount = state.dither.amount
    const mode = state.dither.mode

    // Animated noise factor
    let noiseFactor = 0
    if (state.dither.animateNoise) {
      noiseFactor = noise(item.x * 0.01, item.y * 0.01, time * state.dither.noiseSpeed) - 0.5
    }

    let wave = baseWave
    let scale = baseScale
    let x = item.x
    let y = item.y

    // Bitmap dither mode - classic ordered dithering based on position
    if (mode === 'bitmap') {
      // Get Bayer threshold for this grid position
      const bayerThreshold = getBayerThreshold(col, row, state.dither.matrixSize)

      // Get density value based on gradient direction (0 = sparse, 1 = dense)
      const density = getBitmapDensity(
        item.x,
        item.y,
        dimensions.width,
        dimensions.height,
        state.dither.bitmapGradient,
        state.dither.bitmapInvert
      )

      // Amount controls how much of the gradient range is used
      // At amount=1, full range. At amount=0.5, compressed range
      const adjustedDensity = 0.5 + (density - 0.5) * amount * 2

      // If density exceeds bayer threshold, shape is visible and animates normally
      if (adjustedDensity > bayerThreshold) {
        // Shape is visible - use normal animation scale
        return { wave: baseWave, scale: baseScale, x: item.x, y: item.y }
      } else {
        // Shape is hidden
        return { wave: baseWave, scale: 0, x: item.x, y: item.y }
      }
    }

    // Apply phase dither (affects animation timing)
    if (mode === 'phase' || mode === 'all') {
      const phaseOffset = (dither.phase + noiseFactor) * amount * 2
      // Recalculate wave with time offset using current animation style
      wave = calculateWave(
        state.playback.animationStyle,
        item.x,
        item.y,
        time + phaseOffset,
        dimensions.width / 2,
        dimensions.height / 2,
        maxDistance,
        dimensions.width,
        dimensions.height
      )
      scale = 0.5 + (wave * 0.5 + 0.5) * 0.8
    }

    // Apply scale dither (affects size variation)
    if (mode === 'scale' || mode === 'all') {
      const scaleOffset = (dither.scale + noiseFactor) * amount * 0.5
      scale = scale * (1 + scaleOffset)
    }

    // Apply position dither (affects placement)
    if (mode === 'position' || mode === 'all') {
      const posAmount = baseSize * amount * 0.5
      x = item.x + (dither.posX + noiseFactor) * posAmount
      y = item.y + (dither.posY + noiseFactor * 0.7) * posAmount
    }

    return { wave, scale, x, y }
  }, [state.dither, state.playback.animationStyle, ditherValues, time, maxDistance, baseSize, dimensions])

  return (
    <div
      ref={containerRef}
      className="flex-1 bg-gray-100 flex items-center justify-center p-10"
    >
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        className="shadow-lg rounded-lg transition-transform duration-150"
        style={{
          backgroundColor: state.colors.background,
          transform: `scale(${state.view.zoom})`,
        }}
      >
        <defs>
          <filter id="gooey" colorInterpolationFilters="sRGB">
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation={animatedBlur}
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values={gooeyMatrix}
              result="gooey"
            />
            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
          </filter>
        </defs>

        <g filter={state.gooey.enabled ? 'url(#gooey)' : undefined}>
          {gridItems.map((item, index) => {
            // Calculate grid position for bitmap dithering
            const col = index % state.grid.gridX
            const row = Math.floor(index / state.grid.gridX)

            // Check image mask - if enabled, determine visibility from brightness data
            // Sample by position (not grid index) so image stays static when grid changes
            if (state.imageMask.enabled && state.imageMask.imageData && state.imageMask.imageWidth > 0) {
              // Normalize position to 0-1 range
              const nx = item.x / dimensions.width
              const ny = item.y / dimensions.height

              // Map to image data coordinates
              const imgX = Math.floor(nx * state.imageMask.imageWidth)
              const imgY = Math.floor(ny * state.imageMask.imageHeight)

              // Clamp to valid range
              const clampedX = Math.max(0, Math.min(state.imageMask.imageWidth - 1, imgX))
              const clampedY = Math.max(0, Math.min(state.imageMask.imageHeight - 1, imgY))

              // Get brightness from stored image data
              const dataIndex = clampedY * state.imageMask.imageWidth + clampedX
              const brightness = state.imageMask.imageData[dataIndex] ?? 1
              const adjustedBrightness = state.imageMask.invert ? 1 - brightness : brightness

              // Light areas (high brightness) show shapes, dark areas hide them
              if (adjustedBrightness < state.imageMask.threshold) {
                return null // Hide this shape
              }
            }

            // Calculate wave based on animation style
            const baseWave = calculateWave(
              state.playback.animationStyle,
              item.x,
              item.y,
              time,
              dimensions.width / 2,
              dimensions.height / 2,
              maxDistance,
              dimensions.width,
              dimensions.height
            )
            const baseScale = 0.5 + (baseWave * 0.5 + 0.5) * 0.8

            // Apply dithering
            const { scale, x, y } = getDitheredValues(item, index, baseWave, baseScale, col, row)

            return (
              <g key={item.index}>
                {renderShape(
                  state.grid.shape,
                  x,
                  y,
                  baseSize,
                  scale,
                  state.animation.transition,
                  state.animation.easing,
                  state.colors.foreground
                )}
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
