import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { BagIcon, HeartIcon, SearchIcon } from './Icons'
import { useStore } from '../context/StoreContext'

export default function Header() {
  const { count, wishlist, setCartOpen } = useStore()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const submit = (e) => {
    e.preventDefault()
    nav(`/shop?q=${encodeURIComponent(q.trim())}`)
  }
  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Doris home">
          <img src="/logo.png" alt="Doris" />
        </Link>
        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/shop">Shop</NavLink>
          <NavLink to="/shop?cat=Suits">Suits</NavLink>
          <NavLink to="/shop?cat=Dresses">Dresses</NavLink>
        </nav>
        <form className="search" onSubmit={submit} role="search">
          <SearchIcon width={18} height={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Doris" aria-label="Search" />
        </form>
        <div className="header-actions">
          <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
            <HeartIcon />
            {wishlist.length > 0 && <span className="badge">{wishlist.length}</span>}
          </Link>
          <button className="icon-btn" aria-label="Open cart" onClick={() => setCartOpen(true)}>
            <BagIcon />
            {count > 0 && <span className="badge">{count}</span>}
          </button>
        </div>
      </div>
    </header>
  )
}
