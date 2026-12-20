import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei/core/ContactShadows'
import { Environment } from '@react-three/drei/core/Environment'
import { Lightformer } from '@react-three/drei/core/Lightformer'
import * as THREE from 'three'
import WebGLErrorBoundary, { usePrefersReducedMotion } from '../components/three/WebGLErrorBoundary'
import ShowroomCameraController from './CameraController'
import {
  CenterpieceSculpturalIsland,
  CurvedDemonstrationTable,
  GlassVitrineGallery,
  RecessedArchedAlcoveWall
} from './DisplayFixtures'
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
 * Main NOVORA 3D — Champagne Edition WebGL Showroom Canvas
 * Single WebGL context with layered natural skylight + studio lighting,
 * adaptive Low / Medium / High quality, right-click & left-drag rotation,
 * and full MongoDB product integration.
 */
export default function ChampagneShowroomCanvas({
  products = [],
  cameraTarget = 'entrance',
  targetVersion = 0,
  inspectProduct = null,
  inspectVariant = null,
  zoomOffset = 0,
  resetInspectSignal = 0,
  quality = 'high',
  mobile = false,
  instantCamera = false,
  onSelectProduct,
  onHoverProduct,
  onWaypointClick,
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

  // Map REAL MongoDB products onto the 3 distinct architectural display systems
  const { heroProduct, flanking3d, electronicsItems, computingItems, vitrineItems } = useMemo(() => {
    const with3d = products.filter((p) => p.model3d?.modelUrl)
    const hero =
      with3d.find((p) => p.model3d.modelUrl.includes('headphones')) || with3d[0] || products[0]
    const watch = with3d.find((p) => p.model3d.modelUrl.includes('smartwatch'))
    const speaker = with3d.find((p) => p.model3d.modelUrl.includes('speaker'))

    const electronics = products.filter((p) => p.category === 'Electronics')
    const computing = products.filter((p) => p.category === 'Laptops' || p.category === 'Mobiles')
    const lifestyle = products.filter((p) =>
      ['Kitchen', 'Gaming', 'Fashion', 'Home'].includes(p.category)
    )

    // Prioritize visually recognizable non-3D gallery showcases inside the 3 glass vitrines
    const vitrinePick = [
      lifestyle.find((p) => /espresso/i.test(p.title)) || lifestyle[0],
      lifestyle.find((p) => /playstation 5|dualsense/i.test(p.title)) || lifestyle[1],
      lifestyle.find((p) => /handbag|nike/i.test(p.title)) || lifestyle[2]
    ].filter(Boolean)

    return {
      heroProduct: hero,
      flanking3d: [watch, speaker].filter(Boolean),
      electronicsItems: (electronics.length ? electronics : products).slice(0, 6),
      computingItems: (computing.length ? computing : products).slice(0, 6),
      vitrineItems: vitrinePick.length ? vitrinePick : products.slice(0, 3)
    }
  }, [products])

  // Quality tier settings (Low / Medium / High) without changing Champagne design language
  const qualityConfig = useMemo(() => {
    if (quality === 'low') {
      return { dpr: [1, 1], shadows: false, shadowMap: 512, envRes: 64, contactShadows: false }
    }
    if (quality === 'medium') {
      return { dpr: [1, 1.25], shadows: true, shadowMap: 1024, envRes: 128, contactShadows: true }
    }
    return { dpr: [1, 1.5], shadows: true, shadowMap: 1536, envRes: 256, contactShadows: true }
  }, [quality])

  // Pointer controls: Right-click drag OR Left-drag / Touch-drag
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
      logoDragRef.current.targetY = THREE.MathUtils.clamp(logoDragRef.current.targetY + dx * 0.0085, -1.3, 1.3)
      logoDragRef.current.targetX = THREE.MathUtils.clamp(logoDragRef.current.targetX + dy * 0.0055, -0.38, 0.38)
    } else if (dragSessionRef.current.mode === 'inspect') {
      inspectDragRef.current.targetY += dx * 0.0105
      inspectDragRef.current.targetX = THREE.MathUtils.clamp(inspectDragRef.current.targetX + dy * 0.0065, -0.62, 0.62)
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

  const fallback = (
    <div style={{ padding: 48, textAlign: 'center', color: '#292622', background: '#F4F0E8', height: '100%' }}>
      <h2>NOVORA 3D — Champagne Edition</h2>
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
          camera={{ position: [0, 3.0, 18.0], fov: mobile ? 50 : 42, near: 0.1, far: 110 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05
          }}
        >
          {/* Warm Ivory Architectural Atmosphere (#F4F0E8) */}
          <color attach="background" args={['#EFEAE0']} />
          <fog attach="fog" args={['#EFEAE0', 26, 66]} />

          <FpsReporter onFpsSample={onFpsSample} />

          <ShowroomCameraController
            cameraTarget={cameraTarget}
            targetVersion={targetVersion}
            mobile={mobile}
            instant={instantCamera}
            zoomOffset={zoomOffset}
            freeLookRef={freeLookRef}
          />

          {/* === LAYERED NATURAL SKYLIGHT & STUDIO LIGHTING RIG === */}
          <ambientLight color="#FFFBF4" intensity={0.72} />
          <hemisphereLight args={['#FFFDF9', '#D6C9B6', 0.84]} />

          {/* Natural Skylight Key Sunbeam pouring diagonally through atrium */}
          <directionalLight
            position={[9, 15, 13]}
            intensity={1.55}
            color="#FFF8EC"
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

          {/* Subtle cool-ivory architectural fill balancing warm limestone shadows */}
          <directionalLight position={[-10, 7, -5]} intensity={0.58} color="#F7F3EB" />

          {/* Dedicated champagne entrance rim light catching brushed NOVORA wordmark bevels */}
          <pointLight position={[2.2, 5.4, 14.5]} intensity={1.8} distance={15} color="#FFF6E6" />
          <pointLight position={[-2.4, 4.2, 13.0]} intensity={1.1} distance={12} color="#EFE0C8" />

          {/* Procedural Architectural Environment Map (Zero External HDR Network Requests) */}
          <Environment resolution={qualityConfig.envRes}>
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#FFFDF8"
              position={[0, 8, 4]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[18, 12, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.5}
              color="#F5E8D3"
              position={[10, 4, 8]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[10, 6, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.2}
              color="#F8F5EE"
              position={[-10, 4, 4]}
              rotation={[0, Math.PI / 3, 0]}
              scale={[10, 6, 1]}
            />
          </Environment>

          {/* Double-Height Flagship Architecture */}
          <FlagshipArchitecture onWaypointClick={onWaypointClick} quality={quality} />

          {/* Redesigned Brushed Champagne Sculptural NOVORA Wordmark */}
          <NovoraSculpture
            position={[0, 4.1, 11.45]}
            scale={mobile ? 0.62 : 0.90}
            dragRotationRef={logoDragRef}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
          />

          {/* Centerpiece Sculptural Island & Studio Inspection Plinth */}
          <CenterpieceSculpturalIsland
            heroProduct={heroProduct}
            flankingProducts={flanking3d}
            inspectProduct={inspectProduct}
            inspectVariant={inspectVariant}
            isInspecting={cameraTarget === 'inspect'}
            inspectDragRef={inspectDragRef}
            reducedMotion={reducedMotion}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Fixture 1: Recessed Arched Limestone Wall Alcoves (Electronics & Audio) */}
          <RecessedArchedAlcoveWall
            products={electronicsItems}
            position={[-7.55, 0, -2.15]}
            rotation={[0, 0.50, 0]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Fixture 2: Curved Sculptural Limestone & Fluted-Oak Demo Table (Computing & Mobile) */}
          <CurvedDemonstrationTable
            products={computingItems}
            position={[5.8, 0, -1.5]}
            rotation={[0, -0.58, 0]}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />

          {/* Fixture 3: Architectural Bronze-Framed Glass Vitrines (Curated Gallery) */}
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
              opacity={0.28}
              scale={22}
              blur={2.4}
              far={7}
              color="#4A3D2F"
            />
          )}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
