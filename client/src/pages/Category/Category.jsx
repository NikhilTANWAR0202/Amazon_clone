import { useContext } from 'react'
import { useParams } from 'react-router-dom'
import ProductGrid from '../../components/ProductGrid/ProductGrid'
import { ProductContext } from '../../context/ProductContext'
import useSeo from '../../hooks/useSeo'

export default function Category(){
  const { name } = useParams()
  useSeo({
    title: `${name} | Aurelia Market`,
    description: `Browse ${name} products on Aurelia Market with live stock, pricing, and interactive 3D previews where available.`,
    canonicalPath: `/category/${encodeURIComponent(name || '')}`
  })
  const { products } = useContext(ProductContext)
  const list = products.filter(p=> (p.category||'').toLowerCase() === (name||'').toLowerCase())
  return (
    <div className="container" style={{ padding: '24px 0 48px' }}>
      <h1>{name}</h1>
      {list.length ? <ProductGrid products={list} /> : <p>No products in this category.</p>}
    </div>
  )
}
