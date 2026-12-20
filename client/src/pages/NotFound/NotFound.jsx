import { Link } from 'react-router-dom'
import useSeo from '../../hooks/useSeo'

export default function NotFound(){
  useSeo({ title: '404 — Page Not Found | Aurelia Market', robots: 'noindex, nofollow' })
  return (
    <div className="container" style={{textAlign:'center',padding:'64px 16px'}}>
      <h1>404</h1>
      <p>The page you requested could not be found.</p>
      <p><Link to="/" className="btn btn-primary" style={{ marginTop: 12 }}>Return to Storefront</Link></p>
    </div>
  )
}
