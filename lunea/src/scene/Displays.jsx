import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Select } from '@react-three/postprocessing'
import * as THREE from 'three'
import { DISPLAYS } from '../data/world'
import { PRODUCT_BY_ID } from '../data/products'
import { ANCHORS } from '../lib/anchors'
import { mats, worldBox } from '../lib/materials'
import { useStore, fx, isTouch } from '../store'
import { Bottle } from './Bottle'
import { Beam, LightPool } from './Beam'
import { sfx } from '../lib/audio'

const ringGeo = new THREE.RingGeometry(0.16, 0.175, 64)
const hitGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12).translate(0, 0.15, 0)
const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
const shadowMatCache = {}

function Product({ display, hotRef }) {
  const product = PRODUCT_BY_ID[display.product]
  const anchor = ANCHORS[display.product]
  const s = anchor.scale
  const lift = useRef()
  const spin = useRef()
  const ring = useRef()
  const seed = useMemo(() => Math.random() * 10, [])
  const liftVal = useRef(0)
  const hovered = useStore((st) => st.hovered === product.id)
  const focused = useStore((st) => st.focused === product.id)
  const room = useStore((st) => st.room)
  const phase = useStore((st) => st.phase)
  const travelling = useStore((st) => st.travelling)
  const anyFocus = useStore((st) => !!st.focused)
  const discovered = useStore((st) => st.discovered.includes(product.id))
  const interactive = phase === 'explore' && room === display.room && !travelling && !anyFocus
  const M = mats()

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    hotRef.current = THREE.MathUtils.damp(hotRef.current, hovered || focused ? 1 : 0, 8, dt)
    const lifted = focused ? 0.05 * s : hovered ? 0.012 * s : 0
    liftVal.current = THREE.MathUtils.damp(liftVal.current, lifted, 4, dt)
    lift.current.position.y = liftVal.current + Math.sin(t * 1.2 + seed) * 0.004 * s
    if (focused) {
      fx.spinVel *= Math.pow(0.04, dt)
      spin.current.rotation.y += dt * 0.32 + fx.spinVel * dt
      spin.current.rotation.x = THREE.MathUtils.damp(spin.current.rotation.x, fx.tilt, 6, dt)
    } else {
      const r = spin.current.rotation.y
      const nearest = Math.round(r / (Math.PI * 2)) * Math.PI * 2
      spin.current.rotation.y = THREE.MathUtils.damp(r, nearest, 2.5, dt)
      spin.current.rotation.x = THREE.MathUtils.damp(spin.current.rotation.x, 0, 4, dt)
    }
    if (ring.current) {
      const pulse = 1 + Math.sin(t * 2.4 + seed) * 0.06
      ring.current.scale.setScalar(s * pulse * (1 + hotRef.current * 0.15))
      ring.current.material.opacity = (interactive ? 0.35 : 0.08) + hotRef.current * 0.6
    }
  })

  const onOver = (e) => {
    if (!interactive) return
    e.stopPropagation()
    useStore.getState().setHovered(product.id)
    document.body.style.cursor = 'pointer'
    sfx('hover')
  }
  const onOut = () => {
    if (useStore.getState().hovered === product.id) useStore.getState().setHovered(null)
    document.body.style.cursor = ''
  }
  const onClick = (e) => {
    if (!interactive) return
    e.stopPropagation()
    document.body.style.cursor = ''
    sfx('select')
    useStore.getState().focusProduct(product.id)
  }

  if (!shadowMatCache.m) {
    shadowMatCache.m = new THREE.MeshBasicMaterial({ map: M.textures.glow, color: '#000', transparent: true, opacity: 0.7, depthWrite: false })
  }

  return (
    <group position={[display.pos[0], display.top, display.pos[1]]} rotation-y={display.rot}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} scale={0.34 * s} material={shadowMatCache.m} raycast={() => null}>
        <planeGeometry />
      </mesh>
      <mesh ref={ring} geometry={ringGeo} rotation-x={-Math.PI / 2} position-y={0.004} raycast={() => null}>
        <meshBasicMaterial color="#e4c27f" transparent opacity={0.3} toneMapped={false} depthWrite={false} />
      </mesh>
      <group ref={lift}>
        <group ref={spin} scale={s} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
          <Select enabled={hovered && !focused}>
            <Bottle product={product} />
          </Select>
          <mesh geometry={hitGeo} material={hitMat} />
        </group>
      </group>
      {hovered && !focused && (
        <Html position={[0, 0.36 * s, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="bottle-tag">
            <span className="bottle-tag__kicker">{product.hidden ? 'Hidden piece' : product.collection}</span>
            <span className="bottle-tag__name">{product.name}</span>
            <span className="bottle-tag__hint">{isTouch ? 'Tap to discover' : 'Click to discover'}</span>
          </div>
        </Html>
      )}
      {interactive && !hovered && (!product.hidden || discovered) && (
        <Html position={[0, 0.34 * s, 0]} center zIndexRange={[10, 0]}>
          <button
            className="hotspot"
            aria-label={`Discover ${product.name}`}
            onClick={() => {
              sfx('select')
              useStore.getState().focusProduct(product.id)
            }}
          >
            <span />
          </button>
        </Html>
      )}
    </group>
  )
}

