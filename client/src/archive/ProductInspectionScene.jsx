import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

function detectProductKind(product) {
  const hay = `${product?.title || ''} ${product?.model3d?.modelUrl || ''}`.toLowerCase()
  if (/headphone|wh-1000/.test(hay)) return 'headphones'
  if (/macbook|laptop|xps|pavilion/.test(hay)) return 'laptop'
  if (/iphone|galaxy|oneplus|smartphone|phone/.test(hay)) return 'smartphone'
  if (/watch|smartwatch/.test(hay)) return 'smartwatch'
  if (/speaker|echo|jbl/.test(hay)) return 'speaker'
  return 'generic'
}

/**
 * Generates crisp procedural OLED/Retina screen canvas texture for laptop & smartphone displays
 * so screens reflect realistic editorial graphics without external copyrighted wallpapers.
 */
function createEditorialScreenTexture(kind, title = 'NOVORA') {
  const canvas = document.createElement('canvas')
  canvas.width = kind === 'laptop' ? 1024 : 512
  canvas.height = kind === 'laptop' ? 640 : 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  grad.addColorStop(0, '#101A3B')
  grad.addColorStop(0.55, '#1F3FB0')
  grad.addColorStop(1, '#2D52CC')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Subtle architectural geometric drafting rings (symmetric & UV-safe!)
  ctx.strokeStyle = 'rgba(243, 240, 234, 0.22)'
  ctx.lineWidth = 2
  const cx = canvas.width / 2
  const cy = canvas.height / 2
  for (const r of [90, 160, 240, 320]) {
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

  // Warm paper floating accent orb
  const orb = ctx.createRadialGradient(cx, cy * 0.85, 10, cx, cy * 0.85, 190)
  orb.addColorStop(0, 'rgba(243, 240, 234, 0.42)')
  orb.addColorStop(1, 'rgba(243, 240, 234, 0)')
  ctx.fillStyle = orb
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function ProductGLBMesh({
  modelUrl,
  kind,
  variant,
  wireframe = false,
  autoAnimate = true,
  isInteractingRef,
  reducedMotion,
  onReady
}) {
  const { scene } = useGLTF(modelUrl)
  const rootRef = useRef(null)
  const hingePivotRef = useRef(null)
  const screenTex = useMemo(
    () => (kind === 'laptop' || kind === 'smartphone' ? createEditorialScreenTexture(kind) : null),
    [kind]
  )

  const { clonedScene, normScale, centerOffset, hingePivot } = useMemo(() => {
    const clone = scene.clone(true)
    const box = new THREE.Box3().setFromObject(clone)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const maxDim = Math.max(size.x, size.y, size.z, 0.001)
    const targetSpan = kind === 'smartphone' ? 1.85 : kind === 'laptop' ? 2.15 : 1.92
    const s = targetSpan / maxDim

    // Reparent laptop lid/bezel/display/notch around hinge axis for genuine smooth lid articulation!
    let pivot = null
    if (kind === 'laptop') {
      const lidNames = new Set(['lid', 'bezel', 'display', 'notch', 'webcam', 'lid_trim'])
      const lidMeshes = []
      clone.traverse((child) => {
        if (child.isMesh && lidNames.has(child.name)) lidMeshes.push(child)
      })
      if (lidMeshes.length > 0) {
        pivot = new THREE.Group()
        pivot.name = 'hinge_pivot'
        // Approximate rear hinge line in glTF Y-up space (Sculta Y -> -Z, Z -> Y)
        pivot.position.set(0, 0.0092, -0.099)
        clone.add(pivot)
        for (const m of lidMeshes) {
          pivot.attach(m)
        }
      }
    }

    // Clone materials per instance so colorway & wireframe toggles stay clean and disposable
    clone.traverse((child) => {
      if (!child.isMesh) return
      child.castShadow = true
      child.receiveShadow = true
      if (Array.isArray(child.material)) {
        child.material = child.material.map((mat) => mat.clone())
      } else if (child.material) {
        child.material = child.material.clone()
      }
    })

    return {
      clonedScene: clone,
      normScale: s,
      centerOffset: new THREE.Vector3(-center.x, -box.min.y, -center.z),
      hingePivot: pivot
    }
  }, [scene, kind])

  hingePivotRef.current = hingePivot

  // Apply colorway finish, cobalt blueprint wireframe mode & editorial screen textures
  useEffect(() => {
    clonedScene.traverse((child) => {
      if (!child.isMesh || !child.material) return
      const mats = Array.isArray(child.material) ? child.material : [child.material]
      mats.forEach((mat) => {
        if (wireframe) {
          if (!mat.userData._origColor) {
            mat.userData._origColor = mat.color.clone()
            mat.userData._origMetal = mat.metalness
            mat.userData._origRough = mat.roughness
            mat.userData._origEmissive = mat.emissive?.clone?.() || new THREE.Color(0x000000)
          }
          mat.wireframe = true
          mat.color.set('#1F3FB0')
          mat.metalness = 0.05
          mat.roughness = 0.85
          mat.map = null
          mat.needsUpdate = true
        } else {
          mat.wireframe = false
          if (mat.userData._origColor) {
            mat.color.copy(mat.userData._origColor)
            mat.metalness = mat.userData._origMetal
            mat.roughness = mat.userData._origRough
            if (mat.emissive && mat.userData._origEmissive) mat.emissive.copy(mat.userData._origEmissive)
          }
          if (variant?.color && mat.name === 'primary_body') {
            mat.color.set(variant.color)
            if (typeof variant.metalness === 'number') mat.metalness = variant.metalness
            if (typeof variant.roughness === 'number') mat.roughness = variant.roughness
          }
          if (mat.name === 'screen_glass' && screenTex) {
            mat.map = screenTex
            mat.emissive = new THREE.Color('#1F3FB0')
            mat.emissiveMap = screenTex
            mat.emissiveIntensity = 0.32
            mat.roughness = 0.08
          }
          mat.needsUpdate = true
        }
      })
    })
  }, [clonedScene, variant, wireframe, screenTex])

  useEffect(() => {
    onReady?.()
  }, [onReady])

  useEffect(() => {
    return () => {
      screenTex?.dispose()
      clonedScene.traverse((child) => {
        if (!child.isMesh) return
        const mats = Array.isArray(child.material) ? child.material : [child.material]
        mats.forEach((m) => m?.dispose?.())
      })
    }
  }, [clonedScene, screenTex])

  // Featured / Selected Product Motion (pauses immediately on manual drag!)
  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta)
    const grp = rootRef.current
    if (!grp) return
    if (!autoAnimate || reducedMotion || isInteractingRef.current) return

    const t = state.clock.elapsedTime
    if (kind === 'headphones') {
      grp.rotation.y += dt * 0.34
      grp.position.y = -0.88 + Math.sin(t * 1.3) * 0.03
    } else if (kind === 'smartphone') {
      // Start showing signature 3/4 Grade-5 Titanium rear triple-lens & Camera Control, gently sweep front/rear
      grp.rotation.y = Math.PI * 0.78 + Math.sin(t * 0.52) * 1.15
      grp.position.y = -0.92 + Math.sin(t * 1.2) * 0.02
    } else if (kind === 'laptop') {
      grp.rotation.y += dt * 0.22
      if (hingePivotRef.current) {
        hingePivotRef.current.rotation.x = Math.sin(t * 0.9) * 0.12
      }
    } else {
      grp.rotation.y += dt * 0.3
    }
  })

  const baseY = kind === 'smartphone' ? -0.92 : kind === 'laptop' ? -0.68 : -0.88
  const initRotY = kind === 'smartphone' ? Math.PI * 0.78 : kind === 'laptop' ? -0.35 : 0.25

  return (
    <group ref={rootRef} position={[0, baseY, 0]} rotation={[0, initRotY, 0]}>
      <group scale={normScale}>
        <primitive object={clonedScene} position={[centerOffset.x, centerOffset.y, centerOffset.z]} />
      </group>
    </group>
  )
}

