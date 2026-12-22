import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BRAND from '../../config/brand'
import { useAuth } from '../../context/AuthContext'
import useSeo from '../../hooks/useSeo'
import styles from './Auth.module.css'

export default function Login() {
  useSeo({ title: 'Sign In | NEST', robots: 'noindex, nofollow' })
  const navigate = useNavigate()
  const { state } = useLocation()
  const from = state?.from
  const destination = typeof from === 'string' && /^\/(checkout|orders|profile)([/?]|$)/.test(from) ? from : '/'
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await login({ email, password })
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className={styles.authPage}>
      <div className={styles.authSheet}>
        <aside className={styles.authEditorial}>
          <div>
            <span className={styles.kicker}>01 / ARCHIVE ACCESS</span>
            <div className={styles.wordmark}>{BRAND.wordmark}</div>
            <p className={styles.tagline}>{BRAND.tagline}</p>
            <p className={styles.editorialLead}>
              Sign in to synchronize your shopping bag, saved wishlist objects, and live order tracking across the 3D archive.
            </p>
          </div>

          <ul className={styles.specList}>
            <li>
              <span className={styles.specNum}>01</span>
              <span className={styles.specText}>36 interactive 3D product models with technical orthographic blueprints</span>
            </li>
            <li>
              <span className={styles.specNum}>02</span>
              <span className={styles.specText}>Salted bcrypt-12 password hashing &amp; HttpOnly session tokens</span>
            </li>
            <li>
              <span className={styles.specNum}>03</span>
              <span className={styles.specText}>Server-verified inventory, pricing, and instant order ledger</span>
            </li>
          </ul>

          <Link to="/" className={styles.backArchiveLink}>
            ← Return to 3D Product Archive
          </Link>
        </aside>

        <div className={styles.authCard}>
          <span className={styles.formKicker}>MEMBER SIGN IN</span>
          <h1 className={styles.authHeading}>Welcome back</h1>
          <p className={styles.authSub}>Enter your registered email and password to continue.</p>

          {error && <div className={styles.alert} role="alert">{error}</div>}

          <form onSubmit={handle}>
            <div className={styles.authField}>
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className={styles.authField}>
              <label htmlFor="password">Password</label>
              <div className={styles.inputWrap}>
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  style={{ paddingRight: 76 }}
                  required
                />
                <button
                  type="button"
                  className={styles.togglePwBtn}
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className={styles.authActions}>
              <button type="submit" className={styles.authPrimary} disabled={loading}>
                {loading ? 'Signing in...' : 'Continue to NEST'}
              </button>

              <div className={styles.authLinksRow}>
                <Link to="/forgot-password" className={styles.authLink}>Forgot password?</Link>
                <Link to="/register" state={state} replace className={styles.authLink}>Create NEST account →</Link>
              </div>
            </div>
          </form>

          <p className={styles.authNote}>
            Passwords are salted and hashed with bcrypt before storage. Need administrator controls?{' '}
            <Link to="/admin/login" className={styles.authLink}>Admin Console ↗</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
