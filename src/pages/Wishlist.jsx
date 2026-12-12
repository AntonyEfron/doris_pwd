import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { ProductGridSkeleton } from '../components/Skeletons'
import { useStore } from '../context/StoreContext'

export default function Wishlist() {
  const { wishlist, getProduct, catalogLoading, catalogLive } = useStore()
  const items = wishlist.map(getProduct).filter(Boolean)
  return (
    <section className="section">
      <div className="section-head"><h2>Saved</h2></div>
      {catalogLoading && !catalogLive && wishlist.length > 0 ? (
        <ProductGridSkeleton count={Math.min(wishlist.length, 6)} />
      ) : items.length === 0 ? (
        <p className="muted">Nothing saved yet. <Link to="/shop" className="link">Browse the edit</Link></p>
      ) : (
        <div className="grid">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </section>
  )
}
