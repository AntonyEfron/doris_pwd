import { NavLink } from 'react-router-dom'
import { GridIcon, HeartIcon, HomeIcon, BagIcon, UserIcon } from './Icons'
import { useStore } from '../context/StoreContext'

export default function BottomNav() {
  const { count, setCartOpen } = useStore()
  return (
    <nav className="bottom-nav" aria-label="Mobile">
      <NavLink to="/" end><HomeIcon /><span>Home</span></NavLink>
      <NavLink to="/shop"><GridIcon /><span>Shop</span></NavLink>
      <NavLink to="/wishlist"><HeartIcon /><span>Saved</span></NavLink>
      <NavLink to="/track"><UserIcon /><span>Track</span></NavLink>
      <button onClick={() => setCartOpen(true)}>
        <BagIcon />
        <span>Bag</span>
        {count > 0 && <i className="badge">{count}</i>}
      </button>
    </nav>
  )
}
