import { useCallback, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import CurvedProductArchive from './CurvedProductArchive'

const INK_BLOBS = [
  [150, 330, 0],
  [340, 600, 100],
  [250, 120, 180],
  [90, 760, 240],
  [400, 250, 290],
  [260, 860, 340],
  [230, 470, 140]
]

/**
 * CategoryDetailSheet — Expanding Paper Sheet Transition + Ink-Bleed Category Artwork (§16)
 * - Grows directly from the clicked category cover's projected screen rectangle via clip-path: inset(...)
 * - Reveals masked category title & SVG feTurbulence/feDisplacementMap ink-bleed artwork
 * - Houses the interactive CurvedProductArchive displaying all real MongoDB products in that category
 */
export default function CategoryDetailSheet({
  category,
  sourceRect,
  initialProductIndex = 0,
  onProductIndexChange,
  onSelectProduct,
  onClose,
  onOpenBag,
  onCursorChange,
  bagCount = 0,
  inspectingProduct = false
}) {
  const sheetRef = useRef(null)
  const blobsRef = useRef(null)

  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  )

  // Expanding paper-sheet clip-path + masked text + ink-bleed cover reveal
  useEffect(() => {
    const el = sheetRef.current
    if (!el) return

    const vw = window.innerWidth
    const vh = window.innerHeight
    const r = sourceRect || { left: vw * 0.4, top: vh * 0.2, right: vw * 0.6, bottom: vh * 0.72 }
    const startClip = `inset(${Math.max(0, r.top)}px ${Math.max(0, vw - r.right)}px ${Math.max(0, vh - r.bottom)}px ${Math.max(0, r.left)}px round 3px)`

    const sheetAnim = el.animate(
      [{ clipPath: startClip }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }],
      { duration: reduceMotion ? 1 : 680, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }
    )

    el.querySelectorAll('.nv-cat-editorial .nv-ln > span').forEach((sp, i) => {
      sp.animate([{ transform: 'translateY(112%)' }, { transform: 'translateY(0)' }], {
        duration: reduceMotion ? 1 : 620,
        delay: reduceMotion ? 0 : 280 + i * 60,
        easing: 'cubic-bezier(.2,.8,.2,1)',
        fill: 'both'
      })
    })

    // Exact Leon Vasari SVG feTurbulence ink-bleed artwork expansion
    let rafId = 0
    const inkStart = performance.now() + (reduceMotion ? -4000 : 280)
    const tickInk = (now) => {
      const t = now - inkStart
      const g = blobsRef.current
      if (g) {
        Array.from(g.children).forEach((circle, i) => {
          const p = Math.min(1, Math.max(0, (t - INK_BLOBS[i][2]) / 1000))
          circle.setAttribute('r', (720 * (1 - Math.pow(1 - p, 3))).toFixed(1))
        })
      }
      if (t < 1800) rafId = requestAnimationFrame(tickInk)
    }
    rafId = requestAnimationFrame(tickInk)

    return () => {
      sheetAnim.cancel()
      cancelAnimationFrame(rafId)
    }
  }, [category?.slug, sourceRect, reduceMotion])

  const handleClose = useCallback(() => {
    const el = sheetRef.current
    if (!el || reduceMotion) {
      onClose?.()
      return
    }
    const vw = window.innerWidth
    const vh = window.innerHeight
    const r = sourceRect || { left: vw * 0.4, top: vh * 0.2, right: vw * 0.6, bottom: vh * 0.72 }
    const endClip = `inset(${Math.max(0, r.top)}px ${Math.max(0, vw - r.right)}px ${Math.max(0, vh - r.bottom)}px ${Math.max(0, r.left)}px round 3px)`
    const anim = el.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: endClip }], {
      duration: 500,
      easing: 'cubic-bezier(.76,0,.18,1)',
      fill: 'both'
    })
    anim.onfinish = () => onClose?.()
  }, [onClose, sourceRect, reduceMotion])

  useEffect(() => {
    if (inspectingProduct) return
    const onKey = (e) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleClose, inspectingProduct])

  if (!category) return null

  return (
    <div
      ref={sheetRef}
      className="nv-sheet-layer"
      role="dialog"
      aria-modal="true"
      aria-label={`${category.name} product archive`}
    >
      <header className="nv-sheet-topbar">
        <button type="button" className="nv-box-btn" onClick={handleClose}>
          Close / Archive
        </button>

        <div className="nv-sheet-topbar-right">
          <span className="nv-lbl nv-hide-sm">
            NEST — COLLECTION {category.collectionNo}
          </span>
          <button type="button" className="nv-bag-trigger nv-lbl" onClick={onOpenBag}>
            <span>Bag</span>
            <span className="nv-bag-count">{bagCount}</span>
          </button>
        </div>
      </header>

      <div className="nv-cat-sheet-body">
        {/* Left Editorial Column with Ink-Bleed Category Case Artwork */}
        <aside className="nv-cat-editorial">
          <div className="nv-cat-editorial-top">
            <div className="nv-cat-kicker-row">
              <span className="nv-ln nv-lbl" style={{ color: 'var(--cobalt)' }}>
                <span>
                  COLLECTION {category.collectionNo} · {category.count}{' '}
                  {category.count === 1 ? 'OBJECT' : 'OBJECTS'}
                </span>
              </span>
              <Link
                to={`/category/${encodeURIComponent(category.name)}`}
                className="nv-lbl nv-cat-grid-mobile"
              >
                Grid View ↗
              </Link>
            </div>

            <h2>
              <span className="nv-ln">
                <span>{category.name}</span>
              </span>
            </h2>

            <span className="nv-ln nv-lbl nv-cat-sub-desktop" style={{ color: 'var(--muted)' }}>
              <span>{category.subtitle}</span>
            </span>

            <span className="nv-ln">
              <span>
                <p className="nv-cat-desc">{category.description}</p>
              </span>
            </span>
          </div>

          <div className="nv-cat-editorial-foot">
            {/* Ink-Bleed SVG Masked Category Case Cover */}
            <div className="nv-ink-poster-box" aria-hidden="true">
              <svg viewBox="0 0 474 900" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <filter id="nvCatInkF" x="-30%" y="-30%" width="160%" height="160%">
                    <feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="7" />
                    <feDisplacementMap in="SourceGraphic" scale="120" xChannelSelector="R" yChannelSelector="G" />
                  </filter>
                  <mask id="nvCatInkM" maskUnits="userSpaceOnUse" x="-200" y="-200" width="874" height="1300">
                    <g filter="url(#nvCatInkF)" ref={blobsRef}>
                      {INK_BLOBS.map(([x, y], i) => (
                        <circle key={i} cx={x} cy={y} r="0" fill="#fff" />
                      ))}
                    </g>
                  </mask>
                </defs>
                <clipPath id="nvCatClip">
                  <rect width="474" height="900" />
                </clipPath>
                <g clipPath="url(#nvCatClip)">
                  <image
                    href={category.coverUrl}
                    x="0"
                    y="0"
                    width="474"
                    height="900"
                    preserveAspectRatio="none"
                    mask="url(#nvCatInkM)"
                  />
                </g>
              </svg>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              <span className="nv-lbl" style={{ color: 'var(--muted)', lineHeight: 1.5 }}>
                Scroll or drag shelf · Double-click any object to inspect in 3D &amp; Blueprint View
              </span>
              <Link
                to={`/category/${encodeURIComponent(category.name)}`}
                className="nv-lbl"
                style={{ color: 'var(--cobalt)', textDecoration: 'underline' }}
              >
                Open Classic Grid View ↗
              </Link>
            </div>
          </div>
        </aside>

        {/* Right Stage: Curved Individual-Product Archive */}
        <CurvedProductArchive
          products={category.products || []}
          initialIndex={initialProductIndex}
          onActiveIndexChange={onProductIndexChange}
          onSelectProduct={onSelectProduct}
          onCursorChange={onCursorChange}
          disabled={inspectingProduct}
        />
      </div>
    </div>
  )
}
