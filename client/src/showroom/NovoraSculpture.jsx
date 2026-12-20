import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import optimerRegularData from 'three/examples/fonts/optimer_regular.typeface.json'
import helvetikerRegularData from 'three/examples/fonts/helvetiker_regular.typeface.json'
import BRAND from '../config/brand'

const loader = new FontLoader()
const WORDMARK_FONT = loader.parse(optimerRegularData)
const DESCRIPTOR_FONT = loader.parse(helvetikerRegularData)

/**
 * Refined Sculptural 3D Wordmark — NOVORA / SPATIAL COMMERCE
 * - Individually spaced, wide-tracked architectural serif letters (NOT thick/blocky/dark)
 * - Slender refined depth (0.085m) + delicate chamfered bevels (0.015m)
 * - Luminous brushed satin champagne-metal material (#D6C0A0 front / #B79B76 bevels)
 * - Right-click drag, left-drag, and touch-drag rotational inertia + gentle return to rest
 */
export default function NovoraSculpture({
  position = [0, 3.85, 11.4],
  scale = 1,
  dragRotationRef,
  pointerRef,
  reducedMotion = false
}) {
  const groupRef = useRef()
  const rotState = useRef({ x: 0, y: 0 })

  const { letterMeshes, descriptorGeo, lineGeo } = useMemo(() => {
    const chars = BRAND.wordmark.split('')
    const spacing = 0.145
    const raw = chars.map((ch) => {
      const geo = new TextGeometry(ch, {
        font: WORDMARK_FONT,
        size: 0.68,
        depth: 0.085,
        curveSegments: 14,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.010,
        bevelOffset: 0,
        bevelSegments: 5
      })
      geo.computeBoundingBox()
      const bb = geo.boundingBox
      const w = bb.max.x - bb.min.x
      const h = bb.max.y - bb.min.y
      // Center each glyph vertically and along Z
      geo.translate(-bb.min.x, -bb.min.y - h / 2, -(bb.max.z + bb.min.z) / 2)
      return { ch, geo, w }
    })

    const totalW = raw.reduce((s, r) => s + r.w, 0) + spacing * (raw.length - 1)
    let cursorX = -totalW / 2
    const positioned = raw.map((item) => {
      const x = cursorX
      cursorX += item.w + spacing
      return { ch: item.ch, geo: item.geo, x }
    })

    // Slender wide-tracked descriptor: SPATIAL COMMERCE
    const trackedDesc = BRAND.descriptor.split('').join(' ')
    const desc = new TextGeometry(trackedDesc, {
      font: DESCRIPTOR_FONT,
      size: 0.105,
      depth: 0.024,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.003,
      bevelSegments: 2
    })
    desc.computeBoundingBox()
    desc.center()

    const line = new THREE.BoxGeometry(Math.min(4.2, totalW * 0.82), 0.014, 0.032)

    return { letterMeshes: positioned, descriptorGeo: desc, lineGeo: line }
  }, [])

  const materials = useMemo(() => {
    // Luminous brushed satin champagne-metal (never dark brown or shiny yellow plastic)
    const frontFace = new THREE.MeshStandardMaterial({
      color: '#D5C0A2',
      metalness: 0.78,
      roughness: 0.24,
      envMapIntensity: 1.25
    })
    const bevelSide = new THREE.MeshStandardMaterial({
      color: '#A58863',
      metalness: 0.84,
      roughness: 0.28,
      envMapIntensity: 1.15
    })
    const bronze = new THREE.MeshStandardMaterial({
      color: '#806448',
      metalness: 0.76,
      roughness: 0.30,
      envMapIntensity: 1.1
    })
    return { pair: [frontFace, bevelSide], bronze }
  }, [])

  useEffect(() => {
    return () => {
      letterMeshes.forEach((l) => l.geo.dispose())
      descriptorGeo.dispose()
      lineGeo.dispose()
      materials.pair.forEach((m) => m.dispose())
      materials.bronze.dispose()
    }
  }, [letterMeshes, descriptorGeo, lineGeo, materials])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const dt = Math.min(delta, 0.05)

    const drag = dragRotationRef?.current || { active: false, targetX: 0, targetY: 0 }
    const ptr = pointerRef?.current || { x: 0, y: 0 }

    // Smooth gentle spring-return to resting position when released
    if (!drag.active) {
      drag.targetX = THREE.MathUtils.lerp(drag.targetX, 0, 1 - Math.exp(-dt * 2.8))
      drag.targetY = THREE.MathUtils.lerp(drag.targetY, 0, 1 - Math.exp(-dt * 2.8))
    }

    const idleY = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.55) * 0.032
    const parallaxY = reducedMotion ? 0 : ptr.x * 0.12
    const parallaxX = reducedMotion ? 0 : -ptr.y * 0.06

    const targetY = drag.targetY + parallaxY + idleY
    const targetX = THREE.MathUtils.clamp(drag.targetX + parallaxX, -0.40, 0.40)

    rotState.current.y = THREE.MathUtils.lerp(rotState.current.y, targetY, 1 - Math.exp(-dt * 6.5))
    rotState.current.x = THREE.MathUtils.lerp(rotState.current.x, targetX, 1 - Math.exp(-dt * 6.5))

    groupRef.current.rotation.y = rotState.current.y
    groupRef.current.rotation.x = rotState.current.x
    groupRef.current.position.y =
      position[1] + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.9) * 0.03)
  })

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {letterMeshes.map((item, idx) => (
        <mesh
          key={`${item.ch}-${idx}`}
          geometry={item.geo}
          material={materials.pair}
          position={[item.x, 0.06, 0]}
          castShadow
          receiveShadow
        />
      ))}

      {/* Delicate architectural champagne hairline rule */}
      <mesh geometry={lineGeo} material={materials.bronze} position={[0, -0.44, 0]} castShadow />

      {/* Slender tracked descriptor */}
      <mesh
        geometry={descriptorGeo}
        material={materials.bronze}
        position={[0, -0.66, 0]}
        castShadow
      />
    </group>
  )
}
