import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import helvetikerBold from 'three/examples/fonts/helvetiker_bold.typeface.json'
import BRAND from '../config/brand'

function hasWebGLSupport() {
  try {
    const c = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/**
 * Interactive 3D Cobalt-Blue "NOVORA" Extruded Architectural Wordmark Sculpture
 * - Refined extrusion + subtle chamfer bevels
 * - Cursor-responsive subtle perspective tilt
 * - Right-click drag, left-drag, and touch-drag smooth inertia rotation
 * - Gentle spring return to resting orientation on release
 * - Continuous scroll-driven perspective tilt (0 -> 60% scroll progress)
 */
function NovoraSculptureMesh({ dragStateRef, scrollProgressRef, reducedMotion }) {
  const groupRef = useRef(null)
  const rotRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 })

  const { geometry, materials } = useMemo(() => {
    const loader = new FontLoader()
    const font = loader.parse(helvetikerBold)
    const geo = new TextGeometry(BRAND.wordmark, {
      font,
      size: 1.55,
      depth: 0.42,
      curveSegments: 16,
      bevelEnabled: true,
      bevelThickness: 0.048,
      bevelSize: 0.032,
      bevelSegments: 5
    })
    geo.computeBoundingBox()
    const bb = geo.boundingBox
    const cx = (bb.min.x + bb.max.x) / 2
    const cy = (bb.min.y + bb.max.y) / 2
    const cz = (bb.min.z + bb.max.z) / 2
    geo.translate(-cx, -cy, -cz)
    geo.computeVertexNormals()

    // Satin Cobalt-Blue Face (#1F3FB0) + slightly deeper cobalt-indigo extruded bevel wall
    const frontMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1F3FB0'),
      roughness: 0.28,
      metalness: 0.18
    })
    const sideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#142C84'),
      roughness: 0.36,
      metalness: 0.26
    })
    return { geometry: geo, materials: [frontMat, sideMat] }
  }, [])

  useEffect(() => {
    return () => {
      geometry.dispose()
      materials.forEach((m) => m.dispose())
    }
  }, [geometry, materials])

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta)
    const g = groupRef.current
    if (!g) return

    const drag = dragStateRef.current
    const sp = scrollProgressRef.current

    // Target angles: pointer perspective when idle, drag offset when dragging, gentle scroll pitch
    const idleFloat = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.15) * 0.055
    const targetY = drag.isDragging ? drag.targetY : drag.pointerX * 0.22
    const targetX = drag.isDragging ? drag.targetX : -drag.pointerY * 0.14 - sp * 0.38

    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * (drag.isDragging ? 14 : 4.8))
    rotRef.current.y += (targetY - rotRef.current.y) * k
    rotRef.current.x += (targetX - rotRef.current.x) * k

    g.rotation.y = rotRef.current.y
    g.rotation.x = rotRef.current.x
    g.position.y = idleFloat + sp * 0.45
  })

  return (
    <group ref={groupRef} position={[0, 0.12, 0]}>
      <mesh geometry={geometry} material={materials} castShadow receiveShadow />
    </group>
  )
}

function ResponsiveHeroCamera() {
  const { camera, size } = useThree()
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height)
    const vFovRad = ((camera.fov || 31) * Math.PI) / 180
    // Exact horizontal framing formula so full ~8.6-unit "NOVORA" wordmark ALWAYS fits cleanly inside viewport
    const neededZ = (8.6 / 2) / (Math.tan(vFovRad / 2) * Math.max(0.45, aspect)) * 1.18
    const targetZ = Math.max(7.6, Math.min(20, neededZ))
    camera.position.set(0, 0.08, targetZ)
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])
  return null
}

