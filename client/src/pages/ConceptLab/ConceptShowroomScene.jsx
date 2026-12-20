import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Center } from '@react-three/drei/core/Center'
import { ContactShadows } from '@react-three/drei/core/ContactShadows'
import { Environment } from '@react-three/drei/core/Environment'
import { useGLTF } from '@react-three/drei/core/Gltf'
import { Lightformer } from '@react-three/drei/core/Lightformer'
import * as THREE from 'three'
import { formatCurrency } from '../../utils/currency'
import WebGLErrorBoundary, { usePrefersReducedMotion } from '../../components/three/WebGLErrorBoundary'
import InteractiveNovoraLogo from './InteractiveNovoraLogo'
import {
  createBasaltFloorTextures,
  createFlutedOakTexture,
  createProductDisplayCardTexture,
  createRibbedConcreteTexture,
  createRibbedObsidianTexture,
  createSignageTexture,
  createTerrazzoFloorTextures,
  createTravertineFloorTextures
} from './ProceduralTextures'

// Preload all 5 verified local Sculta GLBs when Concept Lab opens
const MODEL_PATHS = [
  '/models/headphones.glb',
  '/models/laptop.glb',
  '/models/smartphone.glb',
  '/models/smartwatch.glb',
  '/models/speaker.glb'
]
MODEL_PATHS.forEach((p) => {
  try {
    useGLTF.preload(p)
  } catch {
    // ignore preload errors
  }
})

/** Camera target keyframes for the 4 Phase A views */
const CAMERA_VIEWS = {
  entrance: { pos: [0, 2.65, 16.8], lookAt: [0, 2.75, 4.0] },
  showroom: { pos: [0, 3.15, 7.2], lookAt: [0, 1.55, -4.5] },
  rack: { pos: [-1.85, 2.05, 1.85], lookAt: [-5.75, 1.78, -2.1] },
  inspect: { pos: [0.95, 2.04, 4.1], lookAt: [0.95, 1.66, 1.0] }
}

/** Smoothly interpolates camera position and look-at between architectural viewpoints */
function CameraRig({ viewMode, mobile = false, instantCamera = false }) {
  const { camera } = useThree()
  const lookTarget = useRef(new THREE.Vector3(0, 2.75, 4.0))
  const desiredPos = useRef(new THREE.Vector3(0, 2.65, 16.8))
  const desiredLook = useRef(new THREE.Vector3(0, 2.75, 4.0))

  useEffect(() => {
    const preset = CAMERA_VIEWS[viewMode] || CAMERA_VIEWS.entrance
    const zPull = mobile ? (viewMode === 'entrance' ? 3.4 : viewMode === 'inspect' ? 0.65 : 1.9) : 0
    const xShift = mobile && viewMode === 'inspect' ? -0.95 : 0
    desiredPos.current.set(preset.pos[0] + xShift, preset.pos[1], preset.pos[2] + zPull)
    desiredLook.current.set(preset.lookAt[0] + xShift, preset.lookAt[1], preset.lookAt[2])

    if (instantCamera) {
      camera.position.copy(desiredPos.current)
      lookTarget.current.copy(desiredLook.current)
      camera.lookAt(lookTarget.current)
    }
  }, [viewMode, mobile, instantCamera, camera])

  useFrame((_, delta) => {
    if (instantCamera) {
      camera.position.copy(desiredPos.current)
      camera.lookAt(desiredLook.current)
      return
    }
    const dt = Math.min(delta, 0.05)
    camera.position.lerp(desiredPos.current, 1 - Math.exp(-dt * 5.2))
    lookTarget.current.lerp(desiredLook.current, 1 - Math.exp(-dt * 5.2))
    camera.lookAt(lookTarget.current)
  })

  return null
}

