import { Link } from 'react-router-dom'
import { useState } from 'react'
import ProductCard from '../components/ProductCard'
import ProductArt from '../components/ProductArt'
import { ArrowUpRight } from '../components/Icons'
import { CATEGORIES, PRODUCTS, getProduct } from '../data'

const CATEGORY_CARDS = [
  { cat: 'Suits', title: 'Suit Collection', productId: 'noir-tailored-suit' },
  { cat: 'Dresses', title: 'Evening Dresses', productId: 'asymmetric-dress' },
  { cat: 'Blazers', title: 'Tailored Blazers', productId: 'printed-white-blazer' },
  { cat: 'Accessories', title: 'Quiet Accessories', productId: 'pearl-drop-earrings' },
]

const COLLECTION_CARDS = [
  { cat: 'Suits', label: 'The Suit Edit', productId: 'classic-white-suit', featured: true },
  { cat: 'Dresses', label: 'Evening Dresses', productId: 'sky-slip-dress' },
  { cat: 'Blazers', label: 'Layering Blazers', productId: 'ivory-wrap-blazer' },
  { cat: 'Suits', label: 'Summer Linen Series', productId: 'sand-linen-suit' },
  { cat: 'Accessories', label: 'Pearl & Gold', productId: 'pearl-drop-earrings' },
]

const PROOF_IDS = ['printed-white-blazer', 'asymmetric-dress', 'ivory-wrap-blazer', 'sky-slip-dress']

export default function Home() {
  const [tab, setTab] = useState('All')
  const list = PRODUCTS.filter((p) => tab === 'All' || p.tags.includes(tab) || p.category === tab).slice(0, 6)
  const hero = getProduct('classic-white-suit')
  const stripLeft = getProduct('ivory-wrap-blazer')
  const stripMid = getProduct('sand-linen-suit')
  const promoLeft = getProduct('noir-tailored-suit')
  const promoRight = getProduct('printed-white-blazer')

  return (
    <>
      <section className="hero-bento">
        <div className="hero">
          <div className="hero-copy">
            <div>
              <h1>Unleash Your Style.<br />The New Doris Edit.</h1>
              <p>Discover timeless suits and fluid dresses crafted with effortless silhouettes for everyday polish.</p>
              <Link to="/shop" className="cta-pair">
                <span className="btn">Shop Now</span>
                <span className="cta-circle" aria-hidden="true"><ArrowUpRight width={18} height={18} /></span>
              </Link>
            </div>

            <div className="hero-proof">
              <div>
                <strong>12,000+</strong>
                <p>Real reviews from happy clients wearing our tailored suits and evening pieces.</p>
              </div>
              <div className="avatars" aria-hidden="true">
                {PROOF_IDS.map((id) => {
                  const p = getProduct(id)
                  return p ? <img key={id} src={p.image} alt="" /> : null
                })}
              </div>
            </div>
          </div>

          <div className="hero-art">
            <ProductArt product={hero} />
          </div>
        </div>

        <div className="hero-strip">
          <Link to={`/product/${stripLeft.id}`} className="strip-photo">
            <ProductArt product={stripLeft} />
          </Link>
          <Link to={`/product/${stripMid.id}`} className="strip-photo">
            <ProductArt product={stripMid} />
          </Link>
          <div className="strip-cta">
            <h3>Models wearing<br />full outfits</h3>
            <Link to="/shop" className="btn btn-sm">Explore more</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Our Category List</h2>
          <Link to="/shop" className="link">Browse all</Link>
        </div>
        <div className="cat-grid">
          {CATEGORY_CARDS.map(({ cat, title, productId }) => {
            const p = getProduct(productId)
            const count = PRODUCTS.filter((item) => item.category === cat).length
            return (
              <Link key={cat} to={`/shop?cat=${encodeURIComponent(cat)}`} className="cat-card">
                <ProductArt product={p} />
                <div className="cat-overlay">
                  <strong>{title}</strong>
                  <span>{count} {count === 1 ? 'item' : 'items'}</span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head centered">
          <div>
            <h2>Our Products</h2>
            <p className="muted">Recently added pieces from the new edit</p>
          </div>
        </div>
        <div className="chips centered" role="tablist">
          {CATEGORIES.map((c) => (
            <button key={c} role="tab" aria-selected={tab === c} className={`chip ${tab === c ? 'active' : ''}`} onClick={() => setTab(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="grid">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
          {list.length === 0 && <p className="muted">Nothing here yet.</p>}
        </div>
      </section>

      <section className="promo">
        <div className="promo-media left"><ProductArt product={promoLeft} /></div>
        <div className="promo-copy">
          <span className="eyebrow">Season offer</span>
          <h2>Get 50% Off</h2>
          <p>On selected tailored pieces from the winter edit.</p>
          <Link to="/shop?cat=Blazers" className="cta-pair">
            <span className="btn">Shop Now</span>
            <span className="cta-circle" aria-hidden="true"><ArrowUpRight width={18} height={18} /></span>
          </Link>
        </div>
        <div className="promo-media right"><ProductArt product={promoRight} /></div>
      </section>

      <section className="section">
        <div className="section-head centered">
          <div>
            <h2>Our Featured Collections</h2>
            <p className="muted">Curated silhouettes across tailoring, dresses, and accessories</p>
          </div>
        </div>
        <div className="collections">
          {COLLECTION_CARDS.map(({ cat, label, productId, featured }) => {
            const p = getProduct(productId)
            return (
              <Link
                key={label}
                to={`/shop?cat=${encodeURIComponent(cat)}`}
                className={`collection ${featured ? 'featured' : ''}`}
              >
                <ProductArt product={p} />
                <div className="collection-bar">
                  <span className="collection-pill">{label}</span>
                  <span className="collection-arrow" aria-hidden="true"><ArrowUpRight width={16} height={16} /></span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </>
  )
}