/* ---------- Furniture ---------- */

function Vitrine({ M }) {
  return (
    <group>
      <mesh geometry={worldBox(1.0, 0.9, 0.66)} material={M.blackMarble} position-y={0.45} />
      <mesh geometry={worldBox(1.02, 0.04, 0.68)} material={M.gold} position-y={0.06} />
      <mesh geometry={worldBox(1.02, 0.03, 0.68)} material={M.gold} position-y={0.9} />
      <mesh geometry={worldBox(0.5, 0.15, 0.36)} material={M.mirror} position-y={0.975} />
      <mesh geometry={worldBox(0.96, 1.3, 0.62)} material={M.cabinetGlass} position-y={1.565} renderOrder={4} />
      {[[-0.49, -0.32], [0.49, -0.32], [-0.49, 0.32], [0.49, 0.32]].map(([x, z], i) => (
        <mesh key={i} geometry={worldBox(0.025, 1.3, 0.025)} material={M.gold} position={[x, 1.565, z]} />
      ))}
      <mesh geometry={worldBox(1.04, 0.12, 0.7)} material={M.bronze} position-y={2.27} />
      <mesh geometry={worldBox(0.8, 0.012, 0.04)} material={M.warmStrip} position={[0, 2.205, 0.12]} />
    </group>
  )
}

function IvoryPlinth({ M }) {
  return (
    <group>
      <mesh material={M.whiteMarble} position-y={0.48}>
        <cylinderGeometry args={[0.38, 0.44, 0.96, 64]} />
      </mesh>
      <mesh material={M.gold} position-y={0.97}>
        <cylinderGeometry args={[0.4, 0.4, 0.03, 64]} />
      </mesh>
      <mesh material={M.gold} position-y={0.03}>
        <cylinderGeometry args={[0.46, 0.47, 0.06, 64]} />
      </mesh>
      <mesh material={M.ivory} position-y={1.01}>
        <cylinderGeometry args={[0.33, 0.33, 0.04, 64]} />
      </mesh>
      <mesh material={M.cabinetGlass} position-y={1.03} renderOrder={4}>
        <sphereGeometry args={[0.34, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* arched backdrop */}
      <group position={[0, 0, -0.62]}>
        <mesh geometry={worldBox(1.5, 3.2, 0.1)} material={M.ivoryWall} position-y={1.6} />
        <mesh material={M.gold} position={[0, 2.35, 0.06]}>
          <torusGeometry args={[0.6, 0.018, 12, 64, Math.PI]} />
        </mesh>
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} geometry={worldBox(0.036, 2.35, 0.036)} material={M.gold} position={[x, 1.175, 0.06]} />
        ))}
        <mesh geometry={worldBox(1.16, 0.012, 0.02)} material={M.ivoryGlow} position={[0, 2.95, 0.07]} />
      </group>
    </group>
  )
}

