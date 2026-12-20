import { lazy, Suspense, useContext, useEffect, useMemo, useState } from 'react'
import { FaCube, FaShieldAlt, FaTruck, FaUndo } from 'react-icons/fa'
import { Link } from 'react-router-dom'
import ProductGrid from '../../components/ProductGrid/ProductGrid'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'
import { formatCurrency } from '../../utils/currency'
import styles from './Home.module.css'

const HeroStage3D = lazy(() => import('../../components/three/HeroStage3D'))

const HERO_SHOWCASE_ITEMS = [
  {
    key: 'headphones',
    label: 'Studio Headphones',
    match: /headphone|wh-1000|bose/i,
    modelUrl: '/models/headphones.glb',
    posterUrl: '/models/posters/headphones.png',
    caption: 'Over-ear acoustic concept with anodized yokes and warm copper trim'
  },
  {
    key: 'laptop',
    label: 'Ultrabook Laptop',
    match: /macbook|laptop|thinkpad|pavilion/i,
    modelUrl: '/models/laptop.glb',
    posterUrl: '/models/posters/laptop.png',
    caption: 'Precision unibody aluminum concept with recessed keyboard deck'
  },
  {
    key: 'smartwatch',
    label: 'Smartwatch',
    match: /watch|smartwatch/i,
    modelUrl: '/models/smartwatch.glb',
    posterUrl: '/models/posters/smartwatch.png',
    caption: 'Chamfered titanium-style case concept with crown and strap clasp'
  }
]

