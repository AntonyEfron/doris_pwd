import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const { categoryNames, audience } = useStore()
  const { isAdmin } = useAuth()
  const shopCats = categoryNames.filter((c) => c !== 'All').slice(0, 4)

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand" aria-label="Doris home">
            <img src="/logo.png" alt="Doris" />
          </Link>
          <p className="muted">Timeless suits, fluid dresses, and quiet-luxury tailoring for men and women.</p>
          <div style={{ marginTop: 14 }}>
            <Link to="/admin" className="admin-entry-link">
              {isAdmin ? 'Admin Panel →' : 'Admin Login →'}
            </Link>
          </div>
        </div>
        <div className="footer-cols">
          <div>
            <h4>Shop ({audience === 'men' ? 'Men' : 'Women'})</h4>
            {shopCats.map((c) => (
              <Link key={c} to={`/shop?cat=${encodeURIComponent(c)}`}>{c}</Link>
            ))}
            <Link to="/shop">Browse All</Link>
          </div>
          <div>
            <h4>Help</h4>
            <Link to="/track">Track Order &amp; Coupons</Link>
            <Link to="/wishlist">Saved Items</Link>
            <Link to="/checkout">Checkout</Link>
            <Link to="/shipping">Shipping &amp; Returns</Link>
            <Link to="/admin">Admin</Link>
          </div>
        </div>
      </div>
      <p className="footer-copy muted">© {new Date().getFullYear()} Doris. All rights reserved.</p>
    </footer>
  )
}