function MonolithNiche({ M }) {
  return (
    <group>
      <mesh geometry={worldBox(1.1, 1.08, 0.6)} material={M.blackMarble} position-y={0.54} />
      <mesh geometry={worldBox(1.1, 1.3, 0.6)} material={M.blackMarble} position-y={2.35} />
      <mesh geometry={worldBox(0.12, 0.62, 0.6)} material={M.blackMarble} position={[-0.49, 1.39, 0]} />
      <mesh geometry={worldBox(0.12, 0.62, 0.6)} material={M.blackMarble} position={[0.49, 1.39, 0]} />
      <mesh geometry={worldBox(0.86, 0.62, 0.05)} material={M.darkSteel} position={[0, 1.39, -0.27]} />
      <mesh geometry={worldBox(0.86, 0.01, 0.03)} material={M.coolStrip} position={[0, 1.695, 0.2]} />
      <mesh geometry={worldBox(1.12, 0.02, 0.62)} material={M.steel} position-y={1.08} />
      <mesh geometry={worldBox(1.12, 0.02, 0.62)} material={M.steel} position-y={1.7} />
      <mesh geometry={worldBox(1.12, 0.05, 0.62)} material={M.steel} position-y={0.025} />
    </group>
  )
}

function Apothecary({ M }) {
  const jars = useMemo(() => {
    const out = []
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 5; i++) out.push([-0.4 + i * 0.2, 1.62 + row * 0.42, -0.2, 0.04 + ((i * 7 + row * 3) % 4) * 0.012])
    return out
  }, [])
  return (
    <group>
      <mesh geometry={worldBox(1.1, 0.98, 0.62)} material={M.wood} position-y={0.49} />
      {[0.3, 0.62].map((y) => (
        <mesh key={y} geometry={worldBox(1.0, 0.008, 0.01)} material={M.gold} position={[0, y, 0.315]} />
      ))}
      {[-0.25, 0.25].map((x) => [0.45, 0.78].map((y) => (
        <mesh key={x + ':' + y} material={M.gold} position={[x, y, 0.32]}>
          <sphereGeometry args={[0.018, 16, 12]} />
        </mesh>
      )))}
      <mesh geometry={worldBox(1.14, 0.04, 0.66)} material={M.gold} position-y={1.0} />
      {/* shelving above */}
      <mesh geometry={worldBox(1.1, 1.5, 0.06)} material={M.darkWood} position={[0, 2.18, -0.28]} />
      {[1.56, 1.98, 2.4].map((y) => (
        <mesh key={y} geometry={worldBox(1.1, 0.03, 0.3)} material={M.wood} position={[0, y, -0.12]} />
      ))}
      {jars.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y + 0.06, z]} material={i % 3 === 0 ? M.amberGlow : M.bronze}>
          <cylinderGeometry args={[r, r, 0.12, 16]} />
        </mesh>
      ))}
      {/* glass cloche */}
      <mesh material={M.cabinetGlass} position-y={1.3} renderOrder={4}>
        <cylinderGeometry args={[0.26, 0.26, 0.56, 48, 1, true]} />
      </mesh>
      <mesh material={M.cabinetGlass} position-y={1.58} renderOrder={4}>
        <sphereGeometry args={[0.26, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh material={M.gold} position-y={1.87}>
        <sphereGeometry args={[0.03, 16, 12]} />
      </mesh>
    </group>
  )
}

function Relic({ M }) {
  return (
    <group>
      <mesh geometry={worldBox(0.62, 1.1, 0.62)} material={M.velvet} position-y={0.55} />
      {[[-0.31, -0.31], [0.31, -0.31], [-0.31, 0.31], [0.31, 0.31]].map(([x, z], i) => (
        <mesh key={i} geometry={worldBox(0.02, 1.1, 0.02)} material={M.gold} position={[x, 0.55, z]} />
      ))}
      <mesh geometry={worldBox(0.68, 0.05, 0.68)} material={M.gold} position-y={1.125} />
      <mesh geometry={worldBox(0.6, 0.72, 0.6)} material={M.cabinetGlass} position-y={1.51} renderOrder={4} />
      <mesh geometry={worldBox(0.62, 0.012, 0.62)} material={M.gold} position-y={1.876} />
    </group>
  )
}

