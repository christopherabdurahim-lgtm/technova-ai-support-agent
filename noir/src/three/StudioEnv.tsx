import { Environment, Lightformer } from '@react-three/drei'

/**
 * Procedural studio reflections: emissive panels rendered once into a cube map.
 * No HDR download needed, and the strips sculpt the car's surfaces.
 */
export function StudioEnv({ resolution = 256 }: { resolution?: number }) {
  return (
    <Environment resolution={resolution} frames={1}>
      <color attach="background" args={['#000']} />
      {/* overhead soft box */}
      <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
      {/* long horizon strips that draw the shoulder line */}
      <Lightformer form="rect" intensity={3} color="#f4f4f6" position={[0, 1.6, 8]} scale={[20, 0.25, 1]} />
      <Lightformer form="rect" intensity={2} color="#f4f4f6" position={[0, 2.6, -8]} rotation-y={Math.PI} scale={[20, 0.18, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[9, 2, 0]} rotation-y={-Math.PI / 2} scale={[6, 0.5, 1]} />
      {/* crimson kickers */}
      <Lightformer form="rect" intensity={5} color="#ff1a2e" position={[-8, 0.8, 4]} rotation-y={Math.PI / 3} scale={[8, 0.6, 1]} />
      <Lightformer form="ring" intensity={4} color="#ff0f24" position={[-6, 3, -5]} scale={3} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.8} color="#ff2a3a" position={[6, 0.3, -6]} rotation-y={-Math.PI / 4} scale={[10, 0.3, 1]} />
    </Environment>
  )
}
