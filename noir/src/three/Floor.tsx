import { useMemo } from 'react'
import * as THREE from 'three'

/** Glossy black floor plus a soft painted contact shadow (no shadow maps). */
export function Floor({ reflective = false }: { reflective?: boolean }) {
  const shadow = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128)
    grad.addColorStop(0, 'rgba(0,0,0,0.95)')
    grad.addColorStop(0.55, 'rgba(0,0,0,0.6)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c)
    return t
  }, [])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0}>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial color="#050505" metalness={reflective ? 0.35 : 0.2} roughness={reflective ? 0.62 : 0.7} envMapIntensity={0.25} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} scale={[5.6, 2.6, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}
