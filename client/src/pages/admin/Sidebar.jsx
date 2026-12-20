import {
  FaBoxOpen,
  FaShoppingBag,
  FaSignOutAlt,
  FaStore,
  FaTachometerAlt,
  FaUsers
} from 'react-icons/fa'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import styles from './Admin.module.css'

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: FaTachometerAlt, exact: true },
  { to: '/admin/products', label: 'Products', icon: FaBoxOpen },
  { to: '/admin/orders', label: 'Orders', icon: FaShoppingBag },
  { to: '/admin/users', label: 'Users', icon: FaUsers }
]

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { logout } = useAuth()

  function isActive(item) {
    if (item.exact) return location.pathname === item.to
    return location.pathname.startsWith(item.to)
  }

  async function handleLogout() {
    try {
      await logout()
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      navigate('/admin/login')
    }
  }

  return (
    <aside className={styles.adminSidebar} aria-label="Admin navigation">
      <div className={styles.adminBrand}>
        <div className={styles.adminBrandTitle}>NOVORA 3D</div>
        <div className={styles.adminBrandSubtitle}>Champagne Admin Console</div>
      </div>

      <nav className={styles.adminNav}>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item)
          const Icon = item.icon
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              style={{
                color: active ? '#292622' : '#DED5C5',
                background: active ? '#B79B76' : 'transparent',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: '6px',
                fontWeight: active ? 700 : 500,
                fontSize: '14.5px'
              }}
            >
              <Icon size={16} aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}
        <Link
          to="/"
          style={{
            color: '#D0C2AF',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '10px 14px',
            borderRadius: '6px',
            fontWeight: 500,
            fontSize: '14px',
            marginTop: '8px'
          }}
        >
          <FaStore size={15} aria-hidden="true" />
          View 3D Showroom
        </Link>
      </nav>

      <div className={styles.adminNavFooter}>
        <button type="button" className={styles.adminLogout} onClick={handleLogout}>
          <FaSignOutAlt size={16} aria-hidden="true" />
          Logout
        </button>
      </div>
    </aside>
  )
}
