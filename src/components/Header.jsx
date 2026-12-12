import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from './Icons'
import HomeSearchBar from './HomeSearchBar'
import { useStore } from '../context/StoreContext'

export default function Header() {
  const {
    count,
    wishlist,
    setCartOpen,
    audience,
    setAudience,
    categoryNames,
    flash,
  } = useStore()
  const [searchOpen, setSearchOpen] = useState(false)
  const headerRef = useRef(null)
  const nav = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const activeCat = pathname === '/shop' ? params.get('cat') || 'All' : ''

  useEffect(() => {
    setSearchOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!searchOpen) return
    const onPointerDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [searchOpen])

  const handleSwitchAudience = (next) => {
    if (next === audience) return
    setAudience(next)
    flash(`Switched to ${next === 'men' ? "Men's" : "Women's"} collection`)
    if (pathname === '/shop' && params.get('cat')) {
      nav('/shop')
    }
  }

  const quickNavCats = categoryNames.filter((c) => c !== 'All').slice(0, 3)

  return (
    <header className="header" ref={headerRef}>
      <div className="header-inner">
        <div className="header-top">
          <div className="header-left">
            <Link to="/shop" className="icon-btn mobile-menu" aria-label="Browse shop">
              <MenuIcon width={20} height={20} />
            </Link>
            <nav className="nav-links" aria-label="Primary">
              <NavLink to="/" end>Home</NavLink>
              <NavLink to="/shop">Shop</NavLink>
              {quickNavCats.map((c) => (
                <Link
                  key={c}
                  to={`/shop?cat=${encodeURIComponent(c)}`}
                  className={activeCat === c ? 'active' : ''}
                >
                  {c}
                </Link>
              ))}
            </nav>
          </div>

          <Link to="/" className="brand" aria-label="Doris home">
            <img src="/logo.png" alt="Doris" />
          </Link>

          <div className="header-actions">
            <Link
              to="/track"
              className="icon-btn"
              aria-label="Track order"
              title="Track Order & Coupons"
            >
              <UserIcon width={20} height={20} />
            </Link>
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <HeartIcon width={20} height={20} />
              {wishlist.length > 0 && <span className="badge">{wishlist.length}</span>}
            </Link>
            <button className="icon-btn" aria-label="Open cart" onClick={() => setCartOpen(true)}>
              <BagIcon width={20} height={20} />
              {count > 0 && <span className="badge">{count}</span>}
            </button>
          </div>
        </div>

        <div className="audience-row">
          <div className="audience-switch" role="tablist" aria-label="Select Men or Women store">
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'men'}
              className={`audience-btn ${audience === 'men' ? 'active' : ''}`}
              onClick={() => handleSwitchAudience('men')}
            >
              Men
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'women'}
              className={`audience-btn ${audience === 'women' ? 'active' : ''}`}
              onClick={() => handleSwitchAudience('women')}
            >
              Women
            </button>
          </div>

          <button
            type="button"
            className={`audience-search-btn ${searchOpen ? 'active' : ''}`}
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={searchOpen ? 'Close search bar' : 'Open search bar'}
            aria-expanded={searchOpen}
            title="Search categories & keywords"
          >
            {searchOpen ? <CloseIcon width={18} height={18} /> : <SearchIcon width={18} height={18} />}
          </button>
        </div>

        <HomeSearchBar open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </header>
  )
}
