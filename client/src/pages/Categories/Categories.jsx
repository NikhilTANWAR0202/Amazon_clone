import { useContext } from 'react'
import { Link } from 'react-router-dom'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'

export default function Categories(){
  useSeo({
    title: 'All Categories | Aurelia Market',
    description: 'Explore every product category on Aurelia Market.',
    canonicalPath: '/categories'
  })
  const { categories } = useContext(ProductContext)

  return (
    <div className="container" style={{ padding: '24px 0 48px' }}>
      <h1>All Categories</h1>
      <div style={{display:'grid',gap:12,gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))'}}>
        {categories.map((category) => (
          <Link
            key={category}
            to={`/category/${encodeURIComponent(category)}`}
            style={{padding:16,background:'var(--surface-card)',border:'1px solid var(--border-subtle)',borderRadius:10,textDecoration:'none',color:'var(--ink-primary)',fontWeight:600}}
          >
            {category}
          </Link>
        ))}
      </div>
    </div>
  )
}
