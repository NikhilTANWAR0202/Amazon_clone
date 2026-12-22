import { priceItems, gstPercent } from '../../../../shared/pricing.mjs'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import { formatCurrency } from '../../utils/currency'
import styles from './Checkout.module.css'
import RazorpayCheckout from './RazorpayCheckout'

const paymentMethods = [
  { type: 'cod', label: 'Cash on Delivery (Demo Order)' },
  { type: 'razorpay', label: 'Razorpay Sandbox (Test Payment Mode)' },
  { type: 'card', label: 'Credit / Debit Card (Demo Sandbox)' },
  { type: 'upi', label: 'UPI Payment (Demo Sandbox)' }
]

export default function Checkout() {
  useSeo({ title: 'Checkout | NEST', robots: 'noindex, nofollow' })

  const { cart, syncing, syncError, retrySync, clearCart, setShippingAddress, setPaymentMethod } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const redirectTimerRef = useRef(null)

  const [address, setAddress] = useState({
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    zip: '',
    phone: ''
  })

  const [selectedPayment, setSelectedPayment] = useState(
    cart.paymentMethod?.type || 'cod'
  )

  useEffect(() => {
    if (cart.shippingAddress) {
      setAddress(cart.shippingAddress)
    }
  }, [cart.shippingAddress])

  useEffect(() => {
    return () => {
      window.clearTimeout(redirectTimerRef.current)
    }
  }, [])

  const { subtotal, gst, shippingCost: shipping, total } = priceItems(cart.items)

  const handleAddressChange = (e) => {
    const { name, value } = e.target
    setAddress((prev) => ({ ...prev, [name]: value }))
  }

  const saveAddress = () => {
    setShippingAddress(address)
    setSuccess('Address saved for this checkout.')
    setError('')
  }

  const handlePaymentChange = (type) => {
    setSelectedPayment(type)
    const payment = paymentMethods.find((option) => option.type === type)
    if (payment) setPaymentMethod(payment)
  }

  const orderItems = cart.items.map((item) => ({
    productId: item.id,
    finish: item.finish,
    title: item.title,
    price: item.price,
    quantity: item.qty || item.quantity || 1,
    image: item.images?.[0] || item.image || item.thumbnail || ''
  }))

  const paymentMethodLabel =
    paymentMethods.find((pm) => pm.type === selectedPayment)?.label ||
    'Cash on Delivery'

  // Both payment paths return only after the server records the order.
  const handlePaymentSuccess = () => {
    clearCart()
    setShowSuccess(true)
    redirectTimerRef.current = window.setTimeout(() => navigate('/orders', { replace: true }), 3000)
  }

  // Cash on Delivery / normal order
  const handlePlaceOrder = async () => {
    setError('')
    setSuccess('')

    if (
      !address.fullName ||
      !address.addressLine1 ||
      !address.city ||
      !address.state ||
      !address.zip ||
      !address.phone
    ) {
      setError('Please fill in all required address fields before placing the order.')
      return
    }

    // Razorpay handled separately
    if (selectedPayment === 'razorpay') return

    setLoading(true)

    try {
      await api.post('/orders', { items: orderItems, address, paymentMethod: paymentMethodLabel })

      handlePaymentSuccess()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to place order')
      setLoading(false)
    }
  }

  if (syncing) return <div className="container" role="status">Syncing your bag…</div>
  if (syncError) return (
    <div className="container" role="alert">
      {syncError} <button type="button" onClick={retrySync}>Retry</button>
    </div>
  )

  if (cart.items.length === 0 && !showSuccess) {
    return (
      <div className="container">
        <h2>Checkout</h2>
        <p>Your cart is empty.</p>
      </div>
    )
  }

  return (
    <>
      {/* Success Animation */}
      {showSuccess && (
        <div className={styles.successOverlay}>
          <div className={styles.successCard}>
            <div className={styles.successCircle}>✓</div>

            <h2>Order Placed Successfully</h2>

            <p>Your order has been verified and saved on the server.</p>
            <p>Thank you for testing NEST.</p>

            <div className={styles.successLoader}></div>

            <span>Preparing your order...</span>
          </div>
        </div>
      )}

      {!showSuccess && <div className={styles.checkoutPage}>
        {/* Delivery Address */}
        <div className={styles.checkoutSection}>
          <h2 className={styles.checkoutTitle}>Delivery address</h2>
          <p className={styles.checkoutSubtitle}>
            Enter a delivery address for this order.
          </p>

          <button
            className={styles.saveAddressButton}
            type="button"
            onClick={saveAddress}
          >
            Save address
          </button>

          {error && <div className={styles.alertError}>{error}</div>}
          {success && <div className={styles.alertSuccess}>{success}</div>}

          <div className={styles.checkoutStep}>
            <div className={styles.checkoutField}>
              <label>Full name</label>
              <input
                name="fullName"
                value={address.fullName}
                onChange={handleAddressChange}
                placeholder="John Doe"
              />
            </div>

            <div className={styles.checkoutField}>
              <label>Address line 1</label>
              <input
                name="addressLine1"
                value={address.addressLine1}
                onChange={handleAddressChange}
                placeholder="House number, street, landmark"
              />
            </div>

            <div className={styles.checkoutField}>
              <label>Address line 2</label>
              <input
                name="addressLine2"
                value={address.addressLine2}
                onChange={handleAddressChange}
                placeholder="Apartment, suite, building, floor"
              />
            </div>

            <div className={styles.addressRow}>
              <div className={styles.checkoutField}>
                <label>City</label>
                <input
                  name="city"
                  value={address.city}
                  onChange={handleAddressChange}
                  placeholder="City"
                />
              </div>

              <div className={styles.checkoutField}>
                <label>State</label>
                <input
                  name="state"
                  value={address.state}
                  onChange={handleAddressChange}
                  placeholder="State"
                />
              </div>
            </div>

            <div className={styles.addressRow}>
              <div className={styles.checkoutField}>
                <label>ZIP / Postal code</label>
                <input
                  name="zip"
                  value={address.zip}
                  onChange={handleAddressChange}
                  placeholder="Postal code"
                />
              </div>

              <div className={styles.checkoutField}>
                <label>Phone number</label>
                <input
                  name="phone"
                  value={address.phone}
                  onChange={handleAddressChange}
                  placeholder="Phone number"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Payment Section */}
        <div className={styles.checkoutSection}>
          <h3 className={styles.checkoutStepTitle}>Payment method</h3>
          <p className={styles.checkoutSubtitle}>
            Portfolio sandbox checkout: no real money is charged. Order pricing, {gstPercent}% GST, shipping, and inventory are verified server-side.
          </p>

          <div className={styles.paymentOptions}>
            {paymentMethods.map((method) => (
              <label key={method.type} className={styles.paymentOption}>
                <input
                  type="radio"
                  checked={selectedPayment === method.type}
                  onChange={() => handlePaymentChange(method.type)}
                />
                <span>{method.label}</span>
              </label>
            ))}
          </div>

          {selectedPayment === 'razorpay' && (
            <RazorpayCheckout
              amount={total}
              items={orderItems}
              user={user}
              address={address}
              onSuccess={handlePaymentSuccess}
            />
          )}
        </div>

        {/* Order Summary */}
        <div className={styles.checkoutSection}>
          <h3 className={styles.checkoutStepTitle}>Order summary</h3>

          <div className={styles.summaryCard}>
            {orderItems.map(item => (
              <div className={styles.summaryLine} key={JSON.stringify([item.productId, item.finish])}>
                <span>{item.title}{item.finish && ' · ' + item.finish} × {item.quantity}</span>
              </div>
            ))}
            <div className={styles.summaryLine}>
              <span>Subtotal ({cart.items.reduce((n, item) => n + item.qty, 0)} units)</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>

            <div className={styles.summaryLine}>
              <span>GST</span>
              <span>{formatCurrency(gst)}</span>
            </div>

            <div className={styles.summaryLine}>
              <span>Shipping</span>
              <span>{formatCurrency(shipping)}</span>
            </div>

            <div className={styles.summaryTotal}>
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>

            <div className={styles.summaryLine}>
              <span>Deliver to</span>
              <span>{address.fullName || 'No address saved yet'}</span>
            </div>

            {selectedPayment !== 'razorpay' && (
              <button
                className={styles.checkoutButton}
                type="button"
                onClick={handlePlaceOrder}
                disabled={loading}
              >
                {loading ? 'Processing order...' : 'Place your order'}
              </button>
            )}
          </div>
        </div>
      </div>}
    </>
  )
}