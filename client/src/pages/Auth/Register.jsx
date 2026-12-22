import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BRAND from '../../config/brand'
import { useAuth } from '../../context/AuthContext'
import useSeo from '../../hooks/useSeo'
import styles from './Auth.module.css'

export default function Register() {
  useSeo({ title: 'Create Account | NEST', robots: 'noindex, nofollow' })
  const navigate = useNavigate()
  const { state } = useLocation()
  const from = state?.from
  const destination = typeof from === 'string' && /^\/(checkout|orders|profile)([/?]|$)/.test(from) ? from : '/'
  const { register } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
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
      await register({ firstName, lastName, email, password })
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className={styles.authPage}>
      <div className={styles.authSheet}>
        <aside className={styles.authEditorial}>
          <div>
            <span className={styles.kicker}>02 / NEW ARCHIVE MEMBER</span>
            <div className={styles.wordmark}>{BRAND.wordmark}</div>
            <p className={styles.tagline}>{BRAND.tagline}</p>
            <p className={styles.editorialLead}>
              Create your personal NEST account to save curated objects, review orders, and check out across desktop and mobile.
            </p>
          </div>

          <ul className={styles.specList}>
            <li>
              <span className={styles.specNum}>01</span>
              <span className={styles.specText}>Instant sync across curved 3D shelves &amp; classic catalog</span>
            </li>
            <li>
              <span className={styles.specNum}>02</span>
              <span className={styles.specText}>Protected with 12-round salted bcrypt encryption</span>
            </li>
            <li>
              <span className={styles.specNum}>03</span>
              <span className={styles.specText}>Complete order history and wishlist persistence</span>
            </li>
          </ul>

          <Link to="/" className={styles.backArchiveLink}>
            ← Return to 3D Product Archive
          </Link>
        </aside>

        <div className={styles.authCard}>
          <span className={styles.formKicker}>CREATE ACCOUNT</span>
          <h1 className={styles.authHeading}>Join NEST</h1>
          <p className={styles.authSub}>Set up your member credentials in under a minute.</p>

          {error && <div className={styles.alert} role="alert">{error}</div>}

          <form onSubmit={handle}>
            <div className={styles.nameGrid}>
              <div className={styles.authField}>
                <label htmlFor="firstName">First Name</label>
                <input
                  id="firstName"
                  placeholder="First name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  autoComplete="given-name"
                  required
                />
              </div>
              <div className={styles.authField}>
                <label htmlFor="lastName">Last Name</label>
                <input
                  id="lastName"
                  placeholder="Last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  autoComplete="family-name"
                  required
                />
              </div>
            </div>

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
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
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
                {loading ? 'Creating account...' : 'Create NEST Account'}
              </button>

              <div className={styles.authLinksRow}>
                <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>Already registered?</span>
                <Link to="/login" state={state} replace className={styles.authLink}>Sign in instead →</Link>
              </div>
            </div>
          </form>

          <p className={styles.authNote}>
            Your password is salted and hashed with bcrypt (12 rounds) before saving to the database.
          </p>
        </div>
      </div>
    </section>
  )
}