function Hero({ M }) {
  return (
    <group>
      {[[1.5, 0.22, 0.11], [1.15, 0.3, 0.37], [0.8, 0.5, 0.77]].map(([r, h, y], i) => (
        <mesh key={i} material={M.blackMarble} position-y={y}>
          <cylinderGeometry args={[r, r + 0.02, h, 96]} />
        </mesh>
      ))}
      {[0.22, 0.52, 1.02].map((y, i) => (
        <mesh key={i} material={M.gold} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[[1.5, 1.15, 0.8][i], 0.012, 8, 128]} />
        </mesh>
      ))}
      <mesh material={M.mirror} position-y={1.05}>
        <cylinderGeometry args={[0.55, 0.55, 0.14, 96]} />
      </mesh>
      <mesh material={M.goldStrip} position-y={1.122} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.5, 0.53, 96]} />
      </mesh>
    </group>
  )
}

function HiddenStand({ display, M }) {
  if (display.id === 'h-1')
    return (
      <group>
        <mesh geometry={worldBox(0.7, 0.42, 0.5)} material={M.darkWood} position-y={0.21} />
        <mesh geometry={worldBox(0.72, 0.02, 0.52)} material={M.bronze} position-y={0.42} />
      </group>
    )
  if (display.id === 'h-2')
    return <mesh geometry={worldBox(0.7, 0.04, 0.34)} material={M.steel} position={[0, -0.02, 0]} />
  return null
}

function Sparkles({ count = 14, radius = 0.35, color = '#ffe8b8' }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * radius * 2
      p[i * 3 + 1] = Math.random() * radius * 1.6
      p[i * 3 + 2] = (Math.random() - 0.5) * radius * 2
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [count, radius])
  useFrame((s) => {
    ref.current.material.opacity = 0.45 + Math.sin(s.clock.elapsedTime * 3) * 0.35
    ref.current.rotation.y = s.clock.elapsedTime * 0.3
  })
  return (
    <points ref={ref} geometry={geo} raycast={() => null}>
      <pointsMaterial color={color} size={0.035} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  )
}

const BEAM = {
  hero: { h: 6.2, r: 1.3, c: '#ffe7bf', o: 0.16 },
  vitrine: { h: 2.6, r: 0.55, c: '#ffdca6', o: 0.1, y: 2.2 },
  ivory: { h: 3.4, r: 0.6, c: '#ffe6c4', o: 0.13 },
  monolith: { h: 0.56, r: 0.34, c: '#cfe0ff', o: 0.22, y: 1.69 },
  apothecary: { h: 3.2, r: 0.5, c: '#ffb56b', o: 0.13 },
  relic: { h: 5.4, r: 0.5, c: '#f4f0ff', o: 0.2 },
  hidden: { h: 1.6, r: 0.3, c: '#ffe1a8', o: 0.05 },
}

function Display({ display }) {
  const M = mats()
  const hotRef = useRef(0)
  const b = BEAM[display.type]
  const beamTop = b.y ?? (display.type === 'hero' ? 7.3 : display.type === 'relic' ? 6.6 : 4.4)
  return (
    <group>
      <group position={[display.pos[0], 0, display.pos[1]]} rotation-y={display.rot}>
        {display.type === 'vitrine' && <Vitrine M={M} />}
        {display.type === 'ivory' && <IvoryPlinth M={M} />}
        {display.type === 'monolith' && <MonolithNiche M={M} />}
        {display.type === 'apothecary' && <Apothecary M={M} />}
        {display.type === 'relic' && <Relic M={M} />}
        {display.type === 'hero' && <Hero M={M} />}
        {display.type === 'hidden' && (
          <group position-y={display.top}>
            <HiddenStand display={display} M={M} />
          </group>
        )}
        <Beam position={[0, beamTop, 0]} height={Math.min(b.h, beamTop - display.top + 0.1)} radius={b.r} color={b.c} opacity={b.o} hotRef={hotRef} />
        {display.type !== 'monolith' && display.type !== 'vitrine' && (
          <LightPool position={[0, 0.012, 0]} size={b.r * 3.2} color={b.c} opacity={0.22} texture={M.textures.glow} />
        )}
        {display.type === 'hidden' && (
          <group position-y={display.top}>
            <Sparkles />
          </group>
        )}
      </group>
      <Product display={display} hotRef={hotRef} />
    </group>
  )
}

export function Displays() {
  return DISPLAYS.map((d) => <Display key={d.id} display={d} />)
}
