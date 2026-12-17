import { Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { View } from '@react-three/drei'
import * as THREE from 'three'
import { initSmoothScroll, ScrollTrigger } from './lib/scroll'
import { Loader } from './components/Loader'
import { Cursor } from './components/Cursor'
import { Nav } from './components/Nav'
import { Story } from './components/Story'
import { Collection } from './components/Collection'
import { Footer } from './components/Footer'
import { ProductDrawer } from './components/ProductDrawer'
import { CartDrawer } from './components/CartDrawer'
import { BrewGuide } from './components/BrewGuide'
import { Search } from './components/Search'

export default function App() {
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    initSmoothScroll()
    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(refresh)
    window.addEventListener('load', refresh)
    return () => window.removeEventListener('load', refresh)
  }, [])

  return (
    <div className="grain">
      <Loader />
      <Cursor />
      <Nav />
      <main>
        <Story />
        <Collection />
      </main>
      <Footer />
      <ProductDrawer />
      <CartDrawer />
      <Search />
      <BrewGuide />

      {/* One fixed WebGL canvas; each <View> draws into its DOM element's rect. */}
      <Canvas
        className="!pointer-events-none !fixed !inset-0 !z-[25]"
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 25 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          gl.setClearColor(0x000000, 0)
        }}
      >
        <Suspense fallback={null}>
          <View.Port />
        </Suspense>
      </Canvas>
    </div>
  )
}
