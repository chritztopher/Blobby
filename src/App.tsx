import { useRef, useState } from 'react'
import { Sidebar } from '@/components/Sidebar'
import { Canvas } from '@/components/Canvas'
import { BottomDock } from '@/components/BottomDock'
import { ColorControls } from '@/components/ColorControls'
import { ZoomControls } from '@/components/ZoomControls'
import { useStore } from '@/store/useStore'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import './index.css'

function App() {
  const store = useStore()
  const svgRef = useRef<SVGSVGElement>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      {/* Mobile menu button */}
      <Button
        variant="outline"
        size="icon"
        onClick={() => setSidebarOpen(true)}
        className="fixed top-4 left-4 z-50 md:hidden h-10 w-10 bg-white shadow-lg"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <Sidebar store={store} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Canvas store={store} svgRef={svgRef} />
      <BottomDock store={store} svgRef={svgRef} />
      <ColorControls store={store} />
      <ZoomControls store={store} />
    </div>
  )
}

export default App
