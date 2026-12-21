import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  useGLTF
} from '@react-three/drei'
import * as THREE from 'three'

export const CAMERA_PRESETS = [
  { id: 'three_quarter', label: '3/4 Hero' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'detail', label: 'Detail' }
]

const COBALT_COLOR = new THREE.Color('#1F3FB0')
const PAPER_SHELL_COLOR = new THREE.Color('#F3F0EA')

/**
 * Generates crisp editorial OLED/Retina screen texture strictly for laptop, TV & smartphone displays.
 */
function createEditorialScreenTexture(isLandscape = true) {
  const canvas = document.createElement('canvas')
  canvas.width = isLandscape ? 1024 : 512
  canvas.height = isLandscape ? 640 : 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  grad.addColorStop(0, '#0D1633')
  grad.addColorStop(0.55, '#1F3FB0')
  grad.addColorStop(1, '#2D52CC')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = 'rgba(243, 240, 234, 0.22)'
  ctx.lineWidth = 2
  const cx = canvas.width / 2
  const cy = canvas.height / 2
  for (const r of [88, 158, 238, 318]) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(243, 240, 234, 0.14)'
  ctx.beginPath()
  ctx.moveTo(0, cy)
  ctx.lineTo(canvas.width, cy)
  ctx.moveTo(cx, 0)
  ctx.lineTo(cx, canvas.height)
  ctx.stroke()

  const orb = ctx.createRadialGradient(cx, cy * 0.85, 10, cx, cy * 0.85, 190)
  orb.addColorStop(0, 'rgba(243, 240, 234, 0.44)')
  orb.addColorStop(1, 'rgba(243, 240, 234, 0)')
  ctx.fillStyle = orb
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function getPresetVector(presetId, animationType) {
  const isPhone = animationType === 'phone_turn'
  const isLaptop = animationType === 'laptop_hinge'
  switch (presetId) {
    case 'front':
      return new THREE.Vector3(0, 0.12, 3.85)
    case 'back':
      return new THREE.Vector3(0, 0.12, -3.85)
    case 'left':
      return new THREE.Vector3(-3.85, 0.14, 0.01)
    case 'right':
      return new THREE.Vector3(3.85, 0.14, 0.01)
    case 'top':
      return new THREE.Vector3(0.01, 4.05, 0.35)
    case 'bottom':
      return new THREE.Vector3(0.01, -3.45, 0.85)
    case 'detail':
      return isPhone
        ? new THREE.Vector3(-1.35, 0.52, -2.05)
        : new THREE.Vector3(1.52, 0.68, 2.38)
    case 'three_quarter':
    default:
      if (isPhone) return new THREE.Vector3(-2.15, 0.72, -3.15)
      if (isLaptop) return new THREE.Vector3(2.45, 1.55, 3.35)
      return new THREE.Vector3(2.15, 0.92, 3.45)
  }
}

function ProductGLBMesh({
  modelUrl,
  animationType = 'turntable',
  category = '',
  variant,
  blueprintMode = false,
  showWireframe = false,
  showGrid = true,
  autoAnimate = true,
  isInteractingRef,
  reducedMotion,
  customScale = 1.0,
  customRotation = [0, 0, 0],
  onReady
}) {
  const { scene } = useGLTF(modelUrl)
  const rootRef = useRef(null)
  const bpProgressRef = useRef(blueprintMode ? 1 : 0)
  const gridMatRef = useRef(null)
  const cageMatRef = useRef(null)

  const wantsScreenTex =
    animationType === 'laptop_hinge' ||
    animationType === 'phone_turn' ||
    /tv|qled/i.test(category || '') ||
    /laptop|mobile/i.test(category || '')

  const screenTex = useMemo(
    () => (wantsScreenTex ? createEditorialScreenTexture(animationType !== 'phone_turn') : null),
    [wantsScreenTex, animationType]
  )

  const {
    clonedScene,
    normScale,
    centerOffset,
    bboxScaled,
    edgeLines,
    pivots,
    managedMaterials
  } = useMemo(() => {
    const clone = scene.clone(true)
    const box = new THREE.Box3().setFromObject(clone)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const maxDim = Math.max(size.x, size.y, size.z, 0.001)
    const targetSpan = animationType === 'laptop_hinge' ? 2.15 : animationType === 'phone_turn' ? 1.85 : 1.96
    const s = (targetSpan / maxDim) * (Number(customScale) || 1.0)

    const lines = []
    const matsList = []
    const foundPivots = {}

    clone.traverse((child) => {
      if (
        child.name &&
        [
          'lid_pivot',
          'scroll_wheel_pivot',
          'book_cover_pivot',
          'case_lid_pivot',
          'mixer_head_pivot',
          'drawer_pivot',
          'blade_hub_pivot',
          'lamp_head_pivot'
        ].includes(child.name)
      ) {
        foundPivots[child.name] = {
          node: child,
          baseRotX: child.rotation.x,
          baseRotY: child.rotation.y,
          baseRotZ: child.rotation.z,
          basePosZ: child.position.z
        }
      }

      if (!child.isMesh) return
      child.castShadow = true
      child.receiveShadow = true

      // Clone materials per mounted instance & snapshot original PBR properties for smooth Live Blueprint morph!
      const cloneMat = (m) => {
        const c = m.clone()
        c.userData._orig = {
          color: c.color ? c.color.clone() : new THREE.Color('#888888'),
          metalness: typeof c.metalness === 'number' ? c.metalness : 0.1,
          roughness: typeof c.roughness === 'number' ? c.roughness : 0.5,
          opacity: typeof c.opacity === 'number' ? c.opacity : 1.0,
          transparent: Boolean(c.transparent),
          emissive: c.emissive ? c.emissive.clone() : new THREE.Color('#000000'),
          emissiveIntensity: typeof c.emissiveIntensity === 'number' ? c.emissiveIntensity : 0.0
        }
        matsList.push(c)
        return c
      }
      if (Array.isArray(child.material)) {
        child.material = child.material.map(cloneMat)
      } else if (child.material) {
        child.material = cloneMat(child.material)
      }

      // Build sharp cobalt architectural feature edges for Live 3D Blueprint Mode!
      try {
        const edgesGeom = new THREE.EdgesGeometry(child.geometry, 20)
        const edgeMat = new THREE.LineBasicMaterial({
          color: '#1F3FB0',
          transparent: true,
          opacity: 0,
          depthWrite: false
        })
        const segs = new THREE.LineSegments(edgesGeom, edgeMat)
        segs.name = '__bp_edges'
        segs.renderOrder = 4
        child.add(segs)
        lines.push({ segs, edgeMat, edgesGeom })
      } catch {
        // Skip degenerate geometries
      }
    })

    const scaledSize = size.clone().multiplyScalar(s)
    return {
      clonedScene: clone,
      normScale: s,
      centerOffset: new THREE.Vector3(-center.x, -box.min.y, -center.z),
      bboxScaled: scaledSize,
      edgeLines: lines,
      pivots: foundPivots,
      managedMaterials: matsList
    }
  }, [scene, animationType, customScale])

  // Update active colorway finish & editorial display texture cleanly
  useEffect(() => {
    for (const mat of managedMaterials) {
      if (!mat.userData._orig) continue
      if (variant?.color && mat.name === 'primary_body') {
        mat.userData._orig.color.set(variant.color)
        if (typeof variant.metalness === 'number') mat.userData._orig.metalness = variant.metalness
        if (typeof variant.roughness === 'number') mat.userData._orig.roughness = variant.roughness
      }
      if (mat.name === 'screen_glass' && screenTex) {
        mat.userData._screenTex = screenTex
      }
    }
  }, [managedMaterials, variant, screenTex])

  useEffect(() => {
    onReady?.()
  }, [onReady])

  useEffect(() => {
    return () => {
      screenTex?.dispose()
      for (const { edgeMat, edgesGeom } of edgeLines) {
        edgeMat.dispose()
        edgesGeom.dispose()
      }
      for (const mat of managedMaterials) {
        mat.dispose?.()
      }
    }
  }, [edgeLines, managedMaterials, screenTex])

  // Bounding-box blueprint technical cage geometry
  const cageGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(
      Math.max(0.2, bboxScaled.x + 0.14),
      Math.max(0.2, bboxScaled.y + 0.12),
      Math.max(0.2, bboxScaled.z + 0.14)
    )
    const edges = new THREE.EdgesGeometry(g)
    g.dispose()
    return edges
  }, [bboxScaled])

  useEffect(() => () => cageGeom.dispose(), [cageGeom])

  // Smooth Live 3D Blueprint Morph + Product-Specific Articulated Animations
  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta)
    const targetBp = blueprintMode ? 1 : 0
    const lerpSpeed = reducedMotion ? 1 : 1 - Math.exp(-dt * 7.2)
    bpProgressRef.current += (targetBp - bpProgressRef.current) * lerpSpeed
    if (Math.abs(targetBp - bpProgressRef.current) < 0.002) {
      bpProgressRef.current = targetBp
    }
    const p = bpProgressRef.current

    // Morph materials smoothly between Photorealistic PBR and Archival Cobalt Blueprint Shell
    for (const mat of managedMaterials) {
      const orig = mat.userData._orig
      if (!orig) continue
      if (p < 0.004) {
        mat.color.copy(orig.color)
        mat.metalness = orig.metalness
        mat.roughness = orig.roughness
        mat.opacity = orig.opacity
        mat.transparent = orig.transparent
        mat.wireframe = false
        if (mat.emissive) {
          mat.emissive.copy(orig.emissive)
          mat.emissiveIntensity = orig.emissiveIntensity
        }
        if (mat.userData._screenTex) {
          mat.map = mat.userData._screenTex
          mat.emissive = new THREE.Color('#1F3FB0')
          mat.emissiveMap = mat.userData._screenTex
          mat.emissiveIntensity = 0.28
        }
      } else {
        const targetCol = showWireframe ? COBALT_COLOR : PAPER_SHELL_COLOR
        mat.color.copy(orig.color).lerp(targetCol, p)
        mat.metalness = THREE.MathUtils.lerp(orig.metalness, 0.02, p)
        mat.roughness = THREE.MathUtils.lerp(orig.roughness, 0.92, p)
        const targetOpacity = showWireframe ? 0.22 : 0.42
        mat.opacity = THREE.MathUtils.lerp(orig.opacity, targetOpacity, p)
        mat.transparent = p > 0.02 || orig.transparent
        mat.wireframe = Boolean(showWireframe && p > 0.35)
        if (mat.emissive) {
          mat.emissive.copy(orig.emissive).multiplyScalar(1 - p)
          mat.emissiveIntensity = orig.emissiveIntensity * (1 - p)
        }
        if (mat.userData._screenTex && p > 0.35) {
          mat.map = null
          mat.emissiveMap = null
        }
      }
    }

    // Ramp crisp cobalt feature edge outlines + 3D blueprint measurement grid & bounding box cage
    for (const { edgeMat, segs } of edgeLines) {
      segs.visible = p > 0.01
      edgeMat.opacity = Math.min(0.95, p * 0.95)
    }
    if (gridMatRef.current) {
      gridMatRef.current.opacity = showGrid ? p * 0.36 : 0
    }
    if (cageMatRef.current) {
      cageMatRef.current.opacity = showGrid ? p * 0.48 : 0
    }

    // Product-specific interactive mechanical / cloth / showcase animations (pause immediately during drag!)
    const grp = rootRef.current
    if (!grp || !autoAnimate || reducedMotion || isInteractingRef.current) return

    const t = state.clock.elapsedTime
    const baseY = -bboxScaled.y * 0.5

    if (animationType === 'laptop_hinge') {
      grp.rotation.y += dt * 0.22
      if (pivots.lid_pivot) {
        pivots.lid_pivot.node.rotation.x = pivots.lid_pivot.baseRotX + Math.sin(t * 0.95) * 0.16
      }
    } else if (animationType === 'mouse_wheel') {
      grp.rotation.y += dt * 0.28
      if (pivots.scroll_wheel_pivot) {
        pivots.scroll_wheel_pivot.node.rotation.x += dt * 3.2
      }
    } else if (animationType === 'book_cover') {
      grp.rotation.y += dt * 0.22
      if (pivots.book_cover_pivot) {
        pivots.book_cover_pivot.node.rotation.y = pivots.book_cover_pivot.baseRotY + (0.5 + 0.5 * Math.sin(t * 0.85)) * 0.38
      }
    } else if (animationType === 'case_lid') {
      grp.rotation.y += dt * 0.28
      if (pivots.case_lid_pivot) {
        pivots.case_lid_pivot.node.rotation.x = pivots.case_lid_pivot.baseRotX + Math.sin(t * 1.1) * 0.22
      }
    } else if (animationType === 'mixer_tilt') {
      grp.rotation.y += dt * 0.24
      if (pivots.mixer_head_pivot) {
        pivots.mixer_head_pivot.node.rotation.x = pivots.mixer_head_pivot.baseRotX + (0.5 + 0.5 * Math.sin(t * 0.9)) * 0.22
      }
    } else if (animationType === 'drawer_slide') {
      grp.rotation.y += dt * 0.24
      if (pivots.drawer_pivot) {
        pivots.drawer_pivot.node.position.z = pivots.drawer_pivot.basePosZ + (0.5 + 0.5 * Math.sin(t * 0.95)) * 0.045
      }
    } else if (animationType === 'blade_spin') {
      grp.rotation.y += dt * 0.26
      if (pivots.blade_hub_pivot) {
        pivots.blade_hub_pivot.node.rotation.y += dt * 8.5
      }
    } else if (animationType === 'lamp_tilt') {
      grp.rotation.y += dt * 0.22
      if (pivots.lamp_head_pivot) {
        pivots.lamp_head_pivot.node.rotation.x = pivots.lamp_head_pivot.baseRotX + Math.sin(t * 1.0) * 0.14
      }
    } else if (animationType === 'cloth_sway') {
      grp.rotation.y += dt * 0.26
      grp.rotation.z = Math.sin(t * 1.15) * 0.032
      grp.position.y = baseY + Math.sin(t * 1.4) * 0.018
    } else if (animationType === 'phone_turn') {
      grp.rotation.y += dt * 0.36
      grp.position.y = baseY + Math.sin(t * 1.3) * 0.02
    } else if (animationType === 'watch_turn') {
      grp.rotation.y += dt * 0.34
      grp.rotation.x = Math.sin(t * 0.9) * 0.08
    } else if (animationType === 'headphones_float') {
      grp.rotation.y += dt * 0.32
      grp.position.y = baseY + Math.sin(t * 1.35) * 0.028
    } else {
      grp.rotation.y += dt * 0.28
    }
  })

  const baseY = -bboxScaled.y * 0.5
  const rotRad = [
    ((customRotation?.[0] || 0) * Math.PI) / 180,
    ((customRotation?.[1] || 0) * Math.PI) / 180,
    ((customRotation?.[2] || 0) * Math.PI) / 180
  ]

  return (
    <group>
      <group ref={rootRef} position={[0, baseY, 0]} rotation={rotRad}>
        <group scale={normScale}>
          <primitive object={clonedScene} position={[centerOffset.x, centerOffset.y, centerOffset.z]} />
        </group>

        {/* Live 3D Blueprint Technical Bounding-Box Cage */}
        <lineSegments geometry={cageGeom} position={[0, bboxScaled.y * 0.5, 0]} renderOrder={5}>
          <lineBasicMaterial ref={cageMatRef} color="#1F3FB0" transparent opacity={0} depthWrite={false} />
        </lineSegments>
      </group>

      {/* Live 3D Blueprint Cobalt Measurement Floor Grid */}
      <gridHelper
        args={[5.6, 28, '#1F3FB0', '#8EA0D8']}
        position={[0, baseY - 0.02, 0]}
        onUpdate={(grid) => {
          if (grid.material) {
            const mats = Array.isArray(grid.material) ? grid.material : [grid.material]
            mats.forEach((m) => {
              m.transparent = true
              m.opacity = 0
              gridMatRef.current = m
            })
          }
        }}
      />

      <ContactShadows
        position={[0, baseY - 0.015, 0]}
        opacity={blueprintMode ? 0.14 : 0.34}
        scale={6.8}
        blur={2.1}
        far={3.6}
        color={blueprintMode ? '#1F3FB0' : '#141414'}
      />
    </group>
  )
}

