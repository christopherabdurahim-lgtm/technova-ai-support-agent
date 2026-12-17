import { lazy, Suspense, useLayoutEffect, useState } from 'react'
import { initScroll, ScrollTrigger } from './lib/scroll'
import { LoadingScreen } from './components/LoadingScreen'
import { Navigation } from './components/Navigation'
import { CustomCursor } from './components/CustomCursor'
import { ScrollProgress } from './components/ScrollProgress'
import { HeroScene } from './components/HeroScene'
import { CarExperience } from './components/CarExperience'
import { DesignSection } from './components/DesignSection'
import { PerformanceSection } from './components/PerformanceSection'
import { InteriorScene } from './components/InteriorScene'
import { FinalReveal } from './components/FinalReveal'
import { Footer } from './components/Footer'

// three.js + R3F live in their own chunk and load in parallel with the UI
const Experience = lazy(() => import('./three/Experience'))

export default function App() {
  const [ready, setReady] = useState(false)
  const [entered, setEntered] = useState(false)

  useLayoutEffect(() => initScroll(), [])
  useLayoutEffect(() => {
    // fonts change text metrics; re-measure every trigger once they land
    document.fonts.ready.then(() => ScrollTrigger.refresh())
  }, [])

  return (
    <>
      <LoadingScreen ready={ready} onDone={() => setEntered(true)} />
      <Suspense fallback={null}>
        <Experience onReady={() => setReady(true)} />
      </Suspense>
      <CustomCursor />
      <Navigation />
      <ScrollProgress />
      <main className="relative z-10">
        <HeroScene entered={entered} />
        <CarExperience />
        <DesignSection />
        <PerformanceSection />
        <InteriorScene />
        <FinalReveal />
      </main>
      <Footer />
      <div className="grain" aria-hidden />
    </>
  )
}
