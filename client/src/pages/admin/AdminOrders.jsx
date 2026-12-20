import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import { formatCurrency } from '../../utils/currency'
import styles from './Admin.module.css'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

const STATUSES = ['Pending', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled']
const PAGE_SIZE = 10

export default function AdminOrders() {
  useSeo({ title: 'Admin Orders | Aurelia Market', robots: 'noindex, nofollow' })

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [confirmDelete, setConfirmDelete] = useState(null)

  async function fetchOrders() {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/admin/orders')
      setOrders(res.data.orders || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load orders.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  async function updateStatus(id, status) {
    try {
      await api.patch(`/orders/${id}/status`, { status })
      toast.success(`Order updated to ${status}`)
      fetchOrders()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update status')
    }
  }

  async function updateReturnStatus(id, returnStatus) {
    try {
      await api.put(`/admin/orders/${id}/return`, { returnStatus })
      toast.success(`Return updated to ${returnStatus}`)
      fetchOrders()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update return status')
    }
  }

  async function executeDelete() {
    if (!confirmDelete) return
    try {
      await api.delete(`/admin/orders/${confirmDelete._id}`)
      toast.success(`Deleted order ${confirmDelete.orderId}`)
      setConfirmDelete(null)
      fetchOrders()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete order')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false
      if (!q) return true
      return (
        o.orderId?.toLowerCase().includes(q) ||
        o.user?.email?.toLowerCase().includes(q) ||
        `${o.user?.firstName || ''} ${o.user?.lastName || ''}`.toLowerCase().includes(q)
      )
    })
  }, [orders, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className={styles.adminShell}>
      <Sidebar />
      <div className={styles.adminContent}>
        <Navbar />
        <div className={styles.adminMain}>
          <h1 className={styles.adminTitle}>Manage Orders</h1>
          <p className={styles.adminSubtitle}>Search, filter, and update fulfillment status across all customer orders.</p>

          {error && <div className={styles.alert} style={{ marginTop: 16 }}>{error}</div>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search by Order ID, customer name, or email..."
              aria-label="Search orders"
              style={{ flex: '1 1 260px', minHeight: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #d9dee6', background: '#fff' }}
            />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              aria-label="Filter orders by status"
              style={{ minHeight: 42, padding: '0 12px', borderRadius: 10, border: '1px solid #d9dee6', background: '#fff' }}
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className={styles.adminTableWrapper} style={{ marginTop: 18 }}>
            {loading ? (
              <div className={styles.loadingBlock}>Loading orders...</div>
            ) : paged.length === 0 ? (
              <div className={styles.emptyState}>No orders found.</div>
            ) : (
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Return</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700 }}>{order.orderId}</div>
                        <div style={{ fontSize: 12, color: '#606d80' }}>{new Date(order.createdAt).toLocaleDateString()}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {order.user ? `${order.user.firstName} ${order.user.lastName}` : order.address?.fullName || 'Customer'}
                        </div>
                        <div style={{ fontSize: 12, color: '#606d80' }}>{order.user?.email || ''}</div>
                      </td>
                      <td className="tnum" style={{ fontWeight: 700 }}>{formatCurrency(order.total || 0)}</td>
                      <td>
                        <div>{order.paymentMethod}</div>
                        <div style={{ fontSize: 12, color: '#606d80' }}>{order.paymentStatus}</div>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${order.status === 'Delivered' ? styles.badgeSuccess : order.status === 'Cancelled' ? styles.badgeDanger : styles.badgePrimary}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        {order.returnStatus && order.returnStatus !== 'NotRequested' ? (
                          <select
                            aria-label={`Return status for ${order.orderId}`}
                            value={order.returnStatus}
                            onChange={(e) => updateReturnStatus(order._id, e.target.value)}
                            style={{ minHeight: 36, padding: '0 8px', borderRadius: 8, border: '1px solid #d9dee6' }}
                          >
                            <option value="Requested">Requested</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Refunded">Refunded</option>
                          </select>
                        ) : (
                          <span style={{ fontSize: 12, color: '#606d80' }}>None</span>
                        )}
                      </td>
                      <td>
                        <div className={styles.tableActions}>
                          <select
                            aria-label={`Order status for ${order.orderId}`}
                            value={order.status || 'Pending'}
                            onChange={(e) => updateStatus(order._id, e.target.value)}
                            style={{ minHeight: 38, padding: '0 8px', borderRadius: 8, border: '1px solid #d9dee6' }}
                          >
                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(order)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
              <span className="tnum" style={{ fontSize: 13, color: '#606d80' }}>
                Page {safePage} of {totalPages} ({filtered.length} orders)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" disabled={safePage <= 1} onClick={() => setPage((x) => Math.max(1, x - 1))}>Previous</button>
                <button type="button" className="btn" disabled={safePage >= totalPages} onClick={() => setPage((x) => Math.min(totalPages, x + 1))}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm order deletion"
          style={{ position: 'fixed', inset: 0, zIndex: 450, background: 'rgba(15,23,42,0.55)', display: 'grid', placeItems: 'center', padding: 16 }}
          onClick={() => setConfirmDelete(null)}
        >
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, maxWidth: 420, width: '100%', display: 'grid', gap: 14 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Delete order {confirmDelete.orderId}?</h2>
            <p style={{ margin: 0, fontSize: 14, color: '#455164' }}>This removes the order record permanently.</p>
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