function SmoothCameraDirector({
  controlsRef,
  presetCommand,
  resetSignal,
  zoomCommand,
  animationType,
  blueprintMode,
  projection,
  isInteractingRef,
  reducedMotion
}) {
  const { camera } = useThree()
  const targetPosRef = useRef(null)
  const targetLookRef = useRef(new THREE.Vector3(0, 0, 0))
  const transitioningRef = useRef(false)

  // Interrupt smooth camera transition immediately whenever the user drags manually
  useEffect(() => {
    const ctrl = controlsRef.current
    if (!ctrl) return
    const onStart = () => {
      transitioningRef.current = false
    }
    ctrl.addEventListener('start', onStart)
    return () => ctrl.removeEventListener('start', onStart)
  }, [controlsRef])

  // Trigger smooth damped transition on preset selection, reset, or Live Blueprint activation
  useEffect(() => {
    const desired = getPresetVector(presetCommand?.name || 'three_quarter', animationType)
    if (blueprintMode && (!presetCommand?.id || presetCommand?.name === 'three_quarter')) {
      desired.set(2.35, 1.32, 3.25)
    }
    targetPosRef.current = desired
    targetLookRef.current.set(0, 0.02, 0)
    transitioningRef.current = true
    if (reducedMotion) {
      camera.position.copy(desired)
      camera.lookAt(targetLookRef.current)
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetLookRef.current)
        controlsRef.current.update()
      }
      transitioningRef.current = false
    }
  }, [presetCommand?.id, presetCommand?.name, resetSignal, animationType, blueprintMode, projection, camera, controlsRef, reducedMotion])

  // Discrete Zoom +/- buttons
  useEffect(() => {
    if (!zoomCommand?.id || !zoomCommand?.delta) return
    transitioningRef.current = false
    if (camera.isOrthographicCamera) {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom - zoomCommand.delta * 26, 75, 320)
      camera.updateProjectionMatrix()
      return
    }
    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    const nextLen = camera.position.length() + zoomCommand.delta * 0.55
    if (nextLen >= 1.55 && nextLen <= 6.5) {
      camera.position.addScaledVector(dir, -zoomCommand.delta * 0.55)
      controlsRef.current?.update()
    }
  }, [zoomCommand?.id, zoomCommand?.delta, camera, controlsRef])

  useFrame((_, delta) => {
    if (!transitioningRef.current || !targetPosRef.current || isInteractingRef.current) return
    const dt = Math.min(0.05, delta)
    const k = 1 - Math.exp(-dt * 6.8)
    camera.position.lerp(targetPosRef.current, k)
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookRef.current, k)
      controlsRef.current.update()
    } else {
      camera.lookAt(targetLookRef.current)
    }
    if (camera.position.distanceTo(targetPosRef.current) < 0.015) {
      camera.position.copy(targetPosRef.current)
      transitioningRef.current = false
    }
  })

  return null
}

