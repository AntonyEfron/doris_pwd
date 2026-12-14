import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { ProductGridSkeleton } from '../components/Skeletons'
import { useStore } from '../context/StoreContext'
import { usePageMeta } from '../utils/seo'

export default function Wishlist() {
  const { wishlist, getProduct, catalogLoading, catalogLive } = useStore()
  usePageMeta({
    title: 'Saved Items — Doris Women’s Clothing Store',
    description: 'Your saved suits, dresses, blazers, and accessories from Doris Women’s Clothing Store, Kaloor, Kochi.',
    path: '/wishlist',
    noindex: true,
  })
  const items = wishlist.map(getProduct).filter(Boolean)
  return (
    <section className="section">
      <div className="section-head"><h2>Saved</h2></div>
      {catalogLoading && !catalogLive && wishlist.length > 0 ? (
        <ProductGridSkeleton count={Math.min(wishlist.length, 6)} />
      ) : items.length === 0 ? (
        <p className="muted">Nothing saved yet. <Link to="/shop" className="link">Browse the collection</Link></p>
      ) : (
        <div className="grid">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </section>
  )
}
