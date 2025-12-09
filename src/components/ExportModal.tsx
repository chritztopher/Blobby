import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Image,
  FileJson,
  Code,
  Copy,
  Download,
  Check,
  Loader2,
} from 'lucide-react'
import type { Store } from '@/store/useStore'

interface ExportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  store: Store
  svgRef: React.RefObject<SVGSVGElement | null>
}

type ExportStatus = 'idle' | 'loading' | 'success' | 'error'

interface ExportOption {
  id: string
  label: string
  description: string
  icon: React.ReactNode
  action: () => Promise<void>
}

export function ExportModal({ open, onOpenChange, store, svgRef }: ExportModalProps) {
  const [status, setStatus] = useState<Record<string, ExportStatus>>({})
  const { state } = store

  const setOptionStatus = (id: string, newStatus: ExportStatus) => {
    setStatus(prev => ({ ...prev, [id]: newStatus }))
    if (newStatus === 'success') {
      setTimeout(() => setStatus(prev => ({ ...prev, [id]: 'idle' })), 2000)
    }
  }

  const getSvgString = (): string => {
    if (!svgRef.current) return ''
    const svgElement = svgRef.current.cloneNode(true) as SVGSVGElement
    // Remove filter for cleaner export
    const group = svgElement.querySelector('g[filter]')
    if (group && !state.gooey.enabled) {
      group.removeAttribute('filter')
    }
    return new XMLSerializer().serializeToString(svgElement)
  }

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const exportSvgStatic = async () => {
    const svgString = getSvgString()
    downloadFile(svgString, 'grid-animation.svg', 'image/svg+xml')
  }

  const exportPng = async () => {
    const svgString = getSvgString()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx || !svgRef.current) return

    const rect = svgRef.current.getBoundingClientRect()
    canvas.width = rect.width * 2 // 2x for retina
    canvas.height = rect.height * 2

    const img = new window.Image()
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)

    return new Promise<void>((resolve, reject) => {
      img.onload = () => {
        ctx.scale(2, 2)
        ctx.drawImage(img, 0, 0)
        URL.revokeObjectURL(url)

        canvas.toBlob((blob) => {
          if (blob) {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = 'grid-animation.png'
            a.click()
            URL.revokeObjectURL(a.href)
            resolve()
          } else {
            reject(new Error('Failed to create blob'))
          }
        }, 'image/png')
      }
      img.onerror = reject
      img.src = url
    })
  }

  const exportJson = async () => {
    const settings = JSON.stringify(state, null, 2)
    downloadFile(settings, 'grid-settings.json', 'application/json')
  }

  const copySvgCode = async () => {
    const svgString = getSvgString()
    await navigator.clipboard.writeText(svgString)
  }

  const copyJsonSettings = async () => {
    const settings = JSON.stringify(state, null, 2)
    await navigator.clipboard.writeText(settings)
  }

  const exportReactComponent = async () => {
    const componentCode = `import React from 'react';

// SVG Grid Animation Component
// Generated from SVG Grid Playground

export function GridAnimation() {
  const [time, setTime] = React.useState(0);

  React.useEffect(() => {
    let animationId: number;
    let lastTime = 0;

    const animate = (timestamp: number) => {
      if (!lastTime) lastTime = timestamp;
      const delta = timestamp - lastTime;
      setTime(prev => prev + delta * 0.001);
      lastTime = timestamp;
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Settings from export
  const gridX = ${state.grid.gridX};
  const gridY = ${state.grid.customYRatio ? state.grid.gridY : state.grid.gridX};
  const size = ${state.grid.size};
  const shape = '${state.grid.shape}';
  const gooeyEnabled = ${state.gooey.enabled};
  const blur = ${state.gooey.blur};
  const threshold = ${state.gooey.threshold};
  const animationStyle = '${state.playback.animationStyle}';

  // Generate grid items
  const items = React.useMemo(() => {
    const result = [];
    const width = 600;
    const height = 600;
    const cellW = width / gridX;
    const cellH = height / gridY;

    for (let row = 0; row < gridY; row++) {
      for (let col = 0; col < gridX; col++) {
        const x = col * cellW + cellW / 2;
        const y = row * cellH + cellH / 2;
        result.push({ x, y, index: row * gridX + col });
      }
    }
    return result;
  }, [gridX, gridY]);

  const baseSize = Math.min(600 / gridX, 600 / gridY) * 0.8 * size;

  return (
    <svg width={600} height={600} viewBox="0 0 600 600">
      <defs>
        {gooeyEnabled && (
          <filter id="gooey" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values={\`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 \${threshold} -7\`}
              result="gooey"
            />
            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
          </filter>
        )}
      </defs>
      <g filter={gooeyEnabled ? 'url(#gooey)' : undefined}>
        {items.map((item) => {
          const dx = item.x - 300;
          const dy = item.y - 300;
          const dist = Math.sqrt(dx * dx + dy * dy) / 300;
          const wave = Math.sin(time * 3 - dist * 6);
          const scale = 0.5 + (wave * 0.5 + 0.5) * 0.8;
          const s = baseSize * scale;

          if (shape === 'circle') {
            return <circle key={item.index} cx={item.x} cy={item.y} r={s / 2} fill="black" />;
          }
          return <rect key={item.index} x={item.x - s/2} y={item.y - s/2} width={s} height={s} fill="black" />;
        })}
      </g>
    </svg>
  );
}
`
    downloadFile(componentCode, 'GridAnimation.tsx', 'text/typescript')
  }

  const exportHtmlCss = async () => {
    const svgString = getSvgString()
    const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SVG Grid Animation</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f3f4f6;
      font-family: system-ui, sans-serif;
    }
    .container {
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
      padding: 20px;
    }
    svg { display: block; }
  </style>