export default function NovoraBrandHero({
  scrollProgress = 0,
  onScrollToArchive,
  onCursorChange,
  visible = true
}) {
  const [webglOk] = useState(() => hasWebGLSupport())
  const [reducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )

  const scrollProgressRef = useRef(scrollProgress)
  scrollProgressRef.current = scrollProgress

  const dragStateRef = useRef({
    isDragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    targetX: 0,
    targetY: 0,
    pointerX: 0,
    pointerY: 0
  })

  const handlePointerDown = (e) => {
    // Support right-click drag (button 2), left-drag (button 0), and touch drag
    if (e.button !== 0 && e.button !== 2 && e.pointerType === 'mouse') return
    dragStateRef.current.isDragging = true
    dragStateRef.current.pointerId = e.pointerId
    dragStateRef.current.lastX = e.clientX
    dragStateRef.current.lastY = e.clientY
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // ignore synthetic events
    }
    onCursorChange?.('open', 'ROTATE 3D')
  }

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    dragStateRef.current.pointerX = Math.max(-1, Math.min(1, nx))
    dragStateRef.current.pointerY = Math.max(-1, Math.min(1, ny))

    if (dragStateRef.current.isDragging) {
      const dx = e.clientX - dragStateRef.current.lastX
      const dy = e.clientY - dragStateRef.current.lastY
      dragStateRef.current.lastX = e.clientX
      dragStateRef.current.lastY = e.clientY
      dragStateRef.current.targetY = Math.max(-0.95, Math.min(0.95, dragStateRef.current.targetY + dx * 0.0085))
      dragStateRef.current.targetX = Math.max(-0.48, Math.min(0.48, dragStateRef.current.targetX + dy * 0.0065))
    }
  }

  const endDrag = () => {
    if (!dragStateRef.current.isDragging) return
    dragStateRef.current.isDragging = false
    dragStateRef.current.targetX = 0
    dragStateRef.current.targetY = 0
    onCursorChange?.('normal', 'EXPLORE')
  }

  // Scroll-driven spatial transform: 0-25% perspective response, 25-60% lift & scale-out via mask
  const p = Math.max(0, Math.min(1, scrollProgress))
  const risePhase = Math.max(0, Math.min(1, (p - 0.08) / 0.50))
  const scale = 1 - risePhase * 0.30
  const translateY = -risePhase * 34
  const clipBottom = Math.max(0, (p - 0.44) / 0.28) * 100
  const identityShift = -Math.min(1, p / 0.40) * 38

  return (
    <section
      className="nv-hero-layer"
      aria-label="NOVORA 3D Product Archive Opening"
      style={{
        transform: `translate3d(0, ${translateY.toFixed(2)}vh, 0) scale(${scale.toFixed(3)})`,
        clipPath: clipBottom > 0 ? `inset(0px 0px ${Math.min(100, clipBottom).toFixed(1)}% 0px)` : 'none',
        pointerEvents: p > 0.55 ? 'none' : 'auto',
        visibility: p > 0.78 ? 'hidden' : 'visible'
      }}
    >
      <div
        className="nv-hero-canvas-wrap"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={() => onCursorChange?.('open', 'DRAG 3D')}
        onPointerLeave={() => {
          dragStateRef.current.pointerX = 0
          dragStateRef.current.pointerY = 0
          endDrag()
          onCursorChange?.('normal', 'EXPLORE')
        }}
        role="img"
        aria-label="Interactive 3D cobalt NOVORA wordmark sculpture. Drag or right-drag to rotate."
      >
        {webglOk && visible ? (
          <Canvas
            dpr={[1, 1.8]}
            camera={{ position: [0, 0.08, 7.6], fov: 31 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            style={{ width: '100%', height: '100%', background: 'transparent' }}
          >
            <ambientLight intensity={0.78} color="#F3F0EA" />
            <directionalLight position={[4.5, 6.2, 6.8]} intensity={1.85} color="#FFFBF4" />
            <directionalLight position={[-5.2, 2.4, 3.8]} intensity={0.75} color="#DCE4FF" />
            <directionalLight position={[0, -3.2, 4.2]} intensity={0.35} color="#ECE8E0" />
            <Environment resolution={128}>
              <Lightformer form="rect" intensity={1.8} position={[0, 4, 4]} scale={[10, 3, 1]} color="#FFFFFF" />
              <Lightformer form="rect" intensity={0.9} position={[-6, 1, 2]} scale={[4, 6, 1]} color="#E8EEFF" />
              <Lightformer form="rect" intensity={0.7} position={[6, -1, 2]} scale={[4, 5, 1]} color="#F3ECE0" />
            </Environment>
            <Suspense fallback={null}>
              <ResponsiveHeroCamera />
              <NovoraSculptureMesh
                dragStateRef={dragStateRef}
                scrollProgressRef={scrollProgressRef}
                reducedMotion={reducedMotion}
              />
            </Suspense>
            <ContactShadows
              position={[0, -1.22, 0]}
              opacity={0.34 - p * 0.14}
              scale={13.5}
              blur={2.4}
              far={3.8}
              color="#141824"
            />
          </Canvas>
        ) : (
          <div className="nv-hero-fallback">{BRAND.wordmark}</div>
        )}
      </div>

      <div
        className="nv-hero-identity"
        style={{ transform: `translate3d(0, ${identityShift.toFixed(1)}px, 0)` }}
      >
        <span className="nv-hero-subtitle">{BRAND.descriptor}</span>
        <span className="nv-hero-rule" aria-hidden="true" />
        <p className="nv-hero-tagline">{BRAND.tagline}</p>
        <span className="nv-hero-hint">Right-drag or drag wordmark to inspect · 9 Collections · 36 Real Objects</span>
      </div>

      <button
        type="button"
        className="nv-scroll-cue nv-lbl"
        onClick={onScrollToArchive}
        style={{
          transform: `translateX(-50%) translateY(${(p * 32).toFixed(1)}px)`,
          opacity: Math.max(0, 1 - p * 3.4)
        }}
      >
        <span>Scroll to Explore</span>
        <span className="nv-scroll-stem" aria-hidden="true" />
      </button>
    </section>
  )
}
