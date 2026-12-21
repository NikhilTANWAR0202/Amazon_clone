import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Center } from '@react-three/drei/core/Center'
import { useGLTF } from '@react-three/drei/core/Gltf'
import * as THREE from 'three'
import { formatCurrency } from '../utils/currency'
import {
  createChampagneSignTexture,
  createDeviceScreenTexture,
  createGalleryFrameTexture,
  createSelectiveFlutedOakTexture,
  createVenetianPlasterTexture
} from './ChampagneTextures'

// Preload all 5 upgraded Product Archive Sculta GLB assets
;[
  '/models/headphones.glb',
  '/models/smartwatch.glb',
  '/models/laptop.glb',
  '/models/speaker.glb',
  '/models/smartphone.glb'
].forEach((p) => {
  try {
    useGLTF.preload(p)
  } catch {
    // ignore preload errors
  }
})

// Cache procedural OLED display textures across all instances (shared GPU memory)
const SCREEN_TEXTURES = {}
function getSharedScreenTexture(kind) {
  if (!SCREEN_TEXTURES[kind]) {
    SCREEN_TEXTURES[kind] = createDeviceScreenTexture(kind)
  }
  return SCREEN_TEXTURES[kind]
}

export function inferModelArchetype(modelUrl = '') {
  const u = String(modelUrl).toLowerCase()
  if (u.includes('laptop')) return 'laptop'
  if (u.includes('smartphone')) return 'smartphone'
  if (u.includes('smartwatch')) return 'smartwatch'
  if (u.includes('speaker')) return 'speaker'
  if (u.includes('headphones')) return 'headphones'
  return 'generic'
}

export function getDisplayScale(modelUrl = '', multiplier = 1) {
  let base = 4.6
  const kind = inferModelArchetype(modelUrl)
  if (kind === 'laptop') base = 2.9
  else if (kind === 'headphones') base = 4.5
  else if (kind === 'speaker') base = 5.0
  else if (kind === 'smartwatch') base = 7.6
  else if (kind === 'smartphone') base = 5.8
  return base * multiplier
}

/**
 * Shared physically grounded 3D GLB product renderer:
 * - Injects crisp live OLED CanvasTexture onto laptop/smartphone/smartwatch screens
 * - Supports true physical barrel-hinge pivot reparenting on laptop.glb (lid + bezel + display + webcam)
 * - Supports FeaturedProductAnimator type-aware motion (headphones/laptop/smartphone/smartwatch/speaker)
 * - Regular shelf items stay completely stable until hovered or selected
 */
