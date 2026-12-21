import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BRAND from '../../config/brand'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import styles from './Auth.module.css'

export default function ResetPassword() {
  useSeo({ title: 'Reset Password | NEST', robots: 'noindex, nofollow' })
  const { token } = useParams()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)

    try {
      const res = await api.post(`/auth/reset-password/${token}`, { password })
      setMessage(res.data.message || 'Password reset successfully. Please sign in.')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className={styles.authPage}>
      <div className={styles.authSheet}>
        <aside className={styles.authEditorial}>
          <div>
            <span className={styles.kicker}>04 / SET NEW PASSWORD</span>
            <div className={styles.wordmark}>{BRAND.wordmark}</div>
            <p className={styles.tagline}>{BRAND.tagline}</p>
            <p className={styles.editorialLead}>
              Choose a fresh, strong password to re-secure your NEST account.
            </p>
          </div>
          <Link to="/" className={styles.backArchiveLink}>
            ← Return to 3D Product Archive
          </Link>
        </aside>

        <div className={styles.authCard}>
          <span className={styles.formKicker}>UPDATE CREDENTIALS</span>
          <h1 className={styles.authHeading}>Reset Password</h1>
          <p className={styles.authSub}>Enter and confirm your new password below.</p>

          {message && <div className={styles.success}>{message}</div>}
          {error && <div className={styles.error} role="alert">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className={styles.authField}>
              <label htmlFor="password">New Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className={styles.authField}>
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <div className={styles.authActions}>
              <button type="submit" className={styles.authPrimary} disabled={loading}>
                {loading ? 'Resetting...' : 'Update Password'}
              </button>
              <div className={styles.authLinksRow}>
                <Link to="/login" className={styles.authLink}>← Back to sign in</Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
