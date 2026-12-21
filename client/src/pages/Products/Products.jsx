import { useContext, useEffect, useMemo, useState } from 'react'
import { FaCube } from 'react-icons/fa'
import { Link, useSearchParams } from 'react-router-dom'
import ProductGrid from '../../components/ProductGrid/ProductGrid'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'
import styles from './Products.module.css'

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
    title: only3d ? 'Interactive 3D Catalog | NEST' : 'Object Catalog | NEST',
    description: 'Browse, filter, and inspect all NEST 3D products and technical blueprints with live stock availability.',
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
    <div className={styles.catalogWrap}>
      <div className={`container ${styles.catalogInner}`}>
        <header className={styles.catalogHeader}>
          <div className={styles.headerTop}>
            <div>
              <span className={styles.kicker}>NEST — ARCHIVE CATALOG</span>
              <h1 className={styles.heading}>
                {only3d ? 'Interactive 3D & Blueprints' : 'All Objects'}
              </h1>
              <p className={`tnum ${styles.subtitle}`}>
                Showing {filtered.length} of {products.length} verified 3D objects across {categories.length} collections
              </p>
            </div>

            <Link to="/" className={styles.archiveBtn}>
              ← 3D Archive
            </Link>
          </div>

          <div className={styles.filterRow}>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by object title or brand..."
              aria-label="Filter products"
              className={`${styles.field} ${styles.searchField}`}
            />
            <div className={styles.selectPair}>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
                className={styles.field}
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
                className={styles.field}
              >
                <option value="newest">Sort: Featured</option>
                <option value="priceAsc">Price: Low to High</option>
                <option value="priceDesc">Price: High to Low</option>
                <option value="ratingDesc">Top Rated</option>
                <option value="discountDesc">Highest Discount</option>
              </select>
            </div>
            <div className={styles.toggleRow}>
              <button
                type="button"
                aria-pressed={only3d}
                onClick={() => {
                  const next = !only3d
                  setOnly3d(next)
                  if (next) setSearchParams({ has3d: 'true' })
                  else setSearchParams({})
                }}
                className={`${styles.btn3d} ${only3d ? styles.btn3dActive : ''}`}
              >
                <FaCube aria-hidden="true" /> 3D Only
              </button>
              <label className={styles.stockLabel}>
                <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
                In stock
              </label>
            </div>
          </div>
        </header>

        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: 260 }} />
            ))}
          </div>
        ) : (
          <ProductGrid products={filtered} emptyMessage="No products match the active filters." />
        )}
      </div>
    </div>
  )
}
