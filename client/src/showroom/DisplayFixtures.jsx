import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Center } from '@react-three/drei/core/Center'
import { useGLTF } from '@react-three/drei/core/Gltf'
import * as THREE from 'three'
import { formatCurrency } from '../utils/currency'
import {
  createChampagneSignTexture,
  createGalleryFrameTexture,
  createSelectiveFlutedOakTexture,
  createVenetianPlasterTexture
} from './ChampagneTextures'

// Preload all 5 upgraded Champagne Edition Sculta GLB assets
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

export function getDisplayScale(modelUrl = '', multiplier = 1) {
  let base = 4.6
  if (modelUrl.includes('laptop')) base = 2.8
  else if (modelUrl.includes('headphones')) base = 4.4
  else if (modelUrl.includes('speaker')) base = 4.9
  else if (modelUrl.includes('smartwatch')) base = 7.4
  else if (modelUrl.includes('smartphone')) base = 5.6
  return base * multiplier
}

/** Shared physically grounded 3D GLB product mesh (always sits 100% flush via <Center top>) */
export function ProductGlbItem({
  modelUrl,
  scale = 4.6,
  rotation = [0, 0, 0],
  variant = null,
  selected = false,
  hovered = false,
  spin = false,
  dragRef = null,
  reducedMotion = false
}) {
  const { scene } = useGLTF(modelUrl)
  const groupRef = useRef()
  const rotState = useRef({ x: 0, y: rotation[1] || 0 })

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
        if (child.material) {
          child.material = child.material.clone()
          // Harmonize any cool navy/blue fabric tones into warm acoustic charcoal
          if (child.material.color && child.material.color.b > child.material.color.r + 0.04) {
            child.material.color.set('#332E29')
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
        }
      }
    })
    return copy
  }, [scene, variant])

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

    if (dragRef?.current) {
      const d = dragRef.current
      if (!d.active && spin && !reducedMotion) {
        d.targetY += dt * 0.34
      }
      rotState.current.y = THREE.MathUtils.lerp(rotState.current.y, d.targetY, 1 - Math.exp(-dt * 8))
      rotState.current.x = THREE.MathUtils.lerp(
        rotState.current.x,
        THREE.MathUtils.clamp(d.targetX, -0.65, 0.65),
        1 - Math.exp(-dt * 8)
      )
      groupRef.current.rotation.y = rotState.current.y
      groupRef.current.rotation.x = rotState.current.x
    } else if (spin && !reducedMotion) {
      groupRef.current.rotation.y += dt * 0.28
    }

    const lift = hovered || selected ? 0.05 : 0
    const breath = spin && !reducedMotion ? Math.sin(state.clock.elapsedTime * 1.35) * 0.022 : 0
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      lift + breath,
      1 - Math.exp(-dt * 7)
    )
  })

  return (
    <group ref={groupRef} rotation={rotation}>
      <Center top>
        <primitive object={cloned} scale={scale} />
      </Center>
    </group>
  )
}

/** Refined Bronze-Framed Studio Gallery Stand for Non-3D Products (real /studio-assets/*.png) */
function FramedStudioStand({ product, position = [0, 0, 0], scale = 1, onSelect, onHover }) {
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
      {/* Chamfered honed limestone weighted base */}
      <mesh position={[0, 0.032, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.064, 0.30]} />
        <meshStandardMaterial color="#DED5C5" roughness={0.44} metalness={0.05} />
      </mesh>
      {/* Brushed champagne reveal bar */}
      <mesh position={[0, 0.068, 0.13]}>
        <boxGeometry args={[0.68, 0.012, 0.018]} />
        <meshStandardMaterial color="#B79B76" metalness={0.82} roughness={0.24} />
      </mesh>
      {/* Slim brushed-bronze architectural frame angled ergonomically back */}
      <group position={[0, 0.48 + (hovered ? 0.03 : 0), -0.02]} rotation={[-0.12, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.84, 0.036]} />
          <meshStandardMaterial
            color={hovered ? '#B79B76' : '#806448'}
            metalness={0.78}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.635, 0.795]} />
          <meshStandardMaterial map={tex} roughness={0.42} metalness={0.04} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * FIXTURE TYPE 1 — RECESSED ARCHED LIMESTONE WALL ALCOVES (Electronics & Audio Wing)
 * Built directly into sculpted limestone architecture with selective fluted-oak recessed backs,
 * thick rounded floating limestone shelves, champagne reveal rails, and concealed cove lights.
 */