/** Displays a real Sculta GLB product model scaled to physical shelf/pedestal proportions */
function ProductGlbMesh({
  modelUrl,
  scale = 5.5,
  rotation = [0, 0, 0],
  variant = null,
  hover = false,
  spin = false,
  restOnSurface = true,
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
          if (variant && (child.material.name === 'primary_body' || child.material.name === 'accent_metal')) {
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
      const drag = dragRef.current
      if (!drag.active && spin && !reducedMotion) {
        drag.targetY += dt * 0.42
      }
      rotState.current.y = THREE.MathUtils.lerp(rotState.current.y, drag.targetY, dt * 8)
      rotState.current.x = THREE.MathUtils.lerp(
        rotState.current.x,
        THREE.MathUtils.clamp(drag.targetX, -0.7, 0.7),
        dt * 8
      )
      groupRef.current.rotation.y = rotState.current.y
      groupRef.current.rotation.x = rotState.current.x
    } else if (spin && !reducedMotion) {
      groupRef.current.rotation.y += dt * 0.35
    }

    const lift = hover ? 0.08 : 0
    const floatY = spin && !reducedMotion ? Math.sin(state.clock.elapsedTime * 1.6) * 0.035 : 0
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, lift + floatY, dt * 7)
  })

  return (
    <group ref={groupRef} rotation={rotation}>
      <Center top={restOnSurface}>
        <primitive object={cloned} scale={scale} />
      </Center>
    </group>
  )
}

/** Dimensional angled gallery display stand for non-3D MongoDB products */
function ProductGalleryPlaque({ product, theme, position = [0, 0, 0], onSelect, onHover }) {
  const [hovered, setHovered] = useState(false)

  const tex = useMemo(
    () =>
      createProductDisplayCardTexture({
        title: product.title || product.name,
        brand: product.brand,
        priceText: formatCurrency(product.price),
        category: product.category,
        imageUrl: product.image || product.images?.[0] || '',
        dark: theme.scene.darkCards,
        accent: theme.scene.trimColor
      }),
    [product.title, product.name, product.brand, product.price, product.category, product.image, product.images, theme]
  )

  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group
      position={position}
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
      {/* Weighted architectural plinth base */}
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.07, 0.32]} />
        <meshStandardMaterial
          color={theme.scene.rackFrameColor}
          metalness={0.7}
          roughness={0.32}
        />
      </mesh>
      {/* Brushed metal accent rail */}
      <mesh position={[0, 0.075, 0.14]} castShadow>
        <boxGeometry args={[0.68, 0.015, 0.02]} />
        <meshStandardMaterial
          color={theme.scene.trimColor}
          metalness={theme.scene.trimMetalness}
          roughness={theme.scene.trimRoughness}
        />
      </mesh>
      {/* Angled museum exhibition plaque */}
      <group position={[0, 0.44 + (hovered ? 0.03 : 0), -0.02]} rotation={[-0.14, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.78, 0.045]} />
          <meshStandardMaterial
            color={hovered ? theme.scene.trimColor : theme.scene.rackFrameColor}
            metalness={0.55}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <planeGeometry args={[0.63, 0.73]} />
          <meshStandardMaterial map={tex} roughness={0.42} metalness={0.05} />
        </mesh>
      </group>
    </group>
  )
}

