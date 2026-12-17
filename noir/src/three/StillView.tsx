import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { Car } from './car/Car'
import { StudioEnv } from './StudioEnv'
import { Floor } from './Floor'

/**
 * Dev-only still renderer (?still=<shot>): fixed studio shots of the car,
 * captured to WebP for the editorial "design" scene.
 */
const SHOTS: Record<string, { pos: [number, number, number]; target: [number, number, number]; fov: number }> = {
  front: { pos: [5.6, 0.9, 3.4], target: [0.2, 0.55, 0], fov: 28 },
  side: { pos: [0, 0.7, 8.4], target: [0, 0.55, 0], fov: 30 },
  rear: { pos: [-5.2, 1.6, -3.6], target: [-0.6, 0.6, 0], fov: 30 },
  top: { pos: [0.01, 9, 0], target: [0, 0, 0], fov: 32 },
  nose: { pos: [3.6, 0.55, 1.2], target: [2.1, 0.5, 0.3], fov: 26 },
  wheel: { pos: [-0.2, 0.45, 2.6], target: [-1.46, 0.38, 0.86], fov: 24 },
  wing: { pos: [-3.6, 1.7, 1.8], target: [-1.9, 1.15, 0.3], fov: 26 },
}

export function StillView({ shot }: { shot: string }) {
  const s = SHOTS[shot] ?? SHOTS.front
  return (
    <Canvas
      gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping }}
      dpr={2}
      camera={{ position: s.pos, fov: s.fov, near: 0.1, far: 100 }}
      onCreated={({ camera }) => camera.lookAt(...s.target)}
      style={{ position: 'fixed', inset: 0, background: '#050505' }}
    >
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 9, 22]} />
      <StudioEnv />
      <ambientLight intensity={0.05} />
      <spotLight position={[-4, 5, 4]} angle={0.5} penumbra={1} intensity={60} color="#ff1a2e" />
      <spotLight position={[4, 6, -2]} angle={0.6} penumbra={1} intensity={30} color="#ffffff" />
      <Car />
      <Floor />
    </Canvas>
  )
}