export function ProductGlbItem({
  modelUrl,
  scale = 4.6,
  rotation = [0, 0, 0],
  variant = null,
  selected = false,
  hovered = false,
  featuredMotion = false,
  phase = 0,
  dragRef = null,
  reducedMotion = false
}) {
  const { scene } = useGLTF(modelUrl)
  const groupRef = useRef()
  const rotState = useRef({ x: 0, y: rotation[1] || 0 })
  const archetype = inferModelArchetype(modelUrl)

  const { cloned, hingePivot } = useMemo(() => {
    const copy = scene.clone(true)
    const screenKind =
      archetype === 'laptop' || archetype === 'smartphone' || archetype === 'smartwatch'
        ? archetype
        : null

    let hingeObj = null
    const lidParts = []

    copy.traverse((child) => {
      if (child.name === 'hinge') hingeObj = child
      if (archetype === 'laptop' && ['lid', 'lid_trim', 'bezel', 'display', 'webcam'].includes(child.name)) {
        lidParts.push(child)
      }

      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
        if (child.material) {
          child.material = child.material.clone()

          // Inject crisp luminous Product Archive OLED artwork onto screens
          if (screenKind && (child.material.name === 'screen_glass' || child.name === 'display' || child.name === 'screen')) {
            const sTex = getSharedScreenTexture(screenKind)
            child.material.map = sTex
            child.material.emissiveMap = sTex
            child.material.color.set('#FFFFFF')
            child.material.emissive.set('#E8DFD1')
            child.material.emissiveIntensity = screenKind === 'smartwatch' ? 0.95 : 0.88
            child.material.roughness = 0.08
            child.material.metalness = 0.12
            child.material.needsUpdate = true
          }

          if (
            variant &&
            (child.material.name === 'primary_body' ||
              child.material.name === 'accent_metal' ||
              child.material.name === 'fabric_mesh')
          ) {
            child.material.color.set(variant.color)
            if (typeof variant.metalness === 'number') child.material.metalness = variant.metalness
            if (typeof variant.roughness === 'number') child.material.roughness = variant.roughness
          }
          // Harmonize any cool navy/slate variant tones into warm obsidian charcoal
          if (child.material.color && child.material.color.b > child.material.color.r + 0.03) {
            child.material.color.set('#2B2723')
          }
        }
      }
    })

    // True mechanical hinge pivot for laptop lid opening/closing animation (§9)
    let pivot = null
    if (archetype === 'laptop' && hingeObj && lidParts.length > 0) {
      copy.updateMatrixWorld(true)
      const hingeBox = new THREE.Box3().setFromObject(hingeObj)
      const hingeCenter = new THREE.Vector3()
      hingeBox.getCenter(hingeCenter)

      pivot = new THREE.Group()
      pivot.name = 'laptop_hinge_pivot'
      pivot.position.copy(hingeCenter)
      copy.add(pivot)

      for (const part of lidParts) {
        pivot.attach(part)
      }
    }

    return { cloned: copy, hingePivot: pivot }
  }, [scene, variant, archetype])

  useEffect(() => {
    return () => {
      cloned.traverse((child) => {
        if (child.isMesh && child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose())
          else child.material.dispose()
        }
      })
    }
  }, [cloned])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime + phase

    // Manual inspection drag always takes 100% authority (never fights automatic animation)
    if (dragRef?.current) {
      const d = dragRef.current
      rotState.current.y = THREE.MathUtils.lerp(rotState.current.y, d.targetY, 1 - Math.exp(-dt * 11))
      rotState.current.x = THREE.MathUtils.lerp(
        rotState.current.x,
        THREE.MathUtils.clamp(d.targetX, -0.68, 0.68),
        1 - Math.exp(-dt * 11)
      )
      groupRef.current.rotation.y = rotState.current.y
      groupRef.current.rotation.x = rotState.current.x
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, 1 - Math.exp(-dt * 10))
      if (hingePivot) {
        hingePivot.rotation.x = THREE.MathUtils.lerp(hingePivot.rotation.x, 0, 1 - Math.exp(-dt * 6))
      }
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.04, 1 - Math.exp(-dt * 8))
      return
    }

    // Type-aware Featured / Bestseller showcase motion (§9 & §10)
    if (featuredMotion && !reducedMotion && !hovered) {
      if (archetype === 'headphones') {
        // Slow 11s 360-degree showcase rotation + subtle 4s float + gentle tilt
        groupRef.current.rotation.y += dt * ((Math.PI * 2) / 11.5)
        groupRef.current.rotation.z = Math.sin(t * 1.15) * 0.065
        groupRef.current.position.y = 0.065 + Math.sin(t * 1.55) * 0.036
      } else if (archetype === 'smartphone') {
        // Vertical float + smooth 10s front-to-back rotation showcasing OLED & triple lenses
        groupRef.current.rotation.y += dt * ((Math.PI * 2) / 10.0)
        groupRef.current.rotation.z = Math.sin(t * 1.25) * 0.04
        groupRef.current.position.y = 0.06 + Math.sin(t * 1.7) * 0.032
      } else if (archetype === 'laptop') {
        // Smooth physical screen hinge opening/closing + subtle presentation turn
        if (hingePivot) {
          hingePivot.rotation.x = Math.sin(t * 0.72) * 0.24 - 0.06
        }
        groupRef.current.rotation.y = (rotation[1] || 0) + Math.sin(t * 0.55) * 0.36
        groupRef.current.position.y = 0.015 + Math.sin(t * 1.4) * 0.012
      } else if (archetype === 'smartwatch') {
        // Floating timepiece presentation showing dial, titanium body & strap
        groupRef.current.rotation.y += dt * ((Math.PI * 2) / 9.5)
        groupRef.current.rotation.x = Math.sin(t * 1.2) * 0.055
        groupRef.current.position.y = 0.055 + Math.sin(t * 1.65) * 0.030
      } else {
        // Speaker: subtle grounded turntable rotation + poised elevation
        groupRef.current.rotation.y += dt * ((Math.PI * 2) / 13.0)
        groupRef.current.position.y = 0.02 + Math.sin(t * 1.25) * 0.015
      }
      return
    }

    // Regular shelf products: completely stable until hovered or selected
    const targetY = hovered || selected ? 0.055 : 0
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 1 - Math.exp(-dt * 9))
    if (hingePivot) {
      hingePivot.rotation.x = THREE.MathUtils.lerp(hingePivot.rotation.x, 0, 1 - Math.exp(-dt * 7))
    }
  })

  return (
    <group ref={groupRef} rotation={rotation}>
      <Center top>
        <primitive object={cloned} scale={scale} />
      </Center>
    </group>
  )
}