export default function ProductInspectionScene({
  product,
  variant,
  blueprintMode = false,
  wireframe = false,
  showGrid = true,
  projection = 'perspective',
  cameraPreset = { id: 0, name: 'three_quarter' },
  autoRotate = true,
  resetSignal = 0,
  zoomCommand = { id: 0, delta: 0 },
  onReady
}) {
  const controlsRef = useRef(null)
  const isInteractingRef = useRef(false)
  const [reducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
  const [isMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)

  const animationType = product?.model3d?.animationType || 'turntable'
  // Adaptive mobile LOD: serve lightweight mobile GLB on mobile viewports, strictly for THIS product ID (zero fallback!)
  const modelUrl =
    (isMobile && product?.model3d?.mobileModelUrl) || product?.model3d?.modelUrl || ''

  if (!modelUrl) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'grid',
          placeItems: 'center',
          padding: 32,
          textAlign: 'center'
        }}
      >
        <div>
          <div className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
            3D Model Unavailable For This Record
          </div>
          <p style={{ marginTop: 8, fontFamily: 'var(--serif)', color: 'var(--muted)' }}>
            NOVORA enforces strict 1-to-1 product model mapping and never substitutes unrelated 3D assets.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{ width: '100%', height: '100%', position: 'relative' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{
          width: '100%',
          height: '100%',
          background: blueprintMode ? '#F3F0EA' : '#ECE8E0',
          transition: 'background-color 0.45s cubic-bezier(.2,.8,.2,1)'
        }}
      >
        {projection === 'orthographic' ? (
          <OrthographicCamera makeDefault position={[2.35, 1.32, 3.25]} zoom={160} near={0.1} far={100} />
        ) : (
          <PerspectiveCamera makeDefault position={[2.15, 0.92, 3.45]} fov={35} near={0.05} far={100} />
        )}

        <ambientLight intensity={blueprintMode ? 1.25 : 1.08} color="#F7F4EE" />
        <directionalLight position={[4.5, 6.8, 5.2]} intensity={blueprintMode ? 1.15 : 2.05} color="#FFFDF8" />
        <directionalLight position={[-4.8, 3.6, 3.2]} intensity={blueprintMode ? 0.9 : 1.28} color="#EEF2FF" />
        <directionalLight position={[0, 2.8, -5.0]} intensity={1.2} color="#F3F0EA" />

        <Environment resolution={128}>
          <Lightformer form="rect" intensity={1.9} position={[0, 5, 4]} scale={[10, 4, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.15} position={[-6, 2, 2]} scale={[5, 6, 1]} color="#F2F4FB" />
          <Lightformer form="rect" intensity={0.95} position={[6, 2, -2]} scale={[5, 6, 1]} color="#F8F4EC" />
        </Environment>

        <Suspense fallback={null}>
          <ProductGLBMesh
            key={modelUrl}
            modelUrl={modelUrl}
            animationType={animationType}
            category={product?.category || ''}
            variant={variant}
            blueprintMode={blueprintMode}
            showWireframe={wireframe}
            showGrid={showGrid}
            autoAnimate={autoRotate}
            isInteractingRef={isInteractingRef}
            reducedMotion={reducedMotion}
            customScale={product?.model3d?.scale || 1.0}
            customRotation={product?.model3d?.modelRotation || [0, 0, 0]}
            onReady={onReady}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.08}
          enablePan={false}
          minDistance={1.45}
          maxDistance={6.6}
          mouseButtons={{
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE
          }}
          onStart={() => {
            isInteractingRef.current = true
          }}
          onEnd={() => {
            setTimeout(() => {
              isInteractingRef.current = false
            }, 2200)
          }}
        />

        <SmoothCameraDirector
          controlsRef={controlsRef}
          presetCommand={cameraPreset}
          resetSignal={resetSignal}
          zoomCommand={zoomCommand}
          animationType={animationType}
          blueprintMode={blueprintMode}
          projection={projection}
          isInteractingRef={isInteractingRef}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  )
}
