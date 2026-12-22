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

  const { addToCart } = useCart()
  const { toggle, isIn } = useWishlist()

  const productId = String(product.id || product._id)
  const shortSku = productId.slice(-4).toUpperCase()
  const title = product.title || product.name
  const rawImg = product.image || product.images?.[0] || product.thumbnail || ''
  const imgSrc =
    product.model3d?.posterUrl ||
    (rawImg && !rawImg.includes('picsum.photos') ? rawImg : '') ||
    rawImg
  const has3d = Boolean(product.model3d?.modelUrl)
  const hasDiscount = Boolean(product.oldPrice && product.oldPrice > product.price)
  const discountPct = hasDiscount
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0
  const inStock = (product.stock ?? 0) > 0
  const lowStock = inStock && product.stock <= 5
  const wished = isIn(productId)
  const displayRating = Number(product.averageRating > 0 ? product.averageRating : product.rating || 0)

  const handleAddToCart = async () => {
    if (!inStock) {
      toast.error('This item is currently out of stock')
      return
    }
    if (!await addToCart(product, 1)) return
    toast.success(`Added ${title} to bag`)
  }

  const handleWishlist = () => {
    toggle(product)
    toast(wished ? 'Removed from wishlist' : 'Saved to wishlist')
  }

  return (
    <>
      <article className={styles.card}>
        {/* Clean Archival Top Header Strip (zero overlap over product imagery!) */}
        <div className={styles.cardHeader}>
          <span className={styles.skuMeta}>
            {(product.brand || product.category || 'NEST').toUpperCase()} · #{shortSku}
          </span>
          <div className={styles.headerBadges}>
            {has3d && (
              <Link
                to={`/product/${productId}?view=3d`}
                className={styles.badge3d}
                title="Open interactive 3D & Blueprint view"
              >
                <FaCube aria-hidden="true" />
                <span>3D · BP</span>
              </Link>
            )}
            {hasDiscount && discountPct > 0 && (
              <span className={`${styles.badgeDeal} tnum`}>−{discountPct}%</span>
            )}
          </div>
        </div>

        {/* Framed Warm-Paper Studio Media Stage (object-fit: contain — never crops!) */}
        <div className={styles.mediaBox}>
          <Link to={`/product/${productId}`} className={styles.mediaLink} aria-label={`Inspect ${title}`}>
            <img
              src={imgSrc}
              alt={`${title} by ${product.brand || 'NEST'}`}
              width="480"
              height="360"
              loading="lazy"
              decoding="async"
              className={styles.image}
            />
          </Link>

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
              {!inStock ? 'OUT OF STOCK' : lowStock ? `ONLY ${product.stock} LEFT` : 'IN STOCK'}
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
              className={styles.addBtn}
              onClick={handleAddToCart}
              disabled={!inStock}
            >
              <FaShoppingCart aria-hidden="true" />
              <span>{inStock ? 'Add to Bag' : 'Unavailable'}</span>
            </button>
            <button
              type="button"
              className={styles.quickBtn}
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
          onAdd={async (p, q) => {
            if (!await addToCart(p, q)) return
            toast.success(`Added ${title} to bag`)
            setQuickOpen(false)
          }}
        />
      )}
    </>
  )
}
