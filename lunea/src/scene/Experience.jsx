import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, Noise, Selection, Outline, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode, BlendFunction, KernelSize } from 'postprocessing'
import * as THREE from 'three'
import { useStore } from '../store'
import { Architecture } from './Architecture'
import { Displays } from './Displays'
import { CameraRig, INTRO_START } from './CameraRig'
import { Dust, FocusLights, DoorMarkers } from './Atmosphere'

function Studio() {
  // Local light-forms baked into an environment map: gives glass and gold something to reflect
  // without downloading an HDRI.
  return (
    <Environment resolution={256} frames={1} environmentIntensity={1}>
      <color attach="background" args={['#030305']} />
      <Lightformer form="rect" intensity={2.2} color="#ffe2b8" position={[0, 6, -2]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[-6, 2, 3]} rotation-y={Math.PI / 2} scale={[8, 1.2, 1]} />
      <Lightformer form="rect" intensity={1.2} color="#ffd9a0" position={[6, 2, -3]} rotation-y={-Math.PI / 2} scale={[8, 1.2, 1]} />
      <Lightformer form="ring" intensity={1.6} color="#e9c98f" position={[0, 2, 7]} scale={3} />
      <Lightformer form="rect" intensity={0.6} color="#9fb4ff" position={[0, -1, -6]} scale={[12, 2, 1]} />
    </Environment>
  )
}

function Effects() {
  const quality = useStore((s) => s.quality)
  if (quality !== 'high') return null
  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <Outline blur visibleEdgeColor={0xe6c27a} hiddenEdgeColor={0x5a4520} edgeStrength={6} width={1200} kernelSize={KernelSize.SMALL} xRay={false} />
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette eskil={false} offset={0.22} darkness={0.78} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
    </EffectComposer>
  )
}

// Compiles every shader before the boutique is revealed, so the intro never stutters.
function Warmup() {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let cancelled = false
    const st = useStore.getState()
    st.setProgress(Math.max(st.progress, 0.72), 'Polishing the glass')
    const run = async () => {
      try {
        if (gl.compileAsync) await gl.compileAsync(scene, camera)
        else gl.compile(scene, camera)
      } catch {
        /* compile is an optimisation only */
      }
      if (cancelled) return
      useStore.getState().setProgress(0.92, 'Lighting the vitrines')
      // render a couple of frames so the transmission buffers exist
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      if (cancelled) return
      useStore.getState().setProgress(1, 'The boutique is ready')
    }
    run()
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera])
  return null
}

export function Experience() {
  const quality = useStore((s) => s.quality)
  const setQuality = useStore((s) => s.setQuality)
  return (
    <Canvas
      className="scene"
      dpr={quality === 'high' ? [1, 1.75] : [1, 1.5]}
      gl={{ antialias: quality !== 'high', powerPreference: 'high-performance', toneMapping: quality === 'high' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      camera={{ fov: 50, near: 0.05, far: 220, position: INTRO_START.pos }}
      onPointerMissed={() => useStore.getState().setHovered(null)}
    >
      <color attach="background" args={['#020204']} />
      <fog attach="fog" args={['#030306', 18, 70]} />
      <hemisphereLight args={['#2a3350', '#050505', 0.55]} />
      <PerformanceMonitor onDecline={() => quality === 'high' && setQuality('low')} flipflops={2} />
      <Suspense fallback={null}>
        <Studio />
        <Selection>
          <Architecture />
          <Displays />
          <Effects />
        </Selection>
        <Dust />
        <FocusLights />
        <DoorMarkers />
        <Warmup />
      </Suspense>
      <CameraRig />
    </Canvas>
  )
}
