import { Link } from 'react-router-dom'
import ProductArt from './ProductArt'
import { HeartIcon } from './Icons'
import { useStore } from '../context/StoreContext'
import { money } from '../data'

export default function ProductCard({ product }) {
  const { wishlist, toggleWish } = useStore()
  const liked = wishlist.includes(product.id)
  return (
    <article className="card">
      <div className="card-media">
        <Link to={`/product/${product.id}`} aria-label={product.name}>
          <ProductArt product={product} />
        </Link>
        <button
          className={`heart ${liked ? 'on' : ''}`}
          aria-pressed={liked}
          aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={() => toggleWish(product.id)}
        >
          <HeartIcon filled={liked} width={18} height={18} />
        </button>
      </div>
      <Link to={`/product/${product.id}`} className="card-title">{product.name}</Link>
      <span className="card-price">{money(product.price)}</span>
    </article>
  )
}