/** Illuminated architectural multi-tier display rack holding real MongoDB products */
function ProductRackUnit({
  title,
  subtitle,
  products = [],
  theme,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onSelect,
  onHover
}) {
  const signTex = useMemo(
    () =>
      createSignageTexture({
        title,
        subtitle,
        bg: theme.scene.signBg,
        fg: theme.scene.signFg,
        accent: theme.scene.signAccent
      }),
    [title, subtitle, theme]
  )
  useEffect(() => () => signTex.dispose(), [signTex])

  const shelfYs = [0.68, 1.72]
  const slotXs = [-1.45, 0, 1.45]

  const getScaleForModel = (url = '') => {
    if (url.includes('laptop')) return 2.9
    if (url.includes('headphones')) return 4.3
    if (url.includes('speaker')) return 4.8
    if (url.includes('smartwatch')) return 6.2
    if (url.includes('smartphone')) return 5.5
    return 4.5
  }

  return (
    <group position={position} rotation={rotation}>
      {/* Base cabinetry plinth */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 0.68, 1.05]} />
        <meshStandardMaterial color={theme.scene.pedestalColor} roughness={0.42} metalness={0.08} />
      </mesh>
      {/* Recessed plinth shadow kickplate */}
      <mesh position={[0, 0.06, 0.04]}>
        <boxGeometry args={[4.48, 0.12, 0.96]} />
        <meshStandardMaterial color={theme.scene.rackFrameColor} roughness={0.6} metalness={0.4} />
      </mesh>

      {/* Architectural backing wall */}
      <mesh position={[0, 1.85, -0.48]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 3.05, 0.10]} />
        <meshStandardMaterial color={theme.scene.wallAccent} roughness={0.55} metalness={0.08} />
      </mesh>

      {/* 4 vertical architectural uprights */}
      {[-2.24, -0.75, 0.75, 2.24].map((x) => (
        <mesh key={x} position={[x, 1.78, 0.44]} castShadow>
          <boxGeometry args={[0.07, 3.22, 0.07]} />
          <meshStandardMaterial
            color={theme.scene.rackFrameColor}
            metalness={0.78}
            roughness={0.28}
          />
        </mesh>
      ))}

      {/* Metallic top header canopy + department signage */}
      <mesh position={[0, 3.42, 0]} castShadow>
        <boxGeometry args={[4.68, 0.56, 1.1]} />
        <meshStandardMaterial color={theme.scene.signBg} roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 3.42, 0.56]}>
        <planeGeometry args={[4.2, 0.44]} />
        <meshStandardMaterial map={signTex} roughness={0.35} metalness={0.05} />
      </mesh>

      {/* Shelving tiers + integrated LED wash strip */}
      {shelfYs.map((sy, idx) => (
        <group key={sy}>
          {idx > 0 && (
            <mesh position={[0, sy, 0]} castShadow receiveShadow>
              <boxGeometry args={[4.52, 0.09, 0.96]} />
              <meshStandardMaterial
                color={theme.scene.rackShelfColor}
                roughness={0.32}
                metalness={0.14}
              />
            </mesh>
          )}
          {/* Warm/cool linear shelf light bar */}
          <mesh position={[0, sy + 0.96, 0.36]}>
            <boxGeometry args={[4.3, 0.025, 0.04]} />
            <meshStandardMaterial
              color={theme.scene.shelfLightColor}
              emissive={theme.scene.shelfLightColor}
              emissiveIntensity={2.2}
            />
          </mesh>
        </group>
      ))}

      {/* Real MongoDB Products mounted physically on the shelves */}
      {products.slice(0, 6).map((prod, idx) => {
        const tier = idx < 3 ? 1 : 0 // Top shelf gets primary showcase items first
        const col = idx % 3
        const x = slotXs[col]
        const baseY = shelfYs[tier] + (tier === 0 ? 0.04 : 0.05)

        if (prod.model3d?.modelUrl) {
          return (
            <group
              key={prod._id || prod.id}
              position={[x, baseY, 0.02]}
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
              {/* Small display puck riser under 3D hardware */}
              <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.42, 0.46, 0.06, 32]} />
                <meshStandardMaterial
                  color={theme.scene.pedestalColor}
                  roughness={0.28}
                  metalness={0.18}
                />
              </mesh>
              <mesh position={[0, 0.062, 0]}>
                <cylinderGeometry args={[0.425, 0.425, 0.008, 32]} />
                <meshStandardMaterial
                  color={theme.scene.trimColor}
                  metalness={theme.scene.trimMetalness}
                  roughness={theme.scene.trimRoughness}
                />
              </mesh>
              <group position={[0, 0.068, 0]}>
                <Suspense fallback={null}>
                  <ProductGlbMesh
                    modelUrl={prod.model3d.modelUrl}
                    scale={getScaleForModel(prod.model3d.modelUrl)}
                    rotation={[0, col === 0 ? 0.35 : col === 2 ? -0.35 : 0.15, 0]}
                    variant={prod.model3d.variants?.[0] || null}
                    restOnSurface
                  />
                </Suspense>
              </group>
            </group>
          )
        }

        return (
          <ProductGalleryPlaque
            key={prod._id || prod.id}
            product={prod}
            theme={theme}
            position={[x, baseY, 0.02]}
            onSelect={onSelect}
            onHover={onHover}
          />
        )
      })}
    </group>
  )
}

