import { Link } from 'react-router-dom'
import { useState } from 'react'
import ProductCard from '../components/ProductCard'
import ProductArt from '../components/ProductArt'
import { ArrowUpRight } from '../components/Icons'
import { CATEGORIES, PRODUCTS, getProduct } from '../data'

export default function Home() {
  const [tab, setTab] = useState('All')
  const list = PRODUCTS.filter((p) => tab === 'All' || p.tags.includes(tab) || p.category === tab).slice(0, 6)
  const hero = getProduct('classic-white-suit')

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>The New Edit</h1>
          <p>Explore timeless suits and elegant dresses.</p>
          <Link to="/shop" className="btn">
            Explore <ArrowUpRight width={18} height={18} />
          </Link>
        </div>
        <div className="hero-art"><ProductArt product={hero} /></div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Trending Now</h2>
          <Link to="/shop" className="link">View all</Link>
        </div>
        <div className="chips" role="tablist">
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
        <div>
          <span className="eyebrow">Season offer</span>
          <h2>Get 50% Off</h2>
          <p>On selected pieces from the winter edit.</p>
          <Link to="/shop?cat=Blazers" className="btn">Shop Now <ArrowUpRight width={18} height={18} /></Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Featured Collections</h2></div>
        <div className="collections">
          {[
            ['Suits', 'The Suit Edit', 'suit'],
            ['Dresses', 'Evening Dresses', 'dress'],
            ['Blazers', 'Layering Blazers', 'blazer'],
          ].map(([cat, label]) => {
            const p = PRODUCTS.find((x) => x.category === cat)
            return (
              <Link key={cat} to={`/shop?cat=${cat}`} className="collection">
                <ProductArt product={p} />
                <span>{label}<ArrowUpRight width={16} height={16} /></span>
              </Link>
            )
          })}
        </div>
      </section>
    </>
  )
}
