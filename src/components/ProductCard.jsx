import { Link } from 'react-router-dom'
import ProductArt from './ProductArt'
import { HeartIcon, StarIcon } from './Icons'
import { useStore } from '../context/StoreContext'

export default function ProductCard({ product }) {
  const { wishlist, toggleWish, money } = useStore()
  const liked = wishlist.includes(product.id) || wishlist.includes(product._id)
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
          <HeartIcon filled={liked} width={17} height={17} />
        </button>
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span>{product.category}</span>
          <span className="card-rating"><StarIcon width={12} height={12} /> {product.rating || 0}</span>
        </div>
        <Link to={`/product/${product.id}`} className="card-title">{product.name}</Link>
        <span className="card-price">{money(product.price, product.currency)}</span>
      </div>
    </article>
  )
}
