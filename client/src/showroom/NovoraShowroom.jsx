import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei/core/Progress'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import BRAND from '../config/brand'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { ProductContext } from '../context/ProductContext'
import useSeo from '../hooks/useSeo'
import api from '../services/api'
import { formatCurrency } from '../utils/currency'
import ChampagneShowroomCanvas from './ChampagneShowroomCanvas'
import styles from './NovoraShowroom.module.css'

const EXPLORE_VIEWS = [
  { id: 'overview', label: 'Atrium Overview', desc: 'Double-height Product Archive nave' },
  { id: 'exhibition', label: 'Featured Exhibition', desc: 'Animated central showcase islands' },
  { id: 'side', label: 'Colonnade Side View', desc: 'Three-quarter architectural perspective' },
  { id: 'alcove', label: 'Arched Alcoves', desc: 'Electronics & Acoustic Gallery' },
  { id: 'table', label: 'Demonstration Table', desc: 'Laptops & Mobile Flagships' },
  { id: 'vitrines', label: 'Glass Vitrines', desc: 'Curated Lifestyle & Gaming' },
  { id: 'entrance', label: 'Showroom Entrance', desc: 'Monumental portal & 3D sculpture' }
]

const INSPECT_ANGLES = [
  { id: 'threeQuarter', label: '3/4' },
  { id: 'side', label: 'Side' },
  { id: 'lowHero', label: 'Low Hero' },
  { id: 'macro', label: 'Macro' }
]

function mapCategoryToView(category = '') {
  const c = category.toLowerCase()
  if (c === 'electronics' || c === 'audio') return 'alcove'
  if (c === 'laptops' || c === 'mobiles') return 'table'
  return 'vitrines'
}

/**
 * Dark Metallic Product Archive Loading Experience (§3 0:00-0:02)
 * Displays genuine Three.js asset progress with animated brushed-gold sheen and zero white flash.
 */
function NovoraLoadingOverlay({ productsLoaded, forceDemoBoot = false, instant = false }) {
  const { progress, active } = useProgress()
  const [dismissed, setDismissed] = useState(instant)
  const [fading, setFading] = useState(false)
  const [displayPct, setDisplayPct] = useState(14)

  // Remove inline HTML #novora-boot seamlessly once React mounts
  useEffect(() => {
    const bootEl = document.getElementById('nest-boot') || document.getElementById('novora-boot')
    if (bootEl) {
      bootEl.style.opacity = '0'
      setTimeout(() => bootEl.remove(), 220)
    }
  }, [])

  useEffect(() => {
    if (instant) {
      setDismissed(true)
      return
    }
    const realPct = Math.round(Math.max(progress, productsLoaded ? 65 : 22))
    setDisplayPct((prev) => Math.max(prev, Math.min(100, active ? Math.min(96, realPct) : 100)))
  }, [progress, active, productsLoaded, instant])

  useEffect(() => {
    if (instant || dismissed) return
    if (!active && productsLoaded) {
      const holdMs = forceDemoBoot ? 2400 : 420
      const t1 = setTimeout(() => {
        setDisplayPct(100)
        setFading(true)
      }, holdMs)
      const t2 = setTimeout(() => setDismissed(true), holdMs + 480)
      return () => {
        clearTimeout(t1)
        clearTimeout(t2)
      }
    }
    // Safety fallback so user is never trapped on slow networks
    const guard = setTimeout(() => {
      setDisplayPct(100)
      setFading(true)
      setTimeout(() => setDismissed(true), 450)
    }, forceDemoBoot ? 3200 : 2800)
    return () => clearTimeout(guard)
  }, [active, productsLoaded, forceDemoBoot, instant, dismissed])

  if (dismissed) return null

  return (
    <div
      className={`${styles.loadingOverlay} ${fading ? styles.loadingOverlayFade : ''}`}
      role="status"
      aria-label="Loading NEST Showroom"
    >
      <div className={styles.loadingCard}>
        <div className={styles.loadingWordmark}>{BRAND.wordmark}</div>
        <div className={styles.loadingDescriptor}>
          {BRAND.descriptor} · {BRAND.edition}
        </div>
        <div className={styles.loadingTrack}>
          <div className={styles.loadingFill} style={{ width: `${displayPct}%` }} />
        </div>
        <div className={styles.loadingMeta}>
          <span>Preparing Architectural Showroom</span>
          <span>{displayPct}%</span>
        </div>
      </div>
    </div>
  )
}

