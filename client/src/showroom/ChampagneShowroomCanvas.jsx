import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei/core/ContactShadows'
import { Environment } from '@react-three/drei/core/Environment'
import { Lightformer } from '@react-three/drei/core/Lightformer'
import { DepthOfField, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import WebGLErrorBoundary, { usePrefersReducedMotion } from '../components/three/WebGLErrorBoundary'
import ShowroomCameraController from './CameraController'
import {
  CurvedDemonstrationTable,
  GlassVitrineGallery,
  RecessedArchedAlcoveWall
} from './DisplayFixtures'
import FeaturedProductAnimator from './FeaturedProductAnimator'
import FlagshipArchitecture from './FlagshipArchitecture'
import NovoraSculpture from './NovoraSculpture'

/** Lightweight FPS sampler reporting real measured frame rate for performance verification */
function FpsReporter({ onFpsSample }) {
  const frames = useRef(0)
  const lastTime = useRef(performance.now())

  useFrame(() => {
    frames.current += 1
    const now = performance.now()
    if (now - lastTime.current >= 1000) {
      const fps = Math.round((frames.current * 1000) / (now - lastTime.current))
      window.__NOVORA_FPS = fps
      onFpsSample?.(fps)
      frames.current = 0
      lastTime.current = now
    }
  })
  return null
}

/**
 * Dynamic Cinematic Lighting Director (§5)
 * Smoothly lowers surrounding architectural lights when entering Product Inspection
 * so the selected object gleams in studio-photography isolation without black shadow crush.
 */
function CinematicLightingRig({ isInspecting, qualityConfig }) {
  const ambientRef = useRef()
  const hemiRef = useRef()
  const keyRef = useRef()
  const fillRef = useRef()

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const k = 1 - Math.exp(-dt * 6)
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(ambientRef.current.intensity, isInspecting ? 0.24 : 0.62, k)
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, isInspecting ? 0.28 : 0.72, k)
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.lerp(keyRef.current.intensity, isInspecting ? 0.65 : 1.55, k)
    }
    if (fillRef.current) {
      fillRef.current.intensity = THREE.MathUtils.lerp(fillRef.current.intensity, isInspecting ? 0.25 : 0.68, k)
    }
  })

  return (
    <>
      <ambientLight ref={ambientRef} color="#F2E6D5" intensity={0.62} />
      <hemisphereLight ref={hemiRef} args={['#F2E4CE', '#1F1B17', 0.72]} />

      {/* Warm Architectural Skylight Key Beam */}
      <directionalLight
        ref={keyRef}
        position={[9, 15, 13]}
        intensity={1.55}
        color="#F8E7CC"
        castShadow={qualityConfig.shadows}
        shadow-mapSize={[qualityConfig.shadowMap, qualityConfig.shadowMap]}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0004}
      />

      {/* Soft Graphite-Ivory Architectural Fill preventing black shadow crush */}
      <directionalLight ref={fillRef} position={[-10, 7, -5]} intensity={0.68} color="#DED3C2" />

      {/* Entrance Sculpture Golden Accent Wash */}
      <pointLight position={[2.4, 5.4, 14.5]} intensity={2.1} distance={16} color="#F4DCB4" />
      <pointLight position={[-2.6, 4.2, 13.0]} intensity={1.4} distance={14} color="#DFC292" />
    </>
  )
}

/**
 * Selective Camera-Based Optical Depth of Field (§8)
 * Active ONLY during Product Inspection on High & Medium tiers (zero cost while exploring!).
 * Dynamically focuses directly onto the selected product's 3D world center [0, 1.72, 1.4]
 * so the product stays razor-sharp while the dark showroom architecture falls into cinematic bokeh!
 */
function InspectionDepthOfField({ active, quality }) {
  if (!active || quality === 'low') return null
  const bokehScale = quality === 'high' ? 4.4 : 2.8
  return (
    <EffectComposer multisampling={quality === 'high' ? 4 : 0}>
      <DepthOfField
        target={[0, 1.72, 1.4]}
        focalLength={0.055}
        worldFocusRange={1.65}
        bokehScale={bokehScale}
        height={quality === 'high' ? 480 : 320}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.48} />
    </EffectComposer>
  )
}

/**
 * Main NOVORA 3D — Obsidian Gold WebGL Flagship Canvas
 */
