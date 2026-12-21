import {
  FaBoxOpen,
  FaCube,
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
  { to: '/admin/3d-assets', label: '3D Assets & Blueprints', icon: FaCube },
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
        <div className={styles.adminBrandTitle}>NOVORA</div>
        <div className={styles.adminBrandSubtitle}>Product Archive Console</div>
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
                color: active ? '#F3F0EA' : '#141414',
                background: active ? '#1F3FB0' : 'transparent',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: '6px',
                fontWeight: active ? 700 : 500,
                fontSize: '14px'
              }}
            >
              <Icon size={15} aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}
        <Link
          to="/"
          style={{
            color: '#1F3FB0',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '10px 14px',
            borderRadius: '6px',
            border: '1px solid rgba(31, 63, 176, 0.35)',
            fontWeight: 600,
            fontSize: '13.5px',
            marginTop: '10px'
          }}
        >
          <FaStore size={15} aria-hidden="true" />
          Open 3D Product Archive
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
