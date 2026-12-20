import { useContext, useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { useNavigate, useParams } from 'react-router-dom'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import styles from './Admin.module.css'
import { detectPresetKey, MODEL_3D_PRESETS } from './modelPresets'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

function EditProduct() {
  useSeo({ title: 'Edit Product | Aurelia Market Admin', robots: 'noindex, nofollow' })

  const { id } = useParams()
  const navigate = useNavigate()
  const { reloadProducts } = useContext(ProductContext)

  const [product, setProduct] = useState({
    name: '',
    brand: '',
    category: '',
    description: '',
    price: '',
    oldPrice: '',
    stock: '',
    image: '',
    modelPreset: ''
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])

  useEffect(() => {
    let cancelled = false
    async function fetchProduct() {
      try {
        const res = await api.get(`/products/${id}`)
        const p = res.data.product
        if (!cancelled) {
          setProduct({
            name: p.title || p.name || '',
            brand: p.brand || '',
            category: p.category || '',
            description: p.description || '',
            price: p.price ?? '',
            oldPrice: p.oldPrice ?? '',
            stock: p.stock ?? '',
            image: p.image || p.images?.[0] || '',
            modelPreset: detectPresetKey(p.model3d?.modelUrl || '')
          })
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load product')
        navigate('/admin/products')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchProduct()
    return () => {
      cancelled = true
    }
  }, [id, navigate])

  function handleChange(e) {
    setProduct({
      ...product,
      [e.target.name]: e.target.value
    })
  }

  const selectedModel = MODEL_3D_PRESETS[product.modelPreset]?.value || null

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)

    try {
      if (files.length) {
        const fd = new FormData()
        fd.append('name', product.name)
        fd.append('brand', product.brand)
        fd.append('category', product.category)
        fd.append('description', product.description)
        fd.append('price', product.price)
        if (product.oldPrice !== '') fd.append('oldPrice', product.oldPrice)
        fd.append('stock', product.stock)
        fd.append('model3d', selectedModel ? JSON.stringify(selectedModel) : 'null')
        files.forEach((f) => fd.append('images', f))
        await api.put(`/admin/products/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      } else {
        const payload = {
          name: product.name,
          brand: product.brand,
          category: product.category,
          description: product.description,
          price: product.price,
          oldPrice: product.oldPrice !== '' ? product.oldPrice : undefined,
          stock: product.stock,
          image: product.image || undefined,
          images: product.image ? [product.image] : [],
          model3d: selectedModel
        }
        await api.put(`/admin/products/${id}`, payload)
      }

      if (reloadProducts) await reloadProducts()
      toast.success('Product updated')
      navigate('/admin/products')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update product')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.adminShell}>
      <Sidebar />

      <div className={styles.adminContent}>
        <Navbar />

        <main className={styles.addProductBody}>
          <div className={styles.addProductCard}>
            <div className={styles.addProductHeader}>
              <div>
                <h1 className={styles.addProductTitle}>Edit Product</h1>
                <p className={styles.addProductDescription}>
                  Update pricing, inventory, media, and optional 3D viewer asset assignment.
                </p>
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 24 }}>Loading product...</div>
            ) : (
              <form onSubmit={handleSubmit} className={styles.addProductForm}>
                <div className={styles.formGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="edit-name">Product Name</label>
                    <input
                      id="edit-name"
                      type="text"
                      name="name"
                      placeholder="Enter the product title"
                      value={product.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-brand">Brand</label>
                    <input
                      id="edit-brand"
                      type="text"
                      name="brand"
                      placeholder="Brand name"
                      value={product.brand}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-category">Category</label>
                    <input
                      id="edit-category"
                      type="text"
                      name="category"
                      placeholder="Category"
                      value={product.category}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-price">Price (₹)</label>
                    <input
                      id="edit-price"
                      type="number"
                      name="price"
                      min="1"
                      placeholder="₹0"
                      value={product.price}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-old-price">Compare-at MRP (₹, optional)</label>
                    <input
                      id="edit-old-price"
                      type="number"
                      name="oldPrice"
                      min="0"
                      value={product.oldPrice}
                      onChange={handleChange}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-stock">Stock Quantity</label>
                    <input
                      id="edit-stock"
                      type="number"
                      name="stock"
                      min="0"
                      placeholder="Units available"
                      value={product.stock}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-image">Image URL</label>
                    <input
                      id="edit-image"
                      type="text"
                      name="image"
                      placeholder="https://..."
                      value={product.image}
                      onChange={handleChange}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-model3d">Interactive 3D Concept Model</label>
                    <select
                      id="edit-model3d"
                      name="modelPreset"
                      value={product.modelPreset}
                      onChange={handleChange}
                    >
                      {Object.entries(MODEL_3D_PRESETS).map(([key, item]) => (
                        <option key={key || 'none'} value={key}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="edit-upload">Replace Uploaded Images (JPEG / PNG / WebP)</label>
                    <input
                      id="edit-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => {
                        const selected = Array.from(e.target.files || [])
                        setFiles(selected)
                        setPreviews(selected.map((f) => URL.createObjectURL(f)))
                      }}
                    />
                    {previews.length > 0 && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                        {previews.map((src, idx) => (
                          <img key={idx} src={src} alt={`Upload preview ${idx + 1}`} style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 6 }} />
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedModel?.posterUrl && (
                    <div className={styles.formGroup}>
                      <label>3D Asset Studio Preview</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12, border: '1px solid #d9dee6', background: '#f8fafc' }}>
                        <img src={selectedModel.posterUrl} alt={selectedModel.label} style={{ width: 68, height: 68, objectFit: 'contain' }} />
                        <div style={{ fontSize: 13, color: '#455164' }}>
                          <strong>{selectedModel.modelUrl}</strong>
                          <div>{selectedModel.variants?.length || 0} finish variants</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="edit-description">Description</label>
                  <textarea
                    id="edit-description"
                    name="description"
                    placeholder="Enter product description"
                    rows="5"
                    value={product.description}
                    onChange={handleChange}
                    required
                  />
                </div>

                {product.image && (
                  <div>
                    <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Current Product Image</label>
                    <img src={product.image} alt={product.name || 'Product preview'} className={styles.imagePreview} />
                  </div>
                )}

                <div className={styles.formActions}>
                  <button type="button" className={`${styles.button} ${styles.buttonOutline}`} onClick={() => navigate('/admin/products')}>
                    Cancel
                  </button>
                  <button type="submit" className={`${styles.button} ${styles.buttonPrimary}`} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default EditProduct
