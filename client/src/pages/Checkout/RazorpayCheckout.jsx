import { useState, useRef } from 'react'
import api from '../../services/api'
import styles from './RazorpayCheckout.module.css'

function RazorpayCheckout({ amount, items, user, address, onSuccess }) {
  const attempt = useRef(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Load Razorpay script dynamically
  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true)
        return
      }

      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)

      document.body.appendChild(script)
    })

  const isAddressValid = () => {
    if (!address) return false
    const requiredFields = [
      'fullName',
      'addressLine1',
      'city',
      'state',
      'zip',
      'phone'
    ]
    return requiredFields.every(
      (field) => typeof address[field] === 'string' && address[field].trim().length > 0
    )
  }

  const handlePayment = async () => {
    setError('')

    if (!amount || Number(amount) <= 0) {
      setError('Invalid payment amount.')
      return
    }

    if (!isAddressValid()) {
      setError('Please fill in all required address fields before paying with Razorpay.')
      return
    }

    setLoading(true)

    try {
      // Load Razorpay SDK
      const scriptLoaded = await loadRazorpayScript()

      if (!scriptLoaded) {
        setError('Unable to load Razorpay checkout. Please try again.')
        setLoading(false)
        return
      }

      // Create order on backend
      const lines = items.map(({ productId, finish, quantity }) => ({ productId, finish, quantity }))
      const payload = { items: lines, address, expectedPaise: Math.round(amount * 100) }
      const keyForBag = JSON.stringify(payload)
      if (attempt.current?.keyForBag !== keyForBag) {
        attempt.current = { keyForBag, id: crypto.randomUUID() }
      }
      const response = await api.post('/payment/create-order', { ...payload, checkoutId: attempt.current.id })
      const { order, key } = response.data

      if (!order || !order.id || !key) {
        setError('Invalid Razorpay order response. Please try again.')
        setLoading(false)
        return
      }

      const options = {
        key,
        amount: order.amount,
        currency: order.currency,
        name: 'NEST (Sandbox)',
        description: 'Test-mode payment via Razorpay Sandbox',
        order_id: order.id,

        prefill: {
          name: user?.name || address?.fullName || 'Guest User',
          email: user?.email || '',
          contact: address?.phone || ''
        },

        theme: {
          color: '#0b6e4f'
        },

        handler: async (paymentResponse) => {
          try {
            const verifyRes = await api.post('/payment/verify', {
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature
            })

            if (verifyRes.data.success) {
              onSuccess()
            } else {
              setError('Payment verification failed.')
              setLoading(false)
            }
          } catch (err) {
            setError(
              err.response?.data?.message ||
                'Confirmation pending. Check Orders before paying again.'
            )
            setLoading(false)
          }
        },

        modal: {
          ondismiss: () => {
            attempt.current = null
            api.post('/payment/cancel', { razorpay_order_id: order.id }).catch(() => {
              setError('Stock will be released automatically when this reservation expires.')
            })
            setLoading(false)
          }
        }
      }

      const razorpayWindow = new window.Razorpay(options)
      razorpayWindow.open()
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to start Razorpay payment.'
      )
      setLoading(false)
    }
  }

  return (
    <div className={styles.wrapper}>
      {error && <div className={styles.error}>{error}</div>}

      <button
        className={styles.payButton}
        type="button"
        onClick={handlePayment}
        disabled={loading}
      >
        {loading ? 'Opening Razorpay Sandbox...' : 'Pay with Razorpay (Test Mode)'}
      </button>
    </div>
  )
}

export default RazorpayCheckout