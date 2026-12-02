import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductArt from '../components/ProductArt'
import { ArrowLeft, HeartIcon, ShareIcon, StarIcon } from '../components/Icons'
import { useStore } from '../context/StoreContext'
import { getProduct, money } from '../data'

export default function Product() {
  const { id } = useParams()
  const product = getProduct(id)
  const nav = useNavigate()
  const { addToCart, toggleWish, wishlist, setCartOpen } = useStore()
  const [size, setSize] = useState(null)

  if (!product) {
    return (
      <section className="section">
        <h2>Piece not found</h2>
        <Link to="/shop" className="link">Back to shop</Link>
      </section>
    )
  }
  const liked = wishlist.includes(product.id)

  const share = async () => {
    const data = { title: `Doris — ${product.name}`, url: location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else await navigator.clipboard.writeText(location.href)
    } catch { /* cancelled */ }
  }

  const add = () => {
    if (!size) return
    addToCart(product.id, size)
    setCartOpen(true)
  }

  return (
    <section className="pdp">
      <div className="pdp-media">
        <ProductArt product={product} />
        <div className="pdp-bar">
          <button className="glass" aria-label="Back" onClick={() => nav(-1)}><ArrowLeft /></button>
          <div>
            <button className="glass" aria-label="Share" onClick={share}><ShareIcon /></button>
            <button className={`glass ${liked ? 'on' : ''}`} aria-label="Wishlist" onClick={() => toggleWish(product.id)}>
              <HeartIcon filled={liked} />
            </button>
          </div>
        </div>
      </div>

      <div className="pdp-info">
        <div className="pdp-title">
          <h1>{product.name}</h1>
          <span className="rating"><StarIcon /> {product.rating}</span>
        </div>
        <p className="desc">{product.description}</p>

        <div className="label">SIZE</div>
        <div className="sizes">
          {product.sizes.map((s) => {
            const out = product.soldOut.includes(s)
            return (
              <button
                key={s}
                disabled={out}
                className={`size ${size === s ? 'active' : ''}`}
                onClick={() => setSize(s)}
                aria-pressed={size === s}
              >
                {s}
              </button>
            )
          })}
        </div>

        <div className="buy">
          <div>
            <div className="label">PRICE</div>
            <div className="price">{money(product.price)}</div>
          </div>
          <button className="btn wide" disabled={!size} onClick={add}>
            {size ? 'Add to Cart' : 'Select a size'}
          </button>
        </div>
      </div>
    </section>
  )
}
