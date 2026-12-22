import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import WebGLErrorBoundary, { detectWebGLSupport } from '../components/three/WebGLErrorBoundary'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import helvetikerBold from 'three/examples/fonts/helvetiker_bold.typeface.json'
import BRAND from '../config/brand'

/**
 * Interactive 3D Cobalt-Blue "NEST" Extruded Architectural Wordmark Sculpture
 * - Zero React re-renders during scroll (reads scrollRef directly inside useFrame!)
 * - Single-baked ContactShadows (frames={1}) eliminating 60fps shadow-map scroll jank!
 * - Smooth right-click drag, left-drag, and touch inertia rotation + spring return
 */
function NestSculptureMesh({ dragStateRef, scrollRef, reducedMotion, paused }) {
  const groupRef = useRef(null)
  const rotRef = useRef({ x: 0, y: 0 })

  const { geometry, materials, wordWidth } = useMemo(() => {
    const loader = new FontLoader()
    const font = loader.parse(helvetikerBold)
    const geo = new TextGeometry(BRAND.wordmark, {
      font,
      size: 1.85,
      depth: 0.46,
      curveSegments: 14,
      bevelEnabled: true,
      bevelThickness: 0.052,
      bevelSize: 0.036,
      bevelSegments: 4
    })
    geo.computeBoundingBox()
    const bb = geo.boundingBox
    const cx = (bb.min.x + bb.max.x) / 2
    const cy = (bb.min.y + bb.max.y) / 2
    const cz = (bb.min.z + bb.max.z) / 2
    geo.translate(-cx, -cy, -cz)
    geo.computeVertexNormals()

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
    return { geometry: geo, materials: [frontMat, sideMat], wordWidth: bb.max.x - bb.min.x }
  }, [])

  const { camera, size } = useThree()
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height)
    const vFovRad = ((camera.fov || 31) * Math.PI) / 180
    const neededZ = (Math.max(5.8, wordWidth) / 2) / (Math.tan(vFovRad / 2) * Math.max(0.45, aspect)) * 1.28
    const targetZ = Math.max(6.8, Math.min(18, neededZ))
    camera.position.set(0, 0.08, targetZ)
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height, wordWidth])

  useEffect(() => {
    return () => {
      geometry.dispose()
      materials.forEach((m) => m.dispose())
    }
  }, [geometry, materials])

  useFrame((state, delta) => {
    const g = groupRef.current
    if (!g || paused) return
    const sp = scrollRef?.current?.smooth ?? 0
    if (sp > 0.88) return

    const dt = Math.min(0.05, delta)
    const drag = dragStateRef.current

    const idleFloat = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.1) * 0.05
    const targetY = drag.isDragging ? drag.targetY : drag.pointerX * 0.22
    const targetX = drag.isDragging ? drag.targetX : -drag.pointerY * 0.14 - sp * 0.34

    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * (drag.isDragging ? 14 : 5.2))
    rotRef.current.y += (targetY - rotRef.current.y) * k
    rotRef.current.x += (targetX - rotRef.current.x) * k

    g.rotation.y = rotRef.current.y
    g.rotation.x = rotRef.current.x
    g.position.y = idleFloat + sp * 0.38
  })

  return (
    <group ref={groupRef} position={[0, 0.12, 0]}>
      <mesh geometry={geometry} material={materials} />
    </group>
  )
}

