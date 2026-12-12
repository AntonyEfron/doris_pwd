import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AdminShellSkeleton } from '../components/Skeletons'

export default function AdminGuard() {
  const { user, loading, isAuthenticated, isAdmin, logout } = useAuth()
  const location = useLocation()

  if (loading) {
    return <AdminShellSkeleton />
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (!isAdmin) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <h2>Access Denied</h2>
          <p className="muted">
            Signed in as <strong>{user?.email}</strong> ({user?.role}), which does not have admin access.
          </p>
          <div className="admin-actions">
            <button className="admin-btn" onClick={logout}>Sign Out</button>
            <Link to="/" className="admin-btn admin-btn-secondary">Back to Store</Link>
          </div>
        </div>
      </div>
    )
  }

  return <Outlet />
}
