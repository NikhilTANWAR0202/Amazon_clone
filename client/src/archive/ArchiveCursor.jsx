import { useEffect, useRef } from 'react'

/**
 * ArchiveCursor — Adapted Leon Vasari custom circular cursor for desktop fine pointers.
 * States:
 *   - normal: thin ink ring + center dot
 *   - spine: compact 0.72x circle over inactive spines / cases
 *   - open: solid cobalt circle with label ("EXPLORE", "VIEW", or "DRAG 3D")
 *   - btn: compact 0.55x circle over links & buttons
 * Disabled automatically on coarse/touch pointers and never intercepts events.
 */
export default function ArchiveCursor({ mode = 'normal', label = 'EXPLORE', active = true }) {
  const curRef = useRef(null)
  const targetRef = useRef({ x: -120, y: -120 })
  const currentRef = useRef({ x: -120, y: -120 })
  const btnHoverRef = useRef(false)
  const modeRef = useRef(mode)
  modeRef.current = mode

  useEffect(() => {
    if (!active) return
    const isFine = window.matchMedia?.('(pointer: fine)').matches
    if (!isFine) return

    document.documentElement.classList.add('nv-custom-cursor')

    const onMove = (e) => {
      targetRef.current.x = e.clientX
      targetRef.current.y = e.clientY
      const el = e.target
      if (el && typeof el.closest === 'function') {
        const isInteractiveBtn =
          Boolean(el.closest('button, a, input, select, textarea, .nv-ruler-hit')) &&
          !el.closest('.nv-case')
        btnHoverRef.current = isInteractiveBtn
      }
    }

    const onLeave = () => {
      targetRef.current.x = -120
      targetRef.current.y = -120
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave, { passive: true })

    let rafId = 0
    let last = performance.now()
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = 1 - Math.exp(-dt * 18)
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * k
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * k

      const node = curRef.current
      if (node) {
        node.style.transform = `translate3d(${currentRef.current.x.toFixed(1)}px, ${currentRef.current.y.toFixed(1)}px, 0)`
        const m = modeRef.current
        node.classList.toggle('is-open', m === 'open')
        node.classList.toggle('is-spine', m === 'spine')
        node.classList.toggle('is-btn', m !== 'open' && btnHoverRef.current)
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      document.documentElement.classList.remove('nv-custom-cursor')
    }
  }, [active])

  return (
    <div ref={curRef} className="nv-cur" aria-hidden="true">
      <span className="nv-cur-ring" />
      <span className="nv-cur-dot" />
      <span className="nv-cur-txt">{label}</span>
    </div>
  )
}
