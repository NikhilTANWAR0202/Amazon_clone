import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Center } from '@react-three/drei/core/Center'
import { ContactShadows } from '@react-three/drei/core/ContactShadows'
import { Environment } from '@react-three/drei/core/Environment'
import { useGLTF } from '@react-three/drei/core/Gltf'
import { Lightformer } from '@react-three/drei/core/Lightformer'
import { OrbitControls } from '@react-three/drei/core/OrbitControls'
import { useProgress } from '@react-three/drei/core/Progress'
import { FaCompress, FaExpand, FaImages, FaPause, FaPlay, FaUndo } from 'react-icons/fa'
import WebGLErrorBoundary, {
  detectWebGLSupport,
  useInViewport,
  usePrefersReducedMotion
} from './WebGLErrorBoundary'
import styles from './ProductViewer3D.module.css'

const SAFE_MODEL_PREFIX = '/models/'

function safeModelPath(url) {
  if (typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (trimmed.startsWith(SAFE_MODEL_PREFIX) && trimmed.endsWith('.glb') && !trimmed.includes('..')) {
    return trimmed
  }
  return ''
}

function LoadedProductModel({ modelUrl, activeVariant, scale = 8.0 }) {
  const { scene } = useGLTF(modelUrl)

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
        if (child.material) {
          child.material = child.material.clone()
        }
      }
    })
    return copy
  }, [scene])

  useEffect(() => {
    if (!activeVariant) return
    cloned.traverse((child) => {
      if (child.isMesh && child.material && child.material.name === 'primary_body') {
        if (activeVariant.color) child.material.color.set(activeVariant.color)
        if (typeof activeVariant.metalness === 'number') child.material.metalness = activeVariant.metalness
        if (typeof activeVariant.roughness === 'number') child.material.roughness = activeVariant.roughness
        child.material.needsUpdate = true
      }
    })
  }, [cloned, activeVariant])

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

  return (
    <Center>
      <primitive object={cloned} scale={scale} />
    </Center>
  )
}

function LoadingOverlay() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <div className={styles.loadingOverlay} role="status" aria-live="polite">
      <div className={styles.loadingCard}>
        <span>Loading 3D model ({Math.round(progress)}%)</span>
        <div className={styles.progressTrack}>
          <div className={styles.progressFill} style={{ width: `${Math.min(100, Math.round(progress))}%` }} />
        </div>
      </div>
    </div>
  )
}

