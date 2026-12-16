import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { MoonIcon, SunIcon } from '../components/Icons'
import {
  CloseIcon,
  ExternalLinkIcon,
  FolderTreeIcon,
  GiftIcon,
  LogOutIcon,
  MenuIcon,
  MoreGridIcon,
  PackageIcon,
  PlusIcon,
  ShoppingBagIcon,
  StoreIcon,
  TicketIcon,
} from './components/AdminIcons'

const NAV_GROUPS = [
  {
    label: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products', icon: PackageIcon },
      { to: '/admin/categories', label: 'Categories', icon: FolderTreeIcon },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBagIcon },
      { to: '/admin/counter', label: 'Store Counter', icon: StoreIcon },
      { to: '/admin/giveaways', label: 'Giveaways', icon: GiftIcon },
      { to: '/admin/coupons', label: 'Coupons', icon: TicketIcon },
    ],
  },
]

const BOTTOM_DOCK_ITEMS = [
  { to: '/admin/products', label: 'Products', icon: PackageIcon },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBagIcon },
  { to: '/admin/counter', label: 'Counter', icon: StoreIcon },
  { to: '/admin/categories', label: 'Categories', icon: FolderTreeIcon },
]

function getPageTitle(pathname) {
  if (pathname === '/admin/products/new') return 'Add Product'
  if (pathname.startsWith('/admin/products/')) return 'Edit Product'
  if (pathname.startsWith('/admin/products')) return 'Products'
  if (pathname.startsWith('/admin/categories')) return 'Categories'
  if (pathname.startsWith('/admin/orders')) return 'Orders'
  if (pathname.startsWith('/admin/giveaways')) return 'Giveaways'
  if (pathname.startsWith('/admin/counter')) return 'Store Counter'
  if (pathname.startsWith('/admin/coupons')) return 'Promo Coupons'
  return 'Admin'
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { themeMode, toggleThemeMode } = useStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [drawerOpen])

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login', { replace: true })
  }

  const pageTitle = getPageTitle(pathname)
  const isNewProductPage = pathname === '/admin/products/new'
  const isSecondaryRoute =
    pathname.startsWith('/admin/giveaways') || pathname.startsWith('/admin/coupons')

  const initials = (user?.name || user?.email || 'A')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Sidebar">
        <div className="admin-sidebar-head">
          <Link to="/admin/products" className="admin-brand">
            <img src="/logo.png" alt="Doris" />
            <span className="admin-brand-tag">Admin</span>
          </Link>
        </div>

        <div className="admin-sidebar-cta">
          <Link to="/admin/products/new" className="admin-btn admin-btn-full">
            <PlusIcon width={16} height={16} />
            <span>Add Product</span>
          </Link>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="admin-nav-group">
              <span className="admin-nav-group-label">{group.label}</span>
              <div className="admin-nav-group-list">
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                    >
                      <Icon width={18} height={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-nav-link">
            <ExternalLinkIcon width={17} height={17} />
            <span>View Storefront</span>
          </Link>

          <div className="admin-user-pill">
            <div className="admin-avatar" aria-hidden="true">{initials || 'A'}</div>
            <div className="admin-user-pill-info">
              <strong>{user?.name || 'Admin'}</strong>
              <span>{user?.email}</span>
            </div>
          </div>

          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-full"
            onClick={handleLogout}
          >
            <LogOutIcon width={16} height={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-icon-btn admin-mobile-only"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon width={20} height={20} />
            </button>
            <div className="admin-topbar-title">
              <Link to="/admin/products" className="admin-topbar-logo admin-mobile-only">
                <img src="/logo.png" alt="Doris" />
              </Link>
              <span className="admin-topbar-sep admin-mobile-only" aria-hidden="true">/</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>

          <div className="admin-topbar-right">
            {!isNewProductPage && (
              <Link to="/admin/products/new" className="admin-btn admin-btn-sm admin-topbar-add">
                <PlusIcon width={15} height={15} />
                <span className="admin-desktop-inline">New Product</span>
                <span className="admin-mobile-inline">Add</span>
              </Link>
            )}
            <button
              type="button"
              className="admin-icon-btn"
              aria-label={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
              onClick={toggleThemeMode}
            >
              {themeMode === 'dark' ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
            </button>
            <Link
              to="/"
              className="admin-btn admin-btn-secondary admin-btn-sm admin-desktop-only-flex"
              title="Open storefront"
            >
              <ExternalLinkIcon width={14} height={14} />
              <span>Store</span>
            </Link>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom App Dock */}
      <nav className="admin-bottom-dock" aria-label="Quick navigation">
        {BOTTOM_DOCK_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `admin-dock-item ${isActive ? 'active' : ''}`}
            >
              <Icon width={20} height={20} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
        <button
          type="button"
          className={`admin-dock-item ${drawerOpen || isSecondaryRoute ? 'active' : ''}`}
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
        >
          <MoreGridIcon width={20} height={20} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Slide-Over Navigation Drawer */}
      {drawerOpen && (
        <div
          className="admin-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false)
          }}
        >
          <div className="admin-drawer">
            <div className="admin-drawer-head">
              <div className="admin-brand">
                <img src="/logo.png" alt="Doris" />
                <span className="admin-brand-tag">Admin</span>
              </div>
              <button
                type="button"
                className="admin-icon-btn"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
              >
                <CloseIcon width={20} height={20} />
              </button>
            </div>

            <div className="admin-drawer-body">
              <Link to="/admin/products/new" className="admin-btn admin-btn-full">
                <PlusIcon width={16} height={16} />
                <span>Add New Product</span>
              </Link>

              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="admin-nav-group">
                  <span className="admin-nav-group-label">{group.label}</span>
                  <div className="admin-nav-group-list">
                    {group.items.map((item) => {
                      const Icon = item.icon
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                        >
                          <Icon width={18} height={18} />
                          <span>{item.label}</span>
                        </NavLink>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-drawer-foot">
              <div className="admin-user-pill">
                <div className="admin-avatar" aria-hidden="true">{initials || 'A'}</div>
                <div className="admin-user-pill-info">
                  <strong>{user?.name || 'Admin'}</strong>
                  <span>{user?.email}</span>
                </div>
              </div>
              <div className="admin-grid-2" style={{ gap: 8 }}>
                <Link to="/" className="admin-btn admin-btn-secondary admin-btn-sm">
                  <ExternalLinkIcon width={15} height={15} />
                  <span>Storefront</span>
                </Link>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  onClick={handleLogout}
                >
                  <LogOutIcon width={15} height={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
