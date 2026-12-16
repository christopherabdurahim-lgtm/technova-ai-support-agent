import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { ROOMS } from '../data/world'
import { ANCHORS } from '../lib/anchors'
import { useStore, fx } from '../store'
import { sfx } from '../lib/audio'

/* Floating golden dust across the boutique */
const pVert = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uPixel;
  attribute float aSeed;
  attribute vec3 aBox; // height of the room for wrapping
  varying float vAlpha;
  void main() {
    vec3 p = position;
    float h = aBox.x;
    p.y = mod(p.y + uTime * (0.04 + aSeed * 0.05), h);
    p.x += sin(uTime * 0.2 + aSeed * 40.0) * 0.35;
    p.z += cos(uTime * 0.17 + aSeed * 30.0) * 0.35;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * uPixel * (0.4 + aSeed) / -mv.z, 7.0);
    float edge = smoothstep(0.0, 0.8, p.y) * (1.0 - smoothstep(h - 1.2, h, p.y));
    vAlpha = edge * (0.35 + 0.65 * abs(sin(uTime * (0.6 + aSeed) + aSeed * 20.0)));
  }
`
const pFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uDim;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor * a * vAlpha * (1.0 - 0.5 * uDim), 1.0);
  }
`

export function Dust() {
  const quality = useStore((s) => s.quality)
  const ref = useRef()
  const { geo, mat } = useMemo(() => {
    const per = quality === 'high' ? 420 : 160
    const rooms = ['gallery', 'women', 'men', 'niche', 'exclusive', 'entrance']
    const n = per * rooms.length
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    const box = new Float32Array(n * 3)
    let i = 0
    for (const id of rooms) {
      const [x0, x1, z0, z1] = ROOMS[id].bounds
      const h = id === 'entrance' ? 9 : ROOMS[id].height
      const count = id === 'entrance' ? per / 2 : per
      for (let k = 0; k < count; k++, i++) {
        pos[i * 3] = x0 + Math.random() * (x1 - x0)
        pos[i * 3 + 1] = Math.random() * h
        pos[i * 3 + 2] = z0 + Math.random() * (z1 - z0)
        seed[i] = Math.random()
        box[i * 3] = h
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, i * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed.slice(0, i), 1))
    g.setAttribute('aBox', new THREE.BufferAttribute(box.slice(0, i * 3), 3))
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 0.07 },
        uPixel: { value: 1000 },
        uColor: { value: new THREE.Color('#f3d29a') },
        uDim: { value: 0 },
      },
      vertexShader: pVert,
      fragmentShader: pFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geo: g, mat: m }
  }, [quality])
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime
    mat.uniforms.uPixel.value = s.size.height * s.viewport.dpr
    mat.uniforms.uDim.value = fx.dim
  })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} raycast={() => null} />
}

/* Key + rim light that appear around the product being inspected */
export function FocusLights() {
  const key = useRef()
  const rim = useRef()
  const tgt = useMemo(() => new THREE.Object3D(), [])
  useFrame((state, dt) => {
    const id = useStore.getState().focused || useStore.getState().lastFocused
    if (!id) return
    const a = ANCHORS[id]
    const [cx, cy, cz] = a.center
    const [fx0, , fz0] = a.front
    const side = [fz0, 0, -fx0]
    const [px, py] = fx.pointer
    // lighting responds to the pointer: the key light swings around the bottle
    const kx = cx + fx0 * 1.3 + side[0] * (0.9 + px * 0.8)
    const kz = cz + fz0 * 1.3 + side[2] * (0.9 + px * 0.8)
    key.current.position.lerp(new THREE.Vector3(kx, cy + 1.3 + py * 0.5, kz), 1 - Math.exp(-dt * 5))
    tgt.position.set(cx, cy, cz)
    tgt.updateMatrixWorld()
    rim.current.position.set(cx - fx0 * 0.7 - side[0] * 0.4, cy + 0.5, cz - fz0 * 0.7 - side[2] * 0.4)
    key.current.intensity = fx.dim * 9 * a.scale
    rim.current.intensity = fx.dim * 6 * a.scale
  })
  return (
    <>
      <primitive object={tgt} />
      <spotLight ref={key} target={tgt} color="#fff3df" angle={0.35} penumbra={0.9} distance={6} decay={1.5} intensity={0} />
      <pointLight ref={rim} color="#ffd59a" distance={3} decay={1.5} intensity={0} />
    </>
  )
}

/* Floor markers at doorways for moving between rooms */
function exitsFor(room) {
  if (room === 'gallery')
    return ['entrance', 'women', 'men', 'niche', 'exclusive'].map((to) => {
      const [dx, dz] = ROOMS[to].door
      const inward = to === 'entrance' ? [0, -1] : to === 'women' ? [-1, 0] : to === 'men' ? [1, 0] : [0, 1]
      return { to, pos: [dx + inward[0] * 1.4, dz + inward[1] * 1.4] }
    })
  const r = ROOMS[room]
  if (!r) return []
  const [dx, dz] = r.door
  const [x0, x1, z0, z1] = r.bounds
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const dir = room === 'entrance' ? [0, 1] : Math.abs(dx - x0) < 0.01 || Math.abs(dx - x1) < 0.01 ? [Math.sign(cx - dx), 0] : [0, Math.sign(cz - dz)]
  return [{ to: 'gallery', pos: [dx + dir[0] * 1.4, dz + dir[1] * 1.4] }]
}

function Marker({ to, pos }) {
  const ring = useRef()
  useFrame((s) => {
    const t = s.clock.elapsedTime
    ring.current.scale.setScalar(1 + ((t * 0.6) % 1) * 0.6)
    ring.current.material.opacity = 0.7 * (1 - ((t * 0.6) % 1))
  })
  const go = () => {
    sfx('select')
    useStore.getState().goToRoom(to)
  }
  const label = to === 'entrance' ? 'Exit to the street' : ROOMS[to].name
  return (
    <group position={[pos[0], 0.02, pos[1]]}>
      <mesh rotation-x={-Math.PI / 2} onClick={(e) => (e.stopPropagation(), go())} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
        <ringGeometry args={[0.32, 0.36, 64]} />
        <meshBasicMaterial color="#e6c483" transparent opacity={0.9} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[0.36, 0.38, 64]} />
        <meshBasicMaterial color="#e6c483" transparent opacity={0.6} toneMapped={false} depthWrite={false} />
      </mesh>
      <Html position={[0, 0.5, 0]} center zIndexRange={[15, 0]}>
        <button className="door-hotspot" onClick={go}>
          <span className="door-hotspot__index">{ROOMS[to].index}</span>
          {label}
          <span className="door-hotspot__arrow">→</span>
        </button>
      </Html>
    </group>
  )
}

export function DoorMarkers() {
  const room = useStore((s) => s.room)
  const phase = useStore((s) => s.phase)
  const travelling = useStore((s) => s.travelling)
  const focused = useStore((s) => s.focused)
  if (phase !== 'explore' || travelling || focused) return null
  return exitsFor(room).map((e) => <Marker key={room + e.to} {...e} />)
}
