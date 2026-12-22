import { lazy, Suspense, useContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
import {
  FaCheckCircle,
  FaCube,
  FaDraftingCompass,
  FaHeart,
  FaImages,
  FaLayerGroup,
  FaRegHeart,
  FaShieldAlt,
  FaShoppingCart,
  FaStar,
  FaTruck
} from 'react-icons/fa'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import ProductBlueprintViewer from '../../archive/ProductBlueprintViewer'
import { CAMERA_PRESETS } from '../../archive/ProductInspectionScene'
import { getProductBlueprint } from '../../archive/archiveConfig'
import '../../archive/archive.css'
import ProductGrid from '../../components/ProductGrid/ProductGrid'
import { useAuth } from '../../context/AuthContext'
import WebGLErrorBoundary, { detectWebGLSupport } from '../../components/three/WebGLErrorBoundary'
import { useCart } from '../../context/CartContext'
import { normalizeProductItem, ProductContext } from '../../context/ProductContext'
import { useWishlist } from '../../context/WishlistContext'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import { formatCurrency } from '../../utils/currency'
import styles from './ProductDetails.module.css'

const ProductInspectionScene = lazy(() => import('../../archive/ProductInspectionScene'))

export default function ProductDetails() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { getProductById, products, trackProductView } = useContext(ProductContext)
  const { addToCart } = useCart()
  const { toggle, isIn } = useWishlist()
  const { user } = useAuth()
  const navigate = useNavigate()

  const contextProduct = getProductById(id)
  const [fetchedProduct, setFetchedProduct] = useState(null)
  const [loadingProduct, setLoadingProduct] = useState(!contextProduct)
  const [notFound, setNotFound] = useState(false)

  // Default to Interactive 3D when model exists; supports ?view=3d|blueprint|photos
  const [activeTab, setActiveTab] = useState(() => {
    const v = searchParams.get('view')
    if (v === 'photos' || v === 'blueprint' || v === 'live-blueprint') return v
    return '3d'
  })
  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [variantIdx, setVariantIdx] = useState(0)
  const [cameraPreset, setCameraPreset] = useState({ id: 0, name: 'three_quarter' })
  const [resetSignal, setResetSignal] = useState(0)
  const [zoomCmd, setZoomCmd] = useState({ id: 0, delta: 0 })
  const [autoRotate, setAutoRotate] = useState(true)
  const [showWireframe, setShowWireframe] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [projection, setProjection] = useState('perspective')
  const [qty, setQty] = useState(1)

  const [reviews, setReviews] = useState([])
  const [reviewSummary, setReviewSummary] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  useEffect(() => {
    let cancelled = false
    setNotFound(false)
    setActiveImgIdx(0)
    setVariantIdx(0)
    setQty(1)
    setCameraPreset({ id: 0, name: 'three_quarter' })
    setProjection('perspective')

    const fetchDetail = async () => {
      try {
        setLoadingProduct(!contextProduct)
        const res = await api.get(`/products/${id}`)
        if (!cancelled && res.data?.product) {
          setFetchedProduct(normalizeProductItem(res.data.product))
        }
      } catch (err) {
        if (!cancelled && err.response?.status === 404) {
          setNotFound(true)
        }
      } finally {
        if (!cancelled) setLoadingProduct(false)
      }
    }
    fetchDetail()
    return () => {
      cancelled = true
    }
  }, [id])

  const product = fetchedProduct || contextProduct
  const [graphicsReady, setGraphicsReady] = useState(detectWebGLSupport)
  const has3d = graphicsReady && Boolean(product?.model3d?.modelUrl)
  const blueprint = useMemo(() => (product ? getProductBlueprint(product) : null), [product])
  const variants = product?.model3d?.variants || []
  const activeVariant = variants[variantIdx] || null

  useEffect(() => {
    const v = searchParams.get('view')
    if (!has3d) {
      setActiveTab('photos')
    } else if (v === '3d' || v === 'live-blueprint' || v === 'blueprint' || v === 'photos') {
      setActiveTab(v)
    } else {
      setActiveTab('3d')
    }
  }, [has3d, searchParams, id])

  useEffect(() => {
    if (product) trackProductView(product)
  }, [product?.id, trackProductView])

  useEffect(() => {
    if (!product?._id) return
    let cancelled = false
    const loadReviews = async () => {
      try {
        const res = await api.get(`/reviews/${product._id}`)
        if (!cancelled) {
          setReviews(res.data.reviews || [])
          setReviewSummary(res.data.summary || null)
        }
      } catch {
        // ignore review load failure
      }
    }
    loadReviews()
    return () => {
      cancelled = true
    }
  }, [product?._id])

  const galleryImages = useMemo(() => {
    if (!product) return []
    const imgs = []
    if (product.model3d?.posterUrl) imgs.push(product.model3d.posterUrl)
    if (Array.isArray(product.images)) {
      for (const u of product.images) {
        if (u && !imgs.includes(u)) imgs.push(u)
      }
    }
    if (product.image && !imgs.includes(product.image)) imgs.push(product.image)
    return imgs.filter(Boolean)
  }, [product])

  const relatedProducts = useMemo(() => {
    if (!product) return []
    return (products || [])
      .filter((p) => p.category === product.category && String(p.id) !== String(product.id))
      .slice(0, 4)
  }, [products, product])

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  useSeo({
    title: product ? `${product.title} | NEST` : 'Product Details | NEST',
    description: product
      ? `${String(product.description || '').slice(0, 120)} Priced at INR ${product.price}.`
      : 'Inspect 3D product models, technical blueprints, specifications, pricing, and reviews.',
    robots: notFound ? 'noindex, nofollow' : 'index, follow',
    canonicalPath: product ? `/product/${product.id}` : `/product/${id}`,
    ogType: 'product',
    ogImage: galleryImages[0],
    jsonLd: product
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.title,
            description: product.description,
            image: galleryImages.slice(0, 3),
            sku: product.id,
            brand: { '@type': 'Brand', name: product.brand || 'NEST' },
            category: product.category,
            offers: {
              '@type': 'Offer',
              url: `${origin}/product/${product.id}`,
              priceCurrency: 'INR',
              price: Number(product.price || 0).toFixed(2),
              availability: (product.stock || 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
            }
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: product.category || 'Catalog',
                item: `${origin}/category/${encodeURIComponent(product.category || 'Electronics')}`
              },
              { '@type': 'ListItem', position: 3, name: product.title, item: `${origin}/product/${product.id}` }
            ]
          }
        ]
      : []
  })

  if (loadingProduct && !product) {
    return (
      <div className={styles.pageWrap}>
        <div className={`container ${styles.page}`}>
          <div className="skeleton" style={{ height: 480 }} />
        </div>
      </div>
    )
  }

  if (notFound || !product) {
    return (
      <div className={styles.pageWrap}>
        <div className={`container ${styles.notFound}`}>
          <span className={styles.kicker}>NEST — 404 ARCHIVE ENTRY</span>
          <h1>Object not found</h1>
          <p>The requested item is no longer available in the catalog.</p>
          <Link to="/products" className={styles.primaryBtn}>Return to Catalog</Link>
        </div>
      </div>
    )
  }

  const inStock = (product.stock || 0) > 0
  const maxQty = Math.min(20, Math.max(1, product.stock || 1))
  const hasDiscount = Boolean(product.oldPrice && product.oldPrice > product.price)
  const wished = isIn(product.id)
  const displayRating = Number(
    reviewSummary?.allTimeCount > 0
      ? reviewSummary.allTimeAvg
      : product.averageRating > 0
      ? product.averageRating
      : product.rating || 0
  )

  const handleAdd = async () => {
    if (!inStock) return
    if (!await addToCart(product, qty, activeVariant?.name)) return
    toast.success(`Added ${qty} × ${product.title} to bag`)
  }

  const handleBuyNow = async () => {
    if (!inStock) return
    if (!await addToCart(product, qty, activeVariant?.name)) return
    navigate('/cart')
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    setSubmittingReview(true)
    try {
      await api.post(`/reviews/${product._id}`, { rating, comment })
      const res = await api.get(`/reviews/${product._id}`)
      setReviews(res.data.reviews || [])
      setReviewSummary(res.data.summary || null)
      setRating(5)
      setComment('')
      toast.success('Review published')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit review')
    } finally {
      setSubmittingReview(false)
    }
  }

  const specs = [
    { label: 'Brand', value: product.brand || 'NEST' },
    { label: 'Collection', value: product.category || 'General' },
    { label: 'Availability', value: inStock ? `${product.stock} units in stock` : 'Out of stock' },
    { label: 'Object ID', value: product.id },
    ...(has3d ? [{ label: '3D Model', value: product.model3d.label || 'Interactive PBR 3D Asset' }] : []),
    ...(Array.isArray(product.specifications) ? product.specifications : [])
  ]

  const isLive3d = activeTab === '3d' || activeTab === 'live-blueprint'

  return (
    <div className={styles.pageWrap}>
      <div className={`container ${styles.page}`}>
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
          <ol>
            <li><Link to="/">NEST Archive</Link></li>
            <li>
              <Link to={`/category/${encodeURIComponent(product.category || 'Electronics')}`}>
                {product.category || 'Catalog'}
              </Link>
            </li>
            <li aria-current="page">{product.title}</li>
          </ol>
        </nav>

        {/* Main 2-Column Split: Studio Stage / Specs (Left) + Sticky Archival Buy Box (Right) */}
        <div className={styles.layout}>
          <div className={styles.leftCol}>
            {/* Unified NEST Studio Mode Tabs */}
            <div className={styles.mediaTabs} role="tablist" aria-label="Product inspection view">
              {has3d && (
                <>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === '3d'}
                    className={`${styles.mediaTab} ${activeTab === '3d' ? styles.mediaTabActive : ''}`}
                    onClick={() => {
                      setActiveTab('3d')
                      setProjection('perspective')
                    }}
                  >
                    <FaCube aria-hidden="true" />
                    <span>3D Interactive</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'live-blueprint'}
                    className={`${styles.mediaTab} ${activeTab === 'live-blueprint' ? styles.mediaTabActive : ''}`}
                    onClick={() => setActiveTab('live-blueprint')}
                  >
                    <FaLayerGroup aria-hidden="true" />
                    <span>Live 3D Blueprint</span>
                  </button>
                </>
              )}
              {blueprint && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'blueprint'}
                  className={`${styles.mediaTab} ${activeTab === 'blueprint' ? styles.mediaTabActive : ''}`}
                  onClick={() => setActiveTab('blueprint')}
                >
                  <FaDraftingCompass aria-hidden="true" />
                  <span>2D Blueprints</span>
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'photos'}
                className={`${styles.mediaTab} ${activeTab === 'photos' ? styles.mediaTabActive : ''}`}
                onClick={() => setActiveTab('photos')}
              >
                <FaImages aria-hidden="true" />
                <span>Studio Photos ({galleryImages.length})</span>
              </button>
            </div>

            {/* Stage Panel */}
            {isLive3d && has3d ? (
              <div className={styles.stageCard}>
                <div className={styles.stageTopBar}>
                  <span className={styles.stageBadge}>
                    {activeTab === 'live-blueprint'
                      ? 'LIVE 3D BLUEPRINT · DRAG TO ORBIT'
                      : '360° STUDIO STAGE · DRAG TO ROTATE'}
                  </span>
                  <div className={styles.stageControls}>
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${autoRotate ? styles.miniBtnActive : ''}`}
                      onClick={() => setAutoRotate((v) => !v)}
                    >
                      Motion {autoRotate ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      className={styles.miniBtn}
                      onClick={() => setZoomCmd((z) => ({ id: z.id + 1, delta: -1 }))}
                      aria-label="Zoom in"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className={styles.miniBtn}
                      onClick={() => setZoomCmd((z) => ({ id: z.id + 1, delta: 1 }))}
                      aria-label="Zoom out"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className={styles.miniBtn}
                      onClick={() => {
                        setCameraPreset((c) => ({ id: c.id + 1, name: 'three_quarter' }))
                        setResetSignal((s) => s + 1)
                      }}
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {activeTab === 'live-blueprint' && (
                  <div className={styles.bpSubBar}>
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${showWireframe ? styles.miniBtnActive : ''}`}
                      onClick={() => setShowWireframe((w) => !w)}
                    >
                      Wireframe {showWireframe ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${showGrid ? styles.miniBtnActive : ''}`}
                      onClick={() => setShowGrid((g) => !g)}
                    >
                      3D Grid {showGrid ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${projection === 'orthographic' ? styles.miniBtnActive : ''}`}
                      onClick={() =>
                        setProjection((p) => (p === 'perspective' ? 'orthographic' : 'perspective'))
                      }
                    >
                      {projection === 'orthographic' ? 'Orthographic' : 'Perspective'}
                    </button>
                  </div>
                )}

                <div className={styles.stageCanvas}>
                  <WebGLErrorBoundary onError={() => setGraphicsReady(false)}>
                    <Suspense fallback={<div className="skeleton" style={{ width: '100%', height: '100%' }} />}>
                      <ProductInspectionScene
                        product={product}
                        variant={activeVariant}
                        blueprintMode={activeTab === 'live-blueprint'}
                        wireframe={showWireframe}
                        showGrid={showGrid}
                        projection={projection}
                        cameraPreset={cameraPreset}
                        autoRotate={autoRotate}
                        resetSignal={resetSignal}
                        zoomCommand={zoomCmd}
                      />
                    </Suspense>
                  </WebGLErrorBoundary>
                </div>

                {/* 8 Camera Presets + Colorway Swatches Footer */}
                <div className={styles.stageBottomBar}>
                  <div className={styles.presetRow} role="group" aria-label="Camera angle presets">
                    {CAMERA_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className={`${styles.miniBtn} ${cameraPreset.name === preset.id ? styles.miniBtnActive : ''}`}
                        onClick={() => setCameraPreset((c) => ({ id: c.id + 1, name: preset.id }))}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {variants.length > 0 && (
                    <div className={styles.swatchRow} role="group" aria-label="Finish colorways">
                      <span className={styles.swatchLabel}>FINISH:</span>
                      {variants.map((v, i) => (
                        <button
                          key={v.name || i}
                          type="button"
                          className={`${styles.swatchBtn} ${i === variantIdx ? styles.swatchActive : ''}`}
                          onClick={() => setVariantIdx(i)}
                          title={v.name}
                        >
                          <span className={styles.swatchDot} style={{ background: v.color || '#1F3FB0' }} />
                          <span>{v.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : activeTab === 'blueprint' && blueprint ? (
              <div className={styles.blueprintCard}>
                <ProductBlueprintViewer
                  product={product}
                  blueprint={blueprint}
                  onOpenLive3d={has3d ? () => setActiveTab('live-blueprint') : undefined}
                />
              </div>
            ) : (
              <div className={styles.galleryCard}>
                <div className={styles.mainImgWrap}>
                  <img
                    src={galleryImages[activeImgIdx] || galleryImages[0] || ''}
                    alt={`${product.title} by ${product.brand || 'NEST'}`}
                    width="720"
                    height="540"
                    fetchPriority="high"
                    className={styles.mainImg}
                  />
                </div>
                {galleryImages.length > 1 && (
                  <div className={styles.thumbRow} role="group" aria-label="Product gallery thumbnails">
                    {galleryImages.map((src, idx) => (
                      <button
                        key={src + idx}
                        type="button"
                        className={`${styles.thumbBtn} ${idx === activeImgIdx ? styles.thumbActive : ''}`}
                        onClick={() => setActiveImgIdx(idx)}
                        aria-label={`Show studio angle ${idx + 1}`}
                        aria-pressed={idx === activeImgIdx}
                      >
                        <img src={src} alt="" width="76" height="58" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Description & Specifications */}
            <section className={styles.infoBlock} aria-labelledby="pdp-about">
              <span className={styles.kicker}>01 / TECHNICAL DOSSIER</span>
              <h2 id="pdp-about">About this object</h2>
              <p className={styles.description}>{product.description}</p>

              <h3>Specifications</h3>
              <dl className={styles.specTable}>
                {specs.map((row) => (
                  <div key={row.label} className={styles.specRow}>
                    <dt>{row.label}</dt>
                    <dd className={row.label === 'Object ID' ? styles.mono : ''}>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Customer Reviews */}
            <section className={styles.infoBlock} aria-labelledby="pdp-reviews">
              <div className={styles.reviewHead}>
                <div>
                  <span className={styles.kicker}>02 / VERIFIED FEEDBACK</span>
                  <h2 id="pdp-reviews">Customer Reviews</h2>
                </div>
                {reviewSummary && reviewSummary.allTimeCount > 0 && (
                  <div className={styles.reviewTrend}>
                    <span className="tnum">
                      All-time: <strong>{reviewSummary.allTimeAvg.toFixed(1)}</strong> ({reviewSummary.allTimeCount})
                    </span>
                    <span className="tnum">
                      Last 30 days:{' '}
                      <strong>
                        {reviewSummary.last30DaysCount > 0 ? reviewSummary.last30DaysAvg.toFixed(1) : 'No reviews'}
                      </strong>{' '}
                      ({reviewSummary.last30DaysCount})
                    </span>
                  </div>
                )}
              </div>

              {reviews.length === 0 ? (
                <p className={styles.mutedSerif}>No customer reviews yet. Sign in to share the first review.</p>
              ) : (
                <div className={styles.reviewList}>
                  {reviews.map((r) => (
                    <article key={r._id} className={styles.reviewItem}>
                      <div className={styles.reviewTop}>
                        <strong>
                          {r.user ? `${r.user.firstName || ''} ${r.user.lastName || ''}`.trim() || 'Customer' : 'Customer'}
                        </strong>
                        <span className={`${styles.reviewRating} tnum`}>
                          <FaStar aria-hidden="true" className={styles.starIcon} /> {r.rating} / 5
                        </span>
                      </div>
                      <p>{r.comment}</p>
                      <time className={styles.reviewDate}>{new Date(r.createdAt).toLocaleDateString()}</time>
                    </article>
                  ))}
                </div>
              )}

              {user ? (
                <form className={styles.reviewForm} onSubmit={handleReviewSubmit}>
                  <h3>Write a review</h3>
                  <div className={styles.formField}>
                    <label htmlFor="review-rating">Rating</label>
                    <select
                      id="review-rating"
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                    >
                      {[5, 4, 3, 2, 1].map((v) => (
                        <option key={v} value={v}>{v} Stars</option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.formField}>
                    <label htmlFor="review-comment">Comment</label>
                    <textarea
                      id="review-comment"
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share build quality, usability, or delivery notes..."
                      required
                    />
                  </div>
                  <button type="submit" className={styles.primaryBtn} disabled={submittingReview}>
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <p className={styles.signInHint}>
                  <Link to="/login">Sign in</Link> to post a customer review.
                </p>
              )}
            </section>
          </div>

          {/* Sticky Archival Buy Box */}
          <aside className={styles.buyCol} aria-label="Purchase options">
            <div className={styles.buyCard}>
              <div className={styles.buyCardTop}>
                <span className={styles.brandLabel}>{(product.brand || product.category || 'NEST').toUpperCase()}</span>
                <span className={styles.skuChip}>#{String(product.id).slice(-4).toUpperCase()}</span>
              </div>

              <h1 className={styles.title}>{product.title}</h1>

              <div className={styles.ratingRow}>
                {displayRating > 0 && (
                  <span className={`${styles.ratingPill} tnum`}>
                    <FaStar aria-hidden="true" className={styles.starIcon} />
                    <strong>{displayRating.toFixed(1)}</strong>
                    <span>({reviews.length || product.numReviews || 0} reviews)</span>
                  </span>
                )}
                <span className={inStock ? styles.inStock : styles.outStock}>
                  <FaCheckCircle aria-hidden="true" />
                  <span>
                    {inStock
                      ? product.stock <= 5
                        ? `ONLY ${product.stock} LEFT`
                        : `${product.stock} IN STOCK`
                      : 'OUT OF STOCK'}
                  </span>
                </span>
              </div>

              <div className={styles.priceBox}>
                <span className={`${styles.price} tnum`}>{formatCurrency(product.price)}</span>
                {hasDiscount && (
                  <>
                    <span className={`${styles.oldPrice} tnum`}>{formatCurrency(product.oldPrice)}</span>
                    <span className={`${styles.saveBadge} tnum`}>SAVE {product.discountPercentage}%</span>
                  </>
                )}
              </div>

              <div className={styles.qtyControl}>
                <label htmlFor="pdp-qty">QUANTITY</label>
                <div className={styles.stepper}>
                  <button
                    type="button"
                    className={styles.stepBtn}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span id="pdp-qty" className={`${styles.qtyVal} tnum`}>{qty}</span>
                  <button
                    type="button"
                    className={styles.stepBtn}
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className={styles.buyButtons}>
                <button type="button" className={styles.primaryBtn} onClick={handleAdd} disabled={!inStock}>
                  <FaShoppingCart aria-hidden="true" />
                  <span>{inStock ? 'Add to Bag' : 'Out of Stock'}</span>
                </button>
                <button type="button" className={styles.outlineBtn} onClick={handleBuyNow} disabled={!inStock}>
                  Buy Now →
                </button>
                <button
                  type="button"
                  className={styles.subtleBtn}
                  onClick={() => {
                    toggle(product)
                    toast(wished ? 'Removed from wishlist' : 'Saved to wishlist')
                  }}
                >
                  {wished ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
                  <span>{wished ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
                </button>
              </div>

              <ul className={styles.assuranceList}>
                <li>
                  <FaTruck aria-hidden="true" />
                  <span>
                    {product.price >= 999
                      ? 'Qualifies for complimentary standard delivery'
                      : 'Complimentary delivery on orders over ₹999 (₹49 below)'}
                  </span>
                </li>
                <li>
                  <FaShieldAlt aria-hidden="true" />
                  <span>18% GST and final order totals verified server-side at checkout</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className={styles.related} aria-labelledby="pdp-related">
            <span className={styles.kicker}>SAME COLLECTION</span>
            <h2 id="pdp-related">Related Objects</h2>
            <ProductGrid products={relatedProducts} />
          </section>
        )}

        {/* Mobile Sticky Action Bar */}
        <div className={styles.mobileBar}>
          <div>
            <span className={`${styles.mobilePrice} tnum`}>{formatCurrency(product.price)}</span>
            <span className={styles.mobileStock}>{inStock ? 'In stock' : 'Out of stock'}</span>
          </div>
          <button type="button" className={styles.primaryBtn} onClick={handleAdd} disabled={!inStock}>
            <FaShoppingCart aria-hidden="true" />
            <span>Add to Bag</span>
          </button>
        </div>
      </div>
    </div>
  )
}
