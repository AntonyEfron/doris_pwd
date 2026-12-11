import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src="/logo.png" alt="Doris" />
          <span className="admin-brand-tag">Admin</span>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          <NavLink
            to="/admin/products"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
          >
            Products &amp; Variants
          </NavLink>
          <NavLink
            to="/admin/categories"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
          >
            Categories
          </NavLink>
          <NavLink
            to="/admin/orders"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
          >
            Orders
          </NavLink>
          <NavLink
            to="/admin/giveaways"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
          >
            Giveaways
          </NavLink>
          <NavLink
            to="/admin/coupons"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
          >
            Coupons
          </NavLink>
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-nav-link">
            View Storefront ↗
          </Link>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <strong>Catalog Administration</strong>
          <div className="admin-user-meta">
            <span className="muted">{user?.name} ({user?.email})</span>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
