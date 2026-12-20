import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { inferModelArchetype } from './DisplayFixtures'

/**
 * Fast, Interruptible Cinematic Camera Director — NOVORA 3D Obsidian Gold Edition
 * Target timings (§6):
 * - Entrance -> Showroom: 900ms (three-quarter exhibition reveal)
 * - Department / Rack focus: 680ms
 * - Product Selection zoom: 720ms (notifies HUD when settled so panel reveals cleanly AFTER camera locks)
 * - Inspection Angle change: 420ms (calibrated to product bounding dimensions)
 * - Return to Showroom: 700ms (exact previous showroom position restore)
 */
export const CAMERA_PRESETS = {
  entrance: {
    desktop: { pos: [0, 3.22, 20.4], lookAt: [0, 3.28, 4.0], fov: 45 },
    mobile: { pos: [0, 3.16, 21.8], lookAt: [0, 3.20, 4.0], fov: 52 }
  },
  // Attractive three-quarter architectural overview showcasing skylights, animated island & wings
  overview: {
    desktop: { pos: [-2.4, 3.25, 9.6], lookAt: [0.3, 2.25, -3.6], fov: 49 },
    mobile: { pos: [-1.1, 3.05, 10.9], lookAt: [0, 2.15, -3.2], fov: 58 }
  },
  // Dedicated close-up exhibition perspective for the animated central bestseller island
  exhibition: {
    desktop: { pos: [3.2, 2.48, 6.25], lookAt: [0, 1.55, 0.85], fov: 46 },
    mobile: { pos: [2.2, 2.55, 7.6], lookAt: [0, 1.55, 0.85], fov: 56 }
  },
  side: {
    desktop: { pos: [-6.5, 2.75, 6.2], lookAt: [2.2, 1.65, -2.4], fov: 46 },
    mobile: { pos: [-5.8, 2.6, 6.6], lookAt: [1.6, 1.6, -2.2], fov: 54 }
  },
  alcove: {
    desktop: { pos: [-2.85, 2.38, 1.35], lookAt: [-7.55, 2.32, -2.15], fov: 48 },
    mobile: { pos: [-2.2, 2.28, 2.0], lookAt: [-7.55, 2.25, -2.15], fov: 56 }
  },
  table: {
    desktop: { pos: [3.15, 2.22, 2.95], lookAt: [5.85, 1.38, -1.5], fov: 44 },
    mobile: { pos: [2.6, 2.35, 3.5], lookAt: [5.85, 1.35, -1.5], fov: 54 }
  },
  vitrines: {
    desktop: { pos: [0, 2.22, -1.8], lookAt: [0, 1.98, -9.2], fov: 48 },
    mobile: { pos: [0, 2.15, -1.2], lookAt: [0, 1.9, -9.2], fov: 56 }
  },
  inspect: {
    desktop: { pos: [0.85, 2.02, 4.45], lookAt: [0.85, 1.72, 1.4], fov: 40 },
    mobile: { pos: [0, 2.12, 5.55], lookAt: [0, 1.15, 1.4], fov: 48 }
  }
}

/**
 * Calibrated multi-angle inspection compositions (§7) adjusted automatically by product scale:
 * - threeQuarter: balanced 3/4 editorial showcase
 * - side: crisp profile silhouette inspection
 * - lowHero: dramatic low-angle architectural hero perspective
 * - macro: close-up material & bevel detail framing
 */
function getInspectionAnglePreset(angle = 'threeQuarter', modelUrl = '', mobile = false) {
  const kind = inferModelArchetype(modelUrl)
  // Scale distance tightly to smaller devices (watch/phone) vs larger devices (laptop/headphones)
  const distScale =
    kind === 'smartwatch' ? 0.84 : kind === 'smartphone' ? 0.88 : kind === 'laptop' ? 1.08 : 1.0
  const xShift = mobile ? 0 : 0.78
  const lookY = mobile ? 1.18 : 1.70

  if (angle === 'side') {
    return {
      pos: [xShift + 2.35 * distScale, mobile ? 1.95 : 1.88, 1.4 + 1.55 * distScale],
      lookAt: [xShift * 0.65, lookY, 1.4],
      fov: mobile ? 46 : 38
    }
  }
  if (angle === 'lowHero') {
    return {
      pos: [xShift - 0.55 * distScale, mobile ? 1.55 : 1.42, 1.4 + 2.65 * distScale],
      lookAt: [xShift * 0.85, lookY + 0.16, 1.4],
      fov: mobile ? 48 : 40
    }
  }
  if (angle === 'macro') {
    return {
      pos: [xShift * 0.55 + 0.42, mobile ? 2.02 : 1.92, 1.4 + 1.95 * distScale],
      lookAt: [xShift * 0.55, lookY + 0.08, 1.4],
      fov: mobile ? 42 : 34
    }
  }
  // Default: Three-quarter studio composition
  return {
    pos: [xShift, mobile ? 2.12 : 2.02, 1.4 + (mobile ? 4.15 : 3.02) * distScale],
    lookAt: [xShift, lookY, 1.4],
    fov: mobile ? 48 : 40
  }
}

