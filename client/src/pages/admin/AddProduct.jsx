import { useContext, useState } from 'react'
import { toast } from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'
import api from '../../services/api'
import styles from './Admin.module.css'
import { MODEL_3D_PRESETS } from './modelPresets'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

function AddProduct() {
  useSeo({ title: 'Add Product | Aurelia Market Admin', robots: 'noindex, nofollow' })

  const navigate = useNavigate()
  const { reloadProducts } = useContext(ProductContext)

  const [product, setProduct] = useState({
    name: '',
    brand: '',
    category: 'Electronics',
    description: '',
    price: '',
    oldPrice: '',
    stock: '',
    image: '',
    modelPreset: ''
  })
  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e) {
    setProduct({
      ...product,
      [e.target.name]: e.target.value
    })
  }

  function handleFileChange(e) {
    const selected = Array.from(e.target.files || [])
    setFiles(selected)
    setPreviews(selected.map((f) => URL.createObjectURL(f)))
  }

  const selectedModel = MODEL_3D_PRESETS[product.modelPreset]?.value || null

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)

    try {
      if (files.length) {
        const fd = new FormData()
        fd.append('name', product.name)
        fd.append('brand', product.brand)
        fd.append('category', product.category)
        fd.append('description', product.description)
        fd.append('price', product.price)
        if (product.oldPrice) fd.append('oldPrice', product.oldPrice)
        fd.append('stock', product.stock)
        if (selectedModel) fd.append('model3d', JSON.stringify(selectedModel))
        files.forEach((f) => fd.append('images', f))
        await api.post('/admin/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      } else {
        const payload = {
          name: product.name,
          brand: product.brand,
          category: product.category,
          description: product.description,
          price: product.price,
          oldPrice: product.oldPrice || undefined,
          stock: product.stock,
          image: product.image || undefined,
          images: product.image ? [product.image] : [],
          model3d: selectedModel || undefined
        }
        await api.post('/admin/products', payload)
      }

      if (reloadProducts) await reloadProducts()
      toast.success('Product added to catalog')
      navigate('/admin/products')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add product')
    } finally {
      setSubmitting(false)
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
                <h1 className={styles.addProductTitle}>Add Product</h1>
                <p className={styles.addProductDescription}>
                  Create a new catalog item and optionally attach a local Sculta 3D concept model.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className={styles.addProductForm}>
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label htmlFor="add-name">Product Name</label>
                  <input
                    id="add-name"
                    type="text"
                    name="name"
                    placeholder="Enter the product title"
                    value={product.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="add-brand">Brand</label>
                  <input
                    id="add-brand"
                    type="text"
                    name="brand"
                    placeholder="Brand name"
                    value={product.brand}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="add-category">Category</label>
                  <input
                    id="add-category"
                    type="text"
                    name="category"
                    placeholder="Electronics, Audio, Fashion..."
                    value={product.category}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="add-price">Price (₹)</label>
                  <input
                    id="add-price"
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
                  <label htmlFor="add-old-price">Compare-at MRP (₹, optional)</label>
                  <input
                    id="add-old-price"
                    type="number"
                    name="oldPrice"
                    min="0"
                    placeholder="Leave blank if no discount"
                    value={product.oldPrice}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="add-stock">Stock Quantity</label>
                  <input
                    id="add-stock"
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
                  <label htmlFor="add-image">Image URL</label>
                  <input
                    id="add-image"
                    type="text"
                    name="image"
                    placeholder="https://... or /models/posters/headphones.png"
                    value={product.image}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="add-model3d">Interactive 3D Concept Model (Optional)</label>
                  <select
                    id="add-model3d"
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
                  <label htmlFor="add-upload">Upload Images (JPEG / PNG / WebP, max 5 MB)</label>
                  <input id="add-upload" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleFileChange} />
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
                        <div>{selectedModel.variants?.length || 0} finish variants · labeled as Concept Model</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="add-description">Description</label>
                <textarea
                  id="add-description"
                  name="description"
                  placeholder="Enter product description"
                  rows="5"
                  value={product.description}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.formActions}>
                <button type="button" className={`${styles.button} ${styles.buttonOutline}`} onClick={() => navigate('/admin/products')}>
                  Cancel
                </button>
                <button type="submit" className={`${styles.button} ${styles.buttonPrimary}`} disabled={submitting}>
                  {submitting ? 'Adding...' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  )
}

export default AddProduct
