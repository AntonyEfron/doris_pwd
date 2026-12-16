import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  BagIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
  UserIcon,
} from './Icons'
import HomeSearchBar from './HomeSearchBar'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'

export default function Header() {
  const {
    count,
    wishlist,
    setCartOpen,
    audience,
    setAudience,
    themeMode,
    toggleThemeMode,
    flash,
  } = useStore()
  const { isAdmin } = useAuth()
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [headerHidden, setHeaderHidden] = useState(false)
  const [headerElevated, setHeaderElevated] = useState(false)
  const headerHiddenRef = useRef(false)
  const headerElevatedRef = useRef(false)
  const lastScrollYRef = useRef(0)
  const nav = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()

  useEffect(() => {
    setSearchOpen(false)
    setMenuOpen(false)
    headerHiddenRef.current = false
    setHeaderHidden(false)
    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0
  }, [pathname])

  useEffect(() => {
    if (searchOpen || menuOpen) {
      headerHiddenRef.current = false
      setHeaderHidden(false)
      return undefined
    }

    lastScrollYRef.current = window.scrollY

    const onScroll = () => {
      const y = window.scrollY
      const delta = y - lastScrollYRef.current
      lastScrollYRef.current = y

      const nextElevated = y > 16
      if (headerElevatedRef.current !== nextElevated) {
        headerElevatedRef.current = nextElevated
        setHeaderElevated(nextElevated)
      }

      if (y <= 88) {
        if (headerHiddenRef.current) {
          headerHiddenRef.current = false
          setHeaderHidden(false)
        }
        return
      }

      if (delta > 6 && !headerHiddenRef.current) {
        headerHiddenRef.current = true
        setHeaderHidden(true)
      } else if (delta < -8 && headerHiddenRef.current) {
        headerHiddenRef.current = false
        setHeaderHidden(false)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [searchOpen, menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  useEffect(() => {
    if (!searchOpen && !menuOpen) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [searchOpen, menuOpen])

  const handleSwitchAudience = (next) => {
    if (next === audience) return
    setAudience(next)
    flash(`Switched to ${next === 'men' ? "Men's" : "Women's"} collection`)
    if (pathname === '/shop' && params.get('cat')) {
      nav('/shop')
    }
  }

  const showAudienceRow = pathname === '/' || pathname === '/shop'

  return (
    <>
      <header className={`header ${headerHidden ? 'is-hidden' : ''} ${headerElevated ? 'is-elevated' : ''}`}>
        <div className="header-inner">
          <div className="header-top">
            <div className="header-left">
              <button
                type="button"
                className="icon-btn mobile-menu"
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <MenuIcon width={20} height={20} />
              </button>
              <nav className="nav-links" aria-label="Primary">
                <NavLink to="/" end>Home</NavLink>
                <NavLink to="/shop">Shop</NavLink>
                <NavLink to="/categories">Categories</NavLink>
              </nav>
            </div>

            <Link to="/" className="brand" aria-label="Doris home">
              <img src="/logo.png" alt="Doris" />
            </Link>

            <div className="header-actions">
              <button
                type="button"
                className="icon-btn"
                aria-label={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
                onClick={toggleThemeMode}
              >
                {themeMode === 'dark' ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
              </button>
              <Link
                to="/wishlist"
                className="icon-btn"
                aria-label="Wishlist"
              >
                <HeartIcon width={19} height={19} />
                {wishlist.length > 0 && <span className="badge">{wishlist.length}</span>}
              </Link>
              <button
                type="button"
                className="icon-btn desktop-only-action"
                aria-label="Open account and client services menu"
                title="Account & Services"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <UserIcon width={19} height={19} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Open bag"
                onClick={() => setCartOpen(true)}
              >
                <BagIcon width={19} height={19} />
                {count > 0 && <span className="badge">{count}</span>}
              </button>
            </div>
          </div>

          {showAudienceRow && (
            <div className="audience-row">
              <div className="audience-switch" role="tablist" aria-label="Select Women or Men store">
                <button
                  type="button"
                  role="tab"
                  aria-selected={audience === 'women'}
                  className={`audience-btn ${audience === 'women' ? 'active' : ''}`}
                  onClick={() => handleSwitchAudience('women')}
                >
                  Women
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={audience === 'men'}
                  className={`audience-btn ${audience === 'men' ? 'active' : ''}`}
                  onClick={() => handleSwitchAudience('men')}
                >
                  Men
                </button>
              </div>

              <button
                type="button"
                className="header-search-trigger"
                onClick={() => setSearchOpen(true)}
                aria-label="Search Doris catalog"
                aria-expanded={searchOpen}
              >
                <SearchIcon width={14} height={14} aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <HomeSearchBar open={searchOpen} onClose={() => setSearchOpen(false)} />

      <div
        className={`scrim ${menuOpen ? 'show' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`menu-drawer ${menuOpen ? 'open' : ''}`}
        aria-hidden={!menuOpen}
        aria-label="Store navigation"
      >
        <div className="menu-drawer-head">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <img src="/logo.png" alt="Doris" />
          </Link>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <CloseIcon width={19} height={19} />
          </button>
        </div>

        <div className="menu-drawer-body">
          <button
            type="button"
            className="menu-search-btn"
            onClick={() => {
              setMenuOpen(false)
              setSearchOpen(true)
            }}
          >
            <SearchIcon width={16} height={16} aria-hidden="true" />
            <span>Search suits, dresses, blazers…</span>
          </button>

          <div className="menu-audience-pills" role="group" aria-label="Switch collection">
            <button
              type="button"
              className={audience === 'women' ? 'active' : ''}
              onClick={() => handleSwitchAudience('women')}
            >
              Women&apos;s Collection
            </button>
            <button
              type="button"
              className={audience === 'men' ? 'active' : ''}
              onClick={() => handleSwitchAudience('men')}
            >
              Men&apos;s Collection
            </button>
          </div>

          <div className="menu-nav-group">
            <span className="menu-nav-label">Browse</span>
            <Link to="/" className="menu-nav-link" onClick={() => setMenuOpen(false)}>
              <span>Home</span>
              <ArrowUpRight width={16} height={16} />
            </Link>
            <Link to="/shop" className="menu-nav-link" onClick={() => setMenuOpen(false)}>
              <span>Shop Collection</span>
              <ArrowUpRight width={16} height={16} />
            </Link>
            <Link to="/categories" className="menu-nav-link" onClick={() => setMenuOpen(false)}>
              <span>Browse Categories</span>
              <ArrowUpRight width={16} height={16} />
            </Link>
          </div>

          <div className="menu-nav-group">
            <span className="menu-nav-label">Client Services</span>
            <Link to="/track" className="menu-nav-link" onClick={() => setMenuOpen(false)}>
              <span>Track Order &amp; Coupons</span>
              <ArrowUpRight width={16} height={16} />
            </Link>
            <Link to="/wishlist" className="menu-nav-link" onClick={() => setMenuOpen(false)}>
              <span>Saved Items</span>
              <small>{wishlist.length}</small>
            </Link>
            <Link to="/shipping" className="menu-nav-link" onClick={() => setMenuOpen(false)}>
              <span>Shipping &amp; Returns</span>
              <ArrowUpRight width={16} height={16} />
            </Link>
          </div>
        </div>

        <div className="menu-drawer-foot">
          <strong>Atelier Doris · Sabi Christy</strong>
          <span>Near JLN Metro Station, Pillar 559A, Kaloor, Kochi</span>
          <Link to="/admin" className="link" onClick={() => setMenuOpen(false)}>
            {isAdmin ? 'Admin Panel' : 'Atelier Admin Login'}
          </Link>
        </div>
      </aside>
    </>
  )
}
