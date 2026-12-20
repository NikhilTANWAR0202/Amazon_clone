import { useContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
import { FaCube } from 'react-icons/fa'
import { Link, useNavigate } from 'react-router-dom'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import { formatCurrency } from '../../utils/currency'
import styles from './Admin.module.css'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

const PAGE_SIZE = 10

export default function AdminProducts() {
  useSeo({ title: 'Admin Products | Aurelia Market', robots: 'noindex, nofollow' })

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')
  const [only3d, setOnly3d] = useState(false)
  const [page, setPage] = useState(1)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const navigate = useNavigate()
  const { reloadProducts } = useContext(ProductContext)

  async function fetchProducts() {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/admin/products', { params: { limit: 100 } })
      setProducts(res.data.products || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load products.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean))).sort()],
    [products]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false
      if (only3d && !p.model3d?.modelUrl) return false
      if (!q) return true
      return (
        p.title?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
      )
    })
  }, [products, search, catFilter, only3d])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  async function executeDelete() {
    if (!confirmDelete) return
    try {
      await api.delete(`/admin/products/${confirmDelete._id}`)
      toast.success(`Deleted ${confirmDelete.title}`)
      setConfirmDelete(null)
      await fetchProducts()
      await reloadProducts?.()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete product')
    }
  }

  return (
    <div className={styles.adminShell}>
      <Sidebar />
      <div className={styles.adminContent}>
        <Navbar />
        <div className={styles.adminMain}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div>
              <h1 className={styles.adminTitle}>Product Catalog &amp; 3D Inventory</h1>
              <p className={styles.adminSubtitle}>
                {products.length} total items ({products.filter((p) => p.model3d?.modelUrl).length} with interactive 3D models).
              </p>
            </div>
            <Link to="/admin/add-product" className="btn btn-primary">Add New Product</Link>
          </div>

          {error && <div className={styles.alert} style={{ marginTop: 16 }}>{error}</div>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18, alignItems: 'center' }}>
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search products by title, brand, category..."
              aria-label="Search catalog products"
              style={{ flex: '1 1 260px', minHeight: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #d9dee6', background: '#fff' }}
            />
            <select
              value={catFilter}
              onChange={(e) => { setCatFilter(e.target.value); setPage(1) }}
              aria-label="Filter by category"
              style={{ minHeight: 42, padding: '0 12px', borderRadius: 10, border: '1px solid #d9dee6', background: '#fff' }}
            >
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button
              type="button"
              className={only3d ? 'btn btn-dark' : 'btn'}
              aria-pressed={only3d}
              onClick={() => { setOnly3d((v) => !v); setPage(1) }}
            >
              <FaCube aria-hidden="true" /> 3D Assets Only
            </button>
          </div>

          <div className={styles.adminTableWrapper} style={{ marginTop: 18 }}>
            {loading ? (
              <div className={styles.loadingBlock}>Loading catalog...</div>
            ) : paged.length === 0 ? (
              <div className={styles.emptyState}>No products match your search filters.</div>
            ) : (
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>3D Model</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={p.image || p.images?.[0] || ''}
                            alt=""
                            width="44"
                            height="44"
                            style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', background: '#eff1f5' }}
                          />
                          <div>
                            <div style={{ fontWeight: 600 }}>{p.title || p.name}</div>
                            <div style={{ fontSize: 12, color: '#606d80' }}>{p.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td className="tnum" style={{ fontWeight: 600 }}>{formatCurrency(p.price)}</td>
                      <td className="tnum">
                        <span className={`${styles.badge} ${p.stock === 0 ? styles.badgeDanger : p.stock <= 5 ? styles.badgeWarning : styles.badgeSuccess}`}>
                          {p.stock === 0 ? 'Out of stock' : `${p.stock} units`}
                        </span>
                      </td>
                      <td>
                        {p.model3d?.modelUrl ? (
                          <span className={`${styles.badge} ${styles.badgePrimary}`}>3D GLB</span>
                        ) : (
                          <span style={{ fontSize: 12, color: '#606d80' }}>Photos</span>
                        )}
                      </td>
                      <td>
                        <div className={styles.tableActions}>
                          <button type="button" className="btn" onClick={() => navigate(`/admin/edit-product/${p._id}`)}>
                            Edit
                          </button>
                          <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(p)}>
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
                Page {safePage} of {totalPages} ({filtered.length} items)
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
          aria-label="Confirm product deletion"
          style={{ position: 'fixed', inset: 0, zIndex: 450, background: 'rgba(15,23,42,0.55)', display: 'grid', placeItems: 'center', padding: 16 }}
          onClick={() => setConfirmDelete(null)}
        >
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, maxWidth: 420, width: '100%', display: 'grid', gap: 14 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Delete product?</h2>
            <p style={{ margin: 0, fontSize: 14, color: '#455164' }}>
              Permanently remove <strong>{confirmDelete.title}</strong> from MongoDB? This cannot be undone.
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