</head>
<body>
  <div class="container">
    ${svgString}
  </div>

  <script>
    // Animation settings from export
    const settings = ${JSON.stringify(state, null, 2)};
    console.log('Exported with settings:', settings);
  </script>
</body>
</html>`
    downloadFile(htmlCode, 'grid-animation.html', 'text/html')
  }

  const imageOptions: ExportOption[] = [
    {
      id: 'svg',
      label: 'SVG',
      description: 'Vector image of current frame',
      icon: <Image className="h-5 w-5" />,
      action: exportSvgStatic,
    },
    {
      id: 'png',
      label: 'PNG',
      description: 'Raster image (2x resolution)',
      icon: <Image className="h-5 w-5" />,
      action: exportPng,
    },
  ]

  const dataOptions: ExportOption[] = [
    {
      id: 'json',
      label: 'JSON Settings',
      description: 'Save configuration to file',
      icon: <FileJson className="h-5 w-5" />,
      action: exportJson,
    },
    {
      id: 'copy-svg',
      label: 'Copy SVG',
      description: 'Copy SVG code to clipboard',
      icon: <Copy className="h-5 w-5" />,
      action: copySvgCode,
    },
    {
      id: 'copy-json',
      label: 'Copy Settings',
      description: 'Copy JSON to clipboard',
      icon: <Copy className="h-5 w-5" />,
      action: copyJsonSettings,
    },
  ]

  const codeOptions: ExportOption[] = [
    {
      id: 'react',
      label: 'React Component',
      description: 'TypeScript component file',
      icon: <Code className="h-5 w-5" />,
      action: exportReactComponent,
    },
    {
      id: 'html',
      label: 'HTML + CSS',
      description: 'Standalone HTML file',
      icon: <Code className="h-5 w-5" />,
      action: exportHtmlCss,
    },
  ]

  const handleExport = async (option: ExportOption) => {
    setOptionStatus(option.id, 'loading')
    try {
      await option.action()
      setOptionStatus(option.id, 'success')
    } catch (error) {
      console.error('Export failed:', error)
      setOptionStatus(option.id, 'error')
    }
  }

  const renderOption = (option: ExportOption) => {
    const currentStatus = status[option.id] || 'idle'

    return (
      <button
        key={option.id}
        onClick={() => handleExport(option)}
        disabled={currentStatus === 'loading'}
        className="flex items-center gap-3 w-full p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all text-left disabled:opacity-50"
      >
        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600">
          {currentStatus === 'loading' ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : currentStatus === 'success' ? (
            <Check className="h-5 w-5 text-green-600" />
          ) : (
            option.icon
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm">{option.label}</div>
          <div className="text-xs text-gray-500 truncate">{option.description}</div>
        </div>
        <Download className="h-4 w-4 text-gray-400 flex-shrink-0" />
      </button>
    )
  }

  const renderSection = (title: string, options: ExportOption[]) => (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-1">
        {title}
      </h3>
      <div className="grid gap-2">
        {options.map(renderOption)}
      </div>
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Export</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 pr-2 -mr-2">
          {renderSection('Image', imageOptions)}
          {renderSection('Data', dataOptions)}
          {renderSection('Code', codeOptions)}
        </div>
      </DialogContent>
    </Dialog>
  )
}
