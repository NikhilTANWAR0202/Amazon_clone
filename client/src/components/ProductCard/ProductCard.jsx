import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { FaCube, FaEye, FaHeart, FaRegHeart, FaShoppingCart, FaStar } from 'react-icons/fa'
import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { formatCurrency } from '../../utils/currency'
import QuickView from '../QuickView/QuickView'
import styles from './ProductCard.module.css'

export default function ProductCard({ product }) {
  const [quickOpen, setQuickOpen] = useState(false)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  const { addToCart } = useCart()
  const { toggle, isIn } = useWishlist()

  const productId = String(product.id || product._id)
  const title = product.title || product.name
  const rawImg = product.image || product.images?.[0] || product.thumbnail || ''
  const useStudioPoster = Boolean(
    product.model3d?.posterUrl && (!rawImg || rawImg.includes('picsum.photos'))
  )
  const imgSrc = useStudioPoster
    ? product.model3d.posterUrl
    : rawImg || product.model3d?.posterUrl || ''
  const has3d = Boolean(product.model3d?.modelUrl)
  const hasDiscount = Boolean(product.oldPrice && product.oldPrice > product.price)
  const discountPct = hasDiscount
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0
  const inStock = (product.stock ?? 0) > 0
  const lowStock = inStock && product.stock <= 5
  const wished = isIn(productId)
  const displayRating = Number(product.averageRating > 0 ? product.averageRating : product.rating || 0)

  const handleAddToCart = () => {
    if (!inStock) {
      toast.error('This item is currently out of stock')
      return
    }
    addToCart(product, 1)
    toast.success(`Added ${title} to cart`)
  }

  const handleWishlist = () => {
    toggle(product)
    toast(wished ? 'Removed from wishlist' : 'Saved to wishlist')
  }

  const handleMouseMove = (e) => {
    if (window.matchMedia?.('(pointer: coarse)').matches) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ rx: -y * 4.2, ry: x * 4.2 })
  }

  const resetTilt = () => setTilt({ rx: 0, ry: 0 })

  return (
    <>
      <article
        className={styles.card}
        style={{
          '--rx': `${tilt.rx.toFixed(2)}deg`,
          '--ry': `${tilt.ry.toFixed(2)}deg`
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={resetTilt}
      >
        <div className={`${styles.mediaBox} ${useStudioPoster ? styles.studioMedia : ''}`}>
          <Link to={`/product/${productId}`} className={styles.mediaLink} aria-label={`Inspect ${title}`}>
            <img
              src={imgSrc}
              alt={`${title} by ${product.brand || 'Aurelia Market'}`}
              width="480"
              height="360"
              loading="lazy"
              decoding="async"
              className={`${styles.image} ${useStudioPoster ? styles.studioImage : ''}`}
            />
          </Link>

          <div className={styles.badgeStack}>
            {has3d && (
              <span className={styles.badge3d}>
                <FaCube aria-hidden="true" />
                <span>3D View</span>
              </span>
            )}
            {hasDiscount && discountPct > 0 && (
              <span className={`${styles.badgeDeal} tnum`}>{discountPct}% off</span>
            )}
          </div>

          <button
            type="button"
            className={`${styles.wishBtn} ${wished ? styles.wished : ''}`}
            onClick={handleWishlist}
            aria-label={wished ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
            aria-pressed={wished}
          >
            {wished ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
          </button>
        </div>

        <div className={styles.body}>
          <span className={styles.brand}>{product.brand || product.category || 'Aurelia Market'}</span>

          <h3 className={styles.title}>
            <Link to={`/product/${productId}`} className={styles.titleLink}>
              {title}
            </Link>
          </h3>

          <div className={styles.metaRow}>
            {displayRating > 0 && (
              <span className={`${styles.rating} tnum`} aria-label={`Rated ${displayRating.toFixed(1)} out of 5`}>
                <FaStar aria-hidden="true" className={styles.starIcon} />
                <span>{displayRating.toFixed(1)}</span>
                {product.numReviews > 0 && (
                  <span className={styles.reviewCount}>({product.numReviews})</span>
                )}
              </span>
            )}
            <span className={inStock ? (lowStock ? styles.stockLow : styles.stockOk) : styles.stockOut}>
              {!inStock ? 'Out of stock' : lowStock ? `Only ${product.stock} left` : 'In stock'}
            </span>
          </div>

          <div className={styles.priceRow}>
            <span className={`${styles.price} tnum`}>{formatCurrency(product.price || 0)}</span>
            {hasDiscount && (
              <span className={`${styles.oldPrice} tnum`}>{formatCurrency(product.oldPrice)}</span>
            )}
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={handleAddToCart}
              disabled={!inStock}
            >
              <FaShoppingCart aria-hidden="true" />
              <span>{inStock ? 'Add to Cart' : 'Unavailable'}</span>
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setQuickOpen(true)}
              aria-label={`Quick view ${title}`}
              title="Quick view"
            >
              <FaEye aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>

      {quickOpen && (
        <QuickView
          product={product}
          onClose={() => setQuickOpen(false)}
          onAdd={(p, q) => {
            addToCart(p, q)
            toast.success(`Added ${title} to cart`)
            setQuickOpen(false)
          }}
        />
      )}
    </>
  )
}
