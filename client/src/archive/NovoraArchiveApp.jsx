import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import BRAND from '../config/brand'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { ProductContext } from '../context/ProductContext'
import ArchiveCursor from './ArchiveCursor'
import CategoryDetailSheet from './CategoryDetailSheet'
import CurvedCategoryArchive from './CurvedCategoryArchive'
import NovoraBrandHero from './NovoraBrandHero'
import ProductInspectionSheet from './ProductInspectionSheet'
import ShoppingBagSheet from './ShoppingBagSheet'
import { buildRealCategories } from './archiveConfig'
import './archive.css'

/**
 * NovoraArchiveApp — Complete NOVORA Curved 3D Product Archive Experience
 * Journey:
 *   1. Full-viewport interactive 3D Cobalt NOVORA sculpture opening screen on warm paper
 *   2. Continuous scroll-driven transition (0–25% tilt -> 25–60% scale/mask rise -> 60–100% curved archive)
 *   3. Curved 3D Product-Category Archive with all 9 real MongoDB categories (P=1400 arc math)
 *   4. Expanding Paper Category Detail Sheet (clip-path from exact cover rect + ink-bleed artwork)
 *   5. Curved Individual-Product Archive (all real DB products in selected category)
 *   6. Full-Screen Paper Product Inspection Studio (real 3D GLB + Cobalt Blueprint View + Add to Bag)
 *   7. Warm Paper-and-Cobalt Shopping Bag preserving exact browsing position
 */
