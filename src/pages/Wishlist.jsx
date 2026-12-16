import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { ArrowUpRight, HeartIcon } from '../components/Icons'
import { ProductGridSkeleton } from '../components/Skeletons'
import { useStore } from '../context/StoreContext'
import { usePageMeta } from '../utils/seo'

export default function Wishlist() {
  const {
    wishlist,
    products,
    topCategoryNames,
    audience,
    getProduct,
    catalogLoading,
    catalogLive,
  } = useStore()

  usePageMeta({
    title: 'Saved Items — Doris Women’s Clothing Store',
    description:
      'Your saved suits, dresses, blazers, and accessories from Doris Women’s Clothing Store, Kaloor, Kochi.',
    path: '/wishlist',
    noindex: true,
  })

  const items = useMemo(
    () => wishlist.map(getProduct).filter(Boolean),
    [wishlist, getProduct]
  )

  const savedIds = useMemo(() => new Set(items.map((p) => p.id)), [items])

  const suggestions = useMemo(() => {
    const pool = products.filter((p) => !savedIds.has(p.id))
    const featured = pool.filter((p) => p.isFeatured)
    const rest = pool.filter((p) => !p.isFeatured)
    return [...featured, ...rest].slice(0, 4)
  }, [products, savedIds])

  const quickCats = useMemo(
    () => topCategoryNames.filter((c) => c !== 'All' && c !== 'New In').slice(0, 4),
    [topCategoryNames]
  )

  return (
    <section className="section wish-page">
      <div className="section-head wish-head">
        <div>
          <span className="eyebrow">Curated Favorites</span>
          <div className="wish-title-row">
            <h2>Saved Items</h2>
            {items.length > 0 && (
              <span className="wish-count-pill">
                {items.length} {items.length === 1 ? 'piece' : 'pieces'}
              </span>
            )}
          </div>
        </div>
        <Link to="/shop" className="link">
          Explore Collection ↗
        </Link>
      </div>

      {catalogLoading && !catalogLive && wishlist.length > 0 ? (
        <ProductGridSkeleton count={Math.min(wishlist.length, 6)} />
      ) : items.length === 0 ? (
        <div className="wish-empty-card">
          <div className="wish-empty-icon" aria-hidden="true">
            <HeartIcon width={24} height={24} />
          </div>
          <h3>Your wishlist is empty</h3>
          <p className="muted">
            Tap the heart on any {audience === 'men' ? "men's" : "women's"} piece to save your
            favorites here and revisit them anytime.
          </p>
          <div className="wish-empty-actions">
            <Link to="/shop" className="btn btn-sm">
              <span>Explore Collection</span>
              <ArrowUpRight width={15} height={15} />
            </Link>
            <Link to="/categories" className="chip">
              Browse Categories
            </Link>
          </div>
          {quickCats.length > 0 && (
            <div className="wish-empty-cats" aria-label="Popular categories">
              {quickCats.map((cat) => (
                <Link
                  key={cat}
                  to={`/shop?cat=${encodeURIComponent(cat)}`}
                  className="chip"
                >
                  {cat}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {(items.length === 0 || items.length < 4) && (
        <div className="wish-suggestions">
          <div className="section-head">
            <div>
              <span className="eyebrow">Picked For You</span>
              <h3>{items.length === 0 ? 'Pieces You Might Love' : 'Complete Your Edit'}</h3>
            </div>
            <Link to="/shop" className="link">
              View all ↗
            </Link>
          </div>

          {catalogLoading && !catalogLive ? (
            <ProductGridSkeleton count={4} />
          ) : suggestions.length > 0 ? (
            <div className="grid">
              {suggestions.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
