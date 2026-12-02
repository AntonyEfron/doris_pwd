import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BagIcon, HeartIcon, MenuIcon, SearchIcon } from './Icons'
import { useStore } from '../context/StoreContext'
import { CATEGORIES } from '../data'

export default function Header() {
  const { count, wishlist, setCartOpen } = useStore()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const activeCat = pathname === '/shop' ? params.get('cat') || 'All' : ''

  const submit = (e) => {
    e.preventDefault()
    nav(`/shop?q=${encodeURIComponent(q.trim())}`)
  }

  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-top">
          <div className="header-left">
            <Link to="/shop" className="icon-btn mobile-menu" aria-label="Browse shop">
              <MenuIcon width={20} height={20} />
            </Link>
            <Link to="/" className="brand" aria-label="Doris home">
              <img src="/logo.png" alt="Doris" />
            </Link>
          </div>

          <nav className="nav-links" aria-label="Primary">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/shop">Shop</NavLink>
            <NavLink to="/shop?cat=Suits">Suits</NavLink>
            <NavLink to="/shop?cat=Dresses">Dresses</NavLink>
            <NavLink to="/shop?cat=Blazers">Blazers</NavLink>
          </nav>

          <div className="header-actions">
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

        <div className="header-sub">
          <form className="search" onSubmit={submit} role="search">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search suits, dresses, blazers..." aria-label="Search" />
            <button type="submit" aria-label="Submit search" className="search-btn">
              <SearchIcon width={17} height={17} />
            </button>
          </form>

          <div className="header-pills" aria-label="Quick categories">
            {CATEGORIES.map((c) => {
              const to = c === 'All' ? '/shop' : `/shop?cat=${encodeURIComponent(c)}`
              return (
                <Link
                  key={c}
                  to={to}
                  className={`nav-pill ${activeCat === c ? 'active' : ''}`}
                >
                  {c}
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </header>
  )
}
