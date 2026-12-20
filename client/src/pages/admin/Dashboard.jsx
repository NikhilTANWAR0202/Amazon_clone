import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import { formatCurrency } from '../../utils/currency'
import styles from './Admin.module.css'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

function RevenueChart({ data = [] }) {
  if (!data.length) {
    return <p className="muted" style={{ margin: 0, fontSize: '14px' }}>No completed order revenue recorded in the last 14 days.</p>
  }
  const maxVal = Math.max(...data.map((d) => Number(d.revenue || 0)), 1)
  const w = 520
  const h = 180
  const pad = 28
  const slotW = (w - pad * 2) / Math.max(data.length, 1)
  const barW = Math.min(56, Math.max(18, Math.floor(slotW) - 10))

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${w} ${h + 28}`} role="img" aria-label="14-day revenue bar chart" style={{ width: '100%', minWidth: 320, height: 'auto' }}>
        <line x1={pad} y1={h} x2={w - pad} y2={h} stroke="#d9dee6" strokeWidth="1" />
        {data.map((row, idx) => {
          const val = Number(row.revenue || 0)
          const barH = Math.max(6, Math.round((val / maxVal) * (h - 32)))
          const x = pad + idx * slotW + (slotW - barW) / 2
          const y = h - barH
          return (
            <g key={row._id}>
              <rect x={x} y={y} width={barW} height={barH} rx="5" fill="#c95c0f" />
              <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="10" fill="#455164">
                ₹{Math.round(val)}
              </text>
              <text x={x + barW / 2} y={h + 16} textAnchor="middle" fontSize="10" fill="#606d80">
                {String(row._id).slice(5)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function Dashboard() {
  useSeo({ title: 'Admin Dashboard | Aurelia Market', robots: 'noindex, nofollow' })

  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const res = await api.get('/admin/stats')
        if (!cancelled) setStats(res.data.stats || null)
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Unable to load dashboard analytics')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const totalOrders = stats?.totalOrders || 0

  return (
    <div className={styles.adminShell}>
      <Sidebar />
      <div className={styles.adminContent}>
        <Navbar />
        <div className={styles.adminMain}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div>
              <h1 className={styles.adminTitle}>Operations Dashboard</h1>
              <p className={styles.adminSubtitle}>Live revenue, inventory, 3D asset coverage, and order analytics directly from MongoDB.</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/admin/add-product" className="btn btn-primary">Add Product</Link>
              <Link to="/admin/orders" className="btn">Manage Orders</Link>
            </div>
          </div>

          {error && <div className={styles.alert} style={{ marginTop: 16 }}>{error}</div>}

          {loading ? (
            <div className={styles.loadingBlock} style={{ marginTop: 24 }}>Loading live database analytics...</div>
          ) : stats ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16, marginTop: 24 }}>
                {[
                  { label: 'Net Revenue', val: formatCurrency(stats.totalRevenue || 0), note: 'Excludes cancelled orders' },
                  { label: 'Total Orders', val: stats.totalOrders || 0, note: `${stats.pendingOrders || 0} pending, ${stats.deliveredOrders || 0} delivered` },
                  { label: 'Total Products', val: stats.totalProducts || 0, note: `${stats.models3dCount || 0} with 3D concept viewer` },
                  { label: 'Registered Users', val: stats.totalUsers || 0, note: 'Customers and admins' },
                  { label: 'Out of Stock', val: stats.outOfStockProducts || 0, note: `${stats.lowStockProducts?.length || 0} items <= 10 units` }
                ].map((kpi) => (
                  <div key={kpi.label} style={{ background: '#fdfcfa', border: '1px solid #d9dee6', borderRadius: 12, padding: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#606d80' }}>{kpi.label}</div>
                    <div className="tnum" style={{ fontSize: 28, fontWeight: 700, color: '#161e2b', margin: '6px 0 4px' }}>{kpi.val}</div>
                    <div style={{ fontSize: 12, color: '#606d80' }}>{kpi.note}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginTop: 24 }}>
                <section style={{ background: '#fdfcfa', border: '1px solid #d9dee6', borderRadius: 12, padding: 20 }}>
                  <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>Revenue Trend (Last 14 Days)</h2>
                  <RevenueChart data={stats.revenueByDay || []} />
                </section>

                <section style={{ background: '#fdfcfa', border: '1px solid #d9dee6', borderRadius: 12, padding: 20 }}>
                  <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>Orders by Fulfillment Status</h2>
                  {(stats.ordersByStatus || []).length === 0 ? (
                    <p className="muted" style={{ margin: 0, fontSize: 14 }}>No orders placed yet.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 12 }}>
                      {stats.ordersByStatus.map((row) => {
                        const pct = totalOrders > 0 ? Math.round((row.count / totalOrders) * 100) : 0
                        return (
                          <div key={row._id || 'Pending'}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                              <strong>{row._id || 'Pending'}</strong>
                              <span className="tnum">{row.count} ({pct}%) — {formatCurrency(row.revenue || 0)}</span>
                            </div>
                            <div style={{ height: 8, background: '#eff1f5', borderRadius: 999, overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: '#131b26', borderRadius: 999 }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginTop: 24 }}>
                <section style={{ background: '#fdfcfa', border: '1px solid #d9dee6', borderRadius: 12, padding: 20, overflowX: 'auto' }}>
                  <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>Inventory by Category</h2>
                  <table className={styles.adminTable} style={{ minWidth: 0 }}>
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Products</th>
                        <th>Units in Stock</th>
                        <th>Avg Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(stats.productsByCategory || []).map((cat) => (
                        <tr key={cat._id}>
                          <td><strong>{cat._id}</strong></td>
                          <td className="tnum">{cat.count}</td>
                          <td className="tnum">{cat.totalStock}</td>
                          <td className="tnum">{formatCurrency(cat.avgPrice || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section style={{ background: '#fdfcfa', border: '1px solid #d9dee6', borderRadius: 12, padding: 20, overflowX: 'auto' }}>
                  <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>Recent Orders</h2>
                  {(stats.recentOrders || []).length === 0 ? (
                    <p className="muted" style={{ margin: 0, fontSize: 14 }}>No orders placed yet.</p>
                  ) : (
                    <table className={styles.adminTable} style={{ minWidth: 0 }}>
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer</th>
                          <th>Total</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.recentOrders.slice(0, 6).map((ord) => (
                          <tr key={ord._id}>
                            <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{ord.orderId}</td>
                            <td>{ord.user ? `${ord.user.firstName} ${ord.user.lastName}` : 'Customer'}</td>
                            <td className="tnum">{formatCurrency(ord.total || 0)}</td>
                            <td><span className={`${styles.badge} ${styles.badgePrimary}`}>{ord.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