export default function NovoraBrandHero({
  scrollRef,
  onScrollToArchive,
  onCursorChange,
  paused = false
}) {
  const [webglOk] = useState(detectWebGLSupport)
  const [reducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )

  const sectionRef = useRef(null)
  const identityRef = useRef(null)
  const cueRef = useRef(null)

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

  // Direct GPU-composited transform + opacity updates (ZERO React re-renders & ZERO per-frame clip-path!)
  useEffect(() => {
    let rafId = 0
    const syncDom = () => {
      const p = Math.max(0, Math.min(1, scrollRef?.current?.smooth ?? 0))
      const sec = sectionRef.current
      if (sec) {
        const riseT = Math.max(0, Math.min(1, p / 0.68))
        const easeOut = 1 - Math.pow(1 - riseT, 2.2)
        const scale = 1 - easeOut * 0.18
        const ty = -easeOut * 28
        const op = Math.max(0, Math.min(1, 1 - Math.max(0, (p - 0.34) / 0.36)))
        sec.style.transform = `translate3d(0, ${ty.toFixed(2)}vh, 0) scale(${scale.toFixed(4)})`
        sec.style.opacity = op.toFixed(3)
        sec.style.pointerEvents = p > 0.52 ? 'none' : 'auto'
        sec.style.visibility = p > 0.76 ? 'hidden' : 'visible'
      }
      if (identityRef.current) {
        const idShift = -Math.min(1, p / 0.45) * 28
        identityRef.current.style.transform = `translate3d(0, ${idShift.toFixed(1)}px, 0)`
      }
      if (cueRef.current) {
        const cueOp = Math.max(0, 1 - p * 3.6)
        cueRef.current.style.transform = `translate3d(-50%, ${(p * 26).toFixed(1)}px, 0)`
        cueRef.current.style.opacity = cueOp.toFixed(3)
      }
      rafId = requestAnimationFrame(syncDom)
    }
    rafId = requestAnimationFrame(syncDom)
    return () => cancelAnimationFrame(rafId)
  }, [scrollRef])

  const handlePointerDown = (e) => {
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

  return (
    <section
      ref={sectionRef}
      className="nv-hero-layer"
      aria-label="NEST 3D Product Archive Opening"
      style={{ willChange: 'transform, opacity' }}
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
        aria-label="Interactive 3D cobalt NEST wordmark sculpture. Drag or right-drag to rotate."
      >
        {webglOk ? (
          <WebGLErrorBoundary fallback={<div className="nv-hero-fallback">{BRAND.wordmark}</div>}>
            <Canvas
              dpr={[1, 1.5]}
              camera={{ position: [0, 0.08, 7.2], fov: 31 }}
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
              style={{ width: '100%', height: '100%', background: 'transparent' }}
            >
              <ambientLight intensity={0.82} color="#F3F0EA" />
              <directionalLight position={[4.5, 6.2, 6.8]} intensity={1.85} color="#FFFBF4" />
              <directionalLight position={[-5.2, 2.4, 3.8]} intensity={0.78} color="#DCE4FF" />
              <directionalLight position={[0, -3.2, 4.2]} intensity={0.35} color="#ECE8E0" />
              <Environment resolution={64}>
                <Lightformer form="rect" intensity={1.8} position={[0, 4, 4]} scale={[10, 3, 1]} color="#FFFFFF" />
                <Lightformer form="rect" intensity={0.9} position={[-6, 1, 2]} scale={[4, 6, 1]} color="#E8EEFF" />
                <Lightformer form="rect" intensity={0.7} position={[6, -1, 2]} scale={[4, 5, 1]} color="#F3ECE0" />
              </Environment>
              <Suspense fallback={null}>
                <NestSculptureMesh
                  dragStateRef={dragStateRef}
                  scrollRef={scrollRef}
                  reducedMotion={reducedMotion}
                  paused={paused}
                />
              </Suspense>
              {/* frames={1} bakes soft shadow ONCE on mount — zero GPU lag during scroll! */}
              <ContactShadows
                frames={1}
                resolution={256}
                position={[0, -1.32, 0]}
                opacity={0.3}
                scale={12}
                blur={2.4}
                far={3.8}
                color="#141824"
              />
            </Canvas>
          </WebGLErrorBoundary>
        ) : (
          <div className="nv-hero-fallback">{BRAND.wordmark}</div>
        )}
      </div>

      <div ref={identityRef} className="nv-hero-identity" style={{ willChange: 'transform' }}>
        <span className="nv-hero-subtitle">{BRAND.descriptor}</span>
        <span className="nv-hero-rule" aria-hidden="true" />
        <p className="nv-hero-tagline">{BRAND.tagline}</p>
        <span className="nv-hero-hint">Drag to rotate · 9 Collections · 36 Real Objects</span>
      </div>

      <button
        ref={cueRef}
        type="button"
        className="nv-scroll-cue nv-lbl"
        onClick={onScrollToArchive}
        style={{ willChange: 'transform, opacity' }}
      >
        <span>Scroll to Explore</span>
        <span className="nv-scroll-stem" aria-hidden="true" />
      </button>
    </section>
  )
}