/** Complete architectural shell that adapts structurally to each of the 3 concepts */
function ArchitecturalShell({ theme }) {
  const textures = useMemo(() => {
    const floor =
      theme.scene.floorKind === 'travertine'
        ? createTravertineFloorTextures().map
        : theme.scene.floorKind === 'basalt'
        ? createBasaltFloorTextures().map
        : createTerrazzoFloorTextures().map

    const wall =
      theme.scene.wallKind === 'oak'
        ? createFlutedOakTexture()
        : theme.scene.wallKind === 'obsidian'
        ? createRibbedObsidianTexture()
        : createRibbedConcreteTexture()

    return { floor, wall }
  }, [theme.scene.floorKind, theme.scene.wallKind])

  useEffect(() => {
    return () => {
      textures.floor.dispose()
      textures.wall.dispose()
    }
  }, [textures])

  return (
    <group>
      {/* Main architectural floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[28, 38]} />
        <meshStandardMaterial
          map={textures.floor}
          color={theme.scene.floorColor}
          roughness={theme.scene.floorRoughness}
          metalness={theme.scene.floorMetalness}
        />
      </mesh>

      {/* Recessed central promenade walkway + brass/copper/cobalt trim strips */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 2]} receiveShadow>
        <planeGeometry args={[4.4, 30]} />
        <meshStandardMaterial color={theme.scene.walkwayRunnerColor} roughness={0.38} metalness={0.08} />
      </mesh>
      {[-2.22, 2.22].map((x) => (
        <mesh key={x} position={[x, 0.012, 2]}>
          <boxGeometry args={[0.05, 0.012, 29.5]} />
          <meshStandardMaterial
            color={theme.scene.trimColor}
            metalness={theme.scene.trimMetalness}
            roughness={theme.scene.trimRoughness}
          />
        </mesh>
      ))}

      {/* Subtle architectural floor navigation rings (waypoint markers) */}
      {[12.2, 5.2, -3.4].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, z]}>
          <ringGeometry args={[0.38, 0.46, 36]} />
          <meshStandardMaterial
            color={theme.scene.trimColor}
            emissive={theme.scene.trimColor}
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* Left & right perimeter walls with real material texture */}
      {[-10.2, 10.2].map((x) => (
        <mesh key={x} position={[x, 3.6, -1.5]} receiveShadow>
          <boxGeometry args={[0.4, 7.2, 26]} />
          <meshStandardMaterial map={textures.wall} roughness={0.55} metalness={0.12} />
        </mesh>
      ))}

      {/* Rear flagship feature wall */}
      <mesh position={[0, 3.6, -12.6]} receiveShadow>
        <boxGeometry args={[20.8, 7.2, 0.45]} />
        <meshStandardMaterial map={textures.wall} roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Architectural colonnade pilasters along both sides */}
      {[-7.5, -2.5, 2.5, 7.5].map((z) => (
        <group key={z}>
          {[-9.6, 9.6].map((x) => (
            <group key={x} position={[x, 3.6, z]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.72, 7.2, 0.72]} />
                <meshStandardMaterial color={theme.scene.columnColor} roughness={0.38} metalness={0.1} />
              </mesh>
              <mesh position={[x < 0 ? 0.37 : -0.37, 0, 0]}>
                <boxGeometry args={[0.04, 6.9, 0.12]} />
                <meshStandardMaterial
                  color={theme.scene.trimColor}
                  metalness={theme.scene.trimMetalness}
                  roughness={theme.scene.trimRoughness}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Ceiling architecture — distinct per concept */}
      <mesh position={[0, 7.15, -1.5]}>
        <boxGeometry args={[21, 0.35, 26]} />
        <meshStandardMaterial color={theme.scene.ceilingColor} roughness={0.7} />
      </mesh>
      {[-8.5, -4.0, 0.5, 5.0].map((z) => (
        <group key={z} position={[0, 6.82, z]}>
          <mesh>
            <boxGeometry args={[18.8, 0.28, 0.55]} />
            <meshStandardMaterial color={theme.scene.columnColor} roughness={0.45} />
          </mesh>
          {/* Recessed architectural light trough */}
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[11.5, 0.04, 0.26]} />
            <meshStandardMaterial
              color={theme.scene.shelfLightColor}
              emissive={theme.scene.shelfLightColor}
              emissiveIntensity={theme.id === 'obsidian' ? 2.4 : 1.3}
            />
          </mesh>
        </group>
      ))}

      {/* === ENTRANCE PORTAL ARCHITECTURE (Z = +9.2) — UNIQUE PER CONCEPT === */}
      <group position={[0, 0, 9.2]}>
        {/* Left & Right Entrance Facade Wings */}
        {[-7.2, 7.2].map((x) => (
          <mesh key={x} position={[x, 3.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[6.2, 7.2, 0.65]} />
            <meshStandardMaterial map={textures.wall} roughness={0.5} metalness={0.12} />
          </mesh>
        ))}

        {/* Translucent architectural glass sidelights flanking the open doorway */}
        {[-3.65, 3.65].map((x) => (
          <group key={x} position={[x, 2.75, 0]}>
            <mesh>
              <boxGeometry args={[1.1, 5.5, 0.08]} />
              <meshPhysicalMaterial
                color={theme.scene.glassColor}
                transparent
                opacity={theme.scene.glassOpacity}
                roughness={0.08}
                metalness={0.1}
              />
            </mesh>
            <mesh position={[x < 0 ? 0.56 : -0.56, 0, 0]}>
              <boxGeometry args={[0.06, 5.5, 0.14]} />
              <meshStandardMaterial
                color={theme.scene.trimColor}
                metalness={theme.scene.trimMetalness}
                roughness={theme.scene.trimRoughness}
              />
            </mesh>
          </group>
        ))}

        {/* Top entrance lintel fascia */}
        <mesh position={[0, 6.25, 0]} castShadow>
          <boxGeometry args={[8.4, 1.9, 0.72]} />
          <meshStandardMaterial color={theme.scene.columnColor} roughness={0.38} metalness={0.1} />
        </mesh>

        {/* Concept-specific sculptural portal accent */}
        {theme.architecture === 'arched-pavilion' && (
          <group position={[0, 0, 0.36]}>
            {/* Sculpted brass-rimmed travertine arch supported on structural piers */}
            <mesh position={[0, 2.8, 0]} castShadow>
              <torusGeometry args={[3.25, 0.11, 16, 48, Math.PI]} />
              <meshStandardMaterial
                color={theme.scene.trimColor}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
            {[-3.25, 3.25].map((px) => (
              <mesh key={px} position={[px, 1.4, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.14, 0.18, 2.8, 20]} />
                <meshStandardMaterial
                  color={theme.scene.trimColor}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
            ))}
          </group>
        )}

        {theme.architecture === 'monolith-truss' && (
          <group position={[0, 0, 0.38]}>
            {/* Forged-copper light-framed monolith portal for Obsidian Atelier */}
            <mesh position={[0, 5.32, 0]}>
              <boxGeometry args={[6.4, 0.08, 0.12]} />
              <meshStandardMaterial
                color={theme.scene.trimColor}
                emissive={theme.scene.trimColor}
                emissiveIntensity={1.6}
              />
            </mesh>
            {[-3.16, 3.16].map((x) => (
              <mesh key={x} position={[x, 2.66, 0]}>
                <boxGeometry args={[0.08, 5.32, 0.12]} />
                <meshStandardMaterial
                  color={theme.scene.trimColor}
                  emissive={theme.scene.trimColor}
                  emissiveIntensity={1.2}
                />
              </mesh>
            ))}
          </group>
        )}

        {theme.architecture === 'cantilever-atrium' && (
          <group position={[0, 5.35, 1.1]}>
            {/* Cantilevered glass & brushed aluminum skylight canopy for Aero Atrium */}
            <mesh castShadow>
              <boxGeometry args={[9.2, 0.16, 2.4]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, -0.09, 1.12]}>
              <boxGeometry args={[9.2, 0.05, 0.08]} />
              <meshStandardMaterial
                color={theme.scene.trimColor}
                emissive={theme.scene.trimColor}
                emissiveIntensity={1.1}
              />
            </mesh>
          </group>
        )}
      </group>
    </group>
  )
}

/** Centerpiece Flagship Plinth + Dedicated Inspection Stage */
function CenterShowcaseIsland({
  theme,
  heroProduct,
  flankingProducts = [],
  inspectProduct,
  inspectVariant,
  viewMode,
  inspectDragRef,
  reducedMotion,
  onSelect,
  onHover
}) {
  const isInspect = viewMode === 'inspect'
  const activeProd = isInspect ? inspectProduct || heroProduct : heroProduct

  const modelUrl = activeProd?.model3d?.modelUrl || '/models/headphones.glb'
  const baseScale = modelUrl.includes('laptop')
    ? 4.4
    : modelUrl.includes('smartwatch')
    ? 9.2
    : modelUrl.includes('smartphone')
    ? 8.2
    : modelUrl.includes('speaker')
    ? 6.6
    : 6.4

  return (
    <group position={[0, 0, 1.0]}>
      {/* Main architectural stone/basalt/terrazzo centerpiece island */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.18, 1.32, 1.12, 48]} />
        <meshStandardMaterial color={theme.scene.pedestalColor} roughness={0.3} metalness={0.14} />
      </mesh>
      {/* Metallic inlaid top ring */}
      <mesh position={[0, 1.13, 0]}>
        <cylinderGeometry args={[1.19, 1.19, 0.035, 48]} />
        <meshStandardMaterial
          color={theme.scene.pedestalTopColor}
          metalness={theme.scene.trimMetalness}
          roughness={theme.scene.trimRoughness}
        />
      </mesh>
      {/* Subtle circular ambient halo on floor around plinth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <ringGeometry args={[1.45, 1.62, 48]} />
        <meshStandardMaterial
          color={theme.scene.trimColor}
          emissive={theme.scene.trimColor}
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Dedicated overhead spotlight ring illuminating centerpiece / inspected item */}
      <pointLight
        position={[0, 3.6, 1.2]}
        intensity={isInspect ? 3.2 : 1.8}
        distance={8}
        color={theme.scene.keyLightColor}
      />

      {/* Primary Hero / Inspected 3D Product seated physically on the plinth (slightly lifted in inspect mode) */}
      {activeProd && (
        <group
          position={[0, isInspect ? 1.24 : 1.15, 0]}
          onClick={(e) => {
            e.stopPropagation()
            onSelect?.(activeProd)
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            onHover?.(activeProd)
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            onHover?.(null)
            document.body.style.cursor = 'default'
          }}
        >
          <Suspense fallback={null}>
            <ProductGlbMesh
              modelUrl={modelUrl}
              scale={isInspect ? baseScale * 1.12 : baseScale}
              variant={isInspect ? inspectVariant : activeProd.model3d?.variants?.[0] || null}
              spin
              restOnSurface
              dragRef={isInspect ? inspectDragRef : null}
              reducedMotion={reducedMotion}
            />
          </Suspense>
        </group>
      )}

      {/* Flanking low architectural side pedestals (visible in showroom view) */}
      {!isInspect &&
        flankingProducts.slice(0, 2).map((prod, idx) => {
          const sx = idx === 0 ? -2.35 : 2.35
          const mUrl = prod.model3d?.modelUrl || '/models/smartwatch.glb'
          const sc = mUrl.includes('smartwatch') ? 7.2 : mUrl.includes('speaker') ? 5.2 : 5.6
          return (
            <group
              key={prod._id || prod.id}
              position={[sx, 0, -0.55]}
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
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.62, 0.68, 0.84, 36]} />
                <meshStandardMaterial color={theme.scene.pedestalColor} roughness={0.34} metalness={0.12} />
              </mesh>
              <mesh position={[0, 0.85, 0]}>
                <cylinderGeometry args={[0.63, 0.63, 0.025, 36]} />
                <meshStandardMaterial
                  color={theme.scene.trimColor}
                  metalness={theme.scene.trimMetalness}
                  roughness={theme.scene.trimRoughness}
                />
              </mesh>
              <group position={[0, 0.865, 0]}>
                <Suspense fallback={null}>
                  <ProductGlbMesh
                    modelUrl={mUrl}
                    scale={sc}
                    rotation={[0, idx === 0 ? 0.5 : -0.5, 0]}
                    variant={prod.model3d?.variants?.[0] || null}
                    restOnSurface
                  />
                </Suspense>
              </group>
            </group>
          )
        })}
    </group>
  )
}

