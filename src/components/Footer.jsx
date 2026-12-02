import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <img src="/logo.png" alt="Doris" />
      <div className="footer-cols">
        <div><h4>Shop</h4><Link to="/shop?cat=New In">New In</Link><Link to="/shop?cat=Suits">Suits</Link><Link to="/shop?cat=Dresses">Dresses</Link></div>
        <div><h4>Help</h4><a href="#shipping">Shipping</a><a href="#returns">Returns</a><a href="#contact">Contact</a></div>
      </div>
      <p className="muted">© {new Date().getFullYear()} Doris. All rights reserved.</p>
    </footer>
  )
}