export default function NovoraArchiveApp() {
  const { products, loading } = useContext(ProductContext)
  const { cart } = useCart()
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const runwayRef = useRef(null)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [cursorState, setCursorState] = useState({ mode: 'normal', label: 'EXPLORE' })

  const [openCategory, setOpenCategory] = useState(null)
  const [categorySourceRect, setCategorySourceRect] = useState(null)
  const [savedProductIndex, setSavedProductIndex] = useState(0)

  const [inspectProduct, setInspectProduct] = useState(null)
  const [productSourceRect, setProductSourceRect] = useState(null)
  const [bagOpen, setBagOpen] = useState(false)

  const categories = useMemo(() => buildRealCategories(products), [products])
  const bagCount = useMemo(
    () => (cart?.items || []).reduce((sum, item) => sum + Number(item.qty || 1), 0),
    [cart?.items]
  )

  // Dismiss pre-boot paper overlay cleanly immediately on mount
  useEffect(() => {
    const bootEl = document.getElementById('novora-boot')
    if (bootEl) {
      bootEl.style.opacity = '0'
      const t = setTimeout(() => bootEl.remove(), 240)
      return () => clearTimeout(t)
    }
  }, [])

  // Sync URL query params (?category=...&product=...) for deep-linking & browser back support
  useEffect(() => {
    if (!categories.length) return
    const catParam = searchParams.get('category')
    const prodParam = searchParams.get('product')

    if (catParam) {
      const foundCat = categories.find((c) => c.name.toLowerCase() === catParam.toLowerCase())
      if (foundCat) {
        setOpenCategory(foundCat)
        if (prodParam) {
          const idx = foundCat.products.findIndex((p) => String(p._id) === String(prodParam))
          if (idx >= 0) {
            setSavedProductIndex(idx)
            setInspectProduct(foundCat.products[idx])
          }
        }
      }
    }
  }, [categories, searchParams])

  // Continuous scroll-linked transition progress (0.0 at hero top -> 1.0 at curved archive)
  useEffect(() => {
    let rafId = 0
    const computeProgress = () => {
      const runway = runwayRef.current
      if (!runway) return
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight)
      const p = Math.max(0, Math.min(1, window.scrollY / scrollable))
      setScrollProgress(p)
    }

    const onScroll = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(computeProgress)
    }

    computeProgress()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Lock background page scroll only while a modal sheet (category, product, or bag) is open
  useEffect(() => {
    const locked = Boolean(openCategory || inspectProduct || bagOpen)
    document.body.style.overflow = locked ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [openCategory, inspectProduct, bagOpen])

  const scrollToArchive = useCallback(() => {
    const runway = runwayRef.current
    if (!runway) return
    const targetY = Math.max(0, runway.offsetHeight - window.innerHeight)
    window.scrollTo({ top: targetY, behavior: 'smooth' })
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleCursorChange = useCallback((mode, label = 'EXPLORE') => {
    setCursorState((prev) => (prev.mode === mode && prev.label === label ? prev : { mode, label }))
  }, [])

  const handleOpenCategory = useCallback(
    (category, rect) => {
      setCategorySourceRect(rect || null)
      setSavedProductIndex(0)
      setOpenCategory(category)
      setCursorState({ mode: 'normal', label: 'VIEW' })
      setSearchParams({ category: category.name }, { replace: false })
    },
    [setSearchParams]
  )

  const handleCloseCategory = useCallback(() => {
    setOpenCategory(null)
    setInspectProduct(null)
    setCursorState({ mode: 'normal', label: 'EXPLORE' })
    setSearchParams({}, { replace: false })
  }, [setSearchParams])

  const handleSelectProduct = useCallback(
    (product, rect, index) => {
      setProductSourceRect(rect || null)
      setSavedProductIndex(index)
      setInspectProduct(product)
      setCursorState({ mode: 'normal', label: 'VIEW' })
      if (openCategory) {
        setSearchParams({ category: openCategory.name, product: String(product._id) }, { replace: false })
      }
    },
    [openCategory, setSearchParams]
  )

  const handleCloseInspection = useCallback(() => {
    setInspectProduct(null)
    if (openCategory) {
      setSearchParams({ category: openCategory.name }, { replace: false })
    }
  }, [openCategory, setSearchParams])

  // Expose lightweight debug hook for automated capture & interview inspection
  useEffect(() => {
    window.__NOVORA_ARCHIVE__ = {
      scrollToArchive,
      scrollToTop,
      getCategories: () => categories.map((c) => ({ name: c.name, count: c.count })),
      openCategoryByName: (name) => {
        const hit = categories.find((c) => c.name.toLowerCase() === String(name).toLowerCase())
        if (hit) handleOpenCategory(hit, null)
      },
      openProductByTitle: (substr) => {
        for (const c of categories) {
          const idx = c.products.findIndex((p) => p.title.toLowerCase().includes(String(substr).toLowerCase()))
          if (idx >= 0) {
            setOpenCategory(c)
            setSavedProductIndex(idx)
            setInspectProduct(c.products[idx])
            return true
          }
        }
        return false
      }
    }
    return () => {
      delete window.__NOVORA_ARCHIVE__
    }
  }, [categories, scrollToArchive, scrollToTop, handleOpenCategory])

  const modalActive = Boolean(openCategory || inspectProduct || bagOpen)

  return (
    <div className="nv-archive-root">
      {/* Minimal Fixed Cobalt Archive Navigation */}
      <header className="nv-top" aria-label="Primary archive navigation">
        <button type="button" className="nv-brand nv-lbl" onClick={scrollToTop} aria-label="NOVORA Product Archive Home">
          <span>{BRAND.wordmark}</span>
          <i aria-hidden="true" />
          <span>{BRAND.descriptor}</span>
        </button>

        <nav className="nv-nav nv-lbl" aria-label="Main">
          <button type="button" className="nv-nav-link" onClick={scrollToArchive}>
            Collections
          </button>
          <Link to="/products" className="nv-hide-sm">
            Catalog
          </Link>
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/profile') : '/login'} className="nv-hide-sm">
            {user ? (user.role === 'admin' ? 'Admin' : user.firstName || 'Account') : 'Account'}
          </Link>
          <button
            type="button"
            className="nv-bag-trigger nv-lbl"
            aria-label={`Open shopping bag with ${bagCount} items`}
            onClick={() => setBagOpen(true)}
          >
            <span>Bag</span>
            <span className="nv-bag-count">{bagCount}</span>
          </button>
        </nav>
      </header>

      {/* 215vh Continuous Scroll Runway connecting Opening 3D Sculpture -> Curved Category Archive */}
      <div ref={runwayRef} className="nv-scroll-runway">
        <div className="nv-sticky-viewport">
          <NovoraBrandHero
            scrollProgress={scrollProgress}
            onScrollToArchive={scrollToArchive}
            onCursorChange={handleCursorChange}
            visible={!modalActive && scrollProgress < 0.85}
          />

          {!loading && categories.length > 0 && (
            <CurvedCategoryArchive
              categories={categories}
              scrollProgress={scrollProgress}
              disabled={modalActive}
              onOpenCategory={handleOpenCategory}
              onCursorChange={handleCursorChange}
              onReturnToTop={scrollToTop}
            />
          )}
        </div>
      </div>

      {/* Expanding Paper Category Detail Sheet + Curved Individual-Product Archive */}
      {openCategory && (
        <CategoryDetailSheet
          category={openCategory}
          sourceRect={categorySourceRect}
          initialProductIndex={savedProductIndex}
          onProductIndexChange={setSavedProductIndex}
          onSelectProduct={handleSelectProduct}
          onClose={handleCloseCategory}
          onOpenBag={() => setBagOpen(true)}
          onCursorChange={handleCursorChange}
          bagCount={bagCount}
          inspectingProduct={Boolean(inspectProduct)}
        />
      )}

      {/* Full-Screen Paper Product Inspection Studio & Technical Blueprint Viewer */}
      {inspectProduct && (
        <ProductInspectionSheet
          product={inspectProduct}
          sourceRect={productSourceRect}
          onClose={handleCloseInspection}
          onOpenBag={() => setBagOpen(true)}
          bagCount={bagCount}
        />
      )}

      {/* Paper-and-Cobalt Shopping Bag Drawer */}
      <ShoppingBagSheet open={bagOpen} onClose={() => setBagOpen(false)} />

      {/* Custom Circular Desktop Cursor (auto-disabled on touch pointers) */}
      <ArchiveCursor
        mode={bagOpen || inspectProduct ? 'normal' : cursorState.mode}
        label={cursorState.label}
        active
      />
    </div>
  )
}