export default function ProductViewer3D({
  modelUrl,
  posterUrl,
  title,
  label = 'Interactive 3D Concept Model',
  variants = [],
  scale = 8.0,
  cameraPosition = [0, 0.35, 3.3],
  onSwitchToPhotos
}) {
  const validUrl = safeModelPath(modelUrl)
  const wrapRef = useRef(null)
  const controlsRef = useRef(null)
  const reducedMotion = usePrefersReducedMotion()
  const inView = useInViewport(wrapRef)
  const webglOk = useMemo(() => detectWebGLSupport(), [])

  const [autoRotate, setAutoRotate] = useState(!reducedMotion)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [webglFailed, setWebglFailed] = useState(false)

  useEffect(() => {
    if (reducedMotion) setAutoRotate(false)
  }, [reducedMotion])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const handleReset = useCallback(() => {
    controlsRef.current?.reset?.()
  }, [])

  const handleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await wrapRef.current?.requestFullscreen?.()
      } else {
        await document.exitFullscreen?.()
      }
    } catch {
      // ignore fullscreen denial
    }
  }, [])

  const activeVariant = Array.isArray(variants) && variants.length > 0 ? variants[selectedIdx] || variants[0] : null

  const fallbackView = (
    <div className={styles.fallbackBox}>
      {posterUrl ? (
        <img src={posterUrl} alt={`${title} static 3D studio preview`} className={styles.fallbackImg} />
      ) : null}
      <p className={styles.fallbackText}>
        Interactive 3D WebGL preview is unavailable on this browser or device. Standard product photos remain fully available.
      </p>
      {onSwitchToPhotos && (
        <button type="button" className="btn btn-primary" onClick={onSwitchToPhotos}>
          <FaImages aria-hidden="true" /> View Photo Gallery
        </button>
      )}
    </div>
  )

  if (!validUrl || !webglOk || webglFailed) {
    return (
      <div ref={wrapRef} className={styles.viewerShell}>
        {fallbackView}
      </div>
    )
  }

  return (
    <div ref={wrapRef} className={`${styles.viewerShell} ${isFullscreen ? styles.fullscreen : ''}`}>
      <div className={styles.topRow}>
        <span className={styles.conceptNote}>{label}</span>
        <div className={styles.toolbar} role="toolbar" aria-label="3D viewer controls">
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
            title={autoRotate ? 'Pause auto-rotation' : 'Start auto-rotation'}
          >
            {autoRotate ? <FaPause aria-hidden="true" /> : <FaPlay aria-hidden="true" />}
            <span>{autoRotate ? 'Pause' : 'Rotate'}</span>
          </button>
          <button type="button" className={styles.toolBtn} onClick={handleReset} title="Reset camera angle">
            <FaUndo aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button type="button" className={styles.toolBtn} onClick={handleFullscreen} title="Toggle fullscreen">
            {isFullscreen ? <FaCompress aria-hidden="true" /> : <FaExpand aria-hidden="true" />}
            <span>{isFullscreen ? 'Exit' : 'Expand'}</span>
          </button>
        </div>
      </div>

      <div className={styles.canvasArea} aria-label={`360 degree interactive 3D viewer for ${title}`}>
        <LoadingOverlay />
        <WebGLErrorBoundary fallback={fallbackView} onError={() => setWebglFailed(true)}>
          <Canvas
            dpr={[1, 1.5]}
            frameloop={inView ? (autoRotate ? 'always' : 'demand') : 'never'}
            camera={{ position: cameraPosition, fov: 38 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <color attach="background" args={['#eef1f6']} />
            <ambientLight intensity={0.65} />
            <directionalLight position={[4, 6, 5]} intensity={1.75} color="#fff9f0" />
            <directionalLight position={[-4, 3, -3]} intensity={0.75} color="#dbeafe" />
            <Environment resolution={128}>
              <Lightformer intensity={2.2} position={[0, 5, 3]} scale={[6, 2, 1]} color="#ffffff" />
              <Lightformer intensity={1.2} position={[-5, 2, 2]} scale={[3, 4, 1]} color="#e2e8f0" />
              <Lightformer intensity={1.4} position={[5, 0, 2]} scale={[3, 3, 1]} color="#ffedd5" />
            </Environment>
            <Suspense fallback={null}>
              <LoadedProductModel modelUrl={validUrl} activeVariant={activeVariant} scale={scale} />
            </Suspense>
            <ContactShadows position={[0, -1.05, 0]} opacity={0.36} scale={5} blur={2.4} far={3} frames={1} />
            <OrbitControls
              ref={controlsRef}
              makeDefault
              enablePan={false}
              enableDamping
              dampingFactor={0.08}
              autoRotate={autoRotate && !reducedMotion}
              autoRotateSpeed={1.6}
              minDistance={1.9}
              maxDistance={6.0}
              minPolarAngle={Math.PI / 6}
              maxPolarAngle={Math.PI / 1.85}
            />
          </Canvas>
        </WebGLErrorBoundary>
      </div>

      <div className={styles.bottomRow}>
        <p className={styles.hint}>Drag to rotate 360 degrees. Scroll or pinch to zoom.</p>
        {Array.isArray(variants) && variants.length > 0 && (
          <div className={styles.variants} role="radiogroup" aria-label="Finish options">
            <span className={styles.variantLabel}>Finish: {activeVariant?.name}</span>
            <div className={styles.swatches}>
              {variants.map((variant, idx) => (
                <button
                  key={variant.name}
                  type="button"
                  role="radio"
                  aria-checked={idx === selectedIdx}
                  aria-label={`Select ${variant.name} finish`}
                  className={`${styles.swatch} ${idx === selectedIdx ? styles.swatchActive : ''}`}
                  style={{ '--swatch-color': variant.color }}
                  onClick={() => setSelectedIdx(idx)}
                  title={variant.name}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
