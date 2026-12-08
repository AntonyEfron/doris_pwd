import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useStore } from '../context/StoreContext'

export default function Shop() {
  const { audience, products, categoryNames, catalogLoading } = useStore()
  const [params, setParams] = useSearchParams()
  const rawCat = params.get('cat') || 'All'
  const cat = categoryNames.includes(rawCat) ? rawCat : 'All'
  const q = (params.get('q') || '').toLowerCase()
  const sort = params.get('sort') || 'featured'

  let list = products.filter(
    (p) =>
      (cat === 'All' ||
        p.category === cat ||
        p.categorySlug === cat.toLowerCase() ||
        p.tags.includes(cat) ||
        p.tags.includes(cat.toLowerCase())) &&
      (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
  )
  if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price)
  if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price)

  const set = (k, v) => {
    const n = new URLSearchParams(params)
    v && v !== 'All' && v !== 'featured' ? n.set(k, v) : n.delete(k)
    setParams(n)
  }

  const contextLabel = audience === 'men' ? 'Men' : 'Women'

  return (
    <section className="section">
      <div className="section-head">
        <h2>
          {q
            ? `Results for “${params.get('q')}” (${contextLabel})`
            : cat === 'All'
              ? `Shop ${contextLabel}`
              : `${contextLabel} · ${cat}`}
        </h2>
        <select className="select" value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort">
          <option value="featured">Featured</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>
      <div className="chips">
        {categoryNames.map((c) => (
          <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => set('cat', c)}>{c}</button>
        ))}
      </div>
      {catalogLoading && products.length === 0 ? (
        <p className="muted">Loading catalog...</p>
      ) : (
        <div className="grid">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
      {!catalogLoading && list.length === 0 && (
        <p className="muted">No {audience === 'men' ? "men's" : "women's"} pieces match your search.</p>
      )}
    </section>
  )
}
