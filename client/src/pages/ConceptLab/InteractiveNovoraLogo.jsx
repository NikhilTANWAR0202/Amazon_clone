import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import helvetikerBoldData from 'three/examples/fonts/helvetiker_bold.typeface.json'
import optimerBoldData from 'three/examples/fonts/optimer_bold.typeface.json'
import BRAND from '../../config/brand'

const fontLoader = new FontLoader()
const FONTS = {
  helvetiker: fontLoader.parse(helvetikerBoldData),
  optimer: fontLoader.parse(optimerBoldData)
}

/**
 * Interactive 3D Extruded Typography — NOVORA 3D
 * - Real physical beveled 3D mesh geometry (TextGeometry)
 * - Subtle cursor parallax + idle hover breath
 * - Right-click drag (and accessible left-drag / touch-drag) rotation with inertia
 * - Smooth spring-return to origin on release
 */
export default function InteractiveNovoraLogo({
  theme,
  position = [0, 3.05, 9.2],
  scale = 1,
  dragRotationRef,
  pointerRef,
  reducedMotion = false
}) {
  const groupRef = useRef()
  const rotState = useRef({ x: 0, y: 0 })

  const { mainGeo, subGeo, barGeo } = useMemo(() => {
    const font = FONTS[theme.fontKey] || FONTS.helvetiker

    const primary = new TextGeometry(BRAND.name, {
      font,
      size: 0.72,
      depth: 0.24,
      curveSegments: 10,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.028,
      bevelOffset: 0,
      bevelSegments: 4
    })
    primary.computeBoundingBox()
    primary.center()

    const tagline = new TextGeometry(BRAND.tagline.toUpperCase(), {
      font,
      size: 0.145,
      depth: 0.055,
      curveSegments: 6,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2
    })
    tagline.computeBoundingBox()
    tagline.center()

    const bar = new THREE.BoxGeometry(4.4, 0.036, 0.09)

    return { mainGeo: primary, subGeo: tagline, barGeo: bar }
  }, [theme.fontKey])

  const materials = useMemo(() => {
    const front = new THREE.MeshStandardMaterial({
      color: theme.scene.logoFrontColor,
      metalness: theme.scene.logoMetalness,
      roughness: theme.scene.logoRoughness,
      emissive: theme.scene.logoEmissive,
      emissiveIntensity: theme.scene.logoEmissiveIntensity
    })
    const side = new THREE.MeshStandardMaterial({
      color: theme.scene.logoSideColor,
      metalness: Math.min(1, theme.scene.logoMetalness + 0.05),
      roughness: Math.max(0.12, theme.scene.logoRoughness - 0.03),
      emissive: theme.scene.logoEmissive,
      emissiveIntensity: theme.scene.logoEmissiveIntensity * 1.35
    })
    const subMat = new THREE.MeshStandardMaterial({
      color: theme.scene.trimColor,
      metalness: 0.82,
      roughness: 0.24
    })
    return { pair: [front, side], subMat }
  }, [theme])

  useEffect(() => {
    return () => {
      mainGeo.dispose()
      subGeo.dispose()
      barGeo.dispose()
      materials.pair.forEach((m) => m.dispose())
      materials.subMat.dispose()
    }
  }, [mainGeo, subGeo, barGeo, materials])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const dt = Math.min(delta, 0.05)

    const drag = dragRotationRef?.current || { active: false, targetX: 0, targetY: 0 }
    const ptr = pointerRef?.current || { x: 0, y: 0 }

    // Smooth spring-return toward origin when not actively dragging
    if (!drag.active) {
      drag.targetX = THREE.MathUtils.lerp(drag.targetX, 0, dt * 3.2)
      drag.targetY = THREE.MathUtils.lerp(drag.targetY, 0, dt * 3.2)
    }

    const idleY = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.7) * 0.04
    const parallaxY = reducedMotion ? 0 : ptr.x * 0.14
    const parallaxX = reducedMotion ? 0 : -ptr.y * 0.07

    const desiredY = drag.targetY + parallaxY + idleY
    const desiredX = THREE.MathUtils.clamp(drag.targetX + parallaxX, -0.45, 0.45)

    rotState.current.y = THREE.MathUtils.lerp(rotState.current.y, desiredY, dt * 6.5)
    rotState.current.x = THREE.MathUtils.lerp(rotState.current.x, desiredX, dt * 6.5)

    groupRef.current.rotation.y = rotState.current.y
    groupRef.current.rotation.x = rotState.current.x
    groupRef.current.position.y =
      position[1] + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.05) * 0.045)
  })

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Extruded beveled NOVORA 3D sculpture */}
      <mesh geometry={mainGeo} material={materials.pair} castShadow receiveShadow />

      {/* Precision architectural divider bar */}
      <mesh geometry={barGeo} material={materials.subMat} position={[0, -0.58, 0.04]} castShadow />

      {/* 3D extruded tagline below */}
      <mesh geometry={subGeo} material={materials.subMat} position={[0, -0.84, 0.03]} castShadow />
    </group>
  )
}
