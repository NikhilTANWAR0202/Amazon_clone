import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import optimerFontData from 'three/examples/fonts/optimer_regular.typeface.json'
import helvetikerFontData from 'three/examples/fonts/helvetiker_regular.typeface.json'

/**
 * NOVORA 3D Architectural Sculpture — Obsidian Gold Edition
 * - Individually tracked brushed Champagne Gold (#C5A572 -> #DFC496) 3D wordmark
 * - Animated grazing specular light gliding across beveled letter faces
 * - Snappy 150-250ms damped response to right-click drag, left-drag, touch, & pointer parallax
 */
export default function NovoraSculpture({
  position = [0, 4.1, 11.45],
  scale = 0.9,
  dragRotationRef,
  pointerRef,
  reducedMotion = false
}) {
  const groupRef = useRef()
  const sheenLightRef = useRef()
  const curRot = useRef({ x: 0, y: 0 })

  const { letterMeshes, subGeo } = useMemo(() => {
    const loader = new FontLoader()
    const displayFont = loader.parse(optimerFontData)
    const subFont = loader.parse(helvetikerFontData)

    const letters = 'NOVORA'.split('')
    const tracking = 0.24
    const built = []
    let cursorX = 0

    for (const ch of letters) {
      const geo = new TextGeometry(ch, {
        font: displayFont,
        size: 0.80,
        depth: 0.088,
        curveSegments: 16,
        bevelEnabled: true,
        bevelThickness: 0.017,
        bevelSize: 0.013,
        bevelSegments: 4
      })
      geo.computeBoundingBox()
      const bb = geo.boundingBox
      const width = bb.max.x - bb.min.x
      const height = bb.max.y - bb.min.y
      geo.translate(-bb.min.x, -bb.min.y - height / 2, -0.044)
      built.push({ ch, geo, x: cursorX + width / 2, width })
      cursorX += width + tracking
    }

    const totalW = cursorX - tracking
    const centered = built.map((item) => ({
      ...item,
      x: item.x - totalW / 2
    }))

    const sGeo = new TextGeometry('S P A T I A L   C O M M E R C E', {
      font: subFont,
      size: 0.145,
      depth: 0.022,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2
    })
    sGeo.computeBoundingBox()
    const sbb = sGeo.boundingBox
    sGeo.translate(-(sbb.max.x + sbb.min.x) / 2, -(sbb.max.y + sbb.min.y) / 2, -0.011)

    return { letterMeshes: centered, subGeo: sGeo }
  }, [])

  useEffect(() => {
    return () => {
      letterMeshes.forEach((l) => l.geo.dispose())
      subGeo.dispose()
    }
  }, [letterMeshes, subGeo])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const drag = dragRotationRef?.current
    const ptr = pointerRef?.current || { x: 0, y: 0 }

    let targetY = 0
    let targetX = 0

    if (drag?.active) {
      targetY = drag.targetY
      targetX = drag.targetX
    } else {
      if (drag) {
        drag.targetY = THREE.MathUtils.lerp(drag.targetY, 0, 1 - Math.exp(-dt * 4.5))
        drag.targetX = THREE.MathUtils.lerp(drag.targetX, 0, 1 - Math.exp(-dt * 4.5))
      }
      targetY = (drag ? drag.targetY : 0) + ptr.x * 0.14 + (reducedMotion ? 0 : Math.sin(t * 0.6) * 0.03)
      targetX = (drag ? drag.targetX : 0) + ptr.y * 0.06
    }

    // Crisp 150-250ms tactile response
    const damp = 1 - Math.exp(-dt * 14)
    curRot.current.y = THREE.MathUtils.lerp(curRot.current.y, targetY, damp)
    curRot.current.x = THREE.MathUtils.lerp(curRot.current.x, targetX, damp)

    groupRef.current.rotation.y = curRot.current.y
    groupRef.current.rotation.x = curRot.current.x
    groupRef.current.position.y = position[1] + (reducedMotion ? 0 : Math.sin(t * 1.1) * 0.032)

    // Animated metallic champagne sheen grazing across the beveled letters
    if (sheenLightRef.current && !reducedMotion) {
      sheenLightRef.current.position.x = Math.sin(t * 0.72) * 3.2
      sheenLightRef.current.intensity = 2.6 + Math.sin(t * 1.44) * 0.55
    }
  })

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Animated specular reflection light sweeping across brushed champagne wordmark */}
      <pointLight
        ref={sheenLightRef}
        position={[0, 0.45, 1.35]}
        intensity={2.8}
        distance={8.5}
        color="#F8E7C8"
      />

      {letterMeshes.map((item, i) => (
        <mesh
          key={`${item.ch}-${i}`}
          geometry={item.geo}
          position={[item.x - item.width / 2, 0.14, 0]}
          castShadow
        >
          <meshPhysicalMaterial
            color="#D2B484"
            emissive="#473720"
            emissiveIntensity={0.22}
            metalness={0.94}
            roughness={0.18}
            clearcoat={0.55}
            clearcoatRoughness={0.16}
            reflectivity={0.95}
          />
        </mesh>
      ))}

      {/* Razor-thin brushed champagne-gold architectural divider */}
      <mesh position={[0, -0.44, 0]}>
        <boxGeometry args={[3.4, 0.018, 0.028]} />
        <meshStandardMaterial
          color="#C5A572"
          emissive="#6A5232"
          emissiveIntensity={0.28}
          metalness={0.90}
          roughness={0.20}
        />
      </mesh>

      {/* Secondary descriptor in luminous brushed ivory-gold */}
      <mesh geometry={subGeo} position={[0, -0.76, 0]}>
        <meshStandardMaterial
          color="#E8E1D6"
          emissive="#584934"
          emissiveIntensity={0.20}
          metalness={0.72}
          roughness={0.26}
        />
      </mesh>
    </group>
  )
}
