import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useStore } from './store'
import { buildMaterials } from './lib/materials'
import { prepareFloor } from './scene/Architecture'
import { Experience } from './scene/Experience'
import { Loader } from './ui/Loader'
import { Intro } from './ui/Intro'
import { Hud } from './ui/Hud'
import { ProductPanel } from './ui/ProductPanel'
import { Bag } from './ui/Bag'
import { IndexOverlay } from './ui/IndexOverlay'
import { Toasts } from './ui/Toasts'
import { useHashSync } from './ui/useHashSync'
import { setSound } from './lib/audio'

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'))
  } catch {
    return false
  }
}

export function App() {
  const phase = useStore((s) => s.phase)
  const sound = useStore((s) => s.sound)
  const [ready, setReady] = useState(false)
  const [noGL] = useState(() => !webglAvailable())
  useHashSync()

  // Staged preparation: fonts -> procedural textures -> scene (shader warm-up reports the rest).
  useEffect(() => {
    if (noGL) return
    let alive = true
    ;(async () => {
      const set = useStore.getState().setProgress
      set(0.04, 'Opening the doors')
      try {
        await Promise.race([
          Promise.all([
            document.fonts.load('400 40px "Cormorant Garamond"'),
            document.fonts.load('500 40px "Cormorant Garamond"'),
            document.fonts.load('400 20px "Jost"'),
            document.fonts.load('500 20px "Jost"'),
          ]),
          new Promise((r) => setTimeout(r, 2500)),
        ])
      } catch {
        /* fall back to system fonts */
      }
      if (!alive) return
      set(0.18, 'Cutting the marble')
      await nextFrame()
      buildMaterials()
      set(0.36, 'Laying the floor')
      await nextFrame()
      prepareFloor()
      set(0.55, 'Blowing the glass')
      await nextFrame()
      if (alive) setReady(true)
    })()
    return () => {
      alive = false
    }
  }, [noGL])

  useEffect(() => {
    setSound(sound)
  }, [sound])

  if (noGL) {
    return (
      <div className="nogl">
        <h1>LUNÉA</h1>
        <p>This boutique is a 3D experience and needs WebGL 2. Please open it in a recent version of Chrome, Safari, Edge or Firefox with hardware acceleration enabled.</p>
      </div>
    )
  }

  return (
    <>
      {ready && <Experience />}
      {phase === 'explore' && <Hud />}
      <ProductPanel />
      <Bag />
      <IndexOverlay />
      <Toasts />
      <AnimatePresence>{(phase === 'intro' || phase === 'entering') && <Intro key="intro" />}</AnimatePresence>
      <AnimatePresence>{phase === 'loading' && <Loader key="loader" />}</AnimatePresence>
    </>
  )
}