export default function NovoraShowroom() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cart, addToCart, removeFromCart, updateQty } = useCart()
  const { products = [], categories = [], loading } = useContext(ProductContext) || {}

  useSeo({
    title: `${BRAND.name} — ${BRAND.edition} | ${BRAND.tagline}`,
    description: BRAND.description
  })

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 820 : false
  )

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 820)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const requestedView = searchParams.get('view')
  const instantCamera = searchParams.get('snap') === '1'
  const forceDemoBoot = searchParams.get('boot') === '1'
  const requestedAngle = searchParams.get('angle')

  const [cameraTarget, setCameraTarget] = useState(() => {
    if (
      requestedView &&
      ['entrance', 'overview', 'exhibition', 'side', 'alcove', 'table', 'vitrines', 'inspect'].includes(requestedView)
    ) {
      return requestedView
    }
    try {
      if (sessionStorage.getItem('novora_entered_showroom') === '1') {
        return 'overview'
      }
    } catch {
      // ignore storage errors
    }
    return 'entrance'
  })
  const [targetVersion, setTargetVersion] = useState(0)

  const [quality, setQuality] = useState(() => (isMobile ? 'medium' : 'high'))
  const [showcaseItems, setShowcaseItems] = useState([])
  const [inspectProduct, setInspectProduct] = useState(null)
  const [inspectVariant, setInspectVariant] = useState(null)
  const [inspectAngle, setInspectAngle] = useState(() =>
    requestedAngle && ['threeQuarter', 'side', 'lowHero', 'macro'].includes(requestedAngle)
      ? requestedAngle
      : 'threeQuarter'
  )
  const [inspectPanelReady, setInspectPanelReady] = useState(() => instantCamera && requestedView === 'inspect')
  const [hoveredProduct, setHoveredProduct] = useState(null)
  const [zoomOffset, setZoomOffset] = useState(0)
  const [resetInspectSignal, setResetInspectSignal] = useState(0)
  const [qty, setQty] = useState(1)
  const [activeTab, setActiveTab] = useState('overview')
  const [reviews, setReviews] = useState([])
  const [imageZoomOpen, setImageZoomOpen] = useState(false)

  // Dropdowns, Search & Slide-over Bag
  const [openMenu, setOpenMenu] = useState(null)
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [toast, setToast] = useState('')
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false)

  const showroomRef = useRef(null)
  const searchInputRef = useRef(null)
  const toastTimerRef = useRef(null)

  const cartItems = cart?.items || []
  const cartCount = cartItems.reduce((sum, item) => sum + Number(item.qty || 1), 0)
  const cartSubtotal = cartItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0)

  // Fetch real order-backed Bestseller / admin Featured showcase exhibition lineup
  useEffect(() => {
    let cancelled = false
    api
      .get('/products/featured-showcase', { params: { limit: 4 } })
      .then((res) => {
        if (!cancelled && Array.isArray(res.data?.items)) {
          setShowcaseItems(res.data.items)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // Preselect product when arriving directly at ?view=inspect
  useEffect(() => {
    if (cameraTarget === 'inspect' && !inspectProduct && products.length > 0) {
      const requestedProdId = searchParams.get('product')
      const found =
        (requestedProdId && products.find((p) => String(p._id || p.id) === requestedProdId)) ||
        products.find((p) => p.model3d?.modelUrl?.includes('headphones')) ||
        products.find((p) => p.model3d?.modelUrl) ||
        products[0]
      if (found) {
        setInspectProduct(found)
        setInspectVariant(found.model3d?.variants?.[0] || null)
        if (instantCamera) setInspectPanelReady(true)
      }
    }
  }, [cameraTarget, inspectProduct, products, searchParams, instantCamera])

  // Fetch genuine MongoDB customer reviews for inspected product
  useEffect(() => {
    const pid = inspectProduct?._id || inspectProduct?.id
    if (!pid) {
      setReviews([])
      return
    }
    let cancelled = false
    api
      .get(`/reviews/${pid}`)
      .then((res) => {
        if (!cancelled) setReviews(res.data?.reviews || [])
      })
      .catch(() => {
        if (!cancelled) setReviews([])
      })
    return () => {
      cancelled = true
    }
  }, [inspectProduct?._id, inspectProduct?.id])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenu(null)
        setCartDrawerOpen(false)
        setImageZoomOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (trimmed.length < 2) {
      setSearchResults([])
      return
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.get('/products/search', { params: { q: trimmed, limit: 8 } })
        setSearchResults(res.data?.products || [])
      } catch {
        const lower = trimmed.toLowerCase()
        setSearchResults(
          products
            .filter(
              (p) =>
                p.title?.toLowerCase().includes(lower) ||
                p.brand?.toLowerCase().includes(lower) ||
                p.category?.toLowerCase().includes(lower)
            )
            .slice(0, 8)
        )
      }
    }, 150)
    return () => clearTimeout(t)
  }, [searchQuery, products])

  const showToast = useCallback((message) => {
    setToast(message)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(''), 3000)
  }, [])

  const goToView = useCallback((viewId) => {
    setOpenMenu(null)
    if (viewId !== 'inspect') {
      setInspectProduct(null)
      setInspectPanelReady(false)
      setMobileSheetExpanded(false)
    }
    if (viewId !== 'entrance') {
      try {
        sessionStorage.setItem('novora_entered_showroom', '1')
      } catch {
        // ignore
      }
    }
    setCameraTarget(viewId)
    setTargetVersion((v) => v + 1)
  }, [])

  const handleEnterShowroom = useCallback(() => {
    goToView('overview')
  }, [goToView])

  const handleSelectProduct = useCallback((product) => {
    if (!product) return
    setOpenMenu(null)
    setInspectPanelReady(false)
    setInspectProduct(product)
    setInspectVariant(product.model3d?.variants?.[0] || null)
    setInspectAngle('threeQuarter')
    setQty(1)
    setZoomOffset(0)
    setResetInspectSignal((s) => s + 1)
    setActiveTab('overview')
    setMobileSheetExpanded(false)
    setCameraTarget('inspect')
    setTargetVersion((v) => v + 1)
  }, [])

  const handleCloseInspect = useCallback(() => {
    setInspectPanelReady(false)
    setInspectProduct(null)
    setMobileSheetExpanded(false)
    setImageZoomOpen(false)
    setCameraTarget('restore')
    setTargetVersion((v) => v + 1)
  }, [])

  const handleInspectSettled = useCallback((settled) => {
    setInspectPanelReady(settled)
  }, [])

  const handleAddToCart = useCallback(async () => {
    if (!inspectProduct) return
    await addToCart(inspectProduct, qty)
    showToast(`Added ${qty} × ${inspectProduct.title} to your bag`)
  }, [inspectProduct, qty, addToCart, showToast])

  const handleBuyNow = useCallback(async () => {
    if (!inspectProduct) return
    await addToCart(inspectProduct, qty)
    navigate('/checkout')
  }, [inspectProduct, qty, addToCart, navigate])

  const handleFullscreen = useCallback(() => {
    const el = showroomRef.current
    if (!el) return
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }, [])

  const categoryCounts = useMemo(() => {
    const map = new Map()
    for (const p of products) {
      if (!p.category) continue
      map.set(p.category, (map.get(p.category) || 0) + 1)
    }
    return categories.map((cat) => ({
      name: cat,
      count: map.get(cat) || 0,
      viewId: mapCategoryToView(cat)
    }))
  }, [categories, products])

  const isInspecting = cameraTarget === 'inspect' && Boolean(inspectProduct)
  const isEntrance = cameraTarget === 'entrance'

  const activeSpecs = useMemo(() => {
    if (!inspectProduct) return []
    const rows = [
      ['Brand', inspectProduct.brand || BRAND.name],
      ['Category', inspectProduct.category],
      ['Availability', inspectProduct.stock > 0 ? `${inspectProduct.stock} units in vault` : 'Currently unavailable']
    ]
    if (inspectProduct.model3d?.modelUrl) {
      rows.push(['3D Presentation', 'Interactive 360° Studio GLB (Illustrative Concept)'])
    }
    if (Array.isArray(inspectProduct.specifications)) {
      inspectProduct.specifications.forEach((s) => {
        if (s?.label && s?.value) rows.push([s.label, s.value])
      })
    }
    return rows
  }, [inspectProduct])

  const productImageSrc =
    inspectProduct?.image || inspectProduct?.images?.[0] || inspectProduct?.model3d?.posterUrl || ''

  return (
    <div ref={showroomRef} className={styles.viewport}>
      {/* Genuine Dark Metallic Asset Loading Screen (eliminates white flash at 0:00) */}
      <NovoraLoadingOverlay
        productsLoaded={!loading && products.length > 0}
        forceDemoBoot={forceDemoBoot}
        instant={instantCamera}
      />

      {/* Full-Bleed Product Archive 3D Showroom Canvas */}
      <div className={`${styles.canvasLayer} ${cartDrawerOpen ? styles.canvasDimmed : ''}`}>
        <ChampagneShowroomCanvas
          products={products}
          showcaseItems={showcaseItems}
          cameraTarget={cameraTarget}
          targetVersion={targetVersion}
          inspectProduct={inspectProduct}
          inspectVariant={inspectVariant}
          inspectAngle={inspectAngle}
          zoomOffset={zoomOffset}
          resetInspectSignal={resetInspectSignal}
          quality={quality}
          mobile={isMobile}
          instantCamera={instantCamera}
          onSelectProduct={handleSelectProduct}
          onHoverProduct={setHoveredProduct}
          onWaypointClick={goToView}
          onInspectSettled={handleInspectSettled}
        />
      </div>

      {/* === MINIMAL DARK ARCHITECTURAL TOP NAVIGATION RAIL === */}
      <header className={styles.topRail} aria-label="NOVORA Flagship Navigation">
        <div className={styles.railLeft}>
          <button
            type="button"
            className={styles.brandBtn}
            onClick={() => goToView('entrance')}
            aria-label="Return to NOVORA Showroom Entrance"
          >
            <span className={styles.brandWordmark}>{BRAND.wordmark}</span>
            <span className={styles.brandSub}>{BRAND.edition}</span>
          </button>

          <nav className={styles.navLinks} aria-label="Showroom sections">
            <button
              type="button"
              className={`${styles.navBtn} ${openMenu === 'explore' ? styles.navBtnActive : ''}`}
              onClick={() => setOpenMenu((m) => (m === 'explore' ? null : 'explore'))}
              aria-expanded={openMenu === 'explore'}
            >
              Explore
            </button>
            <button
              type="button"
              className={`${styles.navBtn} ${openMenu === 'departments' ? styles.navBtnActive : ''}`}
              onClick={() => setOpenMenu((m) => (m === 'departments' ? null : 'departments'))}
              aria-expanded={openMenu === 'departments'}
            >
              Departments
            </button>
            <Link to="/products" className={styles.navLink}>
              Classic Mode
            </Link>
          </nav>
        </div>

        <div className={styles.railRight}>
          <button
            type="button"
            className={`${styles.iconTextBtn} ${openMenu === 'search' ? styles.navBtnActive : ''}`}
            onClick={() => {
              setOpenMenu((m) => (m === 'search' ? null : 'search'))
              setTimeout(() => searchInputRef.current?.focus(), 60)
            }}
            aria-label="Search catalog"
          >
            <span aria-hidden="true">⌕</span>
            <span className={styles.hideMobile}>Search</span>
          </button>

          {user ? (
            <Link to={user.role === 'admin' ? '/admin' : '/profile'} className={`${styles.iconTextBtn} ${styles.hideMobile}`}>
              <span>{user.role === 'admin' ? 'Admin' : user.firstName || 'Account'}</span>
            </Link>
          ) : (
            <Link to="/login" className={`${styles.iconTextBtn} ${styles.hideMobile}`}>
              <span>Account</span>
            </Link>
          )}

          <button
            type="button"
            className={styles.cartBtn}
            onClick={() => {
              setOpenMenu(null)
              setToast('')
              setCartDrawerOpen(true)
            }}
            aria-label={`Shopping bag with ${cartCount} items`}
          >
            <span>Bag</span>
            <span className={styles.cartCount}>{cartCount}</span>
          </button>

          <button
            type="button"
            className={styles.mobileMenuBtn}
            onClick={() => setOpenMenu((m) => (m === 'mobileNav' ? null : 'mobileNav'))}
            aria-label="Open showroom menu"
            aria-expanded={openMenu === 'mobileNav'}
          >
            {openMenu === 'mobileNav' ? '✕' : '☰'}
          </button>
        </div>
      </header>

      {/* === EXPLORE PERSPECTIVES DROPDOWN === */}
      {openMenu === 'explore' && (
        <div className={styles.dropdownPanel} role="menu" aria-label="Explore showroom viewpoints">
          <div className={styles.dropdownHeader}>
            <span>Cinematic Perspectives</span>
            <button type="button" className={styles.linkQuiet} onClick={() => goToView('overview')}>
              Reset Camera
            </button>
          </div>
          <div className={styles.dropdownGrid}>
            {EXPLORE_VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`${styles.dropdownItem} ${cameraTarget === v.id ? styles.dropdownItemActive : ''}`}
                onClick={() => goToView(v.id)}
              >
                <strong>{v.label}</strong>
                <span>{v.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* === LIVE DATABASE DEPARTMENTS DROPDOWN === */}
      {openMenu === 'departments' && (
        <div className={styles.dropdownPanel} role="menu" aria-label="Showroom departments">
          <div className={styles.dropdownHeader}>
            <span>Live Catalog Departments ({products.length} Products)</span>
            <Link to="/products" className={styles.linkQuiet} onClick={() => setOpenMenu(null)}>
              View All
            </Link>
          </div>
          <div className={styles.deptGrid}>
            {categoryCounts.map((cat) => (
              <div key={cat.name} className={styles.deptRow}>
                <button type="button" className={styles.deptJump} onClick={() => goToView(cat.viewId)}>
                  <strong>{cat.name}</strong>
                  <span>{cat.count} items · Visit Wing</span>
                </button>
                <Link
                  to={`/category/${encodeURIComponent(cat.name)}`}
                  className={styles.deptClassic}
                  onClick={() => setOpenMenu(null)}
                >
                  Catalog →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === SEARCH-TO-INSPECT OVERLAY === */}
      {openMenu === 'search' && (
        <div className={styles.searchPanel} role="dialog" aria-label="Search NOVORA showroom">
          <div className={styles.searchBarRow}>
            <input
              ref={searchInputRef}
              type="search"
              className={styles.searchInput}
              placeholder="Search headphones, laptops, watches, espresso machines..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="button" className={styles.closePlainBtn} onClick={() => setOpenMenu(null)} aria-label="Close search">
              ✕
            </button>
          </div>
          {searchQuery.trim().length >= 2 && (
            <div className={styles.searchResults}>
              {searchResults.length === 0 ? (
                <p className={styles.searchEmpty}>No showroom items match &ldquo;{searchQuery.trim()}&rdquo;.</p>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item._id || item.id}
                    type="button"
                    className={styles.searchItem}
                    onClick={() => handleSelectProduct(item)}
                  >
                    <img
                      src={item.image || item.images?.[0]}
                      alt=""
                      className={styles.searchThumb}
                      width="44"
                      height="44"
                    />
                    <div className={styles.searchMeta}>
                      <strong>{item.title}</strong>
                      <span>
                        {item.brand} · {item.category}
                        {item.model3d?.modelUrl ? ' · 360° 3D' : ''}
                      </span>
                    </div>
                    <span className={styles.searchPrice}>{formatCurrency(item.price)}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* === MOBILE NAVIGATION SHEET === */}
      {openMenu === 'mobileNav' && (
        <div className={styles.mobileNavOverlay} onClick={() => setOpenMenu(null)}>
          <div className={styles.mobileNavCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Showroom navigation">
            <div className={styles.dropdownHeader}>
              <span>{BRAND.name}</span>
              <button type="button" className={styles.closePlainBtn} onClick={() => setOpenMenu(null)}>
                ✕
              </button>
            </div>
            <div className={styles.mobileNavSection}>
              <div className={styles.microLabel}>Explore Showroom</div>
              {EXPLORE_VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`${styles.mobileNavRow} ${cameraTarget === v.id ? styles.mobileNavRowActive : ''}`}
                  onClick={() => goToView(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div className={styles.mobileNavSection}>
              <div className={styles.microLabel}>Store & Account</div>
              <Link to="/products" className={styles.mobileNavRow} onClick={() => setOpenMenu(null)}>
                Classic Shopping Mode ({products.length} Products)
              </Link>
              <Link to={user ? '/profile' : '/login'} className={styles.mobileNavRow} onClick={() => setOpenMenu(null)}>
                {user ? `Account (${user.firstName})` : 'Sign In / Register'}
              </Link>
              {user?.role === 'admin' && (
                <Link to="/admin" className={styles.mobileNavRow} onClick={() => setOpenMenu(null)}>
                  Admin Console
                </Link>
              )}
              <Link to="/orders" className={styles.mobileNavRow} onClick={() => setOpenMenu(null)}>
                Order History
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* === ENTRANCE MINIMAL CTA === */}
      {isEntrance && (
        <div className={styles.entranceFooter}>
          <div className={styles.entranceActions}>
            <button
              type="button"
              className={styles.primaryCta}
              onClick={handleEnterShowroom}
              disabled={loading && products.length === 0}
            >
              Enter Showroom
            </button>
            <button type="button" className={styles.skipCta} onClick={handleEnterShowroom}>
              Skip
            </button>
          </div>
          <p className={styles.entranceSubtleCaption}>
            {BRAND.tagline} · Drag or right-click wordmark to rotate sculpture
          </p>
        </div>
      )}

      {/* === SHOWROOM EXPLORATION FOOTER BAR === */}
      {!isEntrance && !isInspecting && (
        <>
          {hoveredProduct && (
            <div className={styles.hoverWhisper} role="status" aria-live="polite">
              <span className={styles.whisperBrand}>{hoveredProduct.brand || hoveredProduct.category}</span>
              <strong>{hoveredProduct.title}</strong>
              <span className={styles.whisperPrice}>{formatCurrency(hoveredProduct.price)}</span>
            </div>
          )}

          <div className={styles.exploreBar}>
            <div className={styles.perspectiveStrip} role="toolbar" aria-label="Showroom perspectives">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'exhibition', label: 'Exhibition' },
                { id: 'side', label: 'Side View' },
                { id: 'alcove', label: 'Alcoves' },
                { id: 'table', label: 'Demo Table' },
                { id: 'vitrines', label: 'Vitrines' }
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.perspectiveBtn} ${cameraTarget === item.id ? styles.perspectiveBtnActive : ''}`}
                  onClick={() => goToView(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className={styles.utilityStrip}>
              <div className={styles.qualityGroup} role="group" aria-label="Graphics quality">
                {['low', 'medium', 'high'].map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={`${styles.qualityBtn} ${quality === tier ? styles.qualityBtnActive : ''}`}
                    onClick={() => setQuality(tier)}
                    title={`Set rendering quality to ${tier}`}
                  >
                    {tier === 'medium' ? 'Med' : tier[0].toUpperCase() + tier.slice(1)}
                  </button>
                ))}
              </div>
              <button type="button" className={styles.resetViewBtn} onClick={() => goToView('entrance')}>
                Entrance
              </button>
            </div>
          </div>
        </>
      )}

      {/* === PRODUCT INSPECTION MODE: MULTI-ANGLE CONTROLS + SYNCHRONIZED DARK PANEL === */}
      {isInspecting && inspectProduct && (
        <>
          <div className={styles.viewerControls}>
            <div className={styles.viewerBtnRow}>
              <div className={styles.angleGroup} role="group" aria-label="Camera angles">
                {INSPECT_ANGLES.map((ang) => (
                  <button
                    key={ang.id}
                    type="button"
                    className={`${styles.viewerToolBtn} ${inspectAngle === ang.id ? styles.viewerToolBtnActive : ''}`}
                    onClick={() => {
                      setInspectAngle(ang.id)
                      setZoomOffset(0)
                    }}
                  >
                    {ang.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={styles.viewerToolBtn}
                onClick={() => setZoomOffset((z) => Math.max(-1.35, z - 0.42))}
                aria-label="Zoom in"
              >
                Zoom +
              </button>
              <button
                type="button"
                className={styles.viewerToolBtn}
                onClick={() => setZoomOffset((z) => Math.min(1.35, z + 0.42))}
                aria-label="Zoom out"
              >
                Zoom −
              </button>
              <button
                type="button"
                className={styles.viewerToolBtn}
                onClick={() => {
                  setInspectAngle('threeQuarter')
                  setZoomOffset(0)
                  setResetInspectSignal((s) => s + 1)
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className={`${styles.viewerToolBtn} ${styles.hideMobile}`}
                onClick={handleFullscreen}
              >
                Fullscreen
              </button>
            </div>
            <span className={styles.viewerHint}>
              {inspectProduct.model3d?.modelUrl
                ? 'Drag or right-click to rotate 360° · Optical Depth of Field Active · Illustrative 3D Concept'
                : 'Original Studio Gallery Presentation'}
            </span>
          </div>

          {/* Synchronized Dark Obsidian Product Information Interface (reveals AFTER camera settles!) */}
          <aside
            className={`${styles.inspectPanel} ${inspectPanelReady ? styles.inspectPanelVisible : styles.inspectPanelHidden} ${mobileSheetExpanded ? styles.inspectPanelExpanded : ''}`}
            aria-label="Product details"
          >
            {isMobile && (
              <button
                type="button"
                className={styles.sheetHandle}
                onClick={() => setMobileSheetExpanded((v) => !v)}
                aria-label={mobileSheetExpanded ? 'Collapse product details' : 'Expand product details'}
              >
                <span className={styles.sheetBar} />
              </button>
            )}

            <div className={styles.inspectHead}>
              <div className={styles.inspectKicker}>
                <span>{inspectProduct.category}</span>
                {inspectProduct.brand && <span>· {inspectProduct.brand}</span>}
              </div>
              <button
                type="button"
                className={styles.closeInspectBtn}
                onClick={handleCloseInspect}
                aria-label="Return to showroom"
              >
                Return to Showroom ✕
              </button>
            </div>

            <div className={styles.inspectScroll}>
              <h1 className={styles.inspectTitle}>{inspectProduct.title}</h1>

              <div className={styles.priceRow}>
                <span className={styles.priceNow}>{formatCurrency(inspectProduct.price)}</span>
                {inspectProduct.oldPrice && inspectProduct.oldPrice > inspectProduct.price && (
                  <>
                    <span className={styles.priceOld}>{formatCurrency(inspectProduct.oldPrice)}</span>
                    <span className={styles.discountTag}>Save {inspectProduct.discountPercentage}%</span>
                  </>
                )}
              </div>

              <div className={styles.metaBadges}>
                <span className={inspectProduct.stock > 0 ? styles.stockBadgeIn : styles.stockBadgeOut}>
                  {inspectProduct.stock > 0
                    ? `In Stock (${inspectProduct.stock} available)`
                    : 'Out of Stock'}
                </span>
                {inspectProduct.rating > 0 && (
                  <span className={styles.ratingBadge}>
                    ★ {Number(inspectProduct.rating).toFixed(1)}
                    {reviews.length > 0 ? ` (${reviews.length} reviews)` : ''}
                  </span>
                )}
              </div>

              {inspectProduct.model3d?.variants?.length > 0 && (
                <div className={styles.variantBlock}>
                  <div className={styles.microLabel}>
                    Studio Finish — <strong>{inspectVariant?.name || inspectProduct.model3d.variants[0].name}</strong>
                  </div>
                  <div className={styles.swatchRow}>
                    {inspectProduct.model3d.variants.map((v) => {
                      const active = (inspectVariant?.name || inspectProduct.model3d.variants[0].name) === v.name
                      return (
                        <button
                          key={v.name}
                          type="button"
                          className={`${styles.swatchBtn} ${active ? styles.swatchBtnActive : ''}`}
                          onClick={() => setInspectVariant(v)}
                          aria-pressed={active}
                        >
                          <span className={styles.swatchDot} style={{ background: v.color }} />
                          <span>{v.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {productImageSrc && (
                <button
                  type="button"
                  className={styles.studioPhotoStrip}
                  onClick={() => setImageZoomOpen(true)}
                  aria-label="Inspect full studio product image"
                >
                  <img src={productImageSrc} alt={inspectProduct.title} className={styles.studioPhotoImg} />
                  <div className={styles.studioPhotoMeta}>
                    <strong>Studio Product Plate</strong>
                    <span>Click to inspect high-resolution view</span>
                  </div>
                </button>
              )}

              <div className={styles.tabsRow} role="tablist">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'specs', label: 'Specifications' },
                  { id: 'reviews', label: `Reviews (${reviews.length})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    className={`${styles.tabBtn} ${activeTab === tab.id ? styles.tabBtnActive : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'overview' && (
                <p className={styles.inspectDesc}>{inspectProduct.description}</p>
              )}

              {activeTab === 'specs' && (
                <dl className={styles.specsList}>
                  {activeSpecs.map(([label, value]) => (
                    <div key={label} className={styles.specRow}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {activeTab === 'reviews' && (
                <div className={styles.reviewsList}>
                  {reviews.length === 0 ? (
                    <p className={styles.reviewEmpty}>
                      No verified customer reviews yet. Visit the full product page to submit the first review.
                    </p>
                  ) : (
                    reviews.slice(0, 4).map((r) => (
                      <article key={r._id} className={styles.reviewItem}>
                        <div className={styles.reviewTop}>
                          <strong>{r.userName || 'Verified Shopper'}</strong>
                          <span>★ {r.rating}/5</span>
                        </div>
                        <p>{r.comment}</p>
                      </article>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className={styles.inspectActions}>
              <div className={styles.qtyRow}>
                <span className={styles.microLabel}>Quantity</span>
                <div className={styles.qtyStepper}>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, inspectProduct.stock || 10), q + 1))}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className={styles.actionBtnRow}>
                <button
                  type="button"
                  className={styles.primaryCta}
                  disabled={inspectProduct.stock <= 0}
                  onClick={handleAddToCart}
                >
                  Add to Bag
                </button>
                <button
                  type="button"
                  className={styles.secondaryCta}
                  disabled={inspectProduct.stock <= 0}
                  onClick={handleBuyNow}
                >
                  Buy Now
                </button>
              </div>

              <Link to={`/product/${inspectProduct._id || inspectProduct.id}`} className={styles.fullPageLink}>
                Open Full Product Page & Specifications →
              </Link>
            </div>
          </aside>
        </>
      )}

      {/* === HIGH-RES STUDIO IMAGE LIGHTBOX === */}
      {imageZoomOpen && inspectProduct && productImageSrc && (
        <div className={styles.lightboxBackdrop} onClick={() => setImageZoomOpen(false)} role="dialog" aria-label="High-resolution studio image">
          <div className={styles.lightboxCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.dropdownHeader}>
              <span>{inspectProduct.title}</span>
              <button type="button" className={styles.closePlainBtn} onClick={() => setImageZoomOpen(false)}>
                ✕
              </button>
            </div>
            <img src={productImageSrc} alt={inspectProduct.title} className={styles.lightboxImg} />
          </div>
        </div>
      )}

      {/* === OBSIDIAN GOLD SLIDE-OVER SHOPPING BAG (DIMS & BLURS BACKDROP, PRESERVES STATE) === */}
      {cartDrawerOpen && (
        <div className={styles.drawerBackdrop} onClick={() => setCartDrawerOpen(false)}>
          <aside className={styles.cartDrawer} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Shopping bag">
            <div className={styles.drawerHead}>
              <div>
                <strong>Shopping Bag</strong>
                <span className={styles.drawerCount}>{cartCount} items</span>
              </div>
              <button type="button" className={styles.closePlainBtn} onClick={() => setCartDrawerOpen(false)} aria-label="Close bag">
                ✕
              </button>
            </div>

            <div className={styles.drawerBody}>
              {cartItems.length === 0 ? (
                <p className={styles.searchEmpty}>
                  Your bag is currently empty. Select any display piece in the showroom to inspect and add it.
                </p>
              ) : (
                cartItems.map((item) => (
                  <div key={item.id} className={styles.cartItem}>
                    <img
                      src={item.images?.[0] || item.product?.image || ''}
                      alt={item.title}
                      className={styles.cartThumb}
                    />
                    <div className={styles.cartMeta}>
                      <strong>{item.title}</strong>
                      <span>{formatCurrency(item.price)}</span>
                      <div className={styles.cartItemControls}>
                        <button type="button" onClick={() => updateQty(item.id, Number(item.qty) - 1)} aria-label="Decrease quantity">
                          −
                        </button>
                        <span>{item.qty}</span>
                        <button type="button" onClick={() => updateQty(item.id, Number(item.qty) + 1)} aria-label="Increase quantity">
                          +
                        </button>
                        <button type="button" className={styles.removeBtn} onClick={() => removeFromCart(item.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className={styles.drawerFoot}>
              <div className={styles.subtotalRow}>
                <span>Subtotal</span>
                <strong>{formatCurrency(cartSubtotal)}</strong>
              </div>
              <div className={styles.drawerFootBtns}>
                <Link to="/cart" className={styles.secondaryCta} onClick={() => setCartDrawerOpen(false)}>
                  View Bag
                </Link>
                <Link to="/checkout" className={styles.primaryCta} onClick={() => setCartDrawerOpen(false)}>
                  Checkout
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* === CONFIRMATION TOAST === */}
      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          <span>{toast}</span>
          <button type="button" className={styles.toastAction} onClick={() => setCartDrawerOpen(true)}>
            View Bag
          </button>
        </div>
      )}
    </div>
  )
}
