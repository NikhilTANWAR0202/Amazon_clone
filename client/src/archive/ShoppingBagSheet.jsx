import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BRAND from '../config/brand'
import { useCart } from '../context/CartContext'

/**
 * ShoppingBagSheet — Paper-and-Cobalt Editorial Shopping Bag Drawer (§26)
 * Preserves live CartContext state & checkout flow without disturbing active archive/inspection state.
 */
export default function ShoppingBagSheet({ open, onClose }) {
  const navigate = useNavigate()
  const { cart, updateQty, removeFromCart } = useCart()
  const items = cart?.items || []

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0)
  const shipping = subtotal === 0 || subtotal >= BRAND.freeShippingThreshold ? 0 : BRAND.flatShippingFee
  const totalCount = items.reduce((sum, item) => sum + Number(item.qty || 1), 0)

  return (
    <div
      className="nv-bag-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="NOVORA Shopping Bag"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <aside className="nv-bag-drawer">
        <div className="nv-bag-head">
          <div>
            <span className="nv-lbl" style={{ color: 'var(--muted)' }}>
              NOVORA ARCHIVE
            </span>
            <h3>Shopping Bag ({totalCount})</h3>
          </div>
          <button type="button" className="nv-box-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="nv-bag-list">
          {items.length === 0 ? (
            <div style={{ padding: '44px 0', textAlign: 'center' }}>
              <p style={{ fontFamily: 'var(--serif)', fontSize: 18, color: 'var(--ink)', margin: 0 }}>
                Your shopping bag is currently empty.
              </p>
              <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 8 }}>
                Explore any collection in the curved archive to inspect objects and add them here.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const id = item.id || item._id || item.product?._id
              const thumb = item.images?.[0] || item.image || item.product?.image || '/studio-assets/sony-wh-1000xm6-wireless-headphones.png'
              return (
                <div key={id} className="nv-bag-item">
                  <div className="nv-bag-thumb">
                    <img src={thumb} alt={item.title || item.name} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
                    <div>
                      <div className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
                        {item.product?.category || item.category || 'ARCHIVE OBJECT'}
                      </div>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 15,
                          color: 'var(--ink)',
                          marginTop: 3,
                          lineHeight: 1.25
                        }}
                      >
                        {item.title || item.name}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                      <div className="nv-qty-box" style={{ height: 30 }}>
                        <button
                          type="button"
                          style={{ width: 26, fontSize: 14 }}
                          aria-label="Decrease quantity"
                          onClick={() => {
                            const next = Number(item.qty || 1) - 1
                            if (next <= 0) removeFromCart(id)
                            else updateQty(id, next)
                          }}
                        >
                          −
                        </button>
                        <span style={{ fontSize: 12 }}>{item.qty || 1}</span>
                        <button
                          type="button"
                          style={{ width: 26, fontSize: 14 }}
                          aria-label="Increase quantity"
                          onClick={() => updateQty(id, Number(item.qty || 1) + 1)}
                        >
                          +
                        </button>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--ink)' }}>
                          ₹{(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString('en-IN')}
                        </div>
                        <button
                          type="button"
                          className="nv-lbl"
                          style={{ color: 'var(--muted)', background: 'none', border: 0, padding: 0, marginTop: 3 }}
                          onClick={() => removeFromCart(id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="nv-bag-foot">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}>
            <span>Subtotal</span>
            <span style={{ color: 'var(--ink)', fontWeight: 600 }}>₹{subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}>
            <span>Estimated Shipping</span>
            <span style={{ color: 'var(--ink)', fontWeight: 600 }}>
              {shipping === 0 ? 'Complimentary' : `₹${shipping}`}
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              paddingTop: 10,
              borderTop: '1px solid var(--rule-soft)',
              fontSize: 16,
              fontWeight: 700
            }}
          >
            <span>Total</span>
            <span style={{ color: 'var(--cobalt)' }}>₹{(subtotal + shipping).toLocaleString('en-IN')}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
            <Link
              to="/cart"
              className="nv-cobalt-btn is-outline"
              style={{ textDecoration: 'none' }}
              onClick={onClose}
            >
              Full Bag
            </Link>
            <button
              type="button"
              className="nv-cobalt-btn"
              disabled={items.length === 0}
              onClick={() => {
                onClose?.()
                navigate('/checkout')
              }}
            >
              Checkout
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
