import { Link } from 'react-router-dom'
import ProductArt from './ProductArt'
import { HeartIcon } from './Icons'
import { useStore } from '../context/StoreContext'

const SWATCH_COLORS = {
  ivory: '#f6f2ea',
  white: '#ffffff',
  cream: '#f3eadc',
  sand: '#cbbba3',
  beige: '#d9cbb5',
  black: '#191716',
  noir: '#191716',
  charcoal: '#363638',
  navy: '#1e324d',
  blue: '#5d82a8',
  sky: '#9ebce0',
  rose: '#9d4358',
  burgundy: '#6e2234',
  olive: '#5c6648',
  camel: '#b6895b',
}

function resolveSwatchColor(name) {
  const clean = String(name || '').trim().toLowerCase()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(clean)) return clean
  for (const [key, hex] of Object.entries(SWATCH_COLORS)) {
    if (clean.includes(key)) return hex
  }
  return '#d6cdc0'
}

export default function ProductCard({ product }) {
  const { wishlist, toggleWish, addToCart, setCartOpen, money } = useStore()
  const liked = wishlist.includes(product.id) || wishlist.includes(product._id)

  const hasSale =
    product.salePrice != null &&
    product.basePrice > 0 &&
    product.salePrice < product.basePrice
  const discountPct = hasSale
    ? Math.round(((product.basePrice - product.salePrice) / product.basePrice) * 100)
    : 0
  const isNew =
    !hasSale &&
    Array.isArray(product.tags) &&
    product.tags.some((t) => String(t).toLowerCase() === 'new in')

  const secondaryImg =
    Array.isArray(product.images) && product.images.length > 1
      ? product.images.find((img) => img?.url && img.url !== product.image)?.url || ''
      : ''

  const colorOption = Array.isArray(product.options)
    ? product.options.find((o) => /colou?r/i.test(o.name))
    : null
  const colorValues = colorOption?.values || []

  const availableSizes = Array.isArray(product.sizes)
    ? product.sizes.filter((s) => !product.soldOut?.includes(s))
    : []

  const sizeRange =
    availableSizes.length > 1
      ? `${availableSizes[0]}–${availableSizes[availableSizes.length - 1]}`
      : null

  const quickSizes =
    !product.hasVariants && availableSizes.length > 0 && availableSizes[0] !== 'One size'
      ? availableSizes.slice(0, 5)
      : []

  const handleQuickAdd = (e, chosenSize) => {
    e.preventDefault()
    e.stopPropagation()
    const ok = addToCart(product.id, chosenSize, 1, {
      productId: product._id,
      unitPrice: product.price,
    })
    if (ok) setCartOpen(true)
  }

  return (
    <article className="card">
      <div className="card-media">
        <Link to={`/product/${product.id}`} aria-label={product.name} className="card-media-link">
          <ProductArt product={product} className="card-img-primary" />
          {secondaryImg && (
            <img
              src={secondaryImg}
              alt=""
              loading="lazy"
              className="card-img-secondary"
              aria-hidden="true"
            />
          )}
        </Link>

        {hasSale && discountPct > 0 ? (
          <span className="card-tag sale">-{discountPct}%</span>
        ) : isNew ? (
          <span className="card-tag">New In</span>
        ) : null}

        <button
          type="button"
          className={`heart ${liked ? 'on' : ''}`}
          aria-pressed={liked}
          aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={() => toggleWish(product.id)}
        >
          <HeartIcon filled={liked} width={15} height={15} />
        </button>

        {quickSizes.length > 0 && (
          <div className="card-quick-tray" aria-label="Quick add size">
            <span className="card-quick-label">Quick Add</span>
            <div className="card-quick-sizes">
              {quickSizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="card-quick-btn"
                  onClick={(e) => handleQuickAdd(e, s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="card-body">
        <Link to={`/product/${product.id}`} className="card-title">{product.name}</Link>

        <div className="card-footer-row">
          <div className="card-price-row">
            <span className="card-price">{money(product.price, product.currency)}</span>
            {hasSale && (
              <span className="card-compare">{money(product.basePrice, product.currency)}</span>
            )}
          </div>

          {colorValues.length > 0 ? (
            <div className="card-swatches" aria-label={`${colorValues.length} colors`}>
              {colorValues.slice(0, 3).map((c) => (
                <span
                  key={c}
                  className="card-swatch-dot"
                  style={{ background: resolveSwatchColor(c) }}
                  title={c}
                />
              ))}
              {colorValues.length > 3 && (
                <span className="card-swatch-more">+{colorValues.length - 3}</span>
              )}
            </div>
          ) : (
            sizeRange && <span className="card-meta">{sizeRange}</span>
          )}
        </div>
      </div>
    </article>
  )
}
