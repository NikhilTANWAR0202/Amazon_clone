import { useContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
import {
  FaArrowRight,
  FaCompass,
  FaCube,
  FaEye,
  FaLayerGroup,
  FaSearch,
  FaShoppingBag,
  FaStore,
  FaTimes
} from 'react-icons/fa'
import { Link, useSearchParams } from 'react-router-dom'
import BRAND from '../../config/brand'
import { useCart } from '../../context/CartContext'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'
import { formatCurrency } from '../../utils/currency'
import styles from './ConceptLab.module.css'
import ConceptShowroomScene from './ConceptShowroomScene'
import { CONCEPT_LIST, CONCEPT_THEMES } from './conceptThemes'

const VIEWS = [
  { id: 'entrance', label: '1. 3D Brand Entrance', icon: FaStore },
  { id: 'showroom', label: '2. Main Showroom', icon: FaCompass },
  { id: 'rack', label: '3. Product Rack', icon: FaLayerGroup },
  { id: 'inspect', label: '4. Product Inspection', icon: FaEye }
]

export default function ConceptLab() {
  useSeo({
    title: `${BRAND.name} — Phase A Architectural Visual Concepts`,
    description: BRAND.description,
    robots: 'noindex, nofollow'
  })

  const [searchParams, setSearchParams] = useSearchParams()
  const { products, categories } = useContext(ProductContext)
  const { addToCart, cart } = useCart()

  const initialConcept = CONCEPT_THEMES[searchParams.get('concept')] ? searchParams.get('concept') : 'solaris'
  const initialView = VIEWS.some((v) => v.id === searchParams.get('view')) ? searchParams.get('view') : 'entrance'

  const [conceptId, setConceptId] = useState(initialConcept)
  const [viewMode, setViewMode] = useState(initialView)
  const [hoveredProduct, setHoveredProduct] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [variantIdx, setVariantIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false))

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Sync URL query params for deterministic screenshots & direct sharing
  useEffect(() => {
    const c = searchParams.get('concept')
    const v = searchParams.get('view')
    if (c && CONCEPT_THEMES[c] && c !== conceptId) setConceptId(c)
    if (v && VIEWS.some((x) => x.id === v) && v !== viewMode) setViewMode(v)
  }, [searchParams]) // eslint-disable-line react-hooks/exhaustive-deps

  const instantCamera = searchParams.get('snap') === '1'
  const switchConcept = (id) => {
    setConceptId(id)
    setSearchParams(instantCamera ? { concept: id, view: viewMode, snap: '1' } : { concept: id, view: viewMode })
  }

  const switchView = (v) => {
    setViewMode(v)
    setSearchParams(instantCamera ? { concept: conceptId, view: v, snap: '1' } : { concept: conceptId, view: v })
  }

  const theme = CONCEPT_THEMES[conceptId] || CONCEPT_THEMES.solaris

  const defaultInspectProduct = useMemo(() => {
    const with3d = products.filter((p) => p.model3d?.modelUrl)
    return (
      with3d.find((p) => p.model3d.modelUrl.includes('headphones')) ||
      with3d[0] ||
      products[0] ||
      null
    )
  }, [products])

  const activeInspect = selectedProduct || defaultInspectProduct
  const activeVariants = activeInspect?.model3d?.variants || []
  const activeVariant = activeVariants[variantIdx] || activeVariants[0] || null

  const handleSelectProduct = (prod) => {
    setSelectedProduct(prod)
    setVariantIdx(0)
    setQty(1)
    switchView('inspect')
  }

  const handleAddToCart = () => {
    if (!activeInspect) return
    addToCart(activeInspect, qty)
    toast.success(`Added ${qty} × ${activeInspect.title} to cart`)
  }

  const cartCount = cart.items.reduce((s, i) => s + (i.qty || i.quantity || 1), 0)

  const hudVars = {
    '--hud-glass': theme.hud.glassBg,
    '--hud-solid': theme.hud.glassSolid,
    '--hud-border': theme.hud.border,
    '--hud-ink': theme.hud.ink,
    '--hud-muted': theme.hud.muted,
    '--hud-accent': theme.hud.accent,
    '--hud-accent-hover': theme.hud.accentHover,
    '--hud-accent-ink': theme.hud.accentInk,
    '--hud-pill': theme.hud.pillBg,
    '--hud-chip-active-bg': theme.hud.chipActiveBg,
    '--hud-chip-active-ink': theme.hud.chipActiveInk,
    '--hud-stock-ink': theme.hud.mode === 'dark' ? '#4ade80' : '#15803d'
  }

  return (
    <div className={styles.stageViewport} style={hudVars}>
      {/* Full-Viewport Live 3D Architectural World */}
      <div className={styles.canvasLayer}>
        <ConceptShowroomScene
          theme={theme}
          viewMode={viewMode}
          products={products}
          inspectProduct={activeInspect}
          inspectVariant={activeVariant}
          onSelectProduct={handleSelectProduct}
          onHoverProduct={setHoveredProduct}
          mobile={isMobile}
          instantCamera={instantCamera}
        />
      </div>

      {/* Minimal Floating Spatial Navigation Bar (NOVORA 3D — Zero Amazon Chrome) */}
      <header className={styles.topHud}>
        <div className={styles.brandCluster}>
          <span className={styles.monogram}>{BRAND.monogram}</span>
          <div>
            <div className={styles.brandName}>{BRAND.name}</div>
            <div className={styles.conceptSub}>{theme.badge} — {theme.name}</div>
          </div>
        </div>

        {/* Phase A Concept Switcher */}
        <div className={styles.conceptBar} role="tablist" aria-label="Switch NOVORA visual concept">
          {CONCEPT_LIST.map((c, i) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === conceptId}
              className={`${styles.conceptTab} ${c.id === conceptId ? styles.conceptTabActive : ''}`}
              onClick={() => switchConcept(c.id)}
            >
              <span>{i + 1}. {c.name}</span>
            </button>
          ))}
        </div>

        <div className={styles.utilCluster}>
          <Link to="/products" className={styles.hudPillBtn} title="Classic Shopping Mode">
            <FaSearch aria-hidden="true" />
            <span className={styles.hideMobile}>Classic</span>
          </Link>
          <Link to="/cart" className={styles.hudPillBtn} aria-label={`Cart (${cartCount})`}>
            <FaShoppingBag aria-hidden="true" />
            <span className="tnum">{cartCount}</span>
          </Link>
        </div>
      </header>

      {/* Entrance Call-to-Action & Interactive 3D Logo Hint */}
      {viewMode === 'entrance' && (
        <div className={styles.entranceOverlay}>
          <div className={styles.entranceCard}>
            <div className={styles.hintPill}>
              <FaCube aria-hidden="true" />
              <span>Right-click or drag the 3D {BRAND.name} sculpture to rotate</span>
            </div>
            <p className={styles.entranceSub}>{theme.subtitle}</p>
            <div className={styles.entranceActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => switchView('showroom')}
              >
                <span>Enter Showroom</span>
                <FaArrowRight aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.ghostBtn}
                onClick={() => switchView('rack')}
              >
                Skip to Racks
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Showroom Department Pill Strip (Real MongoDB Categories) */}
      {(viewMode === 'showroom' || viewMode === 'rack') && (
        <aside className={styles.deptHud} aria-label="Showroom departments">
          <div className={styles.deptTitle}>Live MongoDB Catalog · {products.length || 36} Products</div>
          <div className={styles.deptChips}>
            {(categories.length ? categories : ['Electronics', 'Laptops', 'Mobiles', 'Fashion', 'Home', 'Gaming']).slice(0, 6).map((cat) => (
              <button
                key={cat}
                type="button"
                className={styles.deptChip}
                onClick={() => switchView('rack')}
              >
                {cat}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Hover Tooltip for Products on Racks */}
      {hoveredProduct && viewMode !== 'inspect' && (
        <div className={styles.hoverBadge}>
          <strong>{hoveredProduct.title}</strong>
          <span className="tnum">{formatCurrency(hoveredProduct.price)}</span>
          <small>Click to inspect</small>
        </div>
      )}

      {/* Product Rack Context Card */}
      {viewMode === 'rack' && (
        <aside className={styles.rackCallout}>
          <div className={styles.calloutKicker}>Interactive Department Rack</div>
          <h2 className={styles.calloutTitle}>Electronics &amp; Audio Wing</h2>
          <p className={styles.calloutCopy}>
            Real MongoDB items seated physically on illuminated tiers. Click any 3D device or plaque to launch cinematic inspection.
          </p>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => switchView('inspect')}
          >
            <FaEye aria-hidden="true" />
            <span>Inspect Highlighted Product</span>
          </button>
        </aside>
      )}

      {/* Cinematic Product Inspection Details Panel (Integrated HTML over Live 3D Plinth) */}
      {viewMode === 'inspect' && activeInspect && (
        <aside className={styles.inspectPanel} aria-label="Product inspection details">
          <div className={styles.inspectHead}>
            <div>
              <div className={styles.inspectKicker}>
                {activeInspect.brand} · {activeInspect.category}
              </div>
              <h1 className={styles.inspectTitle}>{activeInspect.title}</h1>
            </div>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => switchView('rack')}
              aria-label="Return to rack"
            >
              <FaTimes aria-hidden="true" />
            </button>
          </div>

          <div className={styles.inspectPriceRow}>
            <span className={`${styles.inspectPrice} tnum`}>{formatCurrency(activeInspect.price)}</span>
            {activeInspect.oldPrice > activeInspect.price && (
              <span className={`${styles.inspectOld} tnum`}>{formatCurrency(activeInspect.oldPrice)}</span>
            )}
            <span className={styles.stockTag}>
              {(activeInspect.stock ?? 0) > 0 ? `${activeInspect.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          <p className={styles.inspectDesc}>{activeInspect.description}</p>

          {activeVariants.length > 0 && (
            <div className={styles.variantBlock}>
              <div className={styles.variantLabel}>
                Studio Finish: <strong>{activeVariant?.name}</strong>
              </div>
              <div className={styles.swatchRow}>
                {activeVariants.map((v, idx) => (
                  <button
                    key={v.name}
                    type="button"
                    aria-label={`Finish: ${v.name}`}
                    aria-pressed={idx === variantIdx}
                    className={`${styles.swatchBtn} ${idx === variantIdx ? styles.swatchActive : ''}`}
                    style={{ background: v.color }}
                    onClick={() => setVariantIdx(idx)}
                    title={v.name}
                  />
                ))}
              </div>
            </div>
          )}

          <div className={styles.inspectNote}>
            <FaCube aria-hidden="true" />
            <span>Right-click or drag product to inspect 360° · Illustrative 3D Concept Model</span>
          </div>

          <div className={styles.inspectActions}>
            <div className={styles.qtyBox}>
              <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label="Decrease quantity">-</button>
              <span className="tnum">{qty}</span>
              <button type="button" onClick={() => setQty((n) => Math.min(10, n + 1))} aria-label="Increase quantity">+</button>
            </div>
            <button type="button" className={styles.primaryBtn} onClick={handleAddToCart}>
              <FaShoppingBag aria-hidden="true" />
              <span>Add to Cart</span>
            </button>
          </div>
        </aside>
      )}

      {/* Floating Bottom Camera / View Dock */}
      <nav className={styles.bottomDock} aria-label="Showroom camera viewpoints">
        {VIEWS.map((v) => {
          const Icon = v.icon
          const active = v.id === viewMode
          return (
            <button
              key={v.id}
              type="button"
              className={`${styles.dockBtn} ${active ? styles.dockBtnActive : ''}`}
              onClick={() => switchView(v.id)}
            >
              <Icon aria-hidden="true" />
              <span>{v.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
