import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import useSeo from '../../hooks/useSeo'
import { formatCurrency } from '../../utils/currency'
import styles from './Cart.module.css'

export default function Cart() {
  useSeo({ title: 'Shopping Cart | Aurelia Market', robots: 'noindex, nofollow' })

  const navigate = useNavigate()
  const { cart, removeFromCart, updateQty } = useCart()
  const { add, isIn } = useWishlist()

  const subtotal = cart.items.reduce((sum, i) => sum + Number(i.price || 0) * (i.qty || 1), 0)
  const gst = +(subtotal * 0.18).toFixed(2)
  const shipping = subtotal >= 999 ? 0 : subtotal > 0 ? 49 : 0
  const total = +(subtotal + gst + shipping).toFixed(2)

  const handleSaveForLater = (item) => {
    if (isIn(item.id)) {
      navigate('/wishlist')
      return
    }
    add(item)
    removeFromCart(item.id)
    navigate('/wishlist')
  }

  return (
    <div className={styles.cart}>
      {cart.items.length === 0 ? (
        <div className={styles.emptyCart}>
          <h1>Your Aurelia Market Cart is empty</h1>
          <p>Browse our 3D-ready showcase and curated catalog to add items.</p>
          <Link className={styles.continueShopping} to="/products">
            Continue shopping
          </Link>
        </div>
      ) : (
        <>
          <section className={styles.cartContent}>
            <div className={styles.cartHeader}>
              <h1>Shopping Cart</h1>
              <div className={styles.cartSummaryText}>
                {cart.items.length} item{cart.items.length > 1 ? 's' : ''} in your cart
              </div>
            </div>

            <div className={styles.cartItemsList}>
              {cart.items.map((item) => {
                const imgSrc = item.images?.[0] || item.image || item.thumbnail || '/models/posters/headphones.png'
                return (
                  <article key={item.id} className={styles.cartItem}>
                    <div className={styles.itemImage}>
                      <img src={imgSrc} alt={item.title || 'Product'} loading="lazy" />
                    </div>
                    <div className={styles.itemMain}>
                      <div className={styles.itemTitle}>
                        <Link to={`/product/${item.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                          {item.title}
                        </Link>
                      </div>
                      <div className={styles.itemMeta}>
                        <span className={styles.stockText}>
                          {(item.stock ?? 1) > 0 ? 'In Stock' : 'Currently unavailable'}
                        </span>
                        <span className={styles.sellerText}>Brand: {item.brand || 'Aurelia Market'}</span>
                      </div>
                      <div className={styles.itemMessage}>
                        {subtotal >= 999
                          ? 'Eligible for FREE standard shipping on this order.'
                          : `Add ${formatCurrency(999 - subtotal)} more for FREE shipping (otherwise ₹49 flat).`}
                      </div>
                      <div className={styles.itemActions}>
                        <div className={styles.qtyLabel}>Qty:</div>
                        <div className={styles.qtyControls}>
                          <button
                            type="button"
                            className={styles.qtyButton}
                            aria-label={`Decrease quantity for ${item.title}`}
                            onClick={() => updateQty(item.id, Math.max(1, (item.qty || 1) - 1))}
                          >
                            -
                          </button>
                          <span className={styles.qtyValue}>{item.qty || 1}</span>
                          <button
                            type="button"
                            className={styles.qtyButton}
                            aria-label={`Increase quantity for ${item.title}`}
                            onClick={() => updateQty(item.id, Math.min(50, (item.qty || 1) + 1))}
                          >
                            +
                          </button>
                        </div>
                        <button type="button" className={styles.actionButton} onClick={() => removeFromCart(item.id)}>
                          Delete
                        </button>
                        <button
                          type="button"
                          className={styles.actionButton}
                          onClick={() => handleSaveForLater(item)}
                        >
                          {isIn(item.id) ? 'Saved for later' : 'Save for later'}
                        </button>
                      </div>
                    </div>
                    <div className={styles.itemPriceBlock}>
                      <div className={`${styles.itemPrice} tnum`}>{formatCurrency(Number(item.price || 0) * (item.qty || 1))}</div>
                      <div className={`${styles.itemUnitPrice} tnum`}>{formatCurrency(item.price || 0)} each</div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          <aside className={styles.orderSummary}>
            <div className={styles.summaryBox}>
              <div className={styles.summaryRow}>
                <span>Subtotal ({cart.items.length} items):</span>
                <strong className="tnum">{formatCurrency(subtotal)}</strong>
              </div>
              <div className={styles.summaryRow}>
                <span>Estimated GST (18%):</span>
                <span className="tnum">{formatCurrency(gst)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Shipping:</span>
                <span className="tnum">{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span>
              </div>
              <div className={styles.summaryRow} style={{ borderTop: '1px solid #d9dee6', paddingTop: 10 }}>
                <strong>Estimated Total:</strong>
                <strong className="tnum">{formatCurrency(total)}</strong>
              </div>
              <div className={styles.summaryDetail}>
                Final price and inventory are verified server-side during checkout.
              </div>
              <button type="button" className={styles.checkoutButton} onClick={() => navigate('/checkout')}>
                Proceed to Checkout
              </button>
            </div>
          </aside>
        </>
      )}
    </div>
  )
}
