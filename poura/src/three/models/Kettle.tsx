import * as THREE from 'three'
import { forwardRef } from 'react'
import { lathe, taperedTube } from '../geometry'
import { steelMaterial, darkMetalMaterial } from '../common'

/**
 * Gooseneck pour-over kettle. Built with the spout towards +x; the tip
 * marker (forwarded ref) gives the stream its origin in world space.
 */
export const Kettle = forwardRef<THREE.Object3D>(function Kettle(_, tipRef) {
  const steel = steelMaterial()
  const dark = darkMetalMaterial()
  const body = lathe('kettle-body', [
    [0, 0],
    [0.5, 0],
    [0.57, 0.05],
    [0.6, 0.22],
    [0.58, 0.55],
    [0.5, 0.82],
    [0.36, 0.98],
    [0.3, 1.02],
    [0.29, 1.04],
    [0, 1.04],
  ])
  const lid = lathe('kettle-lid', [
    [0.31, 1.02],
    [0.32, 1.06],
    [0.26, 1.12],
    [0.12, 1.15],
    [0, 1.155],
  ])
  const knobGeo = lathe('kettle-knob', [
    [0, 1.14],
    [0.07, 1.15],
    [0.08, 1.2],
    [0.06, 1.25],
    [0, 1.26],
  ])
  const tipPts = [
    new THREE.Vector3(0.5, 0.12, 0),
    new THREE.Vector3(0.72, 0.3, 0),
    new THREE.Vector3(0.84, 0.72, 0),
    new THREE.Vector3(0.95, 1.08, 0),
    new THREE.Vector3(1.12, 1.24, 0),
    new THREE.Vector3(1.32, 1.22, 0),
    new THREE.Vector3(1.45, 1.13, 0),
  ]
  const spout = taperedTube('kettle-spout', tipPts, (t) => THREE.MathUtils.lerp(0.075, 0.03, Math.pow(t, 0.7)), 90, 18)
  const handle = taperedTube(
    'kettle-handle',
    [
      new THREE.Vector3(-0.5, 0.3, 0),
      new THREE.Vector3(-0.82, 0.38, 0),
      new THREE.Vector3(-0.95, 0.72, 0),
      new THREE.Vector3(-0.82, 1.02, 0),
      new THREE.Vector3(-0.45, 0.94, 0),
    ],
    (t) => 0.055 - Math.sin(t * Math.PI) * 0.01,
    60,
    16,
  )
  return (
    <group>
      <mesh geometry={body} material={steel} />
      <mesh geometry={lid} material={steel} />
      <mesh geometry={knobGeo} material={dark} />
      <mesh geometry={spout} material={steel} />
      <mesh geometry={handle} material={dark} />
      <object3D ref={tipRef} position={[1.47, 1.1, 0]} />
    </group>
  )
})