export default function ConceptShowroomScene({
  theme,
  viewMode,
  products = [],
  inspectProduct,
  inspectVariant,
  onSelectProduct,
  onHoverProduct,
  mobile = false,
  instantCamera = false
}) {
  const reducedMotion = usePrefersReducedMotion()
  const pointerRef = useRef({ x: 0, y: 0 })
  const logoDragRef = useRef({ active: false, targetX: 0, targetY: 0 })
  const inspectDragRef = useRef({ active: false, targetX: 0, targetY: 0.35 })
  const dragSessionRef = useRef({ down: false, lastX: 0, lastY: 0 })

  // Partition REAL database products into physical racks (zero hardcoded catalog!)
  const { heroProduct, flanking3d, leftRackItems, rightRackItems, rearRackItems } = useMemo(() => {
    const with3d = products.filter((p) => p.model3d?.modelUrl)
    const hero =
      with3d.find((p) => p.model3d.modelUrl.includes('headphones')) || with3d[0] || products[0]
    const watch = with3d.find((p) => p.model3d.modelUrl.includes('smartwatch'))
    const speaker = with3d.find((p) => p.model3d.modelUrl.includes('speaker'))
    const flank = [watch, speaker].filter(Boolean)

    const electronics = products.filter((p) => p.category === 'Electronics')
    const laptopsMobiles = products.filter((p) => p.category === 'Laptops' || p.category === 'Mobiles')
    const lifestyle = products.filter(
      (p) => p.category === 'Fashion' || p.category === 'Home' || p.category === 'Gaming' || p.category === 'Kitchen'
    )

    return {
      heroProduct: hero,
      flanking3d: flank,
      leftRackItems: (electronics.length ? electronics : products).slice(0, 6),
      rightRackItems: (laptopsMobiles.length ? laptopsMobiles : products).slice(0, 6),
      rearRackItems: (lifestyle.length ? lifestyle : products).slice(0, 6)
    }
  }, [products])

  // Pointer handlers supporting right-click drag AND left-drag / touch-drag with smooth inertia
  const handlePointerDown = (e) => {
    if (viewMode !== 'entrance' && viewMode !== 'inspect') return
    if (e.button === 2 || e.button === 0 || e.pointerType === 'touch') {
      dragSessionRef.current = { down: true, lastX: e.clientX, lastY: e.clientY }
      if (viewMode === 'entrance') logoDragRef.current.active = true
      if (viewMode === 'inspect') inspectDragRef.current.active = true
    }
  }

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2

    if (!dragSessionRef.current.down) return
    const dx = e.clientX - dragSessionRef.current.lastX
    const dy = e.clientY - dragSessionRef.current.lastY
    dragSessionRef.current.lastX = e.clientX
    dragSessionRef.current.lastY = e.clientY

    if (viewMode === 'entrance') {
      logoDragRef.current.targetY = THREE.MathUtils.clamp(logoDragRef.current.targetY + dx * 0.0085, -1.25, 1.25)
      logoDragRef.current.targetX = THREE.MathUtils.clamp(logoDragRef.current.targetX + dy * 0.0055, -0.42, 0.42)
    } else if (viewMode === 'inspect') {
      inspectDragRef.current.targetY += dx * 0.011
      inspectDragRef.current.targetX = THREE.MathUtils.clamp(inspectDragRef.current.targetX + dy * 0.007, -0.65, 0.65)
    }
  }

  const endDrag = () => {
    dragSessionRef.current.down = false
    logoDragRef.current.active = false
    inspectDragRef.current.active = false
  }

  const fallback = (
    <div style={{ padding: 32, textAlign: 'center', color: theme.hud.ink }}>
      WebGL preview unavailable — Classic Shopping Mode remains accessible.
    </div>
  )

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div
        style={{ width: '100%', height: '100%', touchAction: 'none' }}
        onContextMenu={(e) => {
          // Suppress browser context menu ONLY inside the interactive 3D canvas
          e.preventDefault()
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 2.55, 16.4], fov: 44, near: 0.1, far: 100 }}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 1.08 }}
        >
          <color attach="background" args={[theme.scene.bg]} />
          <fog attach="fog" args={[theme.scene.fogColor, theme.scene.fogNear, theme.scene.fogFar]} />

          <CameraRig viewMode={viewMode} mobile={mobile} instantCamera={instantCamera} />

          {/* Architectural & Studio Lighting Rig */}
          <ambientLight color={theme.scene.ambientColor} intensity={theme.scene.ambientIntensity} />
          <hemisphereLight
            args={[theme.scene.hemiSky, theme.scene.hemiGround, theme.scene.hemiIntensity]}
          />
          <directionalLight
            position={[7, 11, 12]}
            intensity={theme.scene.keyLightIntensity}
            color={theme.scene.keyLightColor}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-near={1}
            shadow-camera-far={42}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={12}
            shadow-camera-bottom={-12}
            shadow-bias={-0.0005}
          />
          <directionalLight
            position={[-8, 6, -4]}
            intensity={theme.scene.fillLightIntensity}
            color={theme.scene.fillLightColor}
          />
          <pointLight
            position={[0, 4.8, 12.2]}
            intensity={theme.scene.rimLightIntensity * 1.4}
            distance={14}
            color={theme.scene.rimLightColor}
          />

          {/* Procedural Studio Environment Reflections (Zero External HDR Fetches) */}
          <Environment resolution={128}>
            <Lightformer
              form="rect"
              intensity={theme.id === 'obsidian' ? 1.8 : 2.6}
              color={theme.scene.keyLightColor}
              position={[0, 6, 4]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[14, 10, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.4}
              color={theme.scene.rimLightColor}
              position={[8, 3, 6]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[8, 5, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              color={theme.scene.fillLightColor}
              position={[-8, 3, 2]}
              rotation={[0, Math.PI / 3, 0]}
              scale={[8, 5, 1]}
            />
          </Environment>

          {/* Complete Architectural Showroom Structure */}
          <ArchitecturalShell theme={theme} />

          {/* Interactive 3D Beveled NOVORA 3D Brand Sculpture at Entrance */}
          <InteractiveNovoraLogo
            theme={theme}
            position={[0, 3.42, 10.6]}
            scale={0.76}
            dragRotationRef={logoDragRef}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
          />

          {/* Centerpiece Flagship Plinth + Inspection Platform */}
          <CenterShowcaseIsland
            theme={theme}
            heroProduct={heroProduct}
            flankingProducts={flanking3d}
            inspectProduct={inspectProduct}
            inspectVariant={inspectVariant}
            viewMode={viewMode}
            inspectDragRef={inspectDragRef}
            reducedMotion={reducedMotion}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Left Department Rack: Electronics & Audio */}
          <ProductRackUnit
            title="Electronics & Audio"
            subtitle="Interactive 3D & Studio Showcase"
            products={leftRackItems}
            theme={theme}
            position={[-5.9, 0, -2.1]}
            rotation={[0, 0.54, 0]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Right Department Rack: Laptops & Mobiles */}
          <ProductRackUnit
            title="Laptops & Mobiles"
            subtitle="360° Flagship Hardware"
            products={rightRackItems}
            theme={theme}
            position={[5.9, 0, -2.1]}
            rotation={[0, -0.54, 0]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Rear Department Showcase: Fashion, Home & Gaming */}
          <ProductRackUnit
            title="Fashion, Home & Gaming"
            subtitle="Curated Gallery Collection"
            products={rearRackItems}
            theme={theme}
            position={[0, 0, -9.2]}
            rotation={[0, 0, 0]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          <ContactShadows
            position={[0, 0.02, 1.0]}
            opacity={theme.id === 'obsidian' ? 0.55 : 0.34}
            scale={18}
            blur={2.2}
            far={6}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
