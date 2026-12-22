import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useCart } from '../context/CartContext'
import WebGLErrorBoundary, { detectWebGLSupport } from '../components/three/WebGLErrorBoundary'
import api from '../services/api'
import ProductBlueprintViewer from './ProductBlueprintViewer'
import ProductInspectionScene, { CAMERA_PRESETS } from './ProductInspectionScene'
import { getProductBlueprint } from './archiveConfig'

const INK_BLOBS = [
  [180, 260, 0],
  [410, 480, 90],
  [300, 140, 160],
  [120, 560, 210],
  [480, 240, 260],
  [300, 360, 120]
]

/**
 * ProductInspectionSheet — Full-Screen Paper Product Inspection, Live 3D Blueprint & Technical Blueprint Sheet
 * 6 Integrated Viewing Modes:
 *   1. Product View      — Realistic PBR textures & studio lighting
 *   2. 360° View         — Interactive full-rotation inspection + part animations
 *   3. Live 3D Blueprint — Smooth ~500ms transformation of the SAME live 3D model into rotatable cobalt
 *                          architectural edges + optional wireframe + 3D floor grid + Ortho/Persp toggle
 *   4. Blueprint Sheets  — 2D mesh-projected orthographic drawings (Front, Rear, Left, Right, Top, Bottom, 4-View)
 *   5. Material View     — Close-up macro camera angle + PBR surface material cards & live finish switching
 *   6. Specifications    — Complete verified dimensions, mesh telemetry, DB ID, research citation & limitations
 */
