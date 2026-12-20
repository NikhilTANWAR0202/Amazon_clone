import { lazy, Suspense, useContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
import {
  FaCheckCircle,
  FaCube,
  FaHeart,
  FaImages,
  FaRegHeart,
  FaShieldAlt,
  FaShoppingCart,
  FaStar,
  FaTruck
} from 'react-icons/fa'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import ProductGrid from '../../components/ProductGrid/ProductGrid'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { normalizeProductItem, ProductContext } from '../../context/ProductContext'
import { useWishlist } from '../../context/WishlistContext'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import { formatCurrency } from '../../utils/currency'
import styles from './ProductDetails.module.css'

const ProductViewer3D = lazy(() => import('../../components/three/ProductViewer3D'))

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

  const [activeTab, setActiveTab] = useState(() => (searchParams.get('view') === '3d' ? '3d' : 'photos'))
  const [activeImgIdx, setActiveImgIdx] = useState(0)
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
    setQty(1)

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
  const has3d = Boolean(product?.model3d?.modelUrl)

  useEffect(() => {
    if (searchParams.get('view') === '3d' && has3d) {
      setActiveTab('3d')
    } else if (!has3d) {
      setActiveTab('photos')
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
    if (Array.isArray(product.images)) imgs.push(...product.images)
    if (product.image && !imgs.includes(product.image)) imgs.unshift(product.image)
    if (product.model3d?.posterUrl && !imgs.includes(product.model3d.posterUrl)) {
      if (!imgs[0] || imgs[0].includes('picsum.photos')) {
        imgs.unshift(product.model3d.posterUrl)
      } else {
        imgs.push(product.model3d.posterUrl)
      }
    }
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
    title: product ? `${product.title} | Aurelia Market` : 'Product Details | Aurelia Market',
    description: product
      ? `${String(product.description || '').slice(0, 120)} Priced at INR ${product.price}.`
      : 'Inspect product specifications, pricing, stock availability, and reviews.',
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
            brand: { '@type': 'Brand', name: product.brand || 'Aurelia Market' },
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
      <div className={`container ${styles.page}`}>
        <div className="skeleton" style={{ height: 420 }} />
      </div>
    )
  }

  if (notFound || !product) {
    return (
      <div className={`container ${styles.notFound}`}>
        <h1>Product not found</h1>
        <p>The requested item is no longer available in the catalog.</p>
        <Link to="/products" className="btn btn-primary">Return to Catalog</Link>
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

  const handleAdd = () => {
    if (!inStock) return
    addToCart(product, qty)
    toast.success(`Added ${qty} x ${product.title} to cart`)
  }

  const handleBuyNow = () => {
    if (!inStock) return
    addToCart(product, qty)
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
    { label: 'Brand', value: product.brand || 'Aurelia Market' },
    { label: 'Category', value: product.category || 'General' },
    { label: 'Availability', value: inStock ? `${product.stock} units in stock` : 'Out of stock' },
    { label: 'SKU', value: product.id },
    ...(has3d ? [{ label: '3D Model', value: product.model3d.label || 'Interactive 3D Concept Model' }] : []),
    ...(Array.isArray(product.specifications) ? product.specifications : [])
  ]

  return (
    <div className={`container ${styles.page}`}>
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
        <ol>
          <li><Link to="/">Home</Link></li>
          <li>
            <Link to={`/category/${encodeURIComponent(product.category || 'Electronics')}`}>
              {product.category || 'Catalog'}
            </Link>
          </li>
          <li aria-current="page">{product.title}</li>
        </ol>
      </nav>

      {/* Main 2-Column Split: Media/Specs (Left) + Sticky Buy Box (Right) */}
      <div className={styles.layout}>
        <div className={styles.leftCol}>
          {has3d && (
            <div className={styles.mediaTabs} role="tablist" aria-label="Product media view">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'photos'}
                className={`${styles.mediaTab} ${activeTab === 'photos' ? styles.mediaTabActive : ''}`}
                onClick={() => setActiveTab('photos')}
              >
                <FaImages aria-hidden="true" />
                <span>Photos ({galleryImages.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === '3d'}
                className={`${styles.mediaTab} ${activeTab === '3d' ? styles.mediaTabActive : ''}`}
                onClick={() => setActiveTab('3d')}
              >
                <FaCube aria-hidden="true" />
                <span>Interactive 3D View</span>
              </button>
            </div>
          )}

          {activeTab === '3d' && has3d ? (
            <Suspense fallback={<div className="skeleton" style={{ aspectRatio: '4 / 3', width: '100%' }} />}>
              <ProductViewer3D
                modelUrl={product.model3d.modelUrl}
                posterUrl={product.model3d.posterUrl || galleryImages[0]}
                title={product.title}
                label={product.model3d.label}
                variants={product.model3d.variants}
                scale={product.model3d.scale}
                cameraPosition={product.model3d.cameraPosition}
                onSwitchToPhotos={() => setActiveTab('photos')}
              />
            </Suspense>
          ) : (
            <div className={styles.galleryCard}>
              {(() => {
                const activeSrc = galleryImages[activeImgIdx] || galleryImages[0] || ''
                const isStudio = activeSrc.startsWith('/models/posters/')
                return (
                  <div className={`${styles.mainImgWrap} ${isStudio ? styles.studioStage : ''}`}>
                    <img
                      src={activeSrc}
                      alt={`${product.title} by ${product.brand || 'Aurelia Market'}`}
                      width="720"
                      height="540"
                      fetchPriority="high"
                      className={`${styles.mainImg} ${isStudio ? styles.studioImg : ''}`}
                    />
                  </div>
                )
              })()}
              {galleryImages.length > 1 && (
                <div className={styles.thumbRow} role="group" aria-label="Product gallery thumbnails">
                  {galleryImages.map((src, idx) => (
                    <button
                      key={src + idx}
                      type="button"
                      className={`${styles.thumbBtn} ${idx === activeImgIdx ? styles.thumbActive : ''}`}
                      onClick={() => setActiveImgIdx(idx)}
                      aria-label={`Show image ${idx + 1}`}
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
            <h2 id="pdp-about">About this item</h2>
            <p className={styles.description}>{product.description}</p>

            <h3>Specifications</h3>
            <dl className={styles.specTable}>
              {specs.map((row) => (
                <div key={row.label} className={styles.specRow}>
                  <dt>{row.label}</dt>
                  <dd className={row.label === 'SKU' ? styles.mono : ''}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Customer Reviews + Real Last-30-Days Summary */}
          <section className={styles.infoBlock} aria-labelledby="pdp-reviews">
            <div className={styles.reviewHead}>
              <h2 id="pdp-reviews">Customer Reviews</h2>
              {reviewSummary && reviewSummary.allTimeCount > 0 && (
                <div className={styles.reviewTrend}>
                  <span className="tnum">
                    All-time: <strong>{reviewSummary.allTimeAvg.toFixed(1)}</strong> ({reviewSummary.allTimeCount})
                  </span>
                  <span className="tnum">
                    Last 30 days: <strong>{reviewSummary.last30DaysCount > 0 ? reviewSummary.last30DaysAvg.toFixed(1) : 'No reviews'}</strong> ({reviewSummary.last30DaysCount})
                  </span>
                </div>
              )}
            </div>

            {reviews.length === 0 ? (
              <p className="muted">No customer reviews yet. Sign in to share the first review.</p>
            ) : (
              <div className={styles.reviewList}>
                {reviews.map((r) => (
                  <article key={r._id} className={styles.reviewItem}>
                    <div className={styles.reviewTop}>
                      <strong>{r.user ? `${r.user.firstName || ''} ${r.user.lastName || ''}`.trim() || 'Customer' : 'Customer'}</strong>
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
                <button type="submit" className="btn btn-dark" disabled={submittingReview}>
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

        {/* Sticky Buy Box */}
        <aside className={styles.buyCol} aria-label="Purchase options">
          <div className={styles.buyCard}>
            <span className={styles.brandLabel}>{product.brand || product.category}</span>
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
                <span>{inStock ? (product.stock <= 5 ? `Only ${product.stock} left` : `${product.stock} in stock`) : 'Out of stock'}</span>
              </span>
            </div>

            <div className={styles.priceBox}>
              <span className={`${styles.price} tnum`}>{formatCurrency(product.price)}</span>
              {hasDiscount && (
                <>
                  <span className={`${styles.oldPrice} tnum`}>{formatCurrency(product.oldPrice)}</span>
                  <span className={`${styles.saveBadge} tnum`}>Save {product.discountPercentage}%</span>
                </>
              )}
            </div>

            <div className={styles.qtyControl}>
              <label htmlFor="pdp-qty">Quantity</label>
              <div className={styles.stepper}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span id="pdp-qty" className={`${styles.qtyVal} tnum`}>{qty}</span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            <div className={styles.buyButtons}>
              <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={!inStock}>
                <FaShoppingCart aria-hidden="true" />
                <span>{inStock ? 'Add to Cart' : 'Out of Stock'}</span>
              </button>
              <button type="button" className="btn btn-dark" onClick={handleBuyNow} disabled={!inStock}>
                Buy Now
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  toggle(product)
                  toast(wished ? 'Removed from wishlist' : 'Saved to wishlist')
                }}
              >
                {wished ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
                <span>{wished ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
              </button>
            </div>

            <ul className={styles.assuranceList}>
              <li>
                <FaTruck aria-hidden="true" />
                <span>{product.price >= 999 ? 'Qualifies for free shipping' : 'Free shipping on orders over ₹999 (₹49 below)'}</span>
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
          <h2 id="pdp-related">Related Products</h2>
          <ProductGrid products={relatedProducts} />
        </section>
      )}

      {/* Mobile Sticky Action Bar */}
      <div className={styles.mobileBar}>
        <div>
          <span className={`${styles.mobilePrice} tnum`}>{formatCurrency(product.price)}</span>
          <span className={styles.mobileStock}>{inStock ? 'In stock' : 'Out of stock'}</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={!inStock}>
          <FaShoppingCart aria-hidden="true" />
          <span>Add to Cart</span>
        </button>
      </div>
    </div>
  )
}
