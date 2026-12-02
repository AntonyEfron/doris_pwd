import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand" aria-label="Doris home">
            <img src="/logo.png" alt="Doris" />
          </Link>
          <p className="muted">Timeless suits, fluid dresses, and quiet-luxury tailoring.</p>
        </div>
        <div className="footer-cols">
          <div>
            <h4>Shop</h4>
            <Link to="/shop?cat=New In">New In</Link>
            <Link to="/shop?cat=Suits">Suits</Link>
            <Link to="/shop?cat=Dresses">Dresses</Link>
            <Link to="/shop?cat=Blazers">Blazers</Link>
          </div>
          <div>
            <h4>Help</h4>
            <Link to="/wishlist">Saved Items</Link>
            <Link to="/checkout">Checkout</Link>
            <a href="#shipping">Shipping &amp; Returns</a>
          </div>
        </div>
      </div>
      <p className="footer-copy muted">© {new Date().getFullYear()} Doris. All rights reserved.</p>
    </footer>
  )
}
