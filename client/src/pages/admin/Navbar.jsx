import { FaUserCircle } from 'react-icons/fa'
import { useAuth } from '../../context/AuthContext'
import styles from './Admin.module.css'

function Navbar() {
  const { user: authUser } = useAuth()
  let fallback = null
  try {
    const raw = localStorage.getItem('user')
    fallback = raw ? JSON.parse(raw) : null
  } catch {
    fallback = null
  }
  const user = authUser || fallback

  return (
    <header className={styles.adminTopbar}>
      <div className={styles.adminTopbarDate}>
        {new Date().toLocaleDateString('en-IN', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })}
      </div>

      <div className={styles.adminUserProfile}>
        <FaUserCircle size={26} color="#131b26" aria-hidden="true" />
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{user?.name || user?.firstName || 'Administrator'}</div>
          <div style={{ fontSize: 12, color: '#606d80' }}>{user?.email || 'Role: admin'}</div>
        </div>
      </div>
    </header>
  )
}

export default Navbar
