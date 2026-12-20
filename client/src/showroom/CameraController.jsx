import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Varied Architectural Camera Presets — NOVORA 3D Champagne Edition
 * Provides distinct architectural perspectives (NOT identical straight-on shots):
 * - entrance: Monumental portal + NOVORA brushed champagne sculpture
 * - overview: Elevated architectural nave view showing skylights, apse, island, alcoves & table
 * - side: Dynamic three-quarter diagonal showroom composition across colonnade & fixtures
 * - alcove: Close-up three-quarter view of Recessed Arched Limestone Wall Alcoves
 * - table: Close-up three-quarter view of Curved Limestone Demonstration Table
 * - vitrines: Close-up of Bronze-Framed Glass Display Vitrines
 * - inspect: Studio plinth framing (product left-centered on desktop, top-centered on mobile)
 */
export const CAMERA_PRESETS = {
  entrance: {
    desktop: { pos: [0, 3.25, 20.6], lookAt: [0, 3.3, 4.0], fov: 45 },
    mobile: { pos: [0, 3.18, 21.8], lookAt: [0, 3.2, 4.0], fov: 52 }
  },
  overview: {
    desktop: { pos: [0, 3.15, 9.8], lookAt: [0, 2.55, -4.5], fov: 50 },
    mobile: { pos: [0, 2.95, 10.9], lookAt: [0, 2.25, -3.5], fov: 58 }
  },
  side: {
    desktop: { pos: [-6.5, 2.75, 6.2], lookAt: [2.2, 1.65, -2.4], fov: 46 },
    mobile: { pos: [-5.8, 2.6, 6.6], lookAt: [1.6, 1.6, -2.2], fov: 54 }
  },
  alcove: {
    desktop: { pos: [-1.75, 2.38, 2.55], lookAt: [-7.55, 2.32, -2.15], fov: 46 },
    mobile: { pos: [-1.3, 2.25, 3.0], lookAt: [-7.55, 2.25, -2.15], fov: 54 }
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
 * Solid AABB Collision Boundaries inside the Flagship Showroom
 * Prevents walking/drifting through walls, columns, center island, alcoves, demo table, or vitrines.
 */
const SOLID_OBSTACLES = [
  // Centerpiece island + flanking pedestals
  { minX: -3.5, maxX: 3.5, minZ: -0.3, maxZ: 3.3 },
  // Left recessed alcove wall bay
  { minX: -11.0, maxX: -4.2, minZ: -5.4, maxZ: 1.2 },
  // Right curved demonstration table
  { minX: 2.9, maxX: 9.8, minZ: -4.6, maxZ: 1.4 },
  // Rear glass vitrines
  { minX: -5.2, maxX: 5.2, minZ: -11.4, maxZ: -7.4 }
]

const ROOM_BOUNDS = { minX: -8.6, maxX: 8.6, minZ: -8.2, maxZ: 19.8, minY: 1.45, maxY: 6.4 }

function resolveCollision(pos, prevPos) {
  pos.x = THREE.MathUtils.clamp(pos.x, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX)
  pos.z = THREE.MathUtils.clamp(pos.z, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ)
  pos.y = THREE.MathUtils.clamp(pos.y, ROOM_BOUNDS.minY, ROOM_BOUNDS.maxY)

  for (const box of SOLID_OBSTACLES) {
    if (pos.x > box.minX && pos.x < box.maxX && pos.z > box.minZ && pos.z < box.maxZ) {
      // Revert only the colliding axis so player slides smoothly along fixture edge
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

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/**
 * ShowroomCameraController
 * - Smooth ease-in-out cubic cinematic flights between entrance, overview, side, racks & inspection
 * - Free-roam WASD / Arrow movement + gentle drag-look with collision detection
 * - Exact previous showroom camera restore when closing Product Inspection
 */
export default function ShowroomCameraController({
  cameraTarget,
  targetVersion,
  mobile = false,
  instant = false,
  zoomOffset = 0,
  freeLookRef
}) {
  const { camera } = useThree()
  const keysRef = useRef(new Set())
  const savedBeforeInspectRef = useRef(null)
  const prevTargetNameRef = useRef(cameraTarget)

  const animRef = useRef({
    active: false,
    progress: 1,
    duration: 1.25,
    startPos: new THREE.Vector3(0, 3.0, 18.0),
    endPos: new THREE.Vector3(0, 3.0, 18.0),
    startLook: new THREE.Vector3(0, 3.4, 5.0),
    endLook: new THREE.Vector3(0, 3.4, 5.0),
    startFov: 42,
    endFov: 42
  })

  const currentLookRef = useRef(new THREE.Vector3(0, 3.4, 5.0))
  const yawPitchRef = useRef({ yaw: 0, pitch: 0 })

  // Listen for keyboard WASD / Arrow free-roam (disabled when typing in search/inputs)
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

  // Trigger smooth eased transition whenever cameraTarget or targetVersion changes
  useEffect(() => {
    const prevName = prevTargetNameRef.current
    const enteringInspect = cameraTarget === 'inspect' && prevName !== 'inspect'
    const leavingInspect = cameraTarget === 'restore' && savedBeforeInspectRef.current

    if (enteringInspect) {
      savedBeforeInspectRef.current = {
        pos: camera.position.clone(),
        lookAt: currentLookRef.current.clone(),
        fov: camera.fov
      }
    }

    let endPos
    let endLook
    let endFov

    if (leavingInspect) {
      endPos = savedBeforeInspectRef.current.pos.clone()
      endLook = savedBeforeInspectRef.current.lookAt.clone()
      endFov = savedBeforeInspectRef.current.fov
    } else {
      const presetGroup = CAMERA_PRESETS[cameraTarget] || CAMERA_PRESETS.overview
      const preset = mobile ? presetGroup.mobile : presetGroup.desktop
      endPos = new THREE.Vector3(...preset.pos)
      endLook = new THREE.Vector3(...preset.lookAt)
      endFov = preset.fov
    }

    prevTargetNameRef.current = cameraTarget

    if (instant) {
      camera.position.copy(endPos)
      currentLookRef.current.copy(endLook)
      camera.fov = endFov
      camera.updateProjectionMatrix()
      camera.lookAt(endLook)
      animRef.current.active = false
      return
    }

    animRef.current = {
      active: true,
      progress: 0,
      duration: cameraTarget === 'overview' && prevName === 'entrance' ? 1.55 : 1.15,
      startPos: camera.position.clone(),
      endPos,
      startLook: currentLookRef.current.clone(),
      endLook,
      startFov: camera.fov,
      endFov
    }
  }, [cameraTarget, targetVersion, mobile, instant, camera])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const anim = animRef.current

    if (anim.active) {
      anim.progress = Math.min(1, anim.progress + dt / anim.duration)
      const eased = easeInOutCubic(anim.progress)
      camera.position.lerpVectors(anim.startPos, anim.endPos, eased)
      currentLookRef.current.lerpVectors(anim.startLook, anim.endLook, eased)
      const nextFov = THREE.MathUtils.lerp(anim.startFov, anim.endFov, eased)
      if (Math.abs(camera.fov - nextFov) > 0.01) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
      camera.lookAt(currentLookRef.current)
      if (anim.progress >= 1) {
        anim.active = false
        // Initialize yaw/pitch from settled direction for seamless free-roam
        const dir = currentLookRef.current.clone().sub(camera.position).normalize()
        yawPitchRef.current.yaw = Math.atan2(-dir.x, -dir.z)
        yawPitchRef.current.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.5, 0.5))
      }
      return
    }

    // Zoom offset inside Inspection mode
    if (cameraTarget === 'inspect') {
      const preset = mobile ? CAMERA_PRESETS.inspect.mobile : CAMERA_PRESETS.inspect.desktop
      const desiredZ = THREE.MathUtils.clamp(preset.pos[2] + zoomOffset, 2.75, 6.2)
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, 1 - Math.exp(-dt * 8))
      camera.lookAt(currentLookRef.current)
      return
    }

    // Gentle free-roam inside showroom (never while on entrance or inspect)
    if (cameraTarget !== 'entrance') {
      const lookDelta = freeLookRef?.current
      let moved = false

      if (lookDelta && (Math.abs(lookDelta.dx) > 0.0001 || Math.abs(lookDelta.dy) > 0.0001)) {
        yawPitchRef.current.yaw -= lookDelta.dx * 0.0038
        yawPitchRef.current.pitch = THREE.MathUtils.clamp(
          yawPitchRef.current.pitch - lookDelta.dy * 0.0028,
          -0.38,
          0.32
        )
        lookDelta.dx = 0
        lookDelta.dy = 0
        moved = true
      }

      const keys = keysRef.current
      if (keys.size > 0) {
        const speed = 4.6 * dt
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
    }
  })

  return null
}
