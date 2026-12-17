import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  SPEC, bodyGeometry, canopyGeometry, finGeometry, frontLightPath, rearLightPath,
  spokesGeometry, tyreGeometry, wingGeometry, wingPlateGeometry,
} from './geometry'
import { carbonCanvas } from '../../lib/carbon'
import { story } from '../../lib/state'

interface Props {
  detail?: number
  /** Extra emissive boost for LEDs (0 → 1), driven by the camera rig. */
  glow?: React.RefObject<number>
  /** Base wheel speed, used when no scroll is happening (performance scene). */
  spin?: React.RefObject<number>
}

export function Car({ detail = 1, glow, spin }: Props) {
  const wheels = useRef<THREE.Group[]>([])
  const leds = useRef<THREE.MeshStandardMaterial[]>([])

  const geo = useMemo(() => {
    const carbon = new THREE.CanvasTexture(carbonCanvas())
    carbon.wrapS = carbon.wrapT = THREE.RepeatWrapping
    carbon.repeat.set(6, 1)
    carbon.colorSpace = THREE.SRGBColorSpace
    carbon.anisotropy = 8
    return {
      body: bodyGeometry(detail),
      canopy: canopyGeometry(),
      fin: finGeometry(),
      wing: wingGeometry(),
      plate: wingPlateGeometry(),
      front: [frontLightPath(1), frontLightPath(-1)].map((c) => new THREE.TubeGeometry(c, 40, 0.009, 8, false)),
      rear: new THREE.TubeGeometry(rearLightPath(), 80, 0.016, 8, false),
      tyreF: tyreGeometry(0.27),
      tyreR: tyreGeometry(0.33),
      spokes: spokesGeometry(),
      carbon,
    }
  }, [detail])

  const mat = useMemo(
    () => ({
      paint: new THREE.MeshPhysicalMaterial({
        color: '#17171a', metalness: 0.85, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06,
        vertexColors: true, envMapIntensity: 1.25,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#020203', metalness: 1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6,
      }),
      carbon: new THREE.MeshStandardMaterial({ map: geo.carbon, metalness: 0.5, roughness: 0.42, color: '#bbbbbb' }),
      black: new THREE.MeshStandardMaterial({ color: '#050505', metalness: 0.3, roughness: 0.6 }),
      tyre: new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.85, metalness: 0 }),
      rim: new THREE.MeshStandardMaterial({ color: '#2a2a2e', metalness: 1, roughness: 0.22 }),
      disc: new THREE.MeshStandardMaterial({ color: '#555', metalness: 1, roughness: 0.45 }),
      caliper: new THREE.MeshStandardMaterial({ color: '#c10e24', metalness: 0.3, roughness: 0.35, emissive: '#3a0008' }),
      ledWhite: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf2ff', emissiveIntensity: 4, toneMapped: false }),
      ledRed: new THREE.MeshStandardMaterial({ color: '#ff1030', emissive: '#ff0a26', emissiveIntensity: 5, toneMapped: false }),
      exhaust: new THREE.MeshStandardMaterial({ color: '#200', emissive: '#ff3a12', emissiveIntensity: 1.6, toneMapped: false }),
    }),
    [geo.carbon],
  )
  leds.current = [mat.ledWhite, mat.ledRed]

  useFrame((_, dt) => {
    const base = spin?.current ?? 0
    const roll = (base + Math.abs(story.velocity) * 0.02) * Math.min(dt, 0.05) * 60 * 0.12
    for (const w of wheels.current) if (w) w.children[0].rotation.z -= roll
    const g = glow?.current ?? 1
    mat.ledWhite.emissiveIntensity = 0.3 + 4 * g
    mat.ledRed.emissiveIntensity = 0.4 + 5.5 * g
  })

  return (
    <group>
      <mesh geometry={geo.body} material={mat.paint} castShadow />
      <mesh geometry={geo.canopy} material={mat.glass} />
      <mesh geometry={geo.fin} material={mat.paint} />

      {/* underbody tub fills the arches so they read as deep black wells */}
      <mesh position={[0, 0.33, 0]} material={mat.black}>
        <boxGeometry args={[4.2, 0.36, 1.5]} />
      </mesh>

      {/* front splitter + rear diffuser in carbon */}
      <mesh position={[2.12, 0.16, 0]} material={mat.carbon}>
        <boxGeometry args={[0.36, 0.02, 1.36]} />
      </mesh>
      {[-0.6, -0.3, 0, 0.3, 0.6].map((z) => (
        <mesh key={z} position={[-2.22, 0.25, z]} rotation={[0, 0, -0.35]} material={mat.carbon}>
          <boxGeometry args={[0.36, 0.16, 0.014]} />
        </mesh>
      ))}

      {/* swan-neck rear wing */}
      <group position={[-1.98, 1.2, 0]}>
        <mesh geometry={geo.wing} material={mat.carbon} />
        {[1, -1].map((s) => (
          <mesh key={s} geometry={geo.plate} material={mat.carbon} position={[0, 0, s * 0.93 - (s > 0 ? 0 : 0.012)]} />
        ))}
        {[0.42, -0.42].map((z) => (
          <mesh key={z} position={[-0.16, -0.17, z]} rotation={[0, 0, 0.35]} material={mat.black}>
            <boxGeometry args={[0.05, 0.36, 0.018]} />
          </mesh>
        ))}
      </group>

      {/* mirrors */}
      {[1, -1].map((s) => (
        <group key={s} position={[0.62, 0.92, s * 0.86]}>
          <mesh position={[0, 0, s * 0.1]} scale={[0.12, 0.05, 0.08]} material={mat.paint}>
            <sphereGeometry args={[1, 20, 12]} />
          </mesh>
          <mesh position={[0, -0.03, s * 0.03]} material={mat.black}>
            <boxGeometry args={[0.05, 0.02, 0.1]} />
          </mesh>
        </group>
      ))}

      {/* light signatures */}
      {geo.front.map((g, i) => (
        <mesh key={i} geometry={g} material={mat.ledWhite} />
      ))}
      <mesh geometry={geo.rear} material={mat.ledRed} />
      {[0.16, -0.16].map((z) => (
        <mesh key={z} position={[-2.33, 0.42, z]} rotation={[0, 0, Math.PI / 2]} material={mat.exhaust}>
          <cylinderGeometry args={[0.055, 0.06, 0.1, 24, 1, true]} />
        </mesh>
      ))}

      {/* wheels */}
      {SPEC.wheels.map((w, i) => (
        <group
          key={i}
          position={[w.x, SPEC.wheelR, w.z]}
          ref={(el) => {
            if (el) wheels.current[i] = el
          }}
        >
          <group rotation={[w.z < 0 ? Math.PI : 0, 0, 0]}>
            <mesh geometry={w.front ? geo.tyreF : geo.tyreR} material={mat.tyre} />
            <mesh geometry={geo.spokes} material={mat.rim} position={[0, 0, w.w / 2 - 0.03]} />
            <mesh position={[0, 0, w.w / 2 - 0.06]} rotation={[Math.PI / 2, 0, 0]} material={mat.rim}>
              <cylinderGeometry args={[0.24, 0.24, 0.02, 40, 1, true]} />
            </mesh>
            <mesh position={[0, 0, w.w / 2 - 0.035]} rotation={[Math.PI / 2, 0, 0]} material={mat.black}>
              <cylinderGeometry args={[0.04, 0.04, 0.03, 6]} />
            </mesh>
            <mesh position={[0, 0, w.w / 2 - 0.1]} rotation={[Math.PI / 2, 0, 0]} material={mat.disc}>
              <cylinderGeometry args={[0.19, 0.19, 0.025, 36]} />
            </mesh>
          </group>
          {/* caliper does not rotate */}
          <mesh
            position={[w.front ? -0.13 : 0.13, 0.1, (w.z > 0 ? 1 : -1) * (w.w / 2 - 0.085)]}
            rotation={[0, 0, w.front ? 0.6 : -0.6]}
            material={mat.caliper}
          >
            <boxGeometry args={[0.07, 0.17, 0.045]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Car-local anchor points for the interactive hotspots. */
export const HOTSPOTS = [
  { id: 'aero', label: 'Active Aero', value: '1,480 kg downforce', pos: new THREE.Vector3(-2.05, 1.28, 0.55),
    text: 'A hydraulic swan-neck wing re-profiles 40 times a second, trading drag for grip on every corner exit.' },
  { id: 'core', label: 'Hybrid V12 Core', value: '1,200 hp', pos: new THREE.Vector3(-1.15, 1.0, 0),
    text: 'A 6.5-litre naturally aspirated V12 paired with three axial-flux motors, mounted low behind the cell.' },
  { id: 'light', label: 'Spectre Signature', value: 'Laser LED', pos: new THREE.Vector3(2.2, 0.55, 0.6),
    text: 'A single blade of light, 1.6 mm tall, carved into the nose. Seen once. Remembered.' },
  { id: 'brakes', label: 'Carbon-Ceramic Brakes', value: '410 mm discs', pos: new THREE.Vector3(1.4, 0.4, 0.98),
    text: 'Ten-piston monobloc callipers clamp ceramic discs that shrug off 1,000 °C.' },
  { id: 'cell', label: 'Monocoque', value: '78 kg carbon tub', pos: new THREE.Vector3(0.1, 1.1, 0.45),
    text: 'A single cured carbon cell: lighter than its driver, stiffer than a race car.' },
] as const
