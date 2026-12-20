import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import api from '../services/api'

export const ProductContext = createContext()

const RECENT_KEY = 'aurelia_recently_viewed_v1'

export function normalizeProductItem(product) {
  if (!product) return null
  const id = String(product._id || product.id || '')
  const price = Number(product.price || 0)
  const rawOld = product.oldPrice ?? product.originalPrice
  const oldPrice = rawOld && Number(rawOld) > price ? Number(rawOld) : undefined
  const discountPercentage = oldPrice
    ? Math.round(((oldPrice - price) / oldPrice) * 100)
    : Number(product.discountPercentage || 0)
  const images = Array.isArray(product.images) && product.images.length
    ? product.images
    : product.image
    ? [product.image]
    : product.thumbnail
    ? [product.thumbnail]
    : []

  return {
    ...product,
    id,
    _id: id,
    title: product.title || product.name || 'Untitled Product',
    name: product.name || product.title || 'Untitled Product',
    price,
    oldPrice,
    discountPercentage,
    images,
    image: product.image || images[0] || '',
    rating: Number(product.averageRating > 0 ? product.averageRating : product.rating || 0)
  }
}

export function ProductProvider({ children }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [totalPages, setTotalPages] = useState(1)
  const [totalProducts, setTotalProducts] = useState(0)
  const [filters, setFilters] = useState({})
  const [recentlyViewedIds, setRecentlyViewedIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const loadProducts = useCallback(async ({ signal, page: p = page, limit: l = limit, filters: f = filters } = {}) => {
    try {
      setLoading(true)
      const params = { page: p, limit: l, ...f }
      const response = await api.get('/products', { params, signal })
      const items = (response.data.products || []).map(normalizeProductItem).filter(Boolean)

      setProducts(items)
      const serverCats = response.data.categories || []
      setCategories(
        serverCats.length
          ? [...serverCats].filter(Boolean).sort()
          : Array.from(new Set(items.map((product) => product.category).filter(Boolean))).sort()
      )
      setBrands(Array.from(new Set(items.map((product) => product.brand).filter(Boolean))).sort())
      setPage(response.data.page || p)
      setLimit(response.data.limit || l)
      setTotalPages(response.data.totalPages || 1)
      setTotalProducts(response.data.totalProducts || items.length)
    } catch (error) {
      if (error?.name !== 'CanceledError' && error?.code !== 'ERR_CANCELED') {
        console.error('Product load failed', error)
      }
    } finally {
      setLoading(false)
    }
  }, [page, limit, filters])

  useEffect(() => {
    const controller = new AbortController()
    loadProducts({ signal: controller.signal, page: 1, limit: 50, filters: {} })
    return () => controller.abort()
  }, [])

  const trackProductView = useCallback((product) => {
    const id = String(product?._id || product?.id || '')
    if (!id) return
    setRecentlyViewedIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8)
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next))
      } catch {
        // ignore storage quota
      }
      return next
    })
  }, [])

  const getProductById = useCallback(
    (id) => products.find((product) => String(product.id) === String(id) || String(product._id) === String(id)),
    [products]
  )

  const getProductsByCategory = useCallback(
    (category) => products.filter((product) => product.category?.toLowerCase() === String(category || '').toLowerCase()),
    [products]
  )

  const getProductsByBrand = useCallback(
    (brand) => products.filter((product) => product.brand?.toLowerCase() === String(brand || '').toLowerCase()),
    [products]
  )

  const topRated = useMemo(
    () => [...products].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 8),
    [products]
  )

  const featured3d = useMemo(
    () => products.filter((p) => Boolean(p.model3d?.modelUrl)),
    [products]
  )

  const deals = useMemo(
    () =>
      [...products]
        .filter((p) => p.oldPrice && p.oldPrice > p.price)
        .sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0))
        .slice(0, 8),
    [products]
  )

  const recentlyViewed = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]))
    return recentlyViewedIds.map((id) => map.get(id)).filter(Boolean)
  }, [products, recentlyViewedIds])

  const setFilterParams = (newFilters) => {
    const merged = { ...filters, ...newFilters }
    setFilters(merged)
    loadProducts({ page: 1, filters: merged })
  }

  return (
    <ProductContext.Provider
      value={{
        products,
        categories,
        brands,
        loading,
        getProductById,
        getProductsByCategory,
        getProductsByBrand,
        topRated,
        featured3d,
        deals,
        recentlyViewed,
        trackProductView,
        reloadProducts: () => loadProducts({ page: 1, limit: 50, filters: {} }),
        page,
        limit,
        totalPages,
        totalProducts,
        setPage: (p) => {
          setPage(p)
          loadProducts({ page: p })
        },
        setLimit: (l) => {
          setLimit(l)
          loadProducts({ limit: l })
        },
        setFilterParams
      }}
    >
      {children}
    </ProductContext.Provider>
  )
}