/** Dark Luxury Bronze-Framed Studio Gallery Stand for Non-3D Products */
export function FramedStudioStand({ product, position = [0, 0, 0], scale = 1, onSelect, onHover }) {
  const [hovered, setHovered] = useState(false)

  const tex = useMemo(
    () =>
      createGalleryFrameTexture({
        title: product.title || product.name,
        brand: product.brand,
        priceText: formatCurrency(product.price),
        category: product.category,
        imageUrl: product.image || product.images?.[0] || ''
      }),
    [product.title, product.name, product.brand, product.price, product.category, product.image, product.images]
  )
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group
      position={position}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.(product)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        onHover?.(product)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        onHover?.(null)
        document.body.style.cursor = 'default'
      }}
    >
      {/* Chamfered honed dark basalt weighted stand base */}
      <mesh position={[0, 0.032, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.064, 0.30]} />
        <meshStandardMaterial color="#292724" roughness={0.40} metalness={0.14} />
      </mesh>
      <mesh position={[0, 0.068, 0.13]}>
        <boxGeometry args={[0.68, 0.012, 0.018]} />
        <meshStandardMaterial
          color="#C5A572"
          emissive={hovered ? '#C5A572' : '#000000'}
          emissiveIntensity={hovered ? 0.55 : 0}
          metalness={0.90}
          roughness={0.20}
        />
      </mesh>
      {/* Hover spotlight accent when pointing at gallery piece */}
      {hovered && <pointLight position={[0, 0.85, 0.55]} intensity={1.8} distance={2.5} color="#F2D8AE" />}
      <group position={[0, 0.48 + (hovered ? 0.035 : 0), -0.02]} rotation={[-0.12, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.84, 0.036]} />
          <meshStandardMaterial
            color={hovered ? '#C5A572' : '#806747'}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.635, 0.795]} />
          <meshStandardMaterial map={tex} roughness={0.34} metalness={0.08} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * FIXTURE TYPE 1 — RECESSED ARCHED OBSIDIAN WALL ALCOVES (Electronics & Audio Wing)
 * Matte obsidian wall mass pierced with 3 semicircular golden-trimmed niches,
 * selective smoked-walnut fluted backing, dark basalt shelves, and per-shelf cove spotlights.
 */
