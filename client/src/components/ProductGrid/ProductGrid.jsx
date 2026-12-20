import ProductCard from '../ProductCard/ProductCard'
import styles from './ProductGrid.module.css'

export default function ProductGrid({ products = [], emptyMessage = 'No products found.' }) {
  if (!products.length) {
    return <p className={styles.empty}>{emptyMessage}</p>
  }

  return (
    <div className={styles.grid}>
      {products.map((product) => (
        <ProductCard key={product.id || product._id} product={product} />
      ))}
    </div>
  )
}