export default function ProductInspectionSheet({
  product,
  sourceRect,
  onClose,
  onOpenBag,
  bagOpen,
  bagCount = 0
}) {
  const navigate = useNavigate()
  const { addToCart } = useCart()

  const sheetRef = useRef(null)
  const stageBoxRef = useRef(null)
  const blobsRef = useRef(null)

  const [viewMode, setViewMode] = useState('product') // product | 360 | live-blueprint | blueprint | material | specs
  const [variantIdx, setVariantIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const [modelReady, setModelReady] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  const [zoomCmd, setZoomCmd] = useState({ id: 0, delta: 0 })
  const [cameraPreset, setCameraPreset] = useState({ id: 0, name: 'three_quarter' })
  const [showWireframe, setShowWireframe] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [projection, setProjection] = useState('perspective') // perspective | orthographic
  const [animateParts, setAnimateParts] = useState(true)
  const [reviews, setReviews] = useState([])
  const [adding, setAdding] = useState(false)

  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  )

  const blueprint = useMemo(() => getProductBlueprint(product), [product])
  const variants = product?.model3d?.variants || []
  const activeVariant = variants[variantIdx] || null
  const stockCount = Number(product?.stock ?? product?.countInStock ?? 0)
  const inStock = stockCount > 0
  const [graphicsReady, setGraphicsReady] = useState(detectWebGLSupport)
  const has3d = graphicsReady && Boolean(product?.model3d?.modelUrl)
  const originalPrice = Number(product?.originalPrice || product?.oldPrice || product?.price || 0)
  const discountPct =
    originalPrice > product?.price ? Math.round(((originalPrice - product.price) / originalPrice) * 100) : 0

  const isLive3dStage =
    viewMode === 'product' || viewMode === '360' || viewMode === 'live-blueprint' || viewMode === 'material'
  const isLiveBlueprint = viewMode === 'live-blueprint'

  const selectMode = useCallback((nextMode) => {
    setViewMode(nextMode)
    if (nextMode === 'material') {
      setProjection('perspective')
      setCameraPreset((c) => ({ id: c.id + 1, name: 'detail' }))
    } else if (nextMode === 'live-blueprint') {
      setCameraPreset((c) => ({ id: c.id + 1, name: 'three_quarter' }))
    } else if (nextMode === 'product' || nextMode === '360') {
      setProjection('perspective')
    }
  }, [])

  // Clip-path paper-sheet opening + masked text entrance + ink-bleed poster veil
  useEffect(() => {
    const el = sheetRef.current
    if (!el) return

    const vw = window.innerWidth
    const vh = window.innerHeight
    const r = sourceRect || { left: vw * 0.34, top: vh * 0.24, right: vw * 0.66, bottom: vh * 0.76 }
    const startClip = `inset(${Math.max(0, r.top)}px ${Math.max(0, vw - r.right)}px ${Math.max(0, vh - r.bottom)}px ${Math.max(0, r.left)}px round 3px)`

    const sheetAnim = el.animate(
      [{ clipPath: startClip }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }],
      { duration: reduceMotion ? 1 : 640, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }
    )

    const maskedSpans = el.querySelectorAll('.nv-inspect-left .nv-ln > span')
    maskedSpans.forEach((sp, i) => {
      sp.animate([{ transform: 'translateY(112%)' }, { transform: 'translateY(0)' }], {
        duration: reduceMotion ? 1 : 580,
        delay: reduceMotion ? 0 : 240 + i * 50,
        easing: 'cubic-bezier(.2,.8,.2,1)',
        fill: 'both'
      })
    })

    let rafId = 0
    const startT = performance.now() + (reduceMotion ? -3000 : 200)
    const tickInk = (now) => {
      const t = now - startT
      const g = blobsRef.current
      if (g) {
        Array.from(g.children).forEach((circle, i) => {
          const p = Math.min(1, Math.max(0, (t - INK_BLOBS[i][2]) / 800))
          circle.setAttribute('r', (620 * (1 - Math.pow(1 - p, 3))).toFixed(1))
        })
      }
      if (t < 1400) rafId = requestAnimationFrame(tickInk)
    }
    rafId = requestAnimationFrame(tickInk)

    return () => {
      sheetAnim.cancel()
      cancelAnimationFrame(rafId)
    }
  }, [product?._id, sourceRect, reduceMotion])

  useEffect(() => {
    if (!product?._id) return
    let mounted = true
    api
      .get(`/reviews/${product._id}`)
      .then((res) => {
        if (mounted) setReviews(Array.isArray(res.data) ? res.data : res.data?.reviews || [])
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [product?._id])

  const handleClose = useCallback(() => {
    const el = sheetRef.current
    if (!el || reduceMotion) {
      onClose?.()
      return
    }
    const vw = window.innerWidth
    const vh = window.innerHeight
    const r = sourceRect || { left: vw * 0.34, top: vh * 0.24, right: vw * 0.66, bottom: vh * 0.76 }
    const endClip = `inset(${Math.max(0, r.top)}px ${Math.max(0, vw - r.right)}px ${Math.max(0, vh - r.bottom)}px ${Math.max(0, r.left)}px round 3px)`
    const anim = el.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: endClip }], {
      duration: 460,
      easing: 'cubic-bezier(.76,0,.18,1)',
      fill: 'both'
    })
    anim.onfinish = () => onClose?.()
  }, [onClose, sourceRect, reduceMotion])

  useEffect(() => {
    if (bagOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleClose, bagOpen])

  const handleAddToBag = async () => {
    if (!inStock || adding) return
    setAdding(true)
    try {
      if (!await addToCart(product, qty, activeVariant?.name)) return
      toast.success(`Added ${product.title} to your NEST bag`)
      onOpenBag?.()
    } catch {
      toast.error('Unable to add item right now')
    } finally {
      setAdding(false)
    }
  }

  const handleBuyNow = async () => {
    if (!inStock || adding) return
    setAdding(true)
    try {
      if (!await addToCart(product, qty, activeVariant?.name)) return
      navigate('/checkout')
    } finally {
      setAdding(false)
    }
  }

  const toggleFullscreen = () => {
    const node = stageBoxRef.current
    if (!node) return
    if (document.fullscreenElement) {
      document.exitFullscreen?.()
    } else {
      node.requestFullscreen?.()
    }
  }

  const posterSrc = product?.model3d?.posterUrl || product?.image
  const dimsText = blueprint?.dimensionsMm
    ? `${blueprint.dimensionsMm[0]} × ${blueprint.dimensionsMm[1]} × ${blueprint.dimensionsMm[2]} mm (${blueprint.dimensionStatus})`
    : ''

  return (
    <div
      ref={sheetRef}
      className="nv-inspect-layer"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${product?.title}`}
    >
      {/* Sheet Header Bar */}
      <header className="nv-sheet-topbar">
        <button type="button" className="nv-box-btn" onClick={handleClose}>
          ← Back to {product?.category}
        </button>
        <div className="nv-sheet-topbar-right">
          <span className="nv-lbl nv-hide-sm">NEST — 3D OBJECT &amp; BLUEPRINT STUDIO</span>
          <button type="button" className="nv-bag-trigger nv-lbl" onClick={onOpenBag}>
            <span>Bag</span>
            <span className="nv-bag-count">{bagCount}</span>
          </button>
        </div>
      </header>

      <div className="nv-inspect-grid">
        {/* LEFT COLUMN: Editorial Cobalt/Ink Product Information & Purchase Controls */}
        <div className="nv-inspect-left">
          <div className="nv-ln">
            <span className="nv-inspect-kicker nv-lbl">
              <span>{product?.category}</span>
              <span>·</span>
              <span>{product?.brand || 'NEST'}</span>
              {has3d && <span>· Interactive 3D</span>}
            </span>
          </div>

          <h2 className="nv-inspect-title">
            <span className="nv-ln">
              <span>{product?.title}</span>
            </span>
          </h2>

          <div className="nv-ln">
            <span className="nv-inspect-model">
              {blueprint?.modelNumber || product?.brand} · ID {String(product?._id).slice(-8).toUpperCase()}
              {dimsText ? ` · ${dimsText}` : ''}
            </span>
          </div>

          <div className="nv-ln">
            <span>
              <p className="nv-inspect-desc">{product?.description}</p>
            </span>
          </div>

          <div className="nv-price-row">
            <span className="nv-price-now">₹{Number(product?.price || 0).toLocaleString('en-IN')}</span>
            {discountPct > 0 && (
              <>
                <span className="nv-price-was">₹{originalPrice.toLocaleString('en-IN')}</span>
                <span className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
                  -{discountPct}%
                </span>
              </>
            )}
            <span className={`nv-stock-pill ${inStock ? 'is-in' : 'is-out'}`}>
              {inStock ? `In Stock · ${stockCount} Units` : 'Out of Stock'}
            </span>
          </div>

          {/* Genuine Product Colorway Variations */}
          {variants.length > 0 && (
            <div>
              <div className="nv-lbl" style={{ color: 'var(--muted)', marginBottom: 8 }}>
                Finish · {activeVariant?.name}
              </div>
              <div className="nv-variants">
                {variants.map((v, idx) => (
                  <button
                    key={v.name}
                    type="button"
                    className={`nv-swatch${idx === variantIdx ? ' is-active' : ''}`}
                    onClick={() => setVariantIdx(idx)}
                  >
                    <span className="nv-swatch-dot" style={{ background: v.color }} />
                    <span>{v.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Add to Bag + Buy Now */}
          <div className="nv-buy-row">
            <div className="nv-qty-box" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                −
              </button>
              <span>{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(Math.max(1, stockCount), q + 1))}
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="nv-cobalt-btn"
              disabled={!inStock || adding}
              onClick={handleAddToBag}
            >
              {adding ? 'Adding…' : 'Add to Bag'}
            </button>
            <button
              type="button"
              className="nv-cobalt-btn is-outline"
              disabled={!inStock || adding}
              onClick={handleBuyNow}
            >
              Buy Now
            </button>
          </div>

          {/* Quick Live 3D Blueprint & Technical Sheet Jumps */}
          {blueprint && (
            <div style={{ paddingTop: 10, borderTop: '1px solid var(--rule-soft)', display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
                  {blueprint.accuracyBadge}
                </span>
                <div className="nv-stage-btn-row">
                  <button
                    type="button"
                    className={`nv-mini-ctrl${isLiveBlueprint ? ' is-active' : ''}`}
                    hidden={!has3d}
                    onClick={() => selectMode(isLiveBlueprint ? 'product' : 'live-blueprint')}
                  >
                    {isLiveBlueprint ? 'Exit Live Blueprint' : 'Live 3D Blueprint'}
                  </button>
                  <button
                    type="button"
                    className={`nv-mini-ctrl${viewMode === 'blueprint' ? ' is-active' : ''}`}
                    onClick={() => selectMode(viewMode === 'blueprint' ? 'product' : 'blueprint')}
                  >
                    2D Blueprints
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Genuine Database Reviews */}
          <div style={{ paddingTop: 12, borderTop: '1px solid var(--rule-soft)' }}>
            <div className="nv-lbl" style={{ color: 'var(--muted)', marginBottom: 8 }}>
              Catalog Verification &amp; Reviews ({reviews.length || product?.numReviews || 0})
            </div>
            {reviews.length > 0 ? (
              <div style={{ display: 'grid', gap: 10 }}>
                {reviews.slice(0, 3).map((rv) => (
                  <div
                    key={rv._id || rv.createdAt}
                    style={{
                      padding: '10px 12px',
                      border: '1px solid var(--rule-soft)',
                      background: 'var(--paper)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <strong>{rv.name || 'Verified Buyer'}</strong>
                      <span style={{ color: 'var(--cobalt)' }}>{rv.rating}/5 ★</span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontFamily: 'var(--serif)', fontSize: 14 }}>{rv.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 14, color: 'var(--muted)' }}>
                Rated {Number(product?.rating || 4.5).toFixed(1)} / 5 across verified catalog entries. Full customer review
                submission available on the classic product page.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: 6-Mode Interactive 3D Studio Stage + Live 3D Blueprint + Blueprint Sheets + Material View */}
        <div ref={stageBoxRef} className="nv-inspect-right">
          <div className="nv-mode-tabs">
            <div className="nv-tab-group" role="tablist" aria-label="Inspection view modes">
              {[
                { id: 'product', label: 'Product View' },
                { id: '360', label: '360° View' },
                { id: 'live-blueprint', label: 'Live 3D Blueprint' },
                { id: 'blueprint', label: 'Blueprint Sheets' },
                { id: 'material', label: 'Material View' },
                { id: 'specs', label: 'Specifications' }
              ].filter(tab => has3d || ['product', 'blueprint', 'specs'].includes(tab.id)).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={viewMode === tab.id}
                  data-mode={tab.id}
                  className={`nv-mode-tab${viewMode === tab.id ? ' is-active' : ''}`}
                  onClick={() => selectMode(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`nv-stage-viewport${!isLive3dStage ? ' is-doc-mode' : ''}`}>
            {/* Keep the live R3F 3D Canvas mounted across Product / 360 / Live 3D Blueprint / Material modes
                so switching between realistic PBR and Live 3D Blueprint morphs smoothly with ZERO reload! */}
            <div
              className="nv-stage-3d-shell"
              style={{
                display: isLive3dStage ? 'flex' : 'none'
              }}
            >
              {/* Top HUD Strip: Camera Angle Presets + Live 3D Blueprint Technical Controls */}
              {has3d && (
                <div className="nv-stage-top-hud">
                  <div className="nv-preset-strip" role="group" aria-label="Camera angle presets">
                    {CAMERA_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        data-preset={p.id}
                        className={`nv-mini-ctrl${cameraPreset.name === p.id ? ' is-active' : ''}`}
                        onClick={() => setCameraPreset((c) => ({ id: c.id + 1, name: p.id }))}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {isLiveBlueprint && (
                    <div className="nv-bp-live-hud">
                      <span className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
                        LIVE 3D BLUEPRINT · {dimsText || '1:1M'}
                      </span>
                      <div className="nv-stage-btn-row">
                        <button
                          type="button"
                          className={`nv-mini-ctrl${showWireframe ? ' is-active' : ''}`}
                          onClick={() => setShowWireframe((w) => !w)}
                        >
                          Wireframe
                        </button>
                        <button
                          type="button"
                          className={`nv-mini-ctrl${showGrid ? ' is-active' : ''}`}
                          onClick={() => setShowGrid((g) => !g)}
                        >
                          Grid &amp; Box
                        </button>
                        <button
                          type="button"
                          className={`nv-mini-ctrl${projection === 'orthographic' ? ' is-active' : ''}`}
                          onClick={() => setProjection((p) => (p === 'perspective' ? 'orthographic' : 'perspective'))}
                        >
                          {projection === 'orthographic' ? 'Ortho ✓' : 'Perspective'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Material View PBR Surface Inspector Overlay Card */}
                  {viewMode === 'material' && (
                    <div className="nv-material-hud">
                      <div className="nv-lbl" style={{ color: 'var(--cobalt)', marginBottom: 6 }}>
                        PBR Surface &amp; Material Inspection
                      </div>
                      <div className="nv-material-pills">
                        {(blueprint?.materials?.length
                          ? blueprint.materials
                          : ['Verified PBR surface finish']
                        ).map((matLine) => (
                          <span key={matLine} className="nv-material-chip">
                            {matLine}
                          </span>
                        ))}
                      </div>
                      {activeVariant && (
                        <div className="nv-lbl" style={{ color: 'var(--muted)', marginTop: 6 }}>
                          Active Finish: {activeVariant.name} · Metalness {Number(activeVariant.metalness ?? 0).toFixed(2)} · Roughness{' '}
                          {Number(activeVariant.roughness ?? 0.5).toFixed(2)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Dedicated 3D Canvas Container (unobstructed on mobile!) */}
              <div className="nv-stage-canvas-area">
                {!has3d ? (
                  <div className="nv-stage-poster">
                    <img src={posterSrc} alt={product.title} />
                    <p>3D unavailable. Showing a product photo.</p>
                  </div>
                ) : (
                  <WebGLErrorBoundary onError={() => { setGraphicsReady(false); setViewMode('product') }}>
                  {/* Ink-Bleed SVG Poster Reveal transitioning seamlessly into live R3F model */}
                  <div className={`nv-ink-veil${modelReady ? ' is-ready' : ''}`} aria-hidden={modelReady}>
                    <svg viewBox="0 0 600 680" style={{ width: 'min(74%, 440px)', height: 'auto' }}>
                      <defs>
                        <filter id="nvInspectInkF" x="-30%" y="-30%" width="160%" height="160%">
                          <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="11" />
                          <feDisplacementMap in="SourceGraphic" scale="110" xChannelSelector="R" yChannelSelector="G" />
                        </filter>
                        <mask id="nvInspectInkM" maskUnits="userSpaceOnUse" x="-160" y="-160" width="920" height="1000">
                          <g filter="url(#nvInspectInkF)" ref={blobsRef}>
                            {INK_BLOBS.map(([x, y], i) => (
                              <circle key={i} cx={x} cy={y} r="0" fill="#fff" />
                            ))}
                          </g>
                        </mask>
                      </defs>
                      <image
                        href={posterSrc}
                        x="30"
                        y="30"
                        width="540"
                        height="620"
                        preserveAspectRatio="xMidYMid meet"
                        mask="url(#nvInspectInkM)"
                      />
                    </svg>
                  </div>

                  <ProductInspectionScene
                    product={product}
                    variant={activeVariant}
                    blueprintMode={isLiveBlueprint}
                    wireframe={isLiveBlueprint && showWireframe}
                    showGrid={isLiveBlueprint && showGrid}
                    projection={isLiveBlueprint ? projection : 'perspective'}
                    cameraPreset={cameraPreset}
                    autoRotate={animateParts && (viewMode === '360' || viewMode === 'product' || isLiveBlueprint)}
                    resetSignal={resetSignal}
                    zoomCommand={zoomCmd}
                    onReady={() => setModelReady(true)}
                  />
                  </WebGLErrorBoundary>
                )}
              </div>

              {/* Bottom Studio Controls */}
              {has3d && (
                <div className="nv-stage-controls">
                  <div className="nv-stage-btn-row">
                    <button
                      type="button"
                      className="nv-mini-ctrl"
                      onClick={() => setZoomCmd((z) => ({ id: z.id + 1, delta: -1 }))}
                    >
                      Zoom +
                    </button>
                    <button
                      type="button"
                      className="nv-mini-ctrl"
                      onClick={() => setZoomCmd((z) => ({ id: z.id + 1, delta: 1 }))}
                    >
                      Zoom −
                    </button>
                    <button
                      type="button"
                      className="nv-mini-ctrl"
                      onClick={() => {
                        setCameraPreset((c) => ({ id: c.id + 1, name: 'three_quarter' }))
                        setResetSignal((n) => n + 1)
                      }}
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      className={`nv-mini-ctrl${animateParts ? ' is-active' : ''}`}
                      onClick={() => setAnimateParts((a) => !a)}
                    >
                      {animateParts ? 'Motion: On' : 'Motion: Off'}
                    </button>
                  </div>
                  <div className="nv-stage-btn-row">
                    <button
                      type="button"
                      className={`nv-mini-ctrl${isLiveBlueprint ? ' is-active' : ''}`}
                      onClick={() => selectMode(isLiveBlueprint ? 'product' : 'live-blueprint')}
                    >
                      {isLiveBlueprint ? 'Product PBR' : '3D Blueprint'}
                    </button>
                    <button type="button" className="nv-mini-ctrl" onClick={toggleFullscreen}>
                      Fullscreen
                    </button>
                  </div>
                </div>
              )}
            </div>

            {viewMode === 'blueprint' && (
              <ProductBlueprintViewer
                product={product}
                blueprint={blueprint}
                onOpenLive3d={has3d ? () => selectMode('live-blueprint') : undefined}
              />
            )}

            {viewMode === 'specs' && (
              <div className="nv-blueprint-wrap">
                <div className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
                  Complete Technical &amp; Catalog Specifications
                </div>
                <div className="nv-bp-grid">
                  <div className="nv-bp-stat">
                    <span className="nv-lbl" style={{ color: 'var(--muted)' }}>MongoDB Product ID</span>
                    <div className="nv-bp-stat-val">{product?._id}</div>
                  </div>
                  <div className="nv-bp-stat">
                    <span className="nv-lbl" style={{ color: 'var(--muted)' }}>Brand / Collection</span>
                    <div className="nv-bp-stat-val">
                      {product?.brand} · {product?.category}
                    </div>
                  </div>
                  <div className="nv-bp-stat">
                    <span className="nv-lbl" style={{ color: 'var(--muted)' }}>Live Inventory</span>
                    <div className="nv-bp-stat-val">{stockCount} units available</div>
                  </div>
                  <div className="nv-bp-stat">
                    <span className="nv-lbl" style={{ color: 'var(--muted)' }}>Strict 1-to-1 GLB Path</span>
                    <div className="nv-bp-stat-val" style={{ wordBreak: 'break-all' }}>
                      {has3d ? product.model3d.modelUrl : 'Unavailable'}
                    </div>
                  </div>
                  {(blueprint?.specs || []).map((row) => (
                    <div key={row.label} className="nv-bp-stat">
                      <div className="nv-bp-stat-top">
                        <span className="nv-lbl" style={{ color: 'var(--muted)' }}>
                          {row.label}
                        </span>
                        <span className={`nv-bp-tag ${row.status === 'ESTIMATED' ? 'is-estimated' : 'is-verified'}`}>
                          {row.status}
                        </span>
                      </div>
                      <div className="nv-bp-stat-val">{row.value}</div>
                    </div>
                  ))}
                </div>
                {blueprint?.materials?.length > 0 && (
                  <div className="nv-bp-stat">
                    <div className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
                      Physical Materials &amp; Construction
                    </div>
                    <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
                      {blueprint.materials.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {blueprint?.disclaimer && (
                  <p style={{ margin: 0, fontSize: 11.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                    {blueprint.disclaimer}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
