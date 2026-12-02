import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import { getProduct } from '../data'

export default function Wishlist() {
  const { wishlist } = useStore()
  const items = wishlist.map(getProduct).filter(Boolean)
  return (
    <section className="section">
      <div className="section-head"><h2>Saved</h2></div>
      {items.length === 0 ? (
        <p className="muted">Nothing saved yet. <Link to="/shop" className="link">Browse the edit</Link></p>
      ) : (
        <div className="grid">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </section>
  )
}
