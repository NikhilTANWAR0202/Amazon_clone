import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BRAND from '../../config/brand'
import { useAuth } from '../../context/AuthContext'
import useSeo from '../../hooks/useSeo'
import styles from './AdminLogin.module.css'

export default function AdminLogin() {
  useSeo({ title: 'Admin Sign In | NEST', robots: 'noindex, nofollow' })
  const navigate = useNavigate()
  const { adminLogin } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await adminLogin({ email, password })
      navigate('/admin')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in as admin')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className={styles.adminLoginPage}>
      <div className={styles.adminLoginCard}>
        <span className={styles.adminKicker}>{BRAND.wordmark} — ADMIN CONSOLE</span>
        <h1 className={styles.adminLoginHeadline}>Admin Sign In</h1>
        <p className={styles.adminLoginIntro}>
          Sign in with role-verified administrator credentials to manage products, 3D GLB assets, technical blueprints, and orders.
        </p>

        {error && <div className={styles.adminAlert} role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className={styles.adminAuthField}>
            <label htmlFor="adminEmail">Administrator Email</label>
            <input
              id="adminEmail"
              type="email"
              placeholder="admin@nest.store"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className={styles.adminAuthField}>
            <label htmlFor="adminPassword">Password</label>
            <input
              id="adminPassword"
              type="password"
              placeholder="Enter administrator password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className={styles.adminAuthActions}>
            <button type="submit" className={styles.adminAuthButton} disabled={loading}>
              {loading ? 'Verifying…' : 'Continue to Admin Console'}
            </button>
          </div>
        </form>

        <div className={styles.adminAuthMeta}>
          <span>Customer account?</span>
          <Link className={styles.adminAuthLink} to="/login">
            Customer Sign In →
          </Link>
        </div>
      </div>
    </section>
  )
}
