import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Center } from '@react-three/drei/core/Center'
import { ContactShadows } from '@react-three/drei/core/ContactShadows'
import { Environment } from '@react-three/drei/core/Environment'
import { useGLTF } from '@react-three/drei/core/Gltf'
import { Lightformer } from '@react-three/drei/core/Lightformer'
import * as THREE from 'three'
import HeroShaderBackdrop from './HeroShaderBackdrop'
import WebGLErrorBoundary, {
  detectWebGLSupport,
  useInViewport,
  usePrefersReducedMotion
} from './WebGLErrorBoundary'

function FloatingHeroModel({ modelUrl, pointerRef, reducedMotion, accentColor }) {
  const { scene } = useGLTF(modelUrl)
  const groupRef = useRef()

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
        if (child.material) {
          child.material = child.material.clone()
          if (accentColor && child.material.name === 'primary_body') {
            child.material.color.set(accentColor)
          }
        }
      }
    })
    return copy
  }, [scene, accentColor])

  useEffect(() => {
    return () => {
      cloned.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose?.()
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose?.())
          } else {
            child.material?.dispose?.()
          }
        }
      })
    }
  }, [cloned])

  useFrame((state, delta) => {
    const grp = groupRef.current
    if (!grp) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const px = pointerRef.current?.x || 0
    const py = pointerRef.current?.y || 0

    if (reducedMotion) {
      grp.rotation.y = 0.45
      grp.rotation.x = 0.08
      grp.position.y = 0
      return
    }

    const targetY = 0.45 + Math.sin(t * 0.45) * 0.28 + px * 0.35
    const targetX = 0.08 + py * 0.16
    grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, targetY, dt * 3.2)
    grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, targetX, dt * 3.2)
    grp.position.y = Math.sin(t * 1.15) * 0.06
  })

  return (
    <group ref={groupRef}>
      <Center>
        <primitive object={cloned} scale={7.8} />
      </Center>
    </group>
  )
}

export default function HeroStage3D({
  modelUrl = '/models/headphones.glb',
  posterUrl = '/models/posters/headphones.png',
  alt = 'Interactive 3D studio concept model',
  accentColor
}) {
  const containerRef = useRef(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const reducedMotion = usePrefersReducedMotion()
  const inView = useInViewport(containerRef)
  const webglOk = useMemo(() => detectWebGLSupport(), [])

  const staticFallback = (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        background:
          'radial-gradient(circle at 72% 28%, oklch(0.32 0.075 48 / 0.52), transparent 55%), linear-gradient(155deg, #101824 0%, #1d2b3e 100%)',
        padding: '24px'
      }}
    >
      <img
        src={posterUrl}
        alt={alt}
        width="640"
        height="480"
        fetchPriority="high"
        style={{
          maxHeight: '100%',
          maxWidth: '100%',
          objectFit: 'contain',
          filter: 'drop-shadow(0 18px 28px rgba(0, 0, 0, 0.38))'
        }}
      />
    </div>
  )

  if (!webglOk) {
    return (
      <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
        {staticFallback}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'relative' }}
      onPointerMove={(e) => {
        if (reducedMotion) return
        const rect = e.currentTarget.getBoundingClientRect()
        pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
        pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
      }}
      onPointerLeave={() => {
        pointerRef.current.x = 0
        pointerRef.current.y = 0
      }}
      aria-label={alt}
      role="img"
    >
      <WebGLErrorBoundary fallback={staticFallback}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={inView ? (reducedMotion ? 'demand' : 'always') : 'never'}
          camera={{ position: [0, 0.2, 3.25], fov: 36 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <HeroShaderBackdrop animate={!reducedMotion && inView} />
          <ambientLight intensity={0.55} />
          <directionalLight position={[4, 6, 5]} intensity={1.85} color="#fff7ed" />
          <directionalLight position={[-4, 2, -3]} intensity={0.9} color="#93c5fd" />
          <Environment resolution={128}>
            <Lightformer intensity={2.2} position={[0, 4, 3]} scale={[6, 2, 1]} color="#ffffff" />
            <Lightformer intensity={1.4} position={[-4, 1, 2]} scale={[3, 4, 1]} color="#dbeafe" />
            <Lightformer intensity={1.8} position={[4, -1, 2]} scale={[3, 3, 1]} color="#fed7aa" />
          </Environment>
          <Suspense fallback={null}>
            <FloatingHeroModel
              modelUrl={modelUrl}
              pointerRef={pointerRef}
              reducedMotion={reducedMotion}
              accentColor={accentColor}
            />
          </Suspense>
          <ContactShadows
            position={[0, -0.95, 0]}
            opacity={0.48}
            scale={4.8}
            blur={2.4}
            far={2.6}
            frames={1}
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  )
}
