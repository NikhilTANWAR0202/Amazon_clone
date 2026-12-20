import { useContext, useEffect, useRef, useState } from 'react'
import {
  FaBars,
  FaBoxOpen,
  FaCube,
  FaHeart,
  FaSearch,
  FaShoppingCart,
  FaSignOutAlt,
  FaTachometerAlt,
  FaTimes,
  FaUser
} from 'react-icons/fa'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { ProductContext } from '../../context/ProductContext'
import { useWishlist } from '../../context/WishlistContext'
import api from '../../services/api'
import { formatCurrency } from '../../utils/currency'
import styles from './Navbar.module.css'

const CATEGORY_LINKS = [
  { to: '/', label: '3D Flagship Showroom', highlight: true },
  { to: '/products', label: 'All Products' },
  { to: '/products?has3d=true', label: '3D Objects' },
  { to: '/category/Electronics', label: 'Electronics' },
  { to: '/category/Mobiles', label: 'Mobiles' },
  { to: '/category/Laptops', label: 'Laptops' },
  { to: '/category/Fashion', label: 'Fashion' },
  { to: '/category/Gaming', label: 'Gaming' },
  { to: '/category/Kitchen', label: 'Kitchen' },
  { to: '/category/Books', label: 'Books' },
  { to: '/category/Sports', label: 'Sports' }
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const { cart } = useCart()
  const { items: wishlistItems = [] } = useWishlist() || {}
  const { products = [] } = useContext(ProductContext) || {}
  const navigate = useNavigate()
  const location = useLocation()

  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const searchWrapRef = useRef(null)

  const cartCount = (cart?.items || []).reduce((sum, item) => sum + Number(item.qty || 1), 0)
  const wishlistCount = Array.isArray(wishlistItems) ? wishlistItems.length : 0

  useEffect(() => {
    setDrawerOpen(false)
    setShowSuggestions(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowSuggestions(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowSuggestions(false)
        setDrawerOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setSuggestions([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/products/search', { params: { q: trimmed, limit: 6 } })
        setSuggestions(res.data.products || [])
      } catch {
        const lower = trimmed.toLowerCase()
        setSuggestions(
          products
            .filter(
              (p) =>
                p.title?.toLowerCase().includes(lower) ||
                p.brand?.toLowerCase().includes(lower) ||
                p.category?.toLowerCase().includes(lower)
            )
            .slice(0, 6)
        )
      }
    }, 180)
    return () => clearTimeout(timer)
  }, [query, products])

  const handleSearch = (e) => {
    e.preventDefault()
    const trimmed = query.trim()
    setShowSuggestions(false)
    if (!trimmed) {
      navigate('/products')
      return
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className={styles.header}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className={styles.topBar}>
        <div className={`container ${styles.topInner}`}>
          <div className={styles.brandGroup}>
            <button
              type="button"
              className={styles.menuBtn}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? <FaTimes aria-hidden="true" /> : <FaBars aria-hidden="true" />}
            </button>
            <Link to="/" className={styles.brand}>
              <span className={styles.brandMark} aria-hidden="true">N</span>
              <span className={styles.brandText}>
                <strong>NOVORA 3D</strong>
                <small>Champagne Edition</small>
              </span>
            </Link>
          </div>

          <div className={styles.searchWrap} ref={searchWrapRef}>
            <form className={styles.searchForm} onSubmit={handleSearch} role="search" aria-label="Search catalog">
              <label htmlFor="nav-search" className="sr-only">
                Search products, brands, and categories
              </label>
              <input
                id="nav-search"
                type="search"
                className={styles.searchInput}
                placeholder="Search headphones, laptops, smartwatches, brands..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setShowSuggestions(true)
                }}
                onFocus={() => setShowSuggestions(true)}
                autoComplete="off"
              />
              <button type="submit" className={styles.searchBtn} aria-label="Search">
                <FaSearch aria-hidden="true" />
              </button>
            </form>

            {showSuggestions && query.trim().length >= 2 && (
              <div className={styles.suggestBox} role="listbox" aria-label="Search suggestions">
                {suggestions.length === 0 ? (
                  <div className={styles.suggestEmpty}>No matching products for "{query.trim()}"</div>
                ) : (
                  suggestions.map((item) => {
                    const pid = item._id || item.id
                    return (
                      <Link
                        key={pid}
                        to={`/product/${pid}`}
                        className={styles.suggestItem}
                        onClick={() => setShowSuggestions(false)}
                      >
                        <img
                          src={item.image || item.images?.[0] || item.thumbnail}
                          alt=""
                          width="40"
                          height="40"
                          className={styles.suggestThumb}
                        />
                        <div className={styles.suggestMeta}>
                          <span className={styles.suggestTitle}>{item.title || item.name}</span>
                          <span className={styles.suggestSub}>{item.brand || item.category}</span>
                        </div>
                        <span className={`${styles.suggestPrice} tnum`}>{formatCurrency(item.price)}</span>
                      </Link>
                    )
                  })
                )}
              </div>
            )}
          </div>

          <nav className={styles.actions} aria-label="Account and shopping tools">
            {user ? (
              <>
                <Link to="/profile" className={`${styles.actionLink} ${styles.desktopOnly}`}>
                  <FaUser aria-hidden="true" />
                  <span>{user.firstName || 'Account'}</span>
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className={`${styles.actionLink} ${styles.adminPill} ${styles.desktopOnly}`}>
                    <FaTachometerAlt aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link to="/orders" className={`${styles.actionLink} ${styles.desktopOnly}`}>
                  <FaBoxOpen aria-hidden="true" />
                  <span>Orders</span>
                </Link>
              </>
            ) : (
              <Link to="/login" className={`${styles.actionLink} ${styles.desktopOnly}`}>
                <FaUser aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}

            <Link to="/wishlist" className={`${styles.actionLink} ${styles.desktopOnly}`} aria-label={`Wishlist (${wishlistCount} items)`}>
              <FaHeart aria-hidden="true" />
              <span className={styles.hideSm}>Wishlist</span>
              {wishlistCount > 0 && <span className={`${styles.badge} tnum`}>{wishlistCount}</span>}
            </Link>

            <Link to="/cart" className={`${styles.actionLink} ${styles.cartLink}`} aria-label={`Shopping cart (${cartCount} items)`}>
              <FaShoppingCart aria-hidden="true" />
              <span>Cart</span>
              <span className={`${styles.cartBadge} tnum`}>{cartCount}</span>
            </Link>

            {user && (
              <button type="button" className={`${styles.logoutBtn} ${styles.desktopOnly}`} onClick={handleLogout} aria-label="Sign out">
                <FaSignOutAlt aria-hidden="true" />
                <span className={styles.hideMd}>Sign out</span>
              </button>
            )}
          </nav>
        </div>
      </div>

      <nav className={styles.subBar} aria-label="Product categories">
        <div className={`container ${styles.subInner}`}>
          {CATEGORY_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`${styles.catLink} ${item.highlight ? styles.catHighlight : ''}`}
            >
              {item.highlight && <FaCube aria-hidden="true" />}
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {drawerOpen && (
        <div className={styles.drawerBackdrop} onClick={() => setDrawerOpen(false)}>
          <div className={styles.drawer} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Mobile navigation">
            <div className={styles.drawerHead}>
              <strong>Browse NOVORA 3D</strong>
              <button type="button" className={styles.drawerClose} onClick={() => setDrawerOpen(false)} aria-label="Close menu">
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className={styles.drawerList}>
              {CATEGORY_LINKS.map((item) => (
                <Link key={item.to} to={item.to} className={styles.drawerLink}>
                  {item.label}
                </Link>
              ))}
              <hr className={styles.drawerRule} />
              {user ? (
                <>
                  <Link to="/profile" className={styles.drawerLink}>Your Account ({user.firstName})</Link>
                  <Link to="/orders" className={styles.drawerLink}>Your Orders</Link>
                  {user.role === 'admin' && <Link to="/admin" className={styles.drawerLink}>Admin Dashboard</Link>}
                  <button type="button" className={styles.drawerBtn} onClick={handleLogout}>Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/login" className={styles.drawerLink}>Customer Sign in</Link>
                  <Link to="/register" className={styles.drawerLink}>Create Account</Link>
                  <Link to="/admin/login" className={styles.drawerLink}>Admin Portal</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
