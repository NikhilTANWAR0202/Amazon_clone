import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { pathname, search } = useLocation()
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="container" style={{ padding: '3rem 0', textAlign: 'center' }}>
        <p>Loading account...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: pathname + search }} />
  }

  return children
}
