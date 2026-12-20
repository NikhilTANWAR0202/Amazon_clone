import { useContext, useEffect, useMemo, useState } from 'react'
import { FaCube } from 'react-icons/fa'
import { useSearchParams } from 'react-router-dom'
import ProductGrid from '../../components/ProductGrid/ProductGrid'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'

export default function Products() {
  const { products, categories, loading } = useContext(ProductContext)
  const [searchParams, setSearchParams] = useSearchParams()

  const [category, setCategory] = useState(searchParams.get('category') || 'All')
  const [only3d, setOnly3d] = useState(searchParams.get('has3d') === 'true')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest')
  const [q, setQ] = useState(searchParams.get('q') || '')

  useEffect(() => {
    setOnly3d(searchParams.get('has3d') === 'true')
    if (searchParams.get('category')) setCategory(searchParams.get('category'))
    if (searchParams.get('sort')) setSort(searchParams.get('sort'))
  }, [searchParams])

  useSeo({
    title: only3d ? 'Interactive 3D Catalog | Aurelia Market' : 'All Products | Aurelia Market',
    description: 'Browse, filter, and sort all electronics, audio, wearables, and home products with real stock availability.',
    canonicalPath: '/products'
  })

  const filtered = useMemo(() => {
    let list = [...products]
    if (only3d) list = list.filter((p) => Boolean(p.model3d?.modelUrl))
    if (category !== 'All') list = list.filter((p) => p.category?.toLowerCase() === category.toLowerCase())
    if (inStockOnly) list = list.filter((p) => (p.stock || 0) > 0)
    if (q.trim()) {
      const term = q.trim().toLowerCase()
      list = list.filter(
        (p) =>
          p.title?.toLowerCase().includes(term) ||
          p.brand?.toLowerCase().includes(term) ||
          p.category?.toLowerCase().includes(term)
      )
    }
    if (sort === 'priceAsc') list.sort((a, b) => a.price - b.price)
    else if (sort === 'priceDesc') list.sort((a, b) => b.price - a.price)
    else if (sort === 'ratingDesc') list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    else if (sort === 'discountDesc') list.sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0))
    return list
  }, [products, only3d, category, inStockOnly, q, sort])

  return (
    <div className="container" style={{ paddingBlock: '32px', display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'var(--text-section)' }}>
            {only3d ? 'Interactive 3D Catalog' : 'All Products'}
          </h1>
          <p className="muted tnum" style={{ margin: '4px 0 0', fontSize: 'var(--text-sm)' }}>
            Showing {filtered.length} of {products.length} products
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by title or brand..."
            aria-label="Filter products"
            style={{
              minHeight: 42,
              padding: '0 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-rule)',
              background: 'var(--color-surface)'
            }}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            style={{
              minHeight: 42,
              padding: '0 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-rule)',
              background: 'var(--color-surface)'
            }}
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            style={{
              minHeight: 42,
              padding: '0 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-rule)',
              background: 'var(--color-surface)'
            }}
          >
            <option value="newest">Sort: Featured</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
            <option value="ratingDesc">Top Rated</option>
            <option value="discountDesc">Highest Discount</option>
          </select>
          <button
            type="button"
            className={only3d ? 'btn btn-dark' : 'btn'}
            aria-pressed={only3d}
            onClick={() => {
              const next = !only3d
              setOnly3d(next)
              if (next) setSearchParams({ has3d: 'true' })
              else setSearchParams({})
            }}
          >
            <FaCube aria-hidden="true" /> 3D Only
          </button>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)', cursor: 'pointer' }}>
            <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
            In stock
          </label>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="skeleton" style={{ height: 340 }} />
          ))}
        </div>
      ) : (
        <ProductGrid products={filtered} emptyMessage="No products match the active filters." />
      )}
    </div>
  )
}
