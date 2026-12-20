import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import styles from './Admin.module.css'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

const PAGE_SIZE = 10

export default function AdminUsers() {
  useSeo({ title: 'Admin Users | Aurelia Market', robots: 'noindex, nofollow' })

  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [confirmDelete, setConfirmDelete] = useState(null)

  async function fetchUsers() {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/admin/users')
      setUsers(res.data.users || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  async function handleRoleChange(u) {
    try {
      const nextRole = u.role === 'admin' ? 'user' : 'admin'
      await api.put(`/admin/users/${u._id}/role`, { role: nextRole })
      toast.success(`Updated ${u.email} to ${nextRole}`)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update role')
    }
  }

  async function handleBlockToggle(u) {
    try {
      await api.patch(`/admin/users/${u._id}/block`, { blocked: !u.blocked })
      toast.success(u.blocked ? `Unblocked ${u.email}` : `Blocked ${u.email}`)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update account status')
    }
  }

  async function executeDelete() {
    if (!confirmDelete) return
    try {
      await api.delete(`/admin/users/${confirmDelete._id}`)
      toast.success(`Deleted ${confirmDelete.email}`)
      setConfirmDelete(null)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete user')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false
      if (!q) return true
      return (
        u.firstName?.toLowerCase().includes(q) ||
        u.lastName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
      )
    })
  }, [users, search, roleFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className={styles.adminShell}>
      <Sidebar />
      <div className={styles.adminContent}>
        <Navbar />
        <div className={styles.adminMain}>
          <h1 className={styles.adminTitle}>User Management</h1>
          <p className={styles.adminSubtitle}>Manage customer and administrator accounts, role permissions, and access controls.</p>

          {error && <div className={styles.alert} style={{ marginTop: 16 }}>{error}</div>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search users by name or email..."
              aria-label="Search users"
              style={{ flex: '1 1 260px', minHeight: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #d9dee6', background: '#fff' }}
            />
            <select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }}
              aria-label="Filter by role"
              style={{ minHeight: 42, padding: '0 12px', borderRadius: 10, border: '1px solid #d9dee6', background: '#fff' }}
            >
              <option value="All">All Roles</option>
              <option value="admin">Administrators</option>
              <option value="user">Customers</option>
            </select>
          </div>

          <div className={styles.adminTableWrapper} style={{ marginTop: 18 }}>
            {loading ? (
              <div className={styles.loadingBlock}>Loading users...</div>
            ) : paged.length === 0 ? (
              <div className={styles.emptyState}>No users match your filters.</div>
            ) : (
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((u) => {
                    const isSelf = String(u._id) === String(currentUser?.id || currentUser?._id)
                    return (
                      <tr key={u._id}>
                        <td>
                          <strong>{u.firstName} {u.lastName}</strong>
                          {isSelf && <span style={{ marginLeft: 6, fontSize: 12, color: '#606d80' }}>(You)</span>}
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`${styles.badge} ${u.role === 'admin' ? styles.badgeAdmin : styles.badgePrimary}`}>
                            {u.role}
                          </span>
                        </td>
                        <td>
                          <span className={`${styles.badge} ${u.blocked ? styles.badgeDanger : styles.badgeSuccess}`}>
                            {u.blocked ? 'Blocked' : 'Active'}
                          </span>
                        </td>
                        <td className="tnum">{new Date(u.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div className={styles.tableActions}>
                            <button type="button" className="btn" disabled={isSelf} onClick={() => handleRoleChange(u)}>
                              {u.role === 'admin' ? 'Demote' : 'Promote'}
                            </button>
                            <button type="button" className="btn" disabled={isSelf} onClick={() => handleBlockToggle(u)}>
                              {u.blocked ? 'Unblock' : 'Block'}
                            </button>
                            <button type="button" className="btn btn-danger" disabled={isSelf} onClick={() => setConfirmDelete(u)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm user deletion"
          style={{ position: 'fixed', inset: 0, zIndex: 450, background: 'rgba(15,23,42,0.55)', display: 'grid', placeItems: 'center', padding: 16 }}
          onClick={() => setConfirmDelete(null)}
        >
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, maxWidth: 420, width: '100%', display: 'grid', gap: 14 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Delete user account?</h2>
            <p style={{ margin: 0, fontSize: 14, color: '#455164' }}>
              Remove <strong>{confirmDelete.email}</strong> permanently?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={executeDelete}>Confirm Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