function CameraController({ controlsRef, resetSignal, zoomDelta, kind }) {
  const { camera } = useThree()
  const initialPos = useMemo(() => {
    if (kind === 'smartphone') return new THREE.Vector3(2.35, 0.58, 3.85)
    if (kind === 'laptop') return new THREE.Vector3(2.75, 1.85, 4.15)
    return new THREE.Vector3(2.15, 0.85, 4.25)
  }, [kind])

  useEffect(() => {
    camera.position.copy(initialPos)
    camera.lookAt(0, 0.05, 0)
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0.05, 0)
      controlsRef.current.update()
    }
  }, [camera, initialPos, resetSignal, controlsRef])

  useEffect(() => {
    if (!zoomDelta) return
    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    const nextDist = camera.position.length() + zoomDelta * 0.55
    if (nextDist >= 1.9 && nextDist <= 6.2) {
      camera.position.addScaledVector(dir, -zoomDelta * 0.55)
      controlsRef.current?.update()
    }
  }, [zoomDelta, camera, controlsRef])

  return null
}

export default function ProductInspectionScene({
  product,
  variant,
  wireframe = false,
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

  const kind = useMemo(() => detectProductKind(product), [product])
  const modelUrl = product?.model3d?.modelUrl

  if (!modelUrl) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', padding: 32 }}>
        <img
          src={product?.image}
          alt={product?.title}
          style={{ maxWidth: '82%', maxHeight: '82%', objectFit: 'contain' }}
          onLoad={() => onReady?.()}
        />
      </div>
    )
  }

  return (
    <div
      style={{ width: '100%', height: '100%' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [2.0, 0.9, 3.35], fov: 35 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%', background: wireframe ? '#F3F0EA' : '#ECE8E0' }}
      >
        <ambientLight intensity={1.08} color="#F7F4EE" />
        <directionalLight position={[4.5, 6.8, 5.2]} intensity={2.0} color="#FFFDF8" />
        <directionalLight position={[-4.8, 3.6, 3.2]} intensity={1.25} color="#EEF2FF" />
        <directionalLight position={[0, 2.8, -5.0]} intensity={1.15} color="#F3F0EA" />

        <Environment resolution={128}>
          <Lightformer form="rect" intensity={1.9} position={[0, 5, 4]} scale={[10, 4, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.1} position={[-6, 2, 2]} scale={[5, 6, 1]} color="#F2F4FB" />
          <Lightformer form="rect" intensity={0.9} position={[6, 2, -2]} scale={[5, 6, 1]} color="#F8F4EC" />
        </Environment>

        <Suspense fallback={null}>
          <ProductGLBMesh
            modelUrl={modelUrl}
            kind={kind}
            variant={variant}
            wireframe={wireframe}
            autoAnimate={autoRotate}
            isInteractingRef={isInteractingRef}
            reducedMotion={reducedMotion}
            onReady={onReady}
          />
        </Suspense>

        <ContactShadows
          position={[0, kind === 'smartphone' ? -1.0 : kind === 'laptop' ? -0.76 : -0.88, 0]}
          opacity={wireframe ? 0.14 : 0.34}
          scale={7.2}
          blur={2.1}
          far={3.5}
          color={wireframe ? '#1F3FB0' : '#141414'}
        />

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.08}
          enablePan={false}
          minDistance={1.85}
          maxDistance={6.2}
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
            }, 2400)
          }}
        />

        <CameraController
          controlsRef={controlsRef}
          resetSignal={resetSignal}
          zoomDelta={zoomCommand.id ? zoomCommand.delta : 0}
          kind={kind}
        />
      </Canvas>
    </div>
  )
}