export function RecessedArchedAlcoveWall({
  products = [],
  position = [-7.55, 0, -2.15],
  rotation = [0, 0.50, 0],
  onSelect,
  onHover
}) {
  const [hoveredId, setHoveredId] = useState(null)

  const { plasterMap, flutedWoodMap, signTex, archBayGeo } = useMemo(() => {
    const pMap = createVenetianPlasterTexture()
    const wood = createSelectiveFlutedOakTexture()
    const sign = createChampagneSignTexture({
      title: 'Electronics & Audio',
      subtitle: 'Recessed Acoustic Gallery · Live Catalog'
    })

    const wall = new THREE.Shape()
    wall.moveTo(-3.4, 0)
    wall.lineTo(3.4, 0)
    wall.lineTo(3.4, 4.75)
    wall.lineTo(-3.4, 4.75)
    wall.closePath()

    for (const cx of [-2.05, 0, 2.05]) {
      const hole = new THREE.Path()
      hole.moveTo(cx - 0.84, 0.78)
      hole.lineTo(cx - 0.84, 2.95)
      hole.absarc(cx, 2.95, 0.84, Math.PI, 0, true)
      hole.lineTo(cx + 0.84, 0.78)
      hole.closePath()
      wall.holes.push(hole)
    }

    const geo = new THREE.ExtrudeGeometry(wall, {
      depth: 0.76,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 28
    })
    geo.translate(0, 0, -0.38)

    return { plasterMap: pMap, flutedWoodMap: wood, signTex: sign, archBayGeo: geo }
  }, [])

  useEffect(() => {
    return () => {
      plasterMap.dispose()
      flutedWoodMap.dispose()
      signTex.dispose()
      archBayGeo.dispose()
    }
  }, [plasterMap, flutedWoodMap, signTex, archBayGeo])

  const nicheXs = [-2.05, 0, 2.05]
  const shelfYs = [0.80, 1.98]

  return (
    <group position={position} rotation={rotation}>
      {/* Sculpted matte obsidian wall bay */}
      <mesh geometry={archBayGeo} castShadow receiveShadow>
        <meshStandardMaterial map={plasterMap} color="#191A1E" roughness={0.56} metalness={0.10} />
      </mesh>

      {/* Selective smoked walnut fluting ONLY behind the 3 arched niches */}
      <mesh position={[0, 2.38, -0.40]} receiveShadow>
        <boxGeometry args={[6.4, 3.6, 0.08]} />
        <meshStandardMaterial map={flutedWoodMap} color="#5B4D3E" roughness={0.55} />
      </mesh>

      {/* Brushed champagne plinth kickplate */}
      <mesh position={[0, 0.06, 0.05]}>
        <boxGeometry args={[6.65, 0.12, 0.72]} />
        <meshStandardMaterial color="#806747" metalness={0.86} roughness={0.26} />
      </mesh>

      {/* Proudly mounted dark slate & champagne department header (zero z-fighting) */}
      <mesh position={[0, 4.26, 0.422]}>
        <boxGeometry args={[4.02, 0.72, 0.032]} />
        <meshStandardMaterial color="#292724" roughness={0.40} />
      </mesh>
      <mesh position={[0, 4.26, 0.442]}>
        <planeGeometry args={[3.92, 0.64]} />
        <meshStandardMaterial map={signTex} roughness={0.34} metalness={0.08} />
      </mesh>

      {/* Dedicated warm rack wash illumination */}
      <pointLight position={[0, 3.8, 1.85]} intensity={2.2} distance={8.5} color="#F2D7AE" />

      {nicheXs.map((cx, colIdx) => (
        <group key={cx}>
          {/* Illuminated champagne arch rim */}
          <mesh position={[cx, 2.95, 0.395]}>
            <torusGeometry args={[0.84, 0.024, 12, 32, Math.PI]} />
            <meshStandardMaterial color="#C5A572" metalness={0.92} roughness={0.20} />
          </mesh>

          {/* Upper honed dark stone floating shelf */}
          <mesh position={[cx, shelfYs[1], 0.02]} castShadow receiveShadow>
            <boxGeometry args={[1.64, 0.09, 0.74]} />
            <meshStandardMaterial color="#272522" roughness={0.34} metalness={0.14} />
          </mesh>
          <mesh position={[cx, shelfYs[1], 0.395]}>
            <boxGeometry args={[1.64, 0.024, 0.018]} />
            <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.20} />
          </mesh>

          {/* Concealed warm-gold architectural cove light strips inside each niche */}
          {[1.92, 3.42].map((ly) => (
            <mesh key={ly} position={[cx, ly, 0.24]}>
              <boxGeometry args={[1.22, 0.022, 0.03]} />
              <meshStandardMaterial
                color="#F8E7C8"
                emissive="#E2BE84"
                emissiveIntensity={2.0}
              />
            </mesh>
          ))}
          <pointLight position={[cx, 3.2, 0.35]} intensity={0.95} distance={3.2} color="#F5DFB8" />

          {[1, 0].map((tierIdx) => {
            const prodIdx = tierIdx === 1 ? colIdx : colIdx + 3
            const prod = products[prodIdx]
            if (!prod) return null
            const pid = prod._id || prod.id
            const isHov = hoveredId === pid
            const yBase = shelfYs[tierIdx] + (tierIdx === 1 ? 0.048 : 0.005)

            if (prod.model3d?.modelUrl) {
              return (
                <group
                  key={pid}
                  position={[cx, yBase, 0.06]}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelect?.(prod)
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation()
                    setHoveredId(pid)
                    onHover?.(prod)
                    document.body.style.cursor = 'pointer'
                  }}
                  onPointerOut={() => {
                    setHoveredId(null)
                    onHover?.(null)
                    document.body.style.cursor = 'default'
                  }}
                >
                  {isHov && <pointLight position={[0, 0.75, 0.5]} intensity={2.2} distance={2.5} color="#F6DFB8" />}
                  <mesh position={[0, 0.032, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.38, 0.42, 0.064, 36]} />
                    <meshStandardMaterial color="#292724" roughness={0.34} metalness={0.16} />
                  </mesh>
                  <mesh position={[0, 0.066, 0]}>
                    <cylinderGeometry args={[0.385, 0.385, 0.008, 36]} />
                    <meshStandardMaterial
                      color="#C5A572"
                      emissive={isHov ? '#C5A572' : '#000000'}
                      emissiveIntensity={isHov ? 0.7 : 0}
                      metalness={0.92}
                      roughness={0.20}
                    />
                  </mesh>
                  <group position={[0, 0.072, 0]}>
                    <Suspense fallback={null}>
                      <ProductGlbItem
                        modelUrl={prod.model3d.modelUrl}
                        scale={getDisplayScale(prod.model3d.modelUrl, 1.02)}
                        rotation={[0, colIdx === 0 ? 0.42 : colIdx === 2 ? -0.42 : 0.16, 0]}
                        variant={prod.model3d.variants?.[0] || null}
                        hovered={isHov}
                      />
                    </Suspense>
                  </group>
                </group>
              )
            }

            return (
              <FramedStudioStand
                key={pid}
                product={prod}
                position={[cx, yBase, 0.06]}
                scale={0.98}
                onSelect={onSelect}
                onHover={onHover}
              />
            )
          })}
        </group>
      ))}
    </group>
  )
}

/**
 * FIXTURE TYPE 2 — CURVED DARK STONE & SMOKED WALNUT DEMONSTRATION TABLE
 * (Computing & Mobile Wing — Right Side)
 * All laptops & smartphones display powered-on OLED screens & golden rim illumination.
 */
export function CurvedDemonstrationTable({
  products = [],
  position = [5.8, 0, -1.5],
  rotation = [0, -0.58, 0],
  onSelect,
  onHover
}) {
  const [hoveredId, setHoveredId] = useState(null)

  const { flutedWoodMap, signTex } = useMemo(() => {
    const wood = createSelectiveFlutedOakTexture()
    const sign = createChampagneSignTexture({
      title: 'Computing & Mobile',
      subtitle: 'Interactive Hardware Demonstration Table'
    })
    return { flutedWoodMap: wood, signTex: sign }
  }, [])

  useEffect(() => {
    return () => {
      flutedWoodMap.dispose()
      signTex.dispose()
    }
  }, [flutedWoodMap, signTex])

  const slots = [
    { pos: [-1.75, 0.96, 0.22], rot: 0.26 },
    { pos: [-0.58, 0.96, 0.26], rot: 0.10 },
    { pos: [0.58, 0.96, 0.26], rot: -0.10 },
    { pos: [1.75, 0.96, 0.22], rot: -0.26 },
    { pos: [-1.12, 1.12, -0.44], rot: 0.18 },
    { pos: [1.12, 1.12, -0.44], rot: -0.18 }
  ]

  return (
    <group position={position} rotation={rotation}>
      {/* Dedicated overhead gallery linear spotlight illuminating laptops & smartphones */}
      <pointLight position={[0, 3.05, 0.95]} intensity={3.2} distance={8.5} color="#FFF3DF" />
      <pointLight position={[0, 2.35, -1.2]} intensity={1.8} distance={6.5} color="#DFC292" />

      {/* Capsule-curved smoked fluted walnut apron */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.80, 1.56]} />
        <meshStandardMaterial map={flutedWoodMap} color="#5C4E3F" roughness={0.56} />
      </mesh>
      {[-1.8, 1.8].map((ex) => (
        <mesh key={ex} position={[ex, 0.44, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.78, 0.78, 0.80, 36]} />
          <meshStandardMaterial map={flutedWoodMap} color="#5C4E3F" roughness={0.56} />
        </mesh>
      ))}

      {/* Recessed brushed-bronze shadow kickplate */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[3.5, 0.10, 1.38]} />
        <meshStandardMaterial color="#806747" metalness={0.86} roughness={0.26} />
      </mesh>
      {[-1.75, 1.75].map((ex) => (
        <mesh key={`k-${ex}`} position={[ex, 0.05, 0]}>
          <cylinderGeometry args={[0.69, 0.69, 0.10, 32]} />
          <meshStandardMaterial color="#806747" metalness={0.86} roughness={0.26} />
        </mesh>
      ))}

      {/* Honed dark basalt stone demonstration slab tabletop */}
      <mesh position={[0, 0.90, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.72, 0.12, 1.72]} />
        <meshStandardMaterial color="#23211F" roughness={0.26} metalness={0.18} />
      </mesh>
      {[-1.86, 1.86].map((ex) => (
        <mesh key={`t-${ex}`} position={[ex, 0.90, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.86, 0.86, 0.12, 36]} />
          <meshStandardMaterial color="#23211F" roughness={0.26} metalness={0.18} />
        </mesh>
      ))}

      {/* Brushed champagne tabletop edge reveal inlay */}
      <mesh position={[0, 0.84, 0]}>
        <boxGeometry args={[3.70, 0.025, 1.70]} />
        <meshStandardMaterial color="#C5A572" metalness={0.92} roughness={0.20} />
      </mesh>

      {/* Stepped dark stone rear presentation tier */}
      <mesh position={[0, 1.04, -0.44]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.16, 0.52]} />
        <meshStandardMaterial color="#2B2926" roughness={0.34} metalness={0.14} />
      </mesh>

      {/* Suspended brushed champagne rods + dark architectural signage blade */}
      {[-1.6, 1.6].map((rx) => (
        <mesh key={rx} position={[rx, 4.65, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 3.6, 12]} />
          <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.20} />
        </mesh>
      ))}
      <group position={[0, 2.95, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.55, 0.64, 0.08]} />
          <meshStandardMaterial color="#201E1C" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0, 0.044]}>
          <planeGeometry args={[3.45, 0.58]} />
          <meshStandardMaterial map={signTex} roughness={0.34} />
        </mesh>
      </group>

      {products.slice(0, 6).map((prod, idx) => {
        const slot = slots[idx]
        if (!slot) return null
        const pid = prod._id || prod.id
        const isHov = hoveredId === pid
        return (
          <group
            key={pid}
            position={slot.pos}
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(prod)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHoveredId(pid)
              onHover?.(prod)
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              setHoveredId(null)
              onHover?.(null)
              document.body.style.cursor = 'default'
            }}
          >
            {isHov && <pointLight position={[0, 0.72, 0.42]} intensity={2.2} distance={2.2} color="#F7E1BD" />}
            <mesh position={[0, 0.016, 0]} receiveShadow>
              <cylinderGeometry args={[0.37, 0.40, 0.032, 32]} />
              <meshStandardMaterial color="#2D2A26" roughness={0.32} metalness={0.18} />
            </mesh>
            <mesh position={[0, 0.034, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.37, 0.008, 10, 32]} />
              <meshStandardMaterial
                color="#C5A572"
                emissive={isHov ? '#C5A572' : '#000000'}
                emissiveIntensity={isHov ? 0.8 : 0}
                metalness={0.92}
                roughness={0.20}
              />
            </mesh>
            <group position={[0, 0.038, 0]}>
              {prod.model3d?.modelUrl ? (
                <Suspense fallback={null}>
                  <ProductGlbItem
                    modelUrl={prod.model3d.modelUrl}
                    scale={getDisplayScale(prod.model3d.modelUrl, 0.98)}
                    rotation={[0, slot.rot, 0]}
                    variant={prod.model3d.variants?.[idx % (prod.model3d.variants?.length || 1)] || null}
                    hovered={isHov}
                  />
                </Suspense>
              ) : (
                <FramedStudioStand product={prod} scale={0.72} onSelect={onSelect} onHover={onHover} />
              )}
            </group>
          </group>
        )
      })}
    </group>
  )
}

/**
 * FIXTURE TYPE 3 — BRONZE-FRAMED SMOKED GLASS VITRINES (Rear Curved Apse)
 */
export function GlassVitrineGallery({ products = [], position = [0, 0, -9.2], onSelect, onHover }) {
  const signTex = useMemo(
    () =>
      createChampagneSignTexture({
        title: 'Curated Lifestyle & Gaming',
        subtitle: 'Architectural Glass Vitrine Gallery'
      }),
    []
  )
  useEffect(() => () => signTex.dispose(), [signTex])

  const vitrinePositions = [
    { pos: [-3.4, 0, 0.6], rot: 0.22 },
    { pos: [0, 0, 0], rot: 0 },
    { pos: [3.4, 0, 0.6], rot: -0.22 }
  ]

  return (
    <group position={position}>
      <mesh position={[0, 3.85, -0.8]}>
        <planeGeometry args={[4.4, 0.78]} />
        <meshStandardMaterial map={signTex} roughness={0.34} />
      </mesh>
      <pointLight position={[0, 3.8, 1.5]} intensity={1.8} distance={9} color="#F2D7AE" />

      {vitrinePositions.map((vp, idx) => {
        const prod = products[idx]
        if (!prod) return null
        return (
          <group key={prod._id || prod.id} position={vp.pos} rotation={[0, vp.rot, 0]}>
            {/* Monolithic dark basalt base */}
            <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.56, 1.04, 1.04]} />
              <meshStandardMaterial color="#1D1C1A" roughness={0.38} metalness={0.14} />
            </mesh>
            {/* Champagne collar reveal */}
            <mesh position={[0, 1.05, 0]}>
              <boxGeometry args={[1.58, 0.03, 1.06]} />
              <meshStandardMaterial color="#C5A572" metalness={0.92} roughness={0.20} />
            </mesh>

            {/* Smoked low-iron architectural glass hood */}
            <mesh position={[0, 1.82, 0]}>
              <boxGeometry args={[1.48, 1.50, 0.96]} />
              <meshPhysicalMaterial
                color="#1C1E22"
                transparent
                opacity={0.24}
                roughness={0.06}
                metalness={0.12}
              />
            </mesh>

            {/* Brushed bronze corner frame posts & top cap */}
            {[
              [-0.74, -0.48],
              [0.74, -0.48],
              [-0.74, 0.48],
              [0.74, 0.48]
            ].map(([cx, cz]) => (
              <mesh key={`${cx}-${cz}`} position={[cx, 1.82, cz]}>
                <boxGeometry args={[0.026, 1.52, 0.026]} />
                <meshStandardMaterial color="#806747" metalness={0.86} roughness={0.24} />
              </mesh>
            ))}
            <mesh position={[0, 2.58, 0]}>
              <boxGeometry args={[1.52, 0.04, 1.0]} />
              <meshStandardMaterial color="#806747" metalness={0.86} roughness={0.24} />
            </mesh>
            {/* Warm golden museum vitrine ceiling light strip */}
            <mesh position={[0, 2.54, 0]}>
              <boxGeometry args={[1.1, 0.02, 0.4]} />
              <meshStandardMaterial color="#F8E7C8" emissive="#E2BE84" emissiveIntensity={1.9} />
            </mesh>

            <FramedStudioStand
              product={prod}
              position={[0, 1.07, 0]}
              scale={1.18}
              onSelect={onSelect}
              onHover={onHover}
            />
          </group>
        )
      })}
    </group>
  )
}