export default function Home() {
  const { products, categories, loading, topRated, featured3d, deals, recentlyViewed } = useContext(ProductContext)
  const [heroIdx, setHeroIdx] = useState(0)
  const [mount3d, setMount3d] = useState(false)
  const [activeCategory, setActiveCategory] = useState('All')
  const [sortBy, setSortBy] = useState('featured')

  useSeo({
    title: 'Aurelia Market | Interactive 3D E-Commerce Showcase',
    description:
      'Explore curated electronics, audio, wearables, and everyday essentials with interactive 3D concept previews, verified stock, and transparent server-calculated pricing.',
    canonicalPath: '/',
    ogImage: '/models/posters/headphones.png',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Aurelia Market',
      url: typeof window !== 'undefined' ? `${window.location.origin}/` : '/'
    }
  })

  // Defer WebGL mount until after initial paint so static studio poster serves as crisp LCP
  useEffect(() => {
    const id = requestAnimationFrame(() => setMount3d(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const heroPreset = HERO_SHOWCASE_ITEMS[heroIdx] || HERO_SHOWCASE_ITEMS[0]
  const matchedHeroProduct = useMemo(
    () => products.find((p) => heroPreset.match.test(p.title || '')) || featured3d[0] || products[0],
    [products, featured3d, heroPreset]
  )

  const categoryCards = useMemo(() => {
    const counts = new Map()
    const thumbs = new Map()
    for (const p of products) {
      if (!p.category) continue
      counts.set(p.category, (counts.get(p.category) || 0) + 1)
      if (!thumbs.has(p.category)) {
        thumbs.set(p.category, p.image || p.images?.[0] || '')
      }
    }
    return categories
      .filter((c) => counts.has(c))
      .slice(0, 8)
      .map((name) => ({ name, count: counts.get(name), image: thumbs.get(name) }))
  }, [products, categories])

  const filteredCatalog = useMemo(() => {
    let list = activeCategory === 'All'
      ? [...products]
      : products.filter((p) => p.category === activeCategory)
    if (sortBy === 'priceAsc') list.sort((a, b) => a.price - b.price)
    else if (sortBy === 'priceDesc') list.sort((a, b) => b.price - a.price)
    else if (sortBy === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    return list
  }, [products, activeCategory, sortBy])

  const heroPoster = (
    <div className={styles.heroPoster}>
      <img
        src={heroPreset.posterUrl}
        alt={`${heroPreset.label} interactive 3D concept preview`}
        width="640"
        height="480"
        fetchPriority="high"
      />
    </div>
  )

  return (
    <div className={styles.page}>
      {/* Cinematic 3D Hero */}
      <section className={styles.hero} aria-label="Featured 3D showcase">
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.demoTag}>Independent MERN + 3D Portfolio Showcase</p>
            <h1>Inspect hardware in 360° before buying.</h1>
            <p className={styles.heroLead}>
              Drag, zoom, and compare finishes on studio 3D models.
            </p>

            <div className={styles.heroSwitch} role="tablist" aria-label="Preview 3D hero product">
              {HERO_SHOWCASE_ITEMS.map((item, idx) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={idx === heroIdx}
                  className={`${styles.switchChip} ${idx === heroIdx ? styles.switchChipActive : ''}`}
                  onClick={() => setHeroIdx(idx)}
                >
                  <FaCube aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className={styles.heroFeaturedMeta}>
              <div>
                <strong>{matchedHeroProduct?.title || heroPreset.label}</strong>
                <span className={styles.heroCaption}>{heroPreset.caption}</span>
              </div>
              <span className={`${styles.heroPrice} tnum`}>
                {matchedHeroProduct ? formatCurrency(matchedHeroProduct.price) : '3D Ready'}
              </span>
            </div>

            <div className={styles.heroActions}>
              <Link
                to={matchedHeroProduct ? `/product/${matchedHeroProduct.id}?view=3d` : '/products?has3d=true'}
                className="btn btn-primary"
              >
                <FaCube aria-hidden="true" />
                <span>Inspect in 3D</span>
              </Link>
              <Link to="/products" className={styles.heroSecondaryBtn}>
                Browse Full Catalog
              </Link>
            </div>
          </div>

          <div className={styles.heroStage}>
            <span className={styles.stageBadge}>Interactive 3D Concept Model</span>
            {mount3d ? (
              <Suspense fallback={heroPoster}>
                <HeroStage3D
                  modelUrl={heroPreset.modelUrl}
                  posterUrl={heroPreset.posterUrl}
                  alt={`${heroPreset.label} 3D studio concept`}
                />
              </Suspense>
            ) : (
              heroPoster
            )}
          </div>
        </div>
      </section>

      {/* Practical Commerce Facts Strip */}
      <section className={styles.factsBand} aria-label="Store highlights">
        <div className={`container ${styles.factsGrid}`}>
          <div className={styles.factItem}>
            <FaCube aria-hidden="true" className={styles.factIcon} />
            <div>
              <strong>{featured3d.length} Interactive 3D Models</strong>
              <span>Lazy-loaded GLB viewers with photo fallback</span>
            </div>
          </div>
          <div className={styles.factItem}>
            <FaShieldAlt aria-hidden="true" className={styles.factIcon} />
            <div>
              <strong>Server-Verified Pricing</strong>
              <span>Totals, 18% GST, and stock validated in MongoDB</span>
            </div>
          </div>
          <div className={styles.factItem}>
            <FaTruck aria-hidden="true" className={styles.factIcon} />
            <div>
              <strong>Free Shipping Over ₹999</strong>
              <span>Flat ₹49 shipping below threshold</span>
            </div>
          </div>
          <div className={styles.factItem}>
            <FaUndo aria-hidden="true" className={styles.factIcon} />
            <div>
              <strong>Order Tracking &amp; Returns</strong>
              <span>Live status updates synced with Admin Panel</span>
            </div>
          </div>
        </div>
      </section>

      <div className={`container ${styles.sections}`}>
        {/* Interactive 3D Collection */}
        {featured3d.length > 0 && (
          <section className={styles.section} aria-labelledby="sec-3d">
            <div className={styles.sectionHead}>
              <div>
                <h2 id="sec-3d">Interactive 3D Collection</h2>
                <p>Open any product below and switch to the 3D viewer to orbit, zoom, and compare finishes.</p>
              </div>
              <Link to="/products?has3d=true" className="btn">
                View all {featured3d.length} 3D items
              </Link>
            </div>
            <ProductGrid products={featured3d.slice(0, 4)} />
          </section>
        )}

        {/* Shop by Category */}
        {categoryCards.length > 0 && (
          <section className={styles.section} aria-labelledby="sec-cats">
            <div className={styles.sectionHead}>
              <div>
                <h2 id="sec-cats">Shop by Category</h2>
                <p>Jump straight into real seeded inventory organized by department.</p>
              </div>
              <Link to="/categories" className="btn">All Categories</Link>
            </div>
            <div className={styles.catGrid}>
              {categoryCards.map((cat) => (
                <Link key={cat.name} to={`/category/${encodeURIComponent(cat.name)}`} className={styles.catCard}>
                  <div className={styles.catThumb}>
                    <img src={cat.image} alt={`${cat.name} department`} width="320" height="220" loading="lazy" decoding="async" />
                  </div>
                  <div className={styles.catMeta}>
                    <strong>{cat.name}</strong>
                    <span className="tnum">{cat.count} products</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Today's Deals (Real discounts only) */}
        {deals.length > 0 && (
          <section className={styles.section} aria-labelledby="sec-deals">
            <div className={styles.sectionHead}>
              <div>
                <h2 id="sec-deals">Today's Deals</h2>
                <p>Products with genuine price reductions below their listed original price.</p>
              </div>
              <Link to="/products?sort=discountDesc" className="btn">See all deals</Link>
            </div>
            <ProductGrid products={deals.slice(0, 4)} />
          </section>
        )}

        {/* Trending & Top Rated */}
        <section className={styles.section} aria-labelledby="sec-trending">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="sec-trending">Top Rated Products</h2>
              <p>Highest-rated electronics, accessories, and home essentials from the catalog.</p>
            </div>
            <Link to="/products?sort=ratingDesc" className="btn">Explore top rated</Link>
          </div>
          {loading ? (
            <div className={styles.skeletonGrid}>
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton" style={{ height: 340 }} />
              ))}
            </div>
          ) : (
            <ProductGrid products={topRated.slice(0, 8)} />
          )}
        </section>

        {/* Recently Viewed (real user navigation history only) */}
        {recentlyViewed.length > 0 && (
          <section className={styles.section} aria-labelledby="sec-recent">
            <div className={styles.sectionHead}>
              <div>
                <h2 id="sec-recent">Recently Viewed</h2>
                <p>Pick up right where you left off during this session.</p>
              </div>
            </div>
            <ProductGrid products={recentlyViewed.slice(0, 4)} />
          </section>
        )}

        {/* Full Catalog Explorer */}
        <section className={styles.section} aria-labelledby="sec-catalog">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="sec-catalog">Browse All Products</h2>
              <p className="tnum">Showing {filteredCatalog.length} of {products.length} products</p>
            </div>
            <div className={styles.controlsRow}>
              <label htmlFor="home-sort" className="sr-only">Sort products</label>
              <select
                id="home-sort"
                className={styles.select}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Sort: Featured</option>
                <option value="priceAsc">Price: Low to High</option>
                <option value="priceDesc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>

          <div className={styles.pillRow} role="group" aria-label="Filter catalog by category">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.filterPill} ${activeCategory === cat ? styles.filterPillActive : ''}`}
                onClick={() => setActiveCategory(cat)}
                aria-pressed={activeCategory === cat}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <div className={styles.skeletonGrid}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="skeleton" style={{ height: 340 }} />
              ))}
            </div>
          ) : (
            <ProductGrid products={filteredCatalog} />
          )}
        </section>
      </div>
    </div>
  )
}
