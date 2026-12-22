import { priceItems, gstPercent, freeShippingThreshold, flatShippingFee } from '../../../../shared/pricing.mjs'
import { Link, useNavigate } from 'react-router-dom'
import { FaCube, FaShieldAlt, FaTruck } from 'react-icons/fa'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import useSeo from '../../hooks/useSeo'
import { formatCurrency } from '../../utils/currency'
import styles from './Cart.module.css'

export default function Cart() {
  useSeo({ title: 'Shopping Bag | NEST', robots: 'noindex, nofollow' })

  const navigate = useNavigate()
  const { cart, syncing, syncError, retrySync, removeFromCart, updateQty } = useCart()
  const { add, isIn } = useWishlist()

  const totalUnits = cart.items.reduce((sum, i) => sum + Number(i.qty || 1), 0)
  const { subtotal, gst, shippingCost: shipping, total } = priceItems(cart.items)

  const handleSaveForLater = async (item) => {
    if (isIn(item.id)) {
      navigate('/wishlist')
      return
    }
    if (!await removeFromCart(item.id, item.finish)) return
    add(item)
    navigate('/wishlist')
  }

  if (syncing) return <div className="container" role="status">Syncing your bag…</div>
  if (syncError) return <div className="container" role="alert">{syncError} <button onClick={retrySync}>Retry</button></div>

  return (
    <div className={styles.cartWrap}>
      <div className={styles.cart}>
        {cart.items.length === 0 ? (
          <div className={styles.emptyCart}>
            <span className={styles.kicker}>NEST — SHOPPING BAG</span>
            <h1>Your bag is currently empty</h1>
            <p>
              Step inside the 3D Product Archive or browse the classic object catalog to inspect items in 360° and add them here.
            </p>
            <div className={styles.emptyActions}>
              <Link className={styles.primaryCta} to="/">
                Explore 3D Archive
              </Link>
              <Link className={styles.outlineCta} to="/products">
                Browse All Objects
              </Link>
            </div>
          </div>
        ) : (
          <>
            <section className={styles.cartContent} aria-label="Shopping bag items">
              <header className={styles.cartHeader}>
                <div>
                  <span className={styles.kicker}>NEST — OBJECT LEDGER</span>
                  <h1>Shopping Bag</h1>
                  <div className={styles.cartSummaryText}>
                    {totalUnits} {totalUnits === 1 ? 'object' : 'objects'} selected across {cart.items.length}{' '}
                    {cart.items.length === 1 ? 'line' : 'lines'}
                  </div>
                </div>
                <Link to="/" className={styles.backLink}>
                  ← Return to 3D Archive
                </Link>
              </header>

              <div className={styles.cartItemsList}>
                {cart.items.map((item, idx) => {
                  const imgSrc =
                    item.model3d?.posterUrl || item.images?.[0] || item.image || item.thumbnail || ''
                  const brandLabel = item.brand || item.category || 'NEST'
                  return (
                    <article key={JSON.stringify([item.id, item.finish])} className={styles.cartItem}>
                      <Link to={`/product/${item.id}`} className={styles.itemImage} aria-label={`Inspect ${item.title}`}>
                        <span className={styles.itemIndex}>{String(idx + 1).padStart(2, '0')}</span>
                        <img src={imgSrc} alt={item.title || 'Product'} loading="lazy" />
                      </Link>

                      <div className={styles.itemMain}>
                        <div className={styles.itemBrandRow}>
                          <span className={styles.brandTag}>{brandLabel}</span>
                          <span className={styles.stockText}>
                            {(item.stock ?? 1) > 0 ? 'IN STOCK' : 'OUT OF STOCK'}
                          </span>
                        </div>

                        <h2 className={styles.itemTitle}>
                          <Link to={`/product/${item.id}`}>{item.title}{item.finish && ' · ' + item.finish}</Link>
                        </h2>

                        <div className={styles.itemMessage}>
                          {subtotal >= freeShippingThreshold
                            ? 'Qualifies for complimentary standard delivery.'
                            : `Add ${formatCurrency(freeShippingThreshold - subtotal)} more for complimentary delivery (₹${flatShippingFee} flat below ₹${freeShippingThreshold}).`}
                        </div>

                        <div className={styles.itemActions}>
                          <div className={styles.qtyControls} aria-label={`Quantity for ${item.title}`}>
                            <button
                              type="button"
                              className={styles.qtyButton}
                              aria-label={`Decrease quantity for ${item.title}`}
                              onClick={() => updateQty(item.id, Math.max(1, (item.qty || 1) - 1), item.finish)}
                            >
                              −
                            </button>
                            <span className={`${styles.qtyValue} tnum`}>{item.qty || 1}</span>
                            <button
                              type="button"
                              className={styles.qtyButton}
                              aria-label={`Increase quantity for ${item.title}`}
                              onClick={() => updateQty(item.id, Math.min(50, (item.qty || 1) + 1), item.finish)}
                            >
                              +
                            </button>
                          </div>

                          <Link to={`/product/${item.id}?view=3d`} className={styles.inspectLink}>
                            <FaCube aria-hidden="true" />
                            <span>Inspect 3D</span>
                          </Link>

                          <button
                            type="button"
                            className={styles.actionButton}
                            onClick={() => handleSaveForLater(item)}
                          >
                            {isIn(item.id) ? 'In Wishlist' : 'Save for later'}
                          </button>

                          <button
                            type="button"
                            className={`${styles.actionButton} ${styles.removeBtn}`}
                            onClick={() => removeFromCart(item.id, item.finish)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className={styles.itemPriceBlock}>
                        <div className={`${styles.itemPrice} tnum`}>
                          {formatCurrency(Number(item.price || 0) * (item.qty || 1))}
                        </div>
                        <div className={`${styles.itemUnitPrice} tnum`}>
                          {formatCurrency(item.price || 0)} each
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>

            <aside className={styles.orderSummary} aria-label="Order summary">
              <div className={styles.summaryBox}>
                <div className={styles.summaryHead}>
                  <span className={styles.kicker}>ORDER SUMMARY</span>
                  <span className={`${styles.summaryCount} tnum`}>{totalUnits} ITEMS</span>
                </div>

                <div className={styles.summaryRows}>
                  <div className={styles.summaryRow}>
                    <span>Subtotal ({totalUnits} items)</span>
                    <strong className="tnum">{formatCurrency(subtotal)}</strong>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Estimated GST ({gstPercent}%)</span>
                    <span className="tnum">{formatCurrency(gst)}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Standard Shipping</span>
                    <span className="tnum">{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span>
                  </div>
                </div>

                <div className={styles.summaryTotalRow}>
                  <span>Estimated Total</span>
                  <strong className="tnum">{formatCurrency(total)}</strong>
                </div>

                <button
                  type="button"
                  className={styles.checkoutButton}
                  onClick={() => navigate('/checkout')}
                >
                  Proceed to Checkout →
                </button>

                <ul className={styles.assuranceList}>
                  <li>
                    <FaShieldAlt aria-hidden="true" />
                    <span>Final price, GST, and stock levels are verified server-side at checkout.</span>
                  </li>
                  <li>
                    <FaTruck aria-hidden="true" />
                    <span>Complimentary delivery on orders of ₹{freeShippingThreshold} or more.</span>
                  </li>
                </ul>
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  )
}