const SOLID_OBSTACLES = [
  { minX: -3.7, maxX: 3.7, minZ: -1.8, maxZ: 3.3 },
  { minX: -11.0, maxX: -4.2, minZ: -5.4, maxZ: 1.2 },
  { minX: 2.9, maxX: 9.8, minZ: -4.6, maxZ: 1.4 },
  { minX: -5.2, maxX: 5.2, minZ: -11.4, maxZ: -7.4 }
]

const ROOM_BOUNDS = { minX: -8.6, maxX: 8.6, minZ: -8.2, maxZ: 20.2, minY: 1.40, maxY: 6.4 }

function resolveCollision(pos, prevPos) {
  pos.x = THREE.MathUtils.clamp(pos.x, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX)
  pos.z = THREE.MathUtils.clamp(pos.z, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ)
  pos.y = THREE.MathUtils.clamp(pos.y, ROOM_BOUNDS.minY, ROOM_BOUNDS.maxY)

  for (const box of SOLID_OBSTACLES) {
    if (pos.x > box.minX && pos.x < box.maxX && pos.z > box.minZ && pos.z < box.maxZ) {
      const prevInsideX = prevPos.x > box.minX && prevPos.x < box.maxX
      const prevInsideZ = prevPos.z > box.minZ && prevPos.z < box.maxZ
      if (!prevInsideX) pos.x = prevPos.x
      else if (!prevInsideZ) pos.z = prevPos.z
      else {
        pos.x = prevPos.x
        pos.z = prevPos.z
      }
    }
  }
  return pos
}

