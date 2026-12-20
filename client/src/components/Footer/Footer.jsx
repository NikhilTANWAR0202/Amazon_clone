import { Link } from 'react-router-dom'
import styles from './Footer.module.css'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <div className={styles.brandRow}>
            <span className={styles.mark} aria-hidden="true">N</span>
            <strong>NOVORA 3D</strong>
          </div>
          <p className={styles.disclaimer}>
            Champagne Edition — A New Dimension of Shopping. Independent full-stack MERN and interactive React Three Fiber spatial commerce portfolio demonstration.
          </p>
        </div>

        <div className={styles.linkCol}>
          <h3>Shop</h3>
          <ul>
            <li><Link to="/products">All Products</Link></li>
            <li><Link to="/products?has3d=true">Interactive 3D Catalog</Link></li>
            <li><Link to="/category/Electronics">Electronics</Link></li>
            <li><Link to="/category/Laptops">Laptops</Link></li>
            <li><Link to="/category/Mobiles">Mobiles</Link></li>
          </ul>
        </div>

        <div className={styles.linkCol}>
          <h3>Account</h3>
          <ul>
            <li><Link to="/profile">Your Profile</Link></li>
            <li><Link to="/orders">Order History</Link></li>
            <li><Link to="/cart">Shopping Cart</Link></li>
            <li><Link to="/wishlist">Saved Wishlist</Link></li>
            <li><Link to="/admin/login">Admin Dashboard</Link></li>
          </ul>
        </div>

        <div className={styles.linkCol}>
          <h3>Information</h3>
          <ul>
            <li><Link to="/about">About Project</Link></li>
            <li><Link to="/shipping">Shipping Rates</Link></li>
            <li><Link to="/returns">Returns Policy</Link></li>
            <li><Link to="/help">Help Center</Link></li>
          </ul>
        </div>
      </div>

      <div className={styles.bottom}>
        <div className={`container ${styles.bottomInner}`}>
          <span>Built with React 19, Vite 6, Express 4, MongoDB, and React Three Fiber 9.</span>
          <span>Payments operate in demo / sandbox mode only.</span>
        </div>
      </div>
    </footer>
  )
}
