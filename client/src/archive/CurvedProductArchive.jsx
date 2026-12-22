import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ARCHIVE_PERSPECTIVE,
  arcOffset,
  buildArcIntegral,
  scaleAt,
  screenXAt,
  smoothstep
} from './archiveConfig'

/**
 * Product-proportional physical packaging dimensions (never identical generic cubes! §17)
 * Adapts cleanly to both desktop widescreen and portrait phone viewports (360px - 430px)
 */
function productDimensions(product, baseH, stageW = 1000) {
  const isCompact = stageW < 640
  if (isCompact) {
    const maxW = Math.min(stageW * 0.62, 236)
    const cardW = Math.max(176, Math.min(maxW, baseH * 0.72))
    const cardH = Math.max(236, Math.min(baseH * 0.94, 318))
    const spW = Math.max(36, Math.min(46, cardH * 0.145))
    return { w: cardW, h: cardH, sp: spW }
  }
  const hay = `${product?.title || ''} ${product?.category || ''}`.toLowerCase()
  if (/macbook|laptop|xps|pavilion|tv|qled/.test(hay)) {
    return { w: baseH * 0.78, h: baseH * 0.88, sp: baseH * 0.14 }
  }
  if (/iphone|galaxy|oneplus|smartphone|phone/.test(hay)) {
    return { w: baseH * 0.56, h: baseH * 0.96, sp: baseH * 0.12 }
  }
  if (/headphone|wh-1000|camera|speaker|console|controller/.test(hay)) {
    return { w: baseH * 0.68, h: baseH * 0.94, sp: baseH * 0.16 }
  }
  return { w: baseH * 0.62, h: baseH * 0.92, sp: baseH * 0.14 }
}

/**
 * CurvedProductArchive — Second Interactive Curved 3D Archive for Individual MongoDB Products (§17)
 * - Displays every real product in the opened category along the same curved perspective arc (P=1400)
 * - Selected product glides to center, enlarges slightly, rotates into front presentation angle
 * - Clicking off-center items centers them; clicking centered item opens ProductInspectionSheet
 * - Preserves exact browsing index when returning from product inspection!
 */
