import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const { topCategoryNames, audience } = useStore()
  const { isAdmin } = useAuth()
  const shopCats = topCategoryNames.filter((c) => c !== 'All' && c !== 'New In').slice(0, 4)

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand" aria-label="Doris home">
            <img src="/logo.png" alt="Doris" />
          </Link>
          <p className="muted">
            Doris Women&apos;s Clothing Store by costume designer &amp; stylist Sabi Christy.
            Timeless suits, fluid dresses, and quiet-luxury tailoring.
          </p>
          <p className="muted" style={{ fontSize: 12 }}>
            Near JLN Metro Station, Metro Pillar No: 559A, Kaloor, Kochi - 682017
          </p>
          <div style={{ marginTop: 14 }}>
            <Link to="/admin" className="link">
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
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/admin">Admin</Link>
          </div>
          <div>
            <h4>Connect</h4>
            <a href="https://www.instagram.com/doris_womens/" target="_blank" rel="noopener noreferrer">
              Instagram (@doris_womens)
            </a>
            <a href="https://www.instagram.com/sabi_christy/" target="_blank" rel="noopener noreferrer">
              Designer: Sabi Christy
            </a>
            <a href="https://www.youtube.com/@sabichristy" target="_blank" rel="noopener noreferrer">
              YouTube (@sabichristy)
            </a>
            <a href="https://www.threads.net/@sabi_christy" target="_blank" rel="noopener noreferrer">
              Threads (@sabi_christy)
            </a>
          </div>
        </div>
      </div>
      <p className="footer-copy muted">© {new Date().getFullYear()} Doris. All rights reserved.</p>
    </footer>
  )
}
