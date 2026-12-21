import { useContext, useEffect, useMemo, useState } from 'react'
import { FaCube } from 'react-icons/fa'
import { Link, useSearchParams } from 'react-router-dom'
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

  const fieldStyle = {
    minHeight: 40,
    padding: '0 12px',
    borderRadius: 2,
    border: '1px solid var(--cobalt-line)',
    background: 'var(--paper)',
    color: 'var(--ink)',
    fontSize: '0.86rem',
    fontFamily: 'var(--sans)'
  }

  return (
    <div style={{ background: 'var(--paper)', minHeight: 'calc(100vh - 110px)' }}>
      <div className="container" style={{ paddingBlock: '28px 56px', display: 'grid', gap: '22px' }}>
        <header
          style={{
            background: 'var(--sheet)',
            border: '1px solid var(--cobalt-line)',
            borderBottom: '2px solid var(--cobalt)',
            borderRadius: 2,
            padding: '22px 24px',
            display: 'grid',
            gap: '16px'
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '14px' }}>
            <div>
              <span
                style={{
                  display: 'inline-block',
                  font: '700 10.5px/1 var(--sans)',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: 'var(--cobalt)'
                }}
              >
                NEST — ARCHIVE CATALOG
              </span>
              <h1 style={{ margin: '8px 0 4px', fontSize: 'clamp(1.65rem, 2.8vw, 2.35rem)', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--ink)' }}>
                {only3d ? 'Interactive 3D & Blueprints' : 'All Objects'}
              </h1>
              <p className="tnum" style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '0.96rem', color: 'var(--muted)' }}>
                Showing {filtered.length} of {products.length} verified 3D objects across {categories.length} collections
              </p>
            </div>

            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                height: 36,
                padding: '0 14px',
                border: '1px solid var(--cobalt)',
                borderRadius: 2,
                color: 'var(--cobalt)',
                textDecoration: 'none',
                font: '700 10.5px/1 var(--sans)',
                letterSpacing: '0.14em',
                textTransform: 'uppercase'
              }}
            >
              ← 3D Curved Archive
            </Link>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', paddingTop: 14, borderTop: '1px solid var(--rule-soft)' }}>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by object title or brand..."
              aria-label="Filter products"
              style={{ ...fieldStyle, minWidth: 220, flex: '1 1 220px' }}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              style={fieldStyle}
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
              style={fieldStyle}
            >
              <option value="newest">Sort: Featured</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
              <option value="ratingDesc">Top Rated</option>
              <option value="discountDesc">Highest Discount</option>
            </select>
            <button
              type="button"
              aria-pressed={only3d}
              onClick={() => {
                const next = !only3d
                setOnly3d(next)
                if (next) setSearchParams({ has3d: 'true' })
                else setSearchParams({})
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                height: 40,
                padding: '0 14px',
                borderRadius: 2,
                border: '1px solid var(--cobalt)',
                background: only3d ? 'var(--cobalt)' : 'transparent',
                color: only3d ? 'var(--sheet)' : 'var(--cobalt)',
                font: '700 10.5px/1 var(--sans)',
                letterSpacing: '0.13em',
                textTransform: 'uppercase',
                cursor: 'pointer'
              }}
            >
              <FaCube aria-hidden="true" /> 3D Only
            </button>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--ink)',
                cursor: 'pointer',
                paddingLeft: 4
              }}
            >
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
              In stock
            </label>
          </div>
        </header>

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
    </div>
  )
}