export default function ChampagneShowroomCanvas({
  products = [],
  showcaseItems = [],
  cameraTarget = 'entrance',
  targetVersion = 0,
  inspectProduct = null,
  inspectVariant = null,
  inspectAngle = 'threeQuarter',
  zoomOffset = 0,
  resetInspectSignal = 0,
  quality = 'high',
  mobile = false,
  instantCamera = false,
  onSelectProduct,
  onHoverProduct,
  onWaypointClick,
  onInspectSettled,
  onFpsSample
}) {
  const reducedMotion = usePrefersReducedMotion()
  const pointerRef = useRef({ x: 0, y: 0 })
  const logoDragRef = useRef({ active: false, targetX: 0, targetY: 0 })
  const inspectDragRef = useRef({ active: false, targetX: 0, targetY: 0.62 })
  const freeLookRef = useRef({ dx: 0, dy: 0 })
  const dragSessionRef = useRef({ down: false, mode: null, lastX: 0, lastY: 0 })

  useEffect(() => {
    inspectDragRef.current = { active: false, targetX: 0, targetY: 0.62 }
  }, [resetInspectSignal, inspectProduct?._id])

  // Map REAL MongoDB products onto the exhibition island & 3 distinct architectural fixtures
  const { exhibitionLineup, electronicsItems, computingItems, vitrineItems } = useMemo(() => {
    const with3d = products.filter((p) => p.model3d?.modelUrl)
    // Prefer real backend featured-showcase lineup (order-verified Bestsellers + admin Featured)
    let lineup = showcaseItems.length ? showcaseItems : []
    if (lineup.length < 4 && with3d.length > 0) {
      const seen = new Set(lineup.map((p) => String(p._id || p.id)))
      for (const kind of ['headphones', 'laptop', 'smartphone', 'smartwatch', 'speaker']) {
        if (lineup.length >= 4) break
        const match = with3d.find((p) => !seen.has(String(p._id || p.id)) && p.model3d.modelUrl.includes(kind))
        if (match) {
          lineup = [...lineup, { ...match, showcaseBadge: 'Featured' }]
          seen.add(String(match._id || match.id))
        }
      }
    }

    const electronics = products.filter((p) => p.category === 'Electronics')
    const computing = products.filter((p) => p.category === 'Laptops' || p.category === 'Mobiles')
    const lifestyle = products.filter((p) => ['Kitchen', 'Gaming', 'Fashion', 'Home'].includes(p.category))

    const vitrinePick = [
      lifestyle.find((p) => /espresso/i.test(p.title)) || lifestyle[0],
      lifestyle.find((p) => /dualsense|playstation/i.test(p.title)) || lifestyle[1],
      lifestyle.find((p) => /nike|handbag/i.test(p.title)) || lifestyle[2]
    ].filter(Boolean)

    return {
      exhibitionLineup: lineup.slice(0, 4),
      electronicsItems: (electronics.length ? electronics : products).slice(0, 6),
      computingItems: (computing.length ? computing : products).slice(0, 6),
      vitrineItems: vitrinePick.length ? vitrinePick : products.slice(0, 3)
    }
  }, [products, showcaseItems])

  const qualityConfig = useMemo(() => {
    if (quality === 'low') {
      return { dpr: [1, 1], shadows: false, shadowMap: 512, envRes: 64, contactShadows: false }
    }
    if (quality === 'medium') {
      return { dpr: [1, 1.25], shadows: true, shadowMap: 1024, envRes: 128, contactShadows: true }
    }
    return { dpr: [1, 1.5], shadows: true, shadowMap: 1536, envRes: 256, contactShadows: true }
  }, [quality])

  const handlePointerDown = (e) => {
    const isRight = e.button === 2
    const isPrimary = e.button === 0 || e.pointerType === 'touch'
    if (!isRight && !isPrimary) return

    if (cameraTarget === 'entrance') {
      dragSessionRef.current = { down: true, mode: 'logo', lastX: e.clientX, lastY: e.clientY }
      logoDragRef.current.active = true
    } else if (cameraTarget === 'inspect') {
      dragSessionRef.current = { down: true, mode: 'inspect', lastX: e.clientX, lastY: e.clientY }
      inspectDragRef.current.active = true
    } else {
      dragSessionRef.current = { down: true, mode: 'look', lastX: e.clientX, lastY: e.clientY }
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

    if (dragSessionRef.current.mode === 'logo') {
      logoDragRef.current.targetY = THREE.MathUtils.clamp(logoDragRef.current.targetY + dx * 0.009, -1.3, 1.3)
      logoDragRef.current.targetX = THREE.MathUtils.clamp(logoDragRef.current.targetX + dy * 0.006, -0.38, 0.38)
    } else if (dragSessionRef.current.mode === 'inspect') {
      inspectDragRef.current.targetY += dx * 0.011
      inspectDragRef.current.targetX = THREE.MathUtils.clamp(inspectDragRef.current.targetX + dy * 0.0065, -0.65, 0.65)
    } else if (dragSessionRef.current.mode === 'look') {
      freeLookRef.current.dx += dx
      freeLookRef.current.dy += dy
    }
  }

  const endDrag = () => {
    dragSessionRef.current.down = false
    dragSessionRef.current.mode = null
    logoDragRef.current.active = false
    inspectDragRef.current.active = false
  }

  const isInspecting = cameraTarget === 'inspect'

  const fallback = (
    <div style={{ padding: 48, textAlign: 'center', color: '#E8E1D6', background: '#08090B', height: '100%' }}>
      <h2>NOVORA 3D — Obsidian Gold</h2>
      <p>Interactive 3D WebGL is unavailable on this browser. Switch to Classic Shopping Mode to browse all products.</p>
    </div>
  )

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div
        style={{ width: '100%', height: '100%', touchAction: 'none' }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        <Canvas
          shadows={qualityConfig.shadows}
          dpr={qualityConfig.dpr}
          camera={{ position: [0, 3.22, 20.4], fov: mobile ? 52 : 45, near: 0.1, far: 110 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12
          }}
        >
          {/* Obsidian Gold Dark Luxury Atmosphere (#08090B) */}
          <color attach="background" args={['#08090B']} />
          <fog attach="fog" args={['#08090B', 22, 58]} />

          <FpsReporter onFpsSample={onFpsSample} />

          <ShowroomCameraController
            cameraTarget={cameraTarget}
            targetVersion={targetVersion}
            inspectAngle={inspectAngle}
            inspectModelUrl={inspectProduct?.model3d?.modelUrl || ''}
            mobile={mobile}
            instant={instantCamera}
            zoomOffset={zoomOffset}
            freeLookRef={freeLookRef}
            reducedMotion={reducedMotion}
            onInspectSettled={onInspectSettled}
          />

          <CinematicLightingRig isInspecting={isInspecting} qualityConfig={qualityConfig} />

          {/* Procedural Dark Studio Champagne Reflection Map (Zero External HDRs) */}
          <Environment resolution={qualityConfig.envRes}>
            <Lightformer
              form="rect"
              intensity={2.6}
              color="#F8E7CB"
              position={[0, 8, 4]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[16, 10, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.9}
              color="#DFC08E"
              position={[10, 4, 8]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[10, 5, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.4}
              color="#EAE1D3"
              position={[-10, 4, 4]}
              rotation={[0, Math.PI / 3, 0]}
              scale={[10, 5, 1]}
            />
            <Lightformer
              form="ring"
              intensity={2.2}
              color="#E7C998"
              position={[0, 3.2, -9]}
              scale={[6, 6, 1]}
            />
          </Environment>

          {/* Double-Height Matte Obsidian Architecture */}
          <FlagshipArchitecture
            onWaypointClick={onWaypointClick}
            quality={quality}
            isInspecting={isInspecting}
          />

          {/* Sculpted Brushed Champagne-Gold 3D NOVORA Wordmark */}
          <NovoraSculpture
            position={[0, 4.1, 11.45]}
            scale={mobile ? 0.62 : 0.90}
            dragRotationRef={logoDragRef}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
          />

          {/* Dynamic Central Bestseller / Featured Exhibition Island & Studio Inspection Stage */}
          <FeaturedProductAnimator
            showcaseItems={exhibitionLineup}
            inspectProduct={inspectProduct}
            inspectVariant={inspectVariant}
            isInspecting={isInspecting}
            inspectDragRef={inspectDragRef}
            reducedMotion={reducedMotion}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Fixture 1: Recessed Arched Obsidian Wall Alcoves (Electronics & Audio) */}
          <RecessedArchedAlcoveWall
            products={electronicsItems}
            position={[-7.55, 0, -2.15]}
            rotation={[0, 0.50, 0]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Fixture 2: Capsule-Curved Smoked Walnut & Dark Basalt Demo Table (Computing & Mobile) */}
          <CurvedDemonstrationTable
            products={computingItems}
            position={[5.8, 0, -1.5]}
            rotation={[0, -0.58, 0]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Fixture 3: Bronze-Framed Smoked Glass Display Vitrines (Curated Lifestyle & Gaming) */}
          <GlassVitrineGallery
            products={vitrineItems}
            position={[0, 0, -9.2]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {qualityConfig.contactShadows && (
            <ContactShadows
              position={[0, 0.015, 1.4]}
              frames={2}
              opacity={0.55}
              scale={22}
              blur={2.2}
              far={7}
              color="#000000"
            />
          )}

          {/* Real Camera-Based Optical Depth of Field during Inspection (High/Med tiers) */}
          <InspectionDepthOfField active={isInspecting} quality={quality} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
