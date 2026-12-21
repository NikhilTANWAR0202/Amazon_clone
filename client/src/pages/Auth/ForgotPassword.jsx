import { useState } from 'react'
import { Link } from 'react-router-dom'
import BRAND from '../../config/brand'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import styles from './Auth.module.css'

export default function ForgotPassword() {
  useSeo({ title: 'Forgot Password | NEST', robots: 'noindex, nofollow' })
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const res = await api.post('/auth/forgot-password', { email })
      setMessage(res.data.message || 'Password reset link sent. Check your email.')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send reset link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className={styles.authPage}>
      <div className={styles.authSheet}>
        <aside className={styles.authEditorial}>
          <div>
            <span className={styles.kicker}>03 / CREDENTIAL RECOVERY</span>
            <div className={styles.wordmark}>{BRAND.wordmark}</div>
            <p className={styles.tagline}>{BRAND.tagline}</p>
            <p className={styles.editorialLead}>
              Request a single-use encrypted recovery token to reset your account password safely.
            </p>
          </div>
          <Link to="/" className={styles.backArchiveLink}>
            ← Return to 3D Product Archive
          </Link>
        </aside>

        <div className={styles.authCard}>
          <span className={styles.formKicker}>PASSWORD RECOVERY</span>
          <h1 className={styles.authHeading}>Forgot Password</h1>
          <p className={styles.authSub}>Enter the email address associated with your NEST account.</p>

          {message && <div className={styles.success}>{message}</div>}
          {error && <div className={styles.error} role="alert">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className={styles.authField}>
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className={styles.authActions}>
              <button type="submit" className={styles.authPrimary} disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
              <div className={styles.authLinksRow}>
                <Link to="/login" className={styles.authLink}>← Back to sign in</Link>
                <Link to="/register" className={styles.authLink}>Create account</Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
