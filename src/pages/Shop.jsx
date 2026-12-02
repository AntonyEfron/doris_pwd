import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { CATEGORIES, PRODUCTS } from '../data'

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const cat = params.get('cat') || 'All'
  const q = (params.get('q') || '').toLowerCase()
  const sort = params.get('sort') || 'featured'

  let list = PRODUCTS.filter(
    (p) =>
      (cat === 'All' || p.category === cat || p.tags.includes(cat)) &&
      (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
  )
  if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price)
  if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price)

  const set = (k, v) => {
    const n = new URLSearchParams(params)
    v && v !== 'All' && v !== 'featured' ? n.set(k, v) : n.delete(k)
    setParams(n)
  }

  return (
    <section className="section">
      <div className="section-head">
        <h2>{q ? `Results for “${params.get('q')}”` : cat === 'All' ? 'Shop All' : cat}</h2>
        <select className="select" value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort">
          <option value="featured">Featured</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>
      <div className="chips">
        {CATEGORIES.map((c) => (
          <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => set('cat', c)}>{c}</button>
        ))}
      </div>
      <div className="grid">
        {list.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {list.length === 0 && <p className="muted">No pieces match your search.</p>}
    </section>
  )
}
