import { useEffect, useState } from 'react'
import { FaCube, FaShoppingCart, FaTimes } from 'react-icons/fa'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../../utils/currency'
import styles from './QuickView.module.css'

export default function QuickView({ product, onClose, onAdd }) {
  const [qty, setQty] = useState(1)
  const productId = String(product.id || product._id)
  const title = product.title || product.name
  const inStock = (product.stock ?? 0) > 0
  const maxQty = Math.min(20, Math.max(1, product.stock || 1))
  const imgSrc = product.image || product.images?.[0] || product.thumbnail || ''

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal="true" aria-label={`Quick view: ${title}`}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close quick view">
          <FaTimes aria-hidden="true" />
        </button>

        <div className={styles.layout}>
          <div className={styles.media}>
            <img src={imgSrc} alt={title} width="480" height="360" />
            {product.model3d?.modelUrl && (
              <Link to={`/product/${productId}?view=3d`} className={styles.link3d} onClick={onClose}>
                <FaCube aria-hidden="true" /> Open 360-degree 3D Viewer
              </Link>
            )}
          </div>

          <div className={styles.details}>
            <span className={styles.brand}>{product.brand || product.category}</span>
            <h2 className={styles.title}>{title}</h2>
            <div className={styles.priceRow}>
              <span className={`${styles.price} tnum`}>{formatCurrency(product.price)}</span>
              {product.oldPrice && product.oldPrice > product.price && (
                <span className={`${styles.old} tnum`}>{formatCurrency(product.oldPrice)}</span>
              )}
            </div>
            <p className={styles.desc}>{product.description}</p>

            <div className={styles.qtyRow}>
              <span>Quantity</span>
              <div className={styles.stepper}>
                <button type="button" className="btn" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">-</button>
                <span className="tnum">{qty}</span>
                <button type="button" className="btn" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase quantity">+</button>
              </div>
            </div>

            <div className={styles.ctaRow}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!inStock}
                onClick={() => onAdd(product, qty)}
              >
                <FaShoppingCart aria-hidden="true" />
                <span>{inStock ? 'Add to Cart' : 'Out of stock'}</span>
              </button>
              <Link to={`/product/${productId}`} className="btn" onClick={onClose}>
                Full Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
