import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { FaCube, FaCheckCircle, FaExclamationTriangle, FaSearch, FaUpload } from 'react-icons/fa'
import WebGLErrorBoundary from '../../components/three/WebGLErrorBoundary'
import ProductInspectionScene from '../../archive/ProductInspectionScene'
import api from '../../services/api'
import styles from './Admin.module.css'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

const ANIMATION_TYPES = [
  'turntable',
  'laptop_hinge',
  'mouse_wheel',
  'book_cover',
  'case_lid',
  'mixer_tilt',
  'drawer_slide',
  'blade_spin',
  'lamp_tilt',
  'cloth_sway',
  'phone_turn',
  'watch_turn',
  'headphones_float'
]

export default function Admin3DAssets() {
  const [summary, setSummary] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')
  const [selectedId, setSelectedId] = useState('')
  const [previewBlueprint, setPreviewBlueprint] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Editable form state for currently selected product
  const [scaleVal, setScaleVal] = useState(1.0)
  const [rotY, setRotY] = useState(0)
  const [animType, setAnimType] = useState('turntable')
  const [dimStatus, setDimStatus] = useState('STANDARD')
  const [uploadSlot, setUploadSlot] = useState('optimized')

  const loadAssets = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/3d-assets')
      setSummary(res.data?.summary || null)
      const list = Array.isArray(res.data?.items) ? res.data.items : []
      setItems(list)
      setSelectedId((prev) => prev || list[0]?._id || '')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load 3D asset audit')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAssets()
  }, [loadAssets])

  const selected = useMemo(
    () => items.find((it) => it._id === selectedId) || items[0] || null,
    [items, selectedId]
  )

  useEffect(() => {
    if (!selected) return
    const m = selected.model3d || {}
    setScaleVal(Number(m.scale ?? 1.0))
    setRotY(Number(m.modelRotation?.[1] ?? 0))
    setAnimType(m.animationType || 'turntable')
    setDimStatus(m.dimensionStatus || 'STANDARD')
  }, [selected])

  const categories = useMemo(() => {
    const s = new Set(items.map((it) => it.category).filter(Boolean))
    return ['All', ...Array.from(s).sort()]
  }, [items])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((it) => {
      if (catFilter !== 'All' && it.category !== catFilter) return false
      if (!q) return true
      return (
        String(it.title || '').toLowerCase().includes(q) ||
        String(it.brand || '').toLowerCase().includes(q) ||
        String(it._id || '').toLowerCase().includes(q) ||
        String(it.model3d?.modelNumber || '').toLowerCase().includes(q)
      )
    })
  }, [items, catFilter, search])

  const handleSaveConfig = async (e) => {
    e.preventDefault()
    if (!selected || saving) return
    setSaving(true)
    try {
      await api.put(`/admin/products/${selected._id}/3d-config`, {
        scale: Number(scaleVal),
        modelRotation: [0, Number(rotY), 0],
        animationType: animType,
        dimensionStatus: dimStatus,
        mappingVerified: true
      })
      toast.success(`Saved 3D configuration for ${selected.title}`)
      await loadAssets()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update 3D configuration')
    } finally {
      setSaving(false)
    }
  }

  const handleUploadAsset = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !selected) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('asset', file)
      fd.append('slot', uploadSlot)
      const res = await api.post(`/admin/products/${selected._id}/upload-3d`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      toast.success(`Verified & uploaded ${file.name} (${Math.round((res.data?.bytes || 0) / 1024)} KB)`)
      await loadAssets()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Upload rejected by security validator')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className={styles.adminShell}>
      <Sidebar />
      <div className={styles.adminContent}>
        <Navbar />
        <main className={styles.adminMain}>
          <div className={styles.adminHeader}>
            <div>
              <h1 className={styles.adminTitle}>3D Product Library &amp; Blueprint Console</h1>
              <p className={styles.adminSubtitle}>
                Strict 1-to-1 product-ID model mapping, GLB LOD uploads, orthographic blueprints &amp; animation control.
              </p>
            </div>
            <button type="button" className={`${styles.button} ${styles.buttonPrimary}`} onClick={loadAssets}>
              Refresh Audit
            </button>
          </div>

          {/* KPI Completion Cards */}
          {summary && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 14,
                marginTop: 18
              }}
            >
              <div className={styles.loadingBlock} style={{ textAlign: 'left', padding: 18 }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)' }}>
                  3D Model Coverage
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-primary)', marginTop: 6 }}>
                  {summary.modelsReady} / {summary.totalProducts} ({summary.coveragePercent}%)
                </div>
              </div>
              <div className={styles.loadingBlock} style={{ textAlign: 'left', padding: 18 }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)' }}>
                  Technical Blueprints
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-primary)', marginTop: 6 }}>
                  {summary.blueprintsReady} / {summary.totalProducts}
                </div>
              </div>
              <div className={styles.loadingBlock} style={{ textAlign: 'left', padding: 18 }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)' }}>
                  Strict 1-to-1 Mapping Audit
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    color: summary.mismatchCount === 0 ? 'var(--admin-success)' : 'var(--admin-danger)',
                    marginTop: 6
                  }}
                >
                  {summary.mappingVerifiedCount} Verified · {summary.mismatchCount} Mismatch
                </div>
              </div>
              <div className={styles.loadingBlock} style={{ textAlign: 'left', padding: 18 }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)' }}>
                  Total 3D LOD Payload
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--admin-text)', marginTop: 8 }}>
                  {summary.totalOptimizedMB} MB · {summary.totalMobileMB} MB mob
                </div>
              </div>
            </div>
          )}

          {/* Main Split Workspace: Left 36-Product Asset Table | Right Live 3D Preview & Upload Editor */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.35fr) minmax(340px, 0.95fr)',
              gap: 18,
              marginTop: 20,
              alignItems: 'start'
            }}
          >
            <div>
              {/* Filter Bar */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                <div style={{ position: 'relative', flex: '1 1 220px' }}>
                  <FaSearch
                    style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-muted)' }}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search title, model number, or MongoDB ID..."
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 36px',
                      borderRadius: 8,
                      border: '1px solid var(--admin-border)',
                      background: 'var(--admin-panel)',
                      color: 'var(--admin-text)'
                    }}
                  />
                </div>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  aria-label="Filter by category"
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: '1px solid var(--admin-border)',
                    background: 'var(--admin-panel)',
                    color: 'var(--admin-text)'
                  }}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div className={styles.loadingBlock}>Auditing 3D models &amp; blueprints across MongoDB…</div>
              ) : (
                <div className={styles.adminTableWrapper} style={{ marginTop: 0, maxHeight: 680, overflowY: 'auto' }}>
                  <table className={styles.adminTable} style={{ minWidth: 580 }}>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>LOD / Rig</th>
                        <th>Mapping Audit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((item) => {
                        const isSel = selected?._id === item._id
                        const m = item.model3d || {}
                        return (
                          <tr
                            key={item._id}
                            onClick={() => setSelectedId(item._id)}
                            style={{
                              cursor: 'pointer',
                              background: isSel ? 'rgba(31, 63, 176, 0.10)' : undefined
                            }}
                          >
                            <td>
                              <div className={styles.productCell}>
                                <img
                                  src={item.image || m.posterUrl}
                                  alt={item.title}
                                  className={styles.productImage}
                                  style={{ background: '#ECE8E0' }}
                                />
                                <div>
                                  <div style={{ fontWeight: 700, color: 'var(--admin-text)' }}>{item.title}</div>
                                  <div style={{ fontSize: 11.5, color: 'var(--admin-muted)', fontFamily: 'monospace' }}>
                                    {m.modelNumber || item.brand} · #{item._id.slice(-6).toUpperCase()}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`${styles.badge} ${styles.badgePrimary}`}>{item.category}</span>
                            </td>
                            <td style={{ fontSize: 12, fontFamily: 'monospace' }}>
                              <div>{m.trianglesHigh ? `${m.trianglesHigh.toLocaleString()} tris` : '—'}</div>
                              <div style={{ color: 'var(--admin-muted)' }}>
                                {m.bytesOptimized ? `${(m.bytesOptimized / 1024).toFixed(0)}KB` : ''} · {m.animationType || 'turntable'}
                              </div>
                            </td>
                            <td>
                              {item.mappingStatus === 'VERIFIED_1_TO_1' ? (
                                <span className={`${styles.badge} ${styles.badgeSuccess}`}>
                                  <FaCheckCircle /> 1:1 Verified
                                </span>
                              ) : (
                                <span className={`${styles.badge} ${styles.badgeDanger}`}>
                                  <FaExclamationTriangle /> {item.mappingStatus}
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Live 3D Model Preview, Config & Secure Upload Console */}
            {selected && (
              <div
                style={{
                  background: 'var(--admin-panel)',
                  border: '1px solid var(--admin-border)',
                  borderRadius: 12,
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    padding: '14px 18px',
                    borderBottom: '1px solid var(--admin-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--admin-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <FaCube /> {selected.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--admin-muted)', fontFamily: 'monospace' }}>
                      ID: {selected._id}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`${styles.button} ${previewBlueprint ? styles.buttonPrimary : styles.buttonSecondary}`}
                    style={{ minHeight: 32, padding: '6px 12px', fontSize: 12 }}
                    onClick={() => setPreviewBlueprint((b) => !b)}
                  >
                    {previewBlueprint ? 'PBR Preview' : 'Live 3D Blueprint'}
                  </button>
                </div>

                {/* Live Interactive R3F Stage inside Admin Console */}
                <div style={{ height: 290, background: '#ECE8E0', borderBottom: '1px solid var(--admin-border)' }}>
                  <WebGLErrorBoundary key={selected._id} fallback={<p>3D preview unavailable.</p>}>
                    <ProductInspectionScene
                      product={selected}
                      blueprintMode={previewBlueprint}
                      showGrid={previewBlueprint}
                      autoRotate
                    />
                  </WebGLErrorBoundary>
                </div>

                <div style={{ padding: 18, display: 'grid', gap: 16 }}>
                  {/* Quick Links to Blueprint & Research Citation */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {selected.model3d?.blueprintUrl && (
                      <a
                        href={selected.model3d.blueprintUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`${styles.button} ${styles.buttonOutline}`}
                        style={{ textDecoration: 'none', fontSize: 12, minHeight: 32, padding: '6px 12px' }}
                      >
                        Open 4-View SVG Blueprint ↗
                      </a>
                    )}
                    {selected.model3d?.researchSourceUrl && (
                      <a
                        href={selected.model3d.researchSourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`${styles.button} ${styles.buttonOutline}`}
                        style={{ textDecoration: 'none', fontSize: 12, minHeight: 32, padding: '6px 12px' }}
                      >
                        Manufacturer Spec Source ↗
                      </a>
                    )}
                  </div>

                  {/* Config Form */}
                  <form onSubmit={handleSaveConfig} style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className={styles.formGroup}>
                        <label htmlFor="scaleInput">3D Scale Factor</label>
                        <input
                          id="scaleInput"
                          type="number"
                          step="0.05"
                          min="0.1"
                          max="10"
                          value={scaleVal}
                          onChange={(e) => setScaleVal(e.target.value)}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="rotYInput">Initial Y Rotation (°)</label>
                        <input
                          id="rotYInput"
                          type="number"
                          step="5"
                          min="-180"
                          max="180"
                          value={rotY}
                          onChange={(e) => setRotY(e.target.value)}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className={styles.formGroup}>
                        <label htmlFor="animSelect">Animation Rig</label>
                        <select id="animSelect" value={animType} onChange={(e) => setAnimType(e.target.value)}>
                          {ANIMATION_TYPES.map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="dimSelect">Dimension Status</label>
                        <select id="dimSelect" value={dimStatus} onChange={(e) => setDimStatus(e.target.value)}>
                          <option value="VERIFIED">VERIFIED</option>
                          <option value="STANDARD">STANDARD</option>
                          <option value="ESTIMATED">ESTIMATED</option>
                        </select>
                      </div>
                    </div>

                    <button type="submit" className={`${styles.button} ${styles.buttonPrimary}`} disabled={saving}>
                      {saving ? 'Saving…' : 'Save 3D Configuration'}
                    </button>
                  </form>

                  {/* Secure GLB / SVG Blueprint Upload */}
                  <div style={{ paddingTop: 12, borderTop: '1px solid var(--admin-border)', display: 'grid', gap: 8 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--admin-text)' }}>
                      Upload Replacement GLB Model or SVG Blueprint (Magic-Byte Verified)
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        value={uploadSlot}
                        onChange={(e) => setUploadSlot(e.target.value)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid var(--admin-border)',
                          background: 'var(--admin-bg)',
                          color: 'var(--admin-text)',
                          fontSize: 12.5
                        }}
                      >
                        <option value="optimized">Desktop GLB (optimized)</option>
                        <option value="mobile">Mobile GLB (LOD)</option>
                        <option value="complete">Complete Blueprint (.svg)</option>
                        <option value="front">Front Elevation (.svg)</option>
                        <option value="poster">Studio Render (.webp/.png)</option>
                      </select>
                      <label
                        className={`${styles.button} ${styles.buttonSecondary}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 36, padding: '6px 14px', fontSize: 12.5 }}
                      >
                        <FaUpload /> {uploading ? 'Uploading…' : 'Choose File'}
                        <input
                          type="file"
                          accept=".glb,.svg,.png,.webp,.jpg"
                          disabled={uploading}
                          onChange={handleUploadAsset}
                          style={{ display: 'none' }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
