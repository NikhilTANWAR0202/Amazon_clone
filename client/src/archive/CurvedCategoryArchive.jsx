import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryNavigationRuler from './CategoryNavigationRuler'
import {
  ARCHIVE_PERSPECTIVE,
  arcOffset,
  buildArcIntegral,
  scaleAt,
  screenXAt,
  smoothstep,
  wrapRel
} from './archiveConfig'

const COPIES = 3

/**
 * Masked text swap (exact Leon Vasari Web Animations API translateY(105%) slide — ZERO crossfades)
 */
function swapMaskedText(container, text, dir, reduceMotion) {
  if (!container) return
  const olds = Array.from(container.children)
  const nu = document.createElement('span')
  nu.textContent = text
  container.appendChild(nu)

  if (!olds.length || reduceMotion) {
    olds.forEach((o) => o.remove())
    return
  }

  const timing = { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
  nu.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'translateY(0)' }], timing)

  olds.forEach((old) => {
    if (old.dataset.out) return
    old.dataset.out = '1'
    const from = getComputedStyle(old).transform
    old.getAnimations().forEach((a) => a.cancel())
    const anim = old.animate(
      [{ transform: from === 'none' ? 'translateY(0)' : from }, { transform: `translateY(${-dir * 105}%)` }],
      timing
    )
    anim.onfinish = () => old.remove()
  })
}