export default function CurvedProductArchive({
  products = [],
  initialIndex = 0,
  onSelectProduct,
  onActiveIndexChange,
  onCursorChange,
  disabled = false
}) {
  const N = products.length
  const shelfRef = useRef(null)
  const stageRef = useRef(null)
  const cardRefs = useRef([])
  const mountedAtRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0)
  const lastTapRef = useRef({ idx: -1, time: 0, x: 0, y: 0 })
  const lastPointerTapHandledRef = useRef(0)

  useEffect(() => {
    mountedAtRef.current = performance.now()
    lastTapRef.current = { idx: -1, time: 0, x: 0, y: 0 }
  }, [N])

  const [activeIdx, setActiveIdx] = useState(Math.min(initialIndex, Math.max(0, N - 1)))
  const [stageDims, setStageDims] = useState({ H: 340, W: 1000 })

  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  )

  const animRef = useRef({
    s: Math.min(initialIndex, Math.max(0, N - 1)),
    T: Math.min(initialIndex, Math.max(0, N - 1)),
    hover: -1,
    active: Math.min(initialIndex, Math.max(0, N - 1)),
    lifts: new Array(Math.max(1, N)).fill(0),
    mx: 960,
    my: 440,
    tiltX: 0,
    tiltY: 0,
    dragging: false,
    dragMoved: false,
    dx0: 0,
    dy0: 0,
    downType: 'mouse',
    downCardIdx: -1,
    T0: 0,
    geom: { H: 340, ws: 58, d: 230, gap: 18, W: 1000, cy: 360, U: 460, XS: [] },
    lastCursor: 'normal'
  })

  const disabledRef = useRef(disabled)
  disabledRef.current = disabled

  const productsRef = useRef(products)
  productsRef.current = products

  const clampTarget = useCallback(
    (val) => Math.max(0, Math.min(Math.max(0, N - 1), val)),
    [N]
  )

  const measure = useCallback(() => {
    if (!shelfRef.current) return
    const rect = shelfRef.current.getBoundingClientRect()
    const W = Math.max(300, rect.width || window.innerWidth)
    const isCompact = W < 640
    const H = isCompact
      ? Math.max(248, Math.min(rect.height * 0.82, W * 0.92, 336))
      : Math.max(260, Math.min(rect.height * 0.74, 386))
    const ws = isCompact ? Math.max(36, H * 0.145) : H * 0.16
    const d = isCompact ? Math.min(W * 0.62, H * 0.72) : H * 0.68
    const gap = isCompact ? 11 : H * 0.045
    const U = isCompact ? Math.max(W * 0.92, H * 1.15) : H * 1.45
    const XS = buildArcIntegral(U)
    animRef.current.geom = { H, ws, d, gap, W, cy: rect.top + rect.height / 2, U, XS, left: rect.left }
    setStageDims((prev) =>
      Math.abs(prev.H - H) > 2 || Math.abs(prev.W - W) > 2 ? { H, W } : prev
    )
  }, [])

  useEffect(() => {
    measure()
    let ro = null
    if (typeof ResizeObserver !== 'undefined' && shelfRef.current) {
      ro = new ResizeObserver(() => measure())
      ro.observe(shelfRef.current)
    }
    window.addEventListener('resize', measure)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [measure, N])

  const openProductAt = useCallback(
    (idx) => {
      if (!N || disabledRef.current) return
      if (performance.now() - mountedAtRef.current < 480) return
      const clamped = Math.round(clampTarget(idx))
      animRef.current.T = clamped
      const prod = productsRef.current[clamped]
      if (!prod) return
      const node = cardRefs.current[clamped]
      const front = node?.querySelector('.nv-prod-front')
      const rect = front ? front.getBoundingClientRect() : null
      onSelectProduct?.(prod, rect, clamped)
    },
    [N, clampTarget, onSelectProduct]
  )

  const openCenteredProduct = useCallback(() => {
    openProductAt(Math.round(clampTarget(animRef.current.T)))
  }, [clampTarget, openProductAt])

  const resolveCardIdxAtPoint = useCallback((clientX, clientY, target) => {
    const cardEl = target?.closest?.('.nv-prod-card-3d')
    if (cardEl) {
      const raw = cardEl.getAttribute('data-card-index')
      if (raw !== null) return Number(raw)
    }
    if (typeof clientX !== 'number' || typeof clientY !== 'number') return -1
    // Geometric z-ordered fallback (bypasses Blink/WebKit preserve-3d raycast misses on rotateY(90deg) faces!)
    const candidates = []
    for (let i = 0; i < cardRefs.current.length; i++) {
      const el = cardRefs.current[i]
      if (!el || el.style.visibility === 'hidden') continue
      const z = Number(el.style.zIndex || 0)
      candidates.push({ i, el, z })
    }
    candidates.sort((a, b) => b.z - a.z)
    for (const { i, el } of candidates) {
      const front = el.querySelector('.nv-prod-front')
      if (front) {
        const r = front.getBoundingClientRect()
        if (r.width > 30 && clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 8 && clientY <= r.bottom + 8) {
          return i
        }
      }
      const spine = el.querySelector('.nv-prod-spine')
      if (spine) {
        const r = spine.getBoundingClientRect()
        if (r.width > 6 && clientX >= r.left - 6 && clientX <= r.right + 6 && clientY >= r.top - 6 && clientY <= r.bottom + 6) {
          return i
        }
      }
    }
    return -1
  }, [])

  // Unified Pointer drag + native touch double-tap + horizontal wheel + keyboard controls
  useEffect(() => {
    if (!N) return
    const shelf = shelfRef.current

    const onDown = (e) => {
      if (disabledRef.current || performance.now() - mountedAtRef.current < 420) return
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const st = animRef.current
      st.dragging = true
      st.dragMoved = false
      st.dx0 = e.clientX
      st.dy0 = e.clientY
      st.downType = e.pointerType || 'mouse'
      st.downCardIdx = resolveCardIdxAtPoint(e.clientX, e.clientY, e.target)
      st.T0 = st.T
    }

    const onMove = (e) => {
      const st = animRef.current
      st.mx = e.clientX
      st.my = e.clientY
      if (st.dragging) {
        const dx = e.clientX - st.dx0
        const dragThreshold = st.downType === 'touch' ? 16 : 6
        if (Math.abs(dx) > dragThreshold) st.dragMoved = true
        if (st.dragMoved) {
          st.T = clampTarget(st.T0 - dx / (st.geom.ws + st.geom.gap + 28))
        }
      }
    }

    const onUp = (e) => {
      const st = animRef.current
      if (!st.dragging) return
      const wasDragged = st.dragMoved
      const downIdx = st.downCardIdx
      const pointerType = e.pointerType || st.downType || 'mouse'
      st.dragging = false
      st.downCardIdx = -1

      if (wasDragged) {
        st.T = Math.round(clampTarget(st.T))
        setTimeout(() => {
          st.dragMoved = false
        }, 30)
        return
      }

      // Handle touch & pen taps + double-taps natively on pointerup
      // (mobile browsers do NOT fire dblclick reliably on touch screens!)
      if (pointerType === 'touch' || pointerType === 'pen') {
        const now = performance.now()
        lastPointerTapHandledRef.current = now
        const upX = e.clientX || st.dx0
        const upY = e.clientY || st.dy0
        const tappedIdx = downIdx >= 0 ? downIdx : resolveCardIdxAtPoint(upX, upY, e.target)
        const prev = lastTapRef.current
        const dist = Math.hypot(upX - prev.x, upY - prev.y)
        const isDoubleTap =
          prev.idx >= 0 &&
          now - prev.time < 520 &&
          ((tappedIdx >= 0 && prev.idx === tappedIdx) || dist < 96)

        if (isDoubleTap) {
          lastTapRef.current = { idx: -1, time: 0, x: 0, y: 0 }
          openProductAt(prev.idx)
          return
        }

        if (tappedIdx >= 0) {
          lastTapRef.current = { idx: tappedIdx, time: now, x: upX, y: upY }
          const r = tappedIdx - st.s
          if (Math.abs(r) < 0.45) {
            openProductAt(tappedIdx)
          } else {
            st.T = tappedIdx
          }
        }
      }
    }

    const onCancel = () => {
      const st = animRef.current
      if (st.dragging) {
        st.dragging = false
        st.downCardIdx = -1
        if (st.dragMoved) st.T = Math.round(clampTarget(st.T))
        st.dragMoved = false
      }
    }

    const onKey = (e) => {
      if (disabledRef.current) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        animRef.current.T = clampTarget(Math.round(animRef.current.T) + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        animRef.current.T = clampTarget(Math.round(animRef.current.T) - 1)
      } else if (e.key === 'Enter') {
        openCenteredProduct()
      }
    }

    let wheelSnapTimer = null
    const onWheel = (e) => {
      if (disabledRef.current) return
      e.preventDefault()
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      animRef.current.T = clampTarget(animRef.current.T + delta * 0.0042)
      clearTimeout(wheelSnapTimer)
      wheelSnapTimer = setTimeout(() => {
        animRef.current.T = Math.round(clampTarget(animRef.current.T))
      }, 150)
    }

    shelf?.addEventListener('pointerdown', onDown)
    shelf?.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onKey)

    return () => {
      clearTimeout(wheelSnapTimer)
      shelf?.removeEventListener('pointerdown', onDown)
      shelf?.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('keydown', onKey)
    }
  }, [N, clampTarget, openCenteredProduct, openProductAt, resolveCardIdxAtPoint])

  // Shared 60fps curved arc frame loop
  useEffect(() => {
    if (!N) return
    let rafId = 0
    let last = performance.now()

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = animRef.current
      const { H, ws, d, gap, W, cy, U, XS, left = 0 } = st.geom

      const k = reduceMotion ? 1 : 1 - Math.exp(-dt * (st.dragging ? 18 : 7.8))
      st.s += (st.T - st.s) * k
      if (Math.abs(st.T - st.s) < 1e-4) st.s = st.T

      const ai = Math.round(clampTarget(st.s))
      if (ai !== st.active) {
        st.active = ai
        setActiveIdx(ai)
        onActiveIndexChange?.(ai)
      }

      const stageCenterX = left + W / 2
      const onCenter =
        !disabledRef.current &&
        Math.abs(st.mx - stageCenterX) < d * 0.56 &&
        Math.abs(st.my - cy) < H * 0.52 &&
        Math.abs(st.T - st.s) < 0.35

      const ka = 1 - Math.exp(-dt * 7)
      st.tiltY += ((onCenter ? ((st.mx - stageCenterX) / (d * 0.56)) * 9 : 0) - st.tiltY) * ka
      st.tiltX += ((onCenter ? -((st.my - cy) / (H / 2)) * 5 : 0) - st.tiltX) * ka

      const nextCur = !disabledRef.current ? (onCenter ? 'open' : st.hover >= 0 ? 'spine' : 'normal') : 'normal'
      if (nextCur !== st.lastCursor) {
        st.lastCursor = nextCur
        onCursorChange?.(nextCur, 'VIEW')
      }

      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i]
        if (!el) continue
        const r = i - st.s
        const ar = Math.abs(r)
        const o = smoothstep(Math.max(0, 1 - ar))
        const u = arcOffset(r, ws, d, gap)

        if (Math.abs(u) > U * 2.15) {
          el.style.visibility = 'hidden'
          continue
        }
        el.style.visibility = ''

        const liftTarget = i === st.hover && ar > 0.45 && !disabledRef.current ? 1 : 0
        st.lifts[i] = (st.lifts[i] || 0) + (liftTarget - (st.lifts[i] || 0)) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 12))

        const sc = scaleAt(u, U)
        const inv = 1 / sc
        const z = ARCHIVE_PERSPECTIVE * (1 - inv) + o * H * 0.14
        const x = screenXAt(u, XS) * inv
        const y = (H * 0.5 * (1 - sc) * 0.36 + o * H * 0.01 - st.lifts[i] * H * 0.05) * inv
        const rotY = Math.sign(u) * Math.min(1, Math.abs(u) / U) * 28 * (1 - o) - 90 * o + st.tiltY * o
        const rotX = st.tiltX * o

        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
        el.style.zIndex = String(Math.round(3000 + z))

        const spFace = el.children[0]
        const frontFace = el.children[1]
        if (spFace) spFace.style.setProperty('--shade', Math.min(0.56, o * 0.5 + (1 - sc) * 0.3).toFixed(3))
        if (frontFace) frontFace.style.setProperty('--shade', ((1 - o) * 0.78).toFixed(3))
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [N, clampTarget, reduceMotion, onActiveIndexChange, onCursorChange])

  const handleCardClick = useCallback(
    (idx, e) => {
      const now = performance.now()
      // Ignore ghost click from category opening or synthetic click immediately after touch pointerup
      if (now - mountedAtRef.current < 420 || now - lastPointerTapHandledRef.current < 380) return
      if (animRef.current.dragMoved || disabledRef.current) return
      const prev = lastTapRef.current
      const dist = Math.hypot((e?.clientX || 0) - prev.x, (e?.clientY || 0) - prev.y)
      const isDoubleTap = prev.idx >= 0 && now - prev.time < 500 && (prev.idx === idx || dist < 72)

      if (isDoubleTap) {
        lastTapRef.current = { idx: -1, time: 0, x: 0, y: 0 }
        openProductAt(prev.idx)
        return
      }

      lastTapRef.current = { idx, time: now, x: e?.clientX || 0, y: e?.clientY || 0 }
      const r = idx - animRef.current.s
      if (Math.abs(r) < 0.45) {
        openProductAt(idx)
      } else {
        animRef.current.T = idx
      }
    },
    [openProductAt]
  )

  const handleShelfClick = useCallback(
    (e) => {
      const idx = resolveCardIdxAtPoint(e.clientX, e.clientY, e.target)
      if (idx >= 0) {
        handleCardClick(idx, e)
      }
    },
    [handleCardClick, resolveCardIdxAtPoint]
  )

  const handleShelfDoubleClick = useCallback(
    (e) => {
      if (disabledRef.current) return
      const now = performance.now()
      if (now - lastPointerTapHandledRef.current < 380) return
      const prev = lastTapRef.current
      const dist = Math.hypot((e?.clientX || 0) - prev.x, (e?.clientY || 0) - prev.y)
      if (prev.idx >= 0 && now - prev.time < 550 && dist < 84) {
        lastTapRef.current = { idx: -1, time: 0, x: 0, y: 0 }
        openProductAt(prev.idx)
        return
      }
      const hitIdx = resolveCardIdxAtPoint(e.clientX, e.clientY, e.target)
      if (hitIdx >= 0) {
        openProductAt(hitIdx)
        return
      }
      openCenteredProduct()
    },
    [openProductAt, openCenteredProduct, resolveCardIdxAtPoint]
  )

  const activeProduct = products[activeIdx] || products[0]
  const baseH = stageDims.H || 340
  const stageW = stageDims.W || 1000
  const isCompactStage = stageW < 640

  return (
    <div className="nv-prod-stage-wrap">
      {/* Curved Product Shelf */}
      <div
        ref={shelfRef}
        className="nv-prod-shelf"
        role="region"
        aria-label="Curved product archive"
        onClick={handleShelfClick}
        onDoubleClick={handleShelfDoubleClick}
      >
        <div
          className="nv-floor"
          style={{ top: `calc(50% + ${Math.round(baseH * 0.44)}px)`, width: 'min(82%, 780px)', height: 78 }}
          aria-hidden="true"
        />

        <div ref={stageRef} className="nv-stage">
          {products.map((prod, idx) => {
            const dims = productDimensions(prod, baseH, stageW)
            const has3d = Boolean(prod.model3d?.modelUrl)
            const imgSrc = prod.model3d?.posterUrl || prod.image
            const stock = Number(prod.stock ?? prod.countInStock ?? 0)
            return (
              <div
                key={prod._id}
                ref={(el) => {
                  cardRefs.current[idx] = el
                }}
                className="nv-prod-card-3d"
                data-product-id={prod._id}
                data-card-index={idx}
                onPointerEnter={() => {
                  animRef.current.hover = idx
                }}
                onPointerLeave={() => {
                  if (animRef.current.hover === idx) animRef.current.hover = -1
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  handleCardClick(idx, e)
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  if (performance.now() - lastPointerTapHandledRef.current < 380) return
                  const prev = lastTapRef.current
                  const targetIdx =
                    prev.idx >= 0 && performance.now() - prev.time < 550 ? prev.idx : idx
                  lastTapRef.current = { idx: -1, time: 0, x: 0, y: 0 }
                  openProductAt(targetIdx)
                }}
              >
                {/* Narrow Cobalt Spine */}
                <div
                  className="nv-prod-face nv-prod-spine"
                  style={{
                    width: dims.sp,
                    height: dims.h,
                    left: -dims.sp / 2,
                    top: -dims.h / 2,
                    transform: `translateZ(${(dims.w / 2).toFixed(1)}px)`
                  }}
                >
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="nv-prod-spine-title">{prod.title}</span>
                  <span style={{ fontSize: 8.5, opacity: 0.8 }}>₹{prod.price}</span>
                </div>

                {/* Illustrated Front Object Case (rotates 90° forward when active!) */}
                <div
                  className="nv-prod-face nv-prod-front"
                  style={{
                    width: dims.w,
                    height: dims.h,
                    left: -dims.w / 2,
                    top: -dims.h / 2,
                    transform: `rotateY(90deg) translateZ(${(dims.sp / 2).toFixed(1)}px)`
                  }}
                >
                  <div className="nv-prod-front-head">
                    <span>{prod.brand || 'NEST'}</span>
                    <span>#{String(prod._id).slice(-4).toUpperCase()}</span>
                  </div>
                  <div className="nv-prod-front-media">
                    <img src={imgSrc} alt={prod.title} loading="lazy" />
                    {has3d && <span className="nv-prod-badge-3d">{isCompactStage ? '3D · BP' : '3D · BLUEPRINT'}</span>}
                  </div>
                  <div className="nv-prod-front-foot">
                    <div className="nv-prod-front-title">{prod.title}</div>
                    <div className="nv-prod-front-meta">
                      <span>₹{Number(prod.price || 0).toLocaleString('en-IN')}</span>
                      <span style={{ color: stock > 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                        {stock > 0 ? `${stock} IN STOCK` : 'OUT'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Minimal Editorial Product Caption Strip (Prev / Next / Inspect buttons removed per user request) */}
      {activeProduct && (
        <div className="nv-prod-caption-bar">
          <div
            className="nv-prod-cap-info"
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            onClick={openCenteredProduct}
            onDoubleClick={openCenteredProduct}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                openCenteredProduct()
              }
            }}
          >
            <div className="nv-prod-cap-title">{activeProduct.title}</div>
            <div className="nv-prod-cap-sub">
              {String(activeIdx + 1).padStart(2, '0')} / {String(N).padStart(2, '0')} · {activeProduct.brand} · ₹
              {Number(activeProduct.price || 0).toLocaleString('en-IN')} · Interactive 3D &amp; Technical Blueprint
            </div>
          </div>
          <div className="nv-prod-cap-actions">
            <span className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
              {isCompactStage
                ? 'Swipe · Tap Active or Double-Tap Any Object'
                : 'Scroll or Drag · Double-Click Any Object to Open'}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
