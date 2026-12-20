import { useEffect } from 'react'
import { FaCheckCircle } from 'react-icons/fa'
import { Link, useNavigate } from 'react-router-dom'
import useSeo from '../hooks/useSeo'

export default function PaymentSuccess() {
  useSeo({ title: 'Order Confirmed | Aurelia Market', robots: 'noindex, nofollow' })
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/orders')
    }, 4000)
    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div
      style={{
        minHeight: '72vh',
        display: 'grid',
        placeItems: 'center',
        padding: '32px 16px'
      }}
    >
      <div
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-rule)',
          padding: '40px 32px',
          borderRadius: '16px',
          textAlign: 'center',
          maxWidth: 460,
          width: '100%',
          boxShadow: 'var(--shadow-md)'
        }}
      >
        <FaCheckCircle size={56} color="var(--color-success)" aria-hidden="true" style={{ margin: '0 auto 16px' }} />
        <h1 style={{ margin: '0 0 8px', fontSize: '1.6rem' }}>Order Confirmed</h1>
        <p style={{ margin: '0 0 8px', color: 'var(--color-ink-secondary)' }}>
          Your order was verified and recorded on the server.
        </p>
        <p style={{ margin: '0 0 20px', color: 'var(--color-ink-muted)', fontSize: '0.9rem' }}>
          Redirecting to your order history…
        </p>
        <Link to="/orders" className="btn btn-primary">
          View Orders Now
        </Link>
      </div>
    </div>
  )
}