export default function CurvedCategoryArchive({
  categories = [],
  scrollRef,
  disabled = false,
  onOpenCategory,
  onCursorChange,
  onReturnToTop
}) {
  const N = categories.length
  const TOT = N * COPIES

  const archiveSectionRef = useRef(null)
  const leftBgRef = useRef(null)
  const rightBgRef = useRef(null)
  const shelfRef = useRef(null)
  const stageRef = useRef(null)
  const openBtnRef = useRef(null)
  const caseRefs = useRef([])
  const lastCatTapRef = useRef({ v: -1, time: 0, x: 0, y: 0 })
  const lastCatPointerTapRef = useRef(0)
  const capTitleRef = useRef(null)
  const capSubRef = useRef(null)
  const capMetaRef = useRef(null)

  const [activeIdx, setActiveIdx] = useState(0)
  const [dotPercent, setDotPercent] = useState(0)

  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  )

  // Mutable animation loop state (zero React re-renders during 60fps spring frames!)
  const animRef = useRef({
    s: N, // start at middle virtual copy, index 0 (Electronics)
    T: N,
    hover: -1,
    active: -1,
    lifts: [],
    mx: typeof window !== 'undefined' ? window.innerWidth / 2 : 960,
    my: typeof window !== 'undefined' ? window.innerHeight / 2 : 540,
    tiltX: 0,
    tiltY: 0,
    dragging: false,
    dragMoved: false,
    dx0: 0,
    downType: 'mouse',
    downVirtualIdx: -1,
    T0: N,
    wheelTimer: null,
    geom: { H: 400, ws: 68, d: 210, gap: 14, W: 1440, cy: 420, U: 520, XS: [] },
    lastCursorMode: 'normal',
    dotPct: 0
  })

  const disabledRef = useRef(disabled)
  disabledRef.current = disabled
  const getScrollP = useCallback(() => Math.max(0, Math.min(1, scrollRef?.current?.smooth ?? 1)), [scrollRef])

  const categoriesRef = useRef(categories)
  categoriesRef.current = categories

  // Build 3 virtual copies so infinite wrapping occurs cleanly behind the curved arc
  const virtualCases = useMemo(() => {
    const out = []
    for (let c = 0; c < COPIES; c++) {
      categories.forEach((cat, idx) => {
        out.push({ cat, idx, v: c * N + idx })
      })
    }
    return out
  }, [categories, N])

  // Reset starting position cleanly once categories arrive from MongoDB
  useEffect(() => {
    if (!N) return
    animRef.current.s = N
    animRef.current.T = N
    animRef.current.lifts = new Array(TOT).fill(0)
    animRef.current.active = -1
  }, [N, TOT])

  const measureGeometry = useCallback(() => {
    if (!shelfRef.current || !stageRef.current) return
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;visibility:hidden;height:var(--H)'
    document.body.appendChild(probe)
    const H = probe.getBoundingClientRect().height || 380
    probe.remove()

    const ws = (H * 142) / 840
    const d = (H * 474) / 900
    const gap = H * 0.036
    const W = window.innerWidth
    const U = H * (W < 768 ? 1.05 : 1.3)
    const XS = buildArcIntegral(U)
    // Compute cy directly in sticky-viewport coordinates matching tokens.css mobile ratios!
    const cy = window.innerHeight * (W < 768 ? (window.innerHeight <= 700 ? 0.35 : 0.39) : 0.41)

    stageRef.current.style.setProperty('--ws', `${ws.toFixed(1)}px`)
    stageRef.current.style.setProperty('--d', `${d.toFixed(1)}px`)
    animRef.current.geom = { H, ws, d, gap, W, cy, U, XS }
  }, [])

  useEffect(() => {
    measureGeometry()
    window.addEventListener('resize', measureGeometry)
    return () => window.removeEventListener('resize', measureGeometry)
  }, [measureGeometry, N])

  const goTarget = useCallback((nextT) => {
    animRef.current.T = nextT
  }, [])

  const jumpToCategoryIndex = useCallback(
    (targetIdx) => {
      if (!N) return
      const base = Math.round(animRef.current.T)
      let r = (((targetIdx - base) % N) + N) % N
      if (r > N / 2) r -= N
      animRef.current.T = base + r
    },
    [N]
  )

  const triggerOpenActive = useCallback(() => {
    if (!N || disabledRef.current) return
    const st = animRef.current
    st.T = Math.round(st.T)
    const ai = (((Math.round(st.s) % N) + N) % N)
    const cat = categoriesRef.current[ai]
    if (!cat) return

    // Read projected screen rect of the active front cover (.cv) for exact clip-path sheet expansion!
    let bestRect = null
    let bestAbs = Infinity
    for (let v = 0; v < TOT; v++) {
      const ar = Math.abs(wrapRel(v, st.s, TOT))
      if (ar < bestAbs) {
        bestAbs = ar
        const node = caseRefs.current[v]
        const cv = node?.querySelector('.cv')
        if (cv) bestRect = cv.getBoundingClientRect()
      }
    }
    onOpenCategory?.(cat, bestRect)
  }, [N, TOT, onOpenCategory])

  // Keyboard & pointer-drag & native touch tap/double-tap & non-trapping horizontal wheel listeners
  useEffect(() => {
    if (!N) return
    const shelf = shelfRef.current

    const resolveVirtualIdx = (clientX, clientY, target) => {
      const caseEl = target?.closest?.('.nv-case')
      if (caseEl) {
        const raw = caseEl.getAttribute('data-v-index')
        if (raw !== null) return Number(raw)
      }
      if (typeof clientX !== 'number' || typeof clientY !== 'number') return -1
      const candidates = []
      for (let v = 0; v < caseRefs.current.length; v++) {
        const el = caseRefs.current[v]
        if (!el || el.style.visibility === 'hidden') continue
        candidates.push({ v, el, z: Number(el.style.zIndex || 0) })
      }
      candidates.sort((a, b) => b.z - a.z)
      for (const { v, el } of candidates) {
        const cv = el.querySelector('.cv')
        if (cv) {
          const r = cv.getBoundingClientRect()
          if (r.width > 30 && clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 8 && clientY <= r.bottom + 8) {
            return v
          }
        }
        const sp = el.querySelector('.sp')
        if (sp) {
          const r = sp.getBoundingClientRect()
          if (r.width > 6 && clientX >= r.left - 6 && clientX <= r.right + 6 && clientY >= r.top - 6 && clientY <= r.bottom + 6) {
            return v
          }
        }
      }
      return -1
    }

    const onPointerDown = (e) => {
      if (disabledRef.current || getScrollP() < 0.45) return
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const st = animRef.current
      st.dragging = true
      st.dragMoved = false
      st.dx0 = e.clientX
      st.downType = e.pointerType || 'mouse'
      st.downVirtualIdx = resolveVirtualIdx(e.clientX, e.clientY, e.target)
      st.T0 = st.T
    }

    const onPointerMove = (e) => {
      const st = animRef.current
      st.mx = e.clientX
      st.my = e.clientY
      if (st.dragging) {
        const dx = e.clientX - st.dx0
        const dragThreshold = st.downType === 'touch' ? 16 : 6
        if (Math.abs(dx) > dragThreshold) st.dragMoved = true
        if (st.dragMoved) {
          st.T = st.T0 - dx / (st.geom.ws + st.geom.gap)
        }
      }
    }

    const onPointerUp = (e) => {
      const st = animRef.current
      if (!st.dragging) return
      const wasDragged = st.dragMoved
      const downV = st.downVirtualIdx
      const pointerType = e.pointerType || st.downType || 'mouse'
      st.dragging = false
      st.downVirtualIdx = -1

      if (wasDragged) {
        st.T = Math.round(st.T)
        setTimeout(() => {
          st.dragMoved = false
        }, 30)
        return
      }

      if (pointerType === 'touch' || pointerType === 'pen') {
        const now = performance.now()
        lastCatPointerTapRef.current = now
        const upX = e.clientX || st.dx0
        const upY = e.clientY || 0
        const tappedV = downV >= 0 ? downV : resolveVirtualIdx(upX, upY, e.target)
        const prev = lastCatTapRef.current
        const dist = Math.hypot(upX - prev.x, upY - prev.y)
        const isDoubleTap =
          prev.v >= 0 &&
          now - prev.time < 520 &&
          ((tappedV >= 0 && prev.v === tappedV) || dist < 96)

        if (isDoubleTap) {
          const targetV = prev.v
          lastCatTapRef.current = { v: -1, time: 0, x: 0, y: 0 }
          const r = wrapRel(targetV, st.s, TOT)
          st.T = Math.round(st.T + r)
          st.s = st.T
          const cat = categoriesRef.current[((targetV % N) + N) % N]
          const cv = caseRefs.current[targetV]?.querySelector('.cv')
          if (cat) onOpenCategory?.(cat, cv ? cv.getBoundingClientRect() : null)
          return
        }

        if (tappedV >= 0) {
          lastCatTapRef.current = { v: tappedV, time: now, x: upX, y: upY }
          const r = wrapRel(tappedV, st.s, TOT)
          if (Math.abs(r) < 0.45) {
            triggerOpenActive()
          } else {
            goTarget(Math.round(st.T + r))
          }
        }
      }
    }

    // Horizontal trackpad/shift-wheel browses categories; vertical wheel NEVER gets trapped!
    const onWheel = (e) => {
      if (disabledRef.current || getScrollP() < 0.72) return
      const horizontalDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0
      if (!horizontalDelta) return
      const st = animRef.current
      st.T += (horizontalDelta / (st.geom.ws + st.geom.gap)) * 0.48
      clearTimeout(st.wheelTimer)
      st.wheelTimer = setTimeout(() => {
        st.T = Math.round(st.T)
      }, 150)
    }

    const onKeyDown = (e) => {
      if (disabledRef.current || getScrollP() < 0.5) return
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goTarget(Math.round(animRef.current.T) + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goTarget(Math.round(animRef.current.T) - 1)
      } else if (e.key === 'Enter' && document.activeElement === document.body) {
        triggerOpenActive()
      }
    }

    shelf?.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('keydown', onKeyDown)

    return () => {
      shelf?.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      clearTimeout(animRef.current.wheelTimer)
    }
  }, [N, TOT, goTarget, triggerOpenActive, getScrollP, onOpenCategory])

  // Single shared 60fps requestAnimationFrame spring loop (exact reference equations!)
  useEffect(() => {
    if (!N) return
    let rafId = 0
    let last = performance.now()
    let lastDotEmit = 0

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = animRef.current
      const { H, ws, d, gap, W, cy, U, XS } = st.geom

      // Faster responsive spring (target 350-650ms settle)
      const springRate = st.dragging ? 19 : 7.4
      const k = reduceMotion ? 1 : 1 - Math.exp(-dt * springRate)
      st.s += (st.T - st.s) * k
      if (Math.abs(st.T - st.s) < 1e-4) st.s = st.T
      if (st.s > TOT * 4 || st.s < -TOT * 4) {
        const shift = Math.round(st.s / TOT) * TOT
        st.s -= shift
        st.T -= shift
      }

      const ai = (((Math.round(st.s) % N) + N) % N)
      if (ai !== st.active) {
        const dir = Math.sign(st.T - st.s) || 1
        st.active = ai
        setActiveIdx(ai)
        const c = categoriesRef.current[ai]
        if (c) {
          swapMaskedText(capTitleRef.current, c.name.toUpperCase(), dir, reduceMotion)
          swapMaskedText(capSubRef.current, c.subtitle, dir, reduceMotion)
          swapMaskedText(
            capMetaRef.current,
            `COLLECTION ${c.collectionNo} — ${c.count} ${c.count === 1 ? 'PRODUCT' : 'PRODUCTS'}`,
            dir,
            reduceMotion
          )
        }
      }

      // Sync horizontal cobalt ruler dot continuously
      if (N > 1) {
        const i0 = Math.floor(st.s)
        const fr = st.s - i0
        const idxA = (((i0 % N) + N) % N)
        const idxB = ((((i0 + 1) % N) + N) % N)
        const targetIndex = idxB > idxA ? idxA + (idxB - idxA) * fr : fr < 0.5 ? idxA : idxB
        const targetPct = (targetIndex / (N - 1)) * 100
        st.dotPct =
          Math.abs(targetPct - st.dotPct) > 45
            ? targetPct
            : st.dotPct + (targetPct - st.dotPct) * (1 - Math.exp(-dt * 14))
        if (now - lastDotEmit > 32) {
          lastDotEmit = now
          setDotPercent(st.dotPct)
        }
      }

      // GPU-composited smooth scroll entrance (ZERO React re-renders, ZERO clip-path repaints!)
      const p = getScrollP()
      const enterT = smoothstep(Math.max(0, Math.min(1, (p - 0.14) / 0.62)))
      const bgT = smoothstep(Math.max(0, Math.min(1, (p - 0.12) / 0.48)))
      const secEl = archiveSectionRef.current
      if (secEl) {
        const layerY = (1 - enterT) * 18
        const layerScale = 0.92 + enterT * 0.08
        secEl.style.transform = `translate3d(0, ${layerY.toFixed(2)}vh, 0) scale(${layerScale.toFixed(4)})`
        secEl.style.opacity = enterT.toFixed(4)
        secEl.style.pointerEvents = p < 0.45 ? 'none' : 'auto'
        secEl.style.visibility = p < 0.05 ? 'hidden' : 'visible'
      }
      if (leftBgRef.current) {
        leftBgRef.current.style.transform = `translate3d(0, ${((1 - bgT) * 44).toFixed(1)}px, 0)`
        leftBgRef.current.style.opacity = bgT.toFixed(4)
      }
      if (rightBgRef.current) {
        rightBgRef.current.style.transform = `translate3d(0, ${((1 - bgT) * -36).toFixed(1)}px, 0)`
        rightBgRef.current.style.opacity = bgT.toFixed(4)
      }

      // Pointer-driven subtle tilt on active center cover
      const ka = 1 - Math.exp(-dt * 7)
      const isInteractive = !disabledRef.current && p > 0.55
      const coverHalf = d * 0.55
      const onCover =
        isInteractive &&
        Math.abs(st.mx - W / 2) < coverHalf &&
        Math.abs(st.my - cy) < H * 0.54 &&
        Math.abs(st.T - st.s) < 0.35

      const wantTiltY = onCover ? ((st.mx - W / 2) / coverHalf) * 8.5 : ((st.mx - W / 2) / Math.max(1, W)) * 3.5
      const wantTiltX = onCover ? -((st.my - cy) / (H / 2)) * 4.8 : 0
      st.tiltY += (wantTiltY - st.tiltY) * ka
      st.tiltX += (wantTiltX - st.tiltX) * ka

      // Update cursor state only on transitions
      const nextCursorMode = isInteractive ? (onCover ? 'open' : st.hover >= 0 ? 'spine' : 'normal') : 'normal'
      if (nextCursorMode !== st.lastCursorMode && p > 0.55 && !disabledRef.current) {
        st.lastCursorMode = nextCursorMode
        onCursorChange?.(nextCursorMode, 'EXPLORE')
      }

      // Apply exact Leon Vasari curved arc transforms to all virtual collector cases
      for (let v = 0; v < TOT; v++) {
        const el = caseRefs.current[v]
        if (!el) continue
        const r = wrapRel(v, st.s, TOT)
        const ar = Math.abs(r)
        const o = smoothstep(Math.max(0, 1 - ar))
        const u = arcOffset(r, ws, d, gap)

        if (Math.abs(u) > U * 1.98) {
          el.style.visibility = 'hidden'
          continue
        }
        el.style.visibility = ''

        const liftTarget = v === st.hover && ar > 0.5 && isInteractive ? 1 : 0
        st.lifts[v] = (st.lifts[v] || 0) + (liftTarget - (st.lifts[v] || 0)) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 12))

        const sc = scaleAt(u, U)
        const inv = 1 / sc
        const z = ARCHIVE_PERSPECTIVE * (1 - inv) + o * H * 0.1
        const x = screenXAt(u, XS) * inv
        const y = (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012 - st.lifts[v] * H * 0.05) * inv
        const rotY = Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) - 90 * o + st.tiltY * o
        const rotX = st.tiltX * o

        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
        el.style.zIndex = String(Math.round(3000 + z))

        const spNode = el.children[0]
        const cvNode = el.children[1]
        if (spNode) spNode.style.setProperty('--shade', Math.min(0.6, o * 0.52 + (1 - sc) * 0.34).toFixed(3))
        if (cvNode) cvNode.style.setProperty('--shade', ((1 - o) * 0.82).toFixed(3))
      }

      // Position center-left Explore circle button directly on the active cover's lower-left corner
      if (openBtnRef.current) {
        const settle = smoothstep(Math.max(0, 1 - Math.abs(st.T - st.s) * 3))
        openBtnRef.current.style.left = `${(W / 2 - d * 0.5 - 6).toFixed(1)}px`
        openBtnRef.current.style.top = `${(cy + H * 0.34).toFixed(1)}px`
        openBtnRef.current.style.transform = `scale(${!isInteractive ? 0 : settle.toFixed(3)})`
      }

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafId)
  }, [N, TOT, reduceMotion, onCursorChange, getScrollP])

  return (
    <section
      ref={archiveSectionRef}
      id="collections-archive"
      className="nv-archive-layer"
      aria-label="Curved 3D Product Category Archive"
      style={{
        transform: 'translate3d(0, 18vh, 0) scale(0.92)',
        opacity: 0,
        pointerEvents: 'none',
        visibility: 'hidden'
      }}
    >
      {/* Oversized Editorial Cobalt-Gray Halftone Background Lettering */}
      <div
        ref={leftBgRef}
        className="nv-halftone-bg is-left"
        aria-hidden="true"
        style={{ transform: 'translate3d(0, 44px, 0)', opacity: 0 }}
      >
        ARCHIVE
      </div>
      <div
        ref={rightBgRef}
        className="nv-halftone-bg is-right"
        aria-hidden="true"
        style={{ transform: 'translate3d(0, -36px, 0)', opacity: 0 }}
      >
        NEST
      </div>

      {/* Soft Architectural Floor Shadow */}
      <div className="nv-floor" aria-hidden="true" />

      {/* Curved 3D Collector Case Shelf */}
      <div ref={shelfRef} className="nv-shelf" role="region" aria-label="Curved category cases">
        <div ref={stageRef} className="nv-stage">
          {virtualCases.map(({ cat, v }) => (
            <div
              key={`${cat.slug}-${v}`}
              ref={(el) => {
                caseRefs.current[v] = el
              }}
              className="nv-case"
              data-category={cat.name}
              data-v-index={v}
              onPointerEnter={() => {
                animRef.current.hover = v
              }}
              onPointerLeave={() => {
                if (animRef.current.hover === v) animRef.current.hover = -1
              }}
              onClick={() => {
                if (performance.now() - lastCatPointerTapRef.current < 380) return
                const st = animRef.current
                if (st.dragMoved) return
                const r = wrapRel(v, st.s, TOT)
                if (Math.abs(r) < 0.45) {
                  triggerOpenActive()
                } else {
                  goTarget(Math.round(st.T + r))
                }
              }}
              onDoubleClick={() => {
                if (disabledRef.current || performance.now() - lastCatPointerTapRef.current < 380) return
                const st = animRef.current
                const r = wrapRel(v, st.s, TOT)
                st.T = Math.round(st.T + r)
                st.s = st.T
                const cv = caseRefs.current[v]?.querySelector('.cv')
                onOpenCategory?.(cat, cv ? cv.getBoundingClientRect() : null)
              }}
            >
              {/* 5 physical faces giving authentic 3D collector-box thickness */}
              <div className="nv-face sp" style={{ backgroundImage: `url(${cat.spineUrl})` }} />
              <div className="nv-face cv" style={{ backgroundImage: `url(${cat.coverUrl})` }} />
              <div className="nv-face bk" />
              <div className="nv-face rv" />
              <div className="nv-face tp" />
              <div className="nv-face bt" />
            </div>
          ))}
        </div>
      </div>

      {/* Center-Left Circular Explore Button */}
      <button
        ref={openBtnRef}
        type="button"
        className="nv-open-circle"
        aria-label={`Explore ${categories[activeIdx]?.name || 'selected'} collection`}
        onClick={triggerOpenActive}
      >
        <svg viewBox="0 0 14 14" width="13" height="13" fill="none">
          <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
        </svg>
      </button>

      {/* Masked Active Category Captions (Slide out/in — ZERO crossfade) */}
      <div className="nv-cap" aria-live="polite">
        <span ref={capTitleRef} className="nv-ln nv-cap-title" />
        <span ref={capSubRef} className="nv-ln nv-cap-sub" />
        <span className="nv-cap-rule" aria-hidden="true" />
        <span ref={capMetaRef} className="nv-ln nv-cap-meta" />
        <button type="button" className="nv-cap-cta" onClick={triggerOpenActive}>
          Explore Collection
        </button>
      </div>

      {/* Prev / Next Cobalt Arrows */}
      <button
        type="button"
        className="nv-arrow is-left"
        aria-label="Previous category"
        onClick={() => goTarget(Math.round(animRef.current.T) - 1)}
      >
        <svg viewBox="0 0 26 12">
          <path d="M6 1L1 6l5 5M1 6h25" fill="none" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      </button>
      <button
        type="button"
        className="nv-arrow is-right"
        aria-label="Next category"
        onClick={() => goTarget(Math.round(animRef.current.T) + 1)}
      >
        <svg viewBox="0 0 26 12">
          <path d="M20 1l5 5-5 5M25 6H0" fill="none" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      </button>

      {/* Horizontal Cobalt Category Navigation Ruler */}
      <CategoryNavigationRuler
        categories={categories}
        activeIndex={activeIdx}
        dotPercent={dotPercent}
        onSelectCategory={jumpToCategoryIndex}
      />

      {/* Minimal Archival Footer Bar */}
      <footer className="nv-foot">
        <span className="nv-lbl">
          NEST ARCHIVE · <span className="nv-hide-sm">{categories.length} COLLECTIONS · </span>
          {categories.reduce((acc, c) => acc + c.count, 0)} OBJECTS
        </span>
        <span className="nv-lbl" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <button type="button" onClick={onReturnToTop} style={{ background: 'none', border: 0, color: 'inherit', padding: 0 }}>
            ↑ Top
          </button>
          <Link to="/products">Catalog</Link>
        </span>
      </footer>
    </section>
  )
}