export function RecessedArchedAlcoveWall({
  products = [],
  position = [-7.6, 0, -2.2],
  rotation = [0, 0.52, 0],
  onSelect,
  onHover
}) {
  const { plasterMap, flutedOakMap, signTex, archBayGeo } = useMemo(() => {
    const pMap = createVenetianPlasterTexture()
    const oak = createSelectiveFlutedOakTexture()
    const sign = createChampagneSignTexture({
      title: 'Electronics & Audio',
      subtitle: 'Recessed Acoustic Gallery · Live Catalog',
      dark: false
    })

    // Solid architectural wall block pierced with 3 semicircular arched niches!
    const wall = new THREE.Shape()
    wall.moveTo(-3.4, 0)
    wall.lineTo(3.4, 0)
    wall.lineTo(3.4, 4.75)
    wall.lineTo(-3.4, 4.75)
    wall.closePath()

    const nicheCenters = [-2.05, 0, 2.05]
    for (const cx of nicheCenters) {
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

    return { plasterMap: pMap, flutedOakMap: oak, signTex: sign, archBayGeo: geo }
  }, [])

  useEffect(() => {
    return () => {
      plasterMap.dispose()
      flutedOakMap.dispose()
      signTex.dispose()
      archBayGeo.dispose()
    }
  }, [plasterMap, flutedOakMap, signTex, archBayGeo])

  const nicheXs = [-2.05, 0, 2.05]
  const shelfYs = [0.80, 1.98]

  return (
    <group position={position} rotation={rotation}>
      {/* Sculpted limestone wall bay with 3 real arched alcoves */}
      <mesh geometry={archBayGeo} castShadow receiveShadow>
        <meshStandardMaterial map={plasterMap} color="#EAE1D3" roughness={0.60} />
      </mesh>

      {/* Selective natural fluted-oak backing panel ONLY behind the 3 recessed niches */}
      <mesh position={[0, 2.38, -0.40]} receiveShadow>
        <boxGeometry args={[6.4, 3.6, 0.08]} />
        <meshStandardMaterial map={flutedOakMap} color="#E6D8C3" roughness={0.62} />
      </mesh>

      {/* Recessed brushed-bronze plinth kick-base */}
      <mesh position={[0, 0.06, 0.05]}>
        <boxGeometry args={[6.65, 0.12, 0.72]} />
        <meshStandardMaterial color="#806448" metalness={0.75} roughness={0.32} />
      </mesh>

      {/* Refined Champagne Edition architectural department plaque proudly mounted above the arches */}
      <mesh position={[0, 4.26, 0.422]}>
        <boxGeometry args={[4.02, 0.72, 0.032]} />
        <meshStandardMaterial color="#DED5C5" roughness={0.42} />
      </mesh>
      <mesh position={[0, 4.26, 0.442]}>
        <planeGeometry args={[3.92, 0.64]} />
        <meshStandardMaterial map={signTex} roughness={0.38} metalness={0.04} />
      </mesh>

      {/* Per-niche champagne arch trim, floating limestone shelf, and warm cove light */}
      {nicheXs.map((cx, colIdx) => (
        <group key={cx}>
          {/* Champagne metallic half-arch accent */}
          <mesh position={[cx, 2.95, 0.395]}>
            <torusGeometry args={[0.84, 0.022, 12, 32, Math.PI]} />
            <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
          </mesh>

          {/* Upper floating limestone shelf inside niche */}
          <mesh position={[cx, shelfYs[1], 0.02]} castShadow receiveShadow>
            <boxGeometry args={[1.64, 0.09, 0.74]} />
            <meshStandardMaterial color="#F0E9DD" roughness={0.38} />
          </mesh>
          <mesh position={[cx, shelfYs[1], 0.395]}>
            <boxGeometry args={[1.64, 0.024, 0.018]} />
            <meshStandardMaterial color="#B79B76" metalness={0.82} roughness={0.24} />
          </mesh>

          {/* Concealed warm LED architectural shelf cove lights */}
          {[1.92, 3.35].map((ly) => (
            <mesh key={ly} position={[cx, ly, 0.24]}>
              <boxGeometry args={[1.22, 0.02, 0.03]} />
              <meshStandardMaterial
                color="#FFF6E6"
                emissive="#FFEED2"
                emissiveIntensity={1.65}
              />
            </mesh>
          ))}

          {/* Products on upper & lower shelf of each arched niche */}
          {[1, 0].map((tierIdx) => {
            const prodIdx = tierIdx === 1 ? colIdx : colIdx + 3
            const prod = products[prodIdx]
            if (!prod) return null
            const yBase = shelfYs[tierIdx] + (tierIdx === 1 ? 0.048 : 0.005)

            if (prod.model3d?.modelUrl) {
              return (
                <group
                  key={prod._id || prod.id}
                  position={[cx, yBase, 0.06]}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelect?.(prod)
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation()
                    onHover?.(prod)
                    document.body.style.cursor = 'pointer'
                  }}
                  onPointerOut={() => {
                    onHover?.(null)
                    document.body.style.cursor = 'default'
                  }}
                >
                  {/* Chamfered limestone & champagne riser puck */}
                  <mesh position={[0, 0.032, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.38, 0.42, 0.064, 36]} />
                    <meshStandardMaterial color="#DED5C5" roughness={0.38} />
                  </mesh>
                  <mesh position={[0, 0.066, 0]}>
                    <cylinderGeometry args={[0.385, 0.385, 0.008, 36]} />
                    <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
                  </mesh>
                  <group position={[0, 0.072, 0]}>
                    <Suspense fallback={null}>
                      <ProductGlbItem
                        modelUrl={prod.model3d.modelUrl}
                        scale={getDisplayScale(prod.model3d.modelUrl, 0.94)}
                        rotation={[0, colIdx === 0 ? 0.38 : colIdx === 2 ? -0.38 : 0.14, 0]}
                        variant={prod.model3d.variants?.[0] || null}
                      />
                    </Suspense>
                  </group>
                </group>
              )
            }

            return (
              <FramedStudioStand
                key={prod._id || prod.id}
                product={prod}
                position={[cx, yBase, 0.06]}
                scale={0.95}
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
 * FIXTURE TYPE 2 — CURVED SCULPTURAL LIMESTONE & FLUTED-OAK DEMONSTRATION TABLE
 * (Computing & Mobile Wing — Right Side)
 * Completely distinct from the wall alcoves: sweeping capsule-curved travertine demo island
 * with selective fluted-oak apron, stepped limestone pads, and cantilevered champagne header blade.
 */
export function CurvedDemonstrationTable({
  products = [],
  position = [5.8, 0, -1.5],
  rotation = [0, -0.58, 0],
  onSelect,
  onHover
}) {
  const { flutedOakMap, signTex } = useMemo(() => {
    const oak = createSelectiveFlutedOakTexture()
    const sign = createChampagneSignTexture({
      title: 'Computing & Mobile',
      subtitle: 'Interactive Demonstration Table',
      dark: false
    })
    return { flutedOakMap: oak, signTex: sign }
  }, [])

  useEffect(() => {
    return () => {
      flutedOakMap.dispose()
      signTex.dispose()
    }
  }, [flutedOakMap, signTex])

  // 6 ergonomic positions across the curved limestone demonstration counter
  const slots = [
    { pos: [-1.75, 0.96, 0.20], rot: 0.22 },
    { pos: [-0.58, 0.96, 0.25], rot: 0.08 },
    { pos: [0.58, 0.96, 0.25], rot: -0.08 },
    { pos: [1.75, 0.96, 0.20], rot: -0.22 },
    { pos: [-1.12, 1.12, -0.44], rot: 0.15 },
    { pos: [1.12, 1.12, -0.44], rot: -0.15 }
  ]

  return (
    <group position={position} rotation={rotation}>
      {/* Sculpted capsule-ended base body with selective fluted-oak wrap */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.80, 1.56]} />
        <meshStandardMaterial map={flutedOakMap} color="#DFD0BA" roughness={0.62} />
      </mesh>
      {[-1.8, 1.8].map((ex) => (
        <mesh key={ex} position={[ex, 0.44, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.78, 0.78, 0.80, 36]} />
          <meshStandardMaterial map={flutedOakMap} color="#DFD0BA" roughness={0.62} />
        </mesh>
      ))}

      {/* Recessed brushed-bronze floating shadow kickplate */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[3.5, 0.10, 1.38]} />
        <meshStandardMaterial color="#806448" metalness={0.78} roughness={0.30} />
      </mesh>
      {[-1.75, 1.75].map((ex) => (
        <mesh key={`k-${ex}`} position={[ex, 0.05, 0]}>
          <cylinderGeometry args={[0.69, 0.69, 0.10, 32]} />
          <meshStandardMaterial color="#806448" metalness={0.78} roughness={0.30} />
        </mesh>
      ))}

      {/* Honed warm-ivory limestone slab tabletop with rounded capsule ends */}
      <mesh position={[0, 0.90, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.72, 0.12, 1.72]} />
        <meshStandardMaterial color="#F2ECE2" roughness={0.32} metalness={0.04} />
      </mesh>
      {[-1.86, 1.86].map((ex) => (
        <mesh key={`t-${ex}`} position={[ex, 0.90, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.86, 0.86, 0.12, 36]} />
          <meshStandardMaterial color="#F2ECE2" roughness={0.32} metalness={0.04} />
        </mesh>
      ))}

      {/* Brushed champagne tabletop edge reveal inlay */}
      <mesh position={[0, 0.84, 0]}>
        <boxGeometry args={[3.70, 0.025, 1.70]} />
        <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
      </mesh>

      {/* Rear elevated travertine presentation tier for upright devices */}
      <mesh position={[0, 1.04, -0.44]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.16, 0.52]} />
        <meshStandardMaterial color="#DED5C5" roughness={0.4} />
      </mesh>

      {/* Minimal suspended champagne-rod architectural signage blade above table */}
      {[-1.6, 1.6].map((rx) => (
        <mesh key={rx} position={[rx, 4.65, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 3.6, 12]} />
          <meshStandardMaterial color="#B79B76" metalness={0.85} roughness={0.24} />
        </mesh>
      ))}
      <group position={[0, 2.95, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.55, 0.64, 0.08]} />
          <meshStandardMaterial color="#DED5C5" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.044]}>
          <planeGeometry args={[3.45, 0.58]} />
          <meshStandardMaterial map={signTex} roughness={0.36} />
        </mesh>
      </group>

      {/* Real MongoDB Laptops & Smartphones seated cleanly on limestone pads */}
      {products.slice(0, 6).map((prod, idx) => {
        const slot = slots[idx]
        if (!slot) return null
        return (
          <group
            key={prod._id || prod.id}
            position={slot.pos}
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(prod)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover?.(prod)
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              onHover?.(null)
              document.body.style.cursor = 'default'
            }}
          >
            {/* Subtle recessed travertine pad */}
            <mesh position={[0, 0.016, 0]} receiveShadow>
              <cylinderGeometry args={[0.36, 0.39, 0.032, 32]} />
              <meshStandardMaterial color="#DED5C5" roughness={0.38} />
            </mesh>
            <group position={[0, 0.036, 0]}>
              {prod.model3d?.modelUrl ? (
                <Suspense fallback={null}>
                  <ProductGlbItem
                    modelUrl={prod.model3d.modelUrl}
                    scale={getDisplayScale(prod.model3d.modelUrl, 0.90)}
                    rotation={[0, slot.rot, 0]}
                    variant={prod.model3d.variants?.[idx % (prod.model3d.variants?.length || 1)] || null}
                  />
                </Suspense>
              ) : (
                <FramedStudioStand product={prod} scale={0.68} onSelect={onSelect} onHover={onHover} />
              )}
            </group>
          </group>
        )
      })}
    </group>
  )
}

/**
 * FIXTURE TYPE 3 — ARCHITECTURAL BRONZE-FRAMED GLASS DISPLAY VITRINES (Rear Curved Apse)
 * Museum-grade clear low-iron glass display cases on monolithic honed limestone pedestals.
 */
export function GlassVitrineGallery({ products = [], position = [0, 0, -9.2], onSelect, onHover }) {
  const signTex = useMemo(
    () =>
      createChampagneSignTexture({
        title: 'Curated Lifestyle & Gaming',
        subtitle: 'Architectural Glass Vitrine Gallery',
        dark: false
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
      {/* Floating architectural gallery header above vitrines */}
      <mesh position={[0, 3.85, -0.8]}>
        <planeGeometry args={[4.4, 0.78]} />
        <meshStandardMaterial map={signTex} roughness={0.38} />
      </mesh>

      {vitrinePositions.map((vp, idx) => {
        const prod = products[idx]
        if (!prod) return null
        return (
          <group key={prod._id || prod.id} position={vp.pos} rotation={[0, vp.rot, 0]}>
            {/* Monolithic honed limestone base */}
            <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.56, 1.04, 1.04]} />
              <meshStandardMaterial color="#E6DDD0" roughness={0.44} />
            </mesh>
            {/* Champagne collar reveal */}
            <mesh position={[0, 1.05, 0]}>
              <boxGeometry args={[1.58, 0.03, 1.06]} />
              <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
            </mesh>

            {/* Clear low-iron architectural glass vitrine hood */}
            <mesh position={[0, 1.82, 0]}>
              <boxGeometry args={[1.48, 1.50, 0.96]} />
              <meshPhysicalMaterial
                color="#FDFBF7"
                transparent
                opacity={0.18}
                roughness={0.06}
                metalness={0.05}
              />
            </mesh>

            {/* Slim brushed-bronze architectural corner frame posts & top cap */}
            {[
              [-0.74, -0.48],
              [0.74, -0.48],
              [-0.74, 0.48],
              [0.74, 0.48]
            ].map(([cx, cz]) => (
              <mesh key={`${cx}-${cz}`} position={[cx, 1.82, cz]}>
                <boxGeometry args={[0.026, 1.52, 0.026]} />
                <meshStandardMaterial color="#806448" metalness={0.82} roughness={0.28} />
              </mesh>
            ))}
            <mesh position={[0, 2.58, 0]}>
              <boxGeometry args={[1.52, 0.04, 1.0]} />
              <meshStandardMaterial color="#806448" metalness={0.82} roughness={0.28} />
            </mesh>
            {/* Concealed warm vitrine ceiling light strip */}
            <mesh position={[0, 2.54, 0]}>
              <boxGeometry args={[1.1, 0.02, 0.4]} />
              <meshStandardMaterial color="#FFF8EC" emissive="#FFEFD4" emissiveIntensity={1.5} />
            </mesh>

            {/* Product safely presented inside vitrine */}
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

/**
 * SCULPTURAL MULTI-TIER CENTERPIECE ISLAND & STUDIO INSPECTION PLINTH (X = 0, Z = +1.4)
 * Replaces the old plain brown cylinder with chamfered honed limestone + brushed champagne reveal.
 */
export function CenterpieceSculpturalIsland({
  heroProduct,
  flankingProducts = [],
  inspectProduct,
  inspectVariant,
  isInspecting = false,
  inspectDragRef,
  reducedMotion = false,
  onSelect,
  onHover
}) {
  const activeProd = isInspecting ? inspectProduct || heroProduct : heroProduct
  const has3d = Boolean(activeProd?.model3d?.modelUrl)

  return (
    <group position={[0, 0, 1.4]}>
      {/* Tier 1: Wide chamfered limestone architectural base step */}
      <mesh position={[0, 0.10, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.55, 1.66, 0.20, 64]} />
        <meshStandardMaterial color="#DED5C5" roughness={0.44} />
      </mesh>
      {/* Tier 2: Main monolithic honed ivory limestone column plinth */}
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.12, 1.24, 0.88, 64]} />
        <meshStandardMaterial color="#EFE8DC" roughness={0.34} metalness={0.04} />
      </mesh>
      {/* Recessed brushed-champagne floating shadow reveal collar */}
      <mesh position={[0, 1.08, 0]}>
        <cylinderGeometry args={[1.06, 1.06, 0.05, 64]} />
        <meshStandardMaterial color="#B79B76" metalness={0.86} roughness={0.22} />
      </mesh>
      {/* Tier 3: Honed soft-sand inspection tabletop slab with delicate bronze rim */}
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.18, 1.15, 0.09, 64]} />
        <meshStandardMaterial color="#F5F0E7" roughness={0.28} metalness={0.05} />
      </mesh>
      <mesh position={[0, 1.196, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.16, 0.014, 14, 64]} />
        <meshStandardMaterial color="#B79B76" metalness={0.86} roughness={0.22} />
      </mesh>

      {/* Dedicated studio inspection key & rim lights when inspecting */}
      <pointLight
        position={[0.6, 3.3, 1.6]}
        intensity={isInspecting ? 2.6 : 1.3}
        distance={7.5}
        color="#FFF8EC"
      />
      {isInspecting && (
        <pointLight position={[-1.4, 2.6, -1.2]} intensity={1.4} distance={6} color="#E6D2B5" />
      )}

      {/* Primary Hero OR Selected Inspected Product */}
      {activeProd && (
        <group
          position={[0, isInspecting ? 1.26 : 1.20, 0]}
          onClick={(e) => {
            e.stopPropagation()
            if (!isInspecting) onSelect?.(activeProd)
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            if (!isInspecting) {
              onHover?.(activeProd)
              document.body.style.cursor = 'pointer'
            }
          }}
          onPointerOut={() => {
            onHover?.(null)
            document.body.style.cursor = 'default'
          }}
        >
          {has3d ? (
            <Suspense fallback={null}>
              <ProductGlbItem
                modelUrl={activeProd.model3d.modelUrl}
                scale={getDisplayScale(activeProd.model3d.modelUrl, isInspecting ? 1.32 : 1.18)}
                variant={isInspecting ? inspectVariant : activeProd.model3d.variants?.[0] || null}
                spin
                selected={isInspecting}
                dragRef={isInspecting ? inspectDragRef : null}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          ) : (
            <FramedStudioStand
              product={activeProd}
              scale={isInspecting ? 1.28 : 1.05}
              onSelect={onSelect}
              onHover={onHover}
            />
          )}
        </group>
      )}

      {/* Asymmetric flanking stepped limestone pedestals (fade out cleanly during Inspection focus) */}
      {!isInspecting &&
        flankingProducts.slice(0, 2).map((prod, idx) => {
          const sx = idx === 0 ? -2.65 : 2.65
          const h = idx === 0 ? 0.84 : 0.72
          return (
            <group
              key={prod._id || prod.id}
              position={[sx, 0, -0.65]}
              onClick={(e) => {
                e.stopPropagation()
                onSelect?.(prod)
              }}
              onPointerOver={(e) => {
                e.stopPropagation()
                onHover?.(prod)
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                onHover?.(null)
                document.body.style.cursor = 'default'
              }}
            >
              <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.56, 0.64, h, 40]} />
                <meshStandardMaterial color="#EAE1D3" roughness={0.38} />
              </mesh>
              <mesh position={[0, h + 0.02, 0]}>
                <cylinderGeometry args={[0.58, 0.58, 0.032, 40]} />
                <meshStandardMaterial color="#F5F0E7" roughness={0.3} />
              </mesh>
              <mesh position={[0, h + 0.038, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.57, 0.012, 12, 40]} />
                <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
              </mesh>
              <group position={[0, h + 0.042, 0]}>
                <Suspense fallback={null}>
                  <ProductGlbItem
                    modelUrl={prod.model3d.modelUrl}
                    scale={getDisplayScale(prod.model3d.modelUrl, 0.96)}
                    rotation={[0, idx === 0 ? 0.55 : -0.45, 0]}
                    variant={prod.model3d.variants?.[0] || null}
                  />
                </Suspense>
              </group>
            </group>
          )
        })}
    </group>
  )
}