function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4)
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export default function ShowroomCameraController({
  cameraTarget,
  targetVersion,
  inspectAngle = 'threeQuarter',
  inspectModelUrl = '',
  mobile = false,
  instant = false,
  zoomOffset = 0,
  freeLookRef,
  reducedMotion = false,
  onInspectSettled
}) {
  const { camera } = useThree()
  const keysRef = useRef(new Set())
  const savedBeforeInspectRef = useRef(null)
  const prevTargetNameRef = useRef(cameraTarget)
  const settledNotifiedRef = useRef(false)

  const animRef = useRef({
    active: false,
    progress: 1,
    duration: 0.72,
    useQuart: false,
    startPos: new THREE.Vector3(0, 3.22, 20.4),
    endPos: new THREE.Vector3(0, 3.22, 20.4),
    startLook: new THREE.Vector3(0, 3.28, 4.0),
    endLook: new THREE.Vector3(0, 3.28, 4.0),
    startFov: 45,
    endFov: 45
  })

  const currentLookRef = useRef(new THREE.Vector3(0, 3.28, 4.0))
  const yawPitchRef = useRef({ yaw: 0, pitch: 0 })

  useEffect(() => {
    const onDown = (e) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const key = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysRef.current.add(key)
      }
    }
    const onUp = (e) => keysRef.current.delete(e.key.toLowerCase())
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [])

  useEffect(() => {
    const prevName = prevTargetNameRef.current
    const enteringInspect = cameraTarget === 'inspect' && prevName !== 'inspect'
    const angleAdjustInInspect = cameraTarget === 'inspect' && prevName === 'inspect'
    const leavingInspect = cameraTarget === 'restore' && savedBeforeInspectRef.current

    if (enteringInspect) {
      savedBeforeInspectRef.current = {
        pos: camera.position.clone(),
        lookAt: currentLookRef.current.clone(),
        fov: camera.fov
      }
      settledNotifiedRef.current = false
      onInspectSettled?.(false)
    }

    let endPos
    let endLook
    let endFov
    let duration = 0.68
    let useQuart = true

    if (leavingInspect) {
      endPos = savedBeforeInspectRef.current.pos.clone()
      endLook = savedBeforeInspectRef.current.lookAt.clone()
      endFov = savedBeforeInspectRef.current.fov
      duration = 0.70
      useQuart = false
    } else if (cameraTarget === 'inspect') {
      const preset = getInspectionAnglePreset(inspectAngle, inspectModelUrl, mobile)
      endPos = new THREE.Vector3(...preset.pos)
      endLook = new THREE.Vector3(...preset.lookAt)
      endFov = preset.fov
      duration = angleAdjustInInspect ? 0.42 : 0.72
      useQuart = true
    } else {
      const presetGroup = CAMERA_PRESETS[cameraTarget] || CAMERA_PRESETS.overview
      const preset = mobile ? presetGroup.mobile : presetGroup.desktop
      endPos = new THREE.Vector3(...preset.pos)
      endLook = new THREE.Vector3(...preset.lookAt)
      endFov = preset.fov
      duration = cameraTarget === 'overview' && prevName === 'entrance' ? 0.92 : 0.68
      useQuart = cameraTarget !== 'overview'
    }

    prevTargetNameRef.current = cameraTarget

    if (instant) {
      camera.position.copy(endPos)
      currentLookRef.current.copy(endLook)
      camera.fov = endFov
      camera.updateProjectionMatrix()
      camera.lookAt(endLook)
      animRef.current.active = false
      if (cameraTarget === 'inspect') {
        settledNotifiedRef.current = true
        onInspectSettled?.(true)
      }
      return
    }

    animRef.current = {
      active: true,
      progress: 0,
      duration,
      useQuart,
      startPos: camera.position.clone(),
      endPos,
      startLook: currentLookRef.current.clone(),
      endLook,
      startFov: camera.fov,
      endFov
    }
  }, [cameraTarget, targetVersion, inspectAngle, inspectModelUrl, mobile, instant, camera, onInspectSettled])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const anim = animRef.current

    if (anim.active) {
      anim.progress = Math.min(1, anim.progress + dt / anim.duration)
      const eased = anim.useQuart ? easeOutQuart(anim.progress) : easeInOutCubic(anim.progress)
      camera.position.lerpVectors(anim.startPos, anim.endPos, eased)
      currentLookRef.current.lerpVectors(anim.startLook, anim.endLook, eased)
      const nextFov = THREE.MathUtils.lerp(anim.startFov, anim.endFov, eased)
      if (Math.abs(camera.fov - nextFov) > 0.01) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
      camera.lookAt(currentLookRef.current)

      // Trigger synchronized Product Information Panel reveal ONLY once camera locks onto composition (§3 0:33-0:48)
      if (cameraTarget === 'inspect' && !settledNotifiedRef.current && anim.progress >= 0.92) {
        settledNotifiedRef.current = true
        onInspectSettled?.(true)
      }

      if (anim.progress >= 1) {
        anim.active = false
        const dir = currentLookRef.current.clone().sub(camera.position).normalize()
        yawPitchRef.current.yaw = Math.atan2(-dir.x, -dir.z)
        yawPitchRef.current.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.5, 0.5))
      }
      return
    }

    // Subtle living architectural camera motion at Entrance (§3 0:02-0:13)
    if (cameraTarget === 'entrance' && !reducedMotion && !instant) {
      const t = state.clock.elapsedTime
      const preset = mobile ? CAMERA_PRESETS.entrance.mobile : CAMERA_PRESETS.entrance.desktop
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, preset.pos[0] + Math.sin(t * 0.42) * 0.36, dt * 2.5)
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, preset.pos[1] + Math.cos(t * 0.35) * 0.08, dt * 2.5)
      camera.lookAt(currentLookRef.current)
      return
    }

    // Smooth zoom adjustment inside Inspection mode
    if (cameraTarget === 'inspect') {
      const preset = getInspectionAnglePreset(inspectAngle, inspectModelUrl, mobile)
      const baseDir = new THREE.Vector3(...preset.pos).sub(new THREE.Vector3(...preset.lookAt)).normalize()
      const baseDist = new THREE.Vector3(...preset.pos).distanceTo(new THREE.Vector3(...preset.lookAt))
      const desiredDist = THREE.MathUtils.clamp(baseDist + zoomOffset, 1.45, 5.8)
      const desiredPos = new THREE.Vector3(...preset.lookAt).addScaledVector(baseDir, desiredDist)
      camera.position.lerp(desiredPos, 1 - Math.exp(-dt * 9))
      camera.lookAt(currentLookRef.current)
      return
    }

    // Smooth WASD / Arrow + drag-look free-roam with collision boundaries
    const lookDelta = freeLookRef?.current
    let moved = false

    if (lookDelta && (Math.abs(lookDelta.dx) > 0.0001 || Math.abs(lookDelta.dy) > 0.0001)) {
      yawPitchRef.current.yaw -= lookDelta.dx * 0.0042
      yawPitchRef.current.pitch = THREE.MathUtils.clamp(
        yawPitchRef.current.pitch - lookDelta.dy * 0.0030,
        -0.38,
        0.32
      )
      lookDelta.dx = 0
      lookDelta.dy = 0
      moved = true
    }

    const keys = keysRef.current
    if (keys.size > 0) {
      const speed = 5.4 * dt
      const forward = new THREE.Vector3(
        -Math.sin(yawPitchRef.current.yaw),
        0,
        -Math.cos(yawPitchRef.current.yaw)
      ).normalize()
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize()
      const prevPos = camera.position.clone()

      if (keys.has('w') || keys.has('arrowup')) camera.position.addScaledVector(forward, speed)
      if (keys.has('s') || keys.has('arrowdown')) camera.position.addScaledVector(forward, -speed)
      if (keys.has('d') || keys.has('arrowright')) camera.position.addScaledVector(right, speed)
      if (keys.has('a') || keys.has('arrowleft')) camera.position.addScaledVector(right, -speed)

      resolveCollision(camera.position, prevPos)
      moved = true
    }

    if (moved) {
      const dir = new THREE.Vector3(
        -Math.sin(yawPitchRef.current.yaw) * Math.cos(yawPitchRef.current.pitch),
        Math.sin(yawPitchRef.current.pitch),
        -Math.cos(yawPitchRef.current.yaw) * Math.cos(yawPitchRef.current.pitch)
      )
      currentLookRef.current.copy(camera.position).addScaledVector(dir, 5)
      camera.lookAt(currentLookRef.current)
    }
  })

  return null
}
