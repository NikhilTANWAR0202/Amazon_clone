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
 * NovoraArchiveApp — Complete NEST Curved 3D Product Archive Experience
 * Zero-React-re-render GPU smooth scroll transition from 3D NEST opening sculpture
 * into the curved 3D Product Category Archive.
 */
export default function NovoraArchiveApp() {
  const { products, loading } = useContext(ProductContext)
  const { cart } = useCart()
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const runwayRef = useRef(null)
  // Mutable smooth-damped scroll progress ref (zero React re-renders while scrolling!)
  const scrollRef = useRef({ target: 0, smooth: 0 })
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

  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  )

  // Dismiss pre-boot paper overlay cleanly immediately on mount
  useEffect(() => {
    const bootEl = document.getElementById('nest-boot') || document.getElementById('novora-boot')
    if (bootEl) {
      bootEl.style.opacity = '0'
      const t = setTimeout(() => bootEl.remove(), 220)
      return () => clearTimeout(t)
    }
  }, [])

  // Sync URL query params (?category=...&product=...)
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

  // Silky frame-rate-independent scroll damper (writes ONLY to scrollRef, zero setState on scroll!)
  useEffect(() => {
    let rafId = 0
    let last = performance.now()

    const updateTarget = () => {
      const runway = runwayRef.current
      if (!runway) return
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight)
      scrollRef.current.target = Math.max(0, Math.min(1, window.scrollY / scrollable))
    }

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = scrollRef.current
      if (reduceMotion) {
        st.smooth = st.target
      } else {
        const k = 1 - Math.exp(-dt * 11.5)
        st.smooth += (st.target - st.smooth) * k
        if (Math.abs(st.target - st.smooth) < 0.0004) st.smooth = st.target
      }
      rafId = requestAnimationFrame(tick)
    }

    updateTarget()
    scrollRef.current.smooth = scrollRef.current.target
    rafId = requestAnimationFrame(tick)
    window.addEventListener('scroll', updateTarget, { passive: true })
    window.addEventListener('resize', updateTarget, { passive: true })
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', updateTarget)
      window.removeEventListener('resize', updateTarget)
    }
  }, [reduceMotion])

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
        <button type="button" className="nv-brand nv-lbl" onClick={scrollToTop} aria-label="NEST Product Archive Home">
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

      {/* Continuous Scroll Runway connecting Opening 3D NEST Sculpture -> Curved Category Archive */}
      <div ref={runwayRef} className="nv-scroll-runway">
        <div className="nv-sticky-viewport">
          <NovoraBrandHero
            scrollRef={scrollRef}
            onScrollToArchive={scrollToArchive}
            onCursorChange={handleCursorChange}
            paused={modalActive}
          />

          {!loading && categories.length > 0 && (
            <CurvedCategoryArchive
              categories={categories}
              scrollRef={scrollRef}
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
