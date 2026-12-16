import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { CloseIcon, FilterIcon } from '../components/Icons'
import { useStore } from '../context/StoreContext'
import { ProductGridSkeleton } from '../components/Skeletons'
import { matchesSearchQuery } from '../utils/search'
import { usePageMeta } from '../utils/seo'

const PAGE_SIZE = 12

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'low', label: 'Price: Low to High' },
  { value: 'high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
]

export default function Shop() {
  const {
    audience,
    products,
    categories,
    categoryTree,
    categoryNames,
    topCategoryNames,
    matchesCategorySelection,
    catalogLoading,
    catalogLive,
  } = useStore()
  const [params, setParams] = useSearchParams()
  const [filterOpen, setFilterOpen] = useState(false)

  const rawCat = params.get('cat') || 'All'
  const cat = categoryNames.includes(rawCat) ? rawCat : 'All'
  const rawQuery = params.get('q') || ''
  const q = rawQuery.trim().toLowerCase()
  const sort = params.get('sort') || 'featured'
  const minPrice = params.get('min') || ''
  const maxPrice = params.get('max') || ''
  const inStockOnly = params.get('stock') === '1'
  const rawPage = Number.parseInt(params.get('page') || '1', 10)

  const activeParent = categoryTree.find(
    (parent) =>
      parent.name === cat ||
      (parent.children || []).some((child) => child.name === cat)
  )
  const visibleTopCategories = topCategoryNames.filter(
    (c) =>
      c === 'All' ||
      c === cat ||
      (activeParent && activeParent.name === c) ||
      products.some((p) => matchesCategorySelection(p, c))
  )
  const subChips = (activeParent?.children || []).filter(
    (sub) => sub.name === cat || products.some((p) => matchesCategorySelection(p, sub.name))
  )

  const minVal = minPrice !== '' ? Number(minPrice) : null
  const maxVal = maxPrice !== '' ? Number(maxPrice) : null

  let list = products.filter((p) => {
    const matchesCat = matchesCategorySelection(p, cat)
    const matchesQuery = matchesSearchQuery(p, rawQuery)
    const matchesMin = minVal === null || Number.isNaN(minVal) || p.price >= minVal
    const matchesMax = maxVal === null || Number.isNaN(maxVal) || p.price <= maxVal
    const matchesStock = !inStockOnly || p.inStock
    return matchesCat && matchesQuery && matchesMin && matchesMax && matchesStock
  })

  if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price)
  if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price)
  if (sort === 'rating') list = [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0))

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const currentPage = Number.isNaN(rawPage) ? 1 : Math.min(Math.max(1, rawPage), totalPages)
  const startIdx = (currentPage - 1) * PAGE_SIZE
  const pagedList = list.slice(startIdx, startIdx + PAGE_SIZE)

  useEffect(() => {
    if (!filterOpen) return
    const onKey = (e) => e.key === 'Escape' && setFilterOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [filterOpen])

  const updateParam = (k, v, resetPage = true) => {
    const n = new URLSearchParams(params)
    const isDefault =
      !v ||
      (k === 'cat' && v === 'All') ||
      (k === 'sort' && v === 'featured') ||
      (k === 'page' && String(v) === '1')
    if (isDefault) n.delete(k)
    else n.set(k, String(v))
    if (resetPage && k !== 'page') n.delete('page')
    setParams(n)
  }

  const goToPage = (nextPage) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages)
    updateParam('page', clamped, false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearAll = () => {
    const n = new URLSearchParams()
    if (params.get('q')) n.set('q', params.get('q'))
    setParams(n)
  }

  const activeFilterCount =
    (cat !== 'All' ? 1 : 0) +
    (sort !== 'featured' ? 1 : 0) +
    (minPrice !== '' || maxPrice !== '' ? 1 : 0) +
    (inStockOnly ? 1 : 0)

  const pageNumbers = []
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) {
      pageNumbers.push(i)
    } else if (pageNumbers[pageNumbers.length - 1] !== '...') {
      pageNumbers.push('...')
    }
  }

  const contextLabel = audience === 'men' ? 'Men' : 'Women'

  usePageMeta({
    title: q
      ? `Search "${rawQuery}" (${contextLabel}) — Doris`
      : cat !== 'All'
        ? `${contextLabel} ${cat} — Doris | Kaloor, Kochi`
        : `Shop ${contextLabel}'s Collection — Doris | Kaloor, Kochi`,
    description: `Browse ${contextLabel.toLowerCase()}'s ${cat === 'All' ? 'suits, dresses, blazers & accessories' : cat.toLowerCase()} at Doris Women's Clothing Store by Sabi Christy, Kaloor, Kochi.`,
    path: cat !== 'All' ? `/shop?cat=${encodeURIComponent(cat)}` : '/shop',
    noindex: Boolean(q),
  })

  return (
    <section className="section">
      <div className="section-head">
        <h2>
          {q
            ? `Results for “${rawQuery}” (${contextLabel})`
            : cat === 'All'
              ? `Shop ${contextLabel}`
              : `${contextLabel} · ${cat}`}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {q && (
            <button
              type="button"
              className="chip"
              onClick={() => updateParam('q', '')}
            >
              Clear search ×
            </button>
          )}
          <span className="muted shop-count">
            {list.length} {list.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      <div className="chips">
        {visibleTopCategories.map((c) => {
          const isActive = cat === c || (activeParent && activeParent.name === c)
          return (
            <button
              key={c}
              className={`chip ${isActive ? 'active' : ''}`}
              onClick={() => updateParam('cat', c)}
            >
              {c}
            </button>
          )
        })}
        <Link to="/categories" className="chip">
          All Categories ↗
        </Link>
      </div>

      {subChips.length > 0 && (
        <div className="chips subcat-chips" aria-label={`${activeParent.name} subcategories`}>
          <button
            className={`chip ${cat === activeParent.name ? 'active' : ''}`}
            onClick={() => updateParam('cat', activeParent.name)}
          >
            All {activeParent.name}
          </button>
          {subChips.map((sub) => (
            <button
              key={sub._id}
              className={`chip ${cat === sub.name ? 'active' : ''}`}
              onClick={() => updateParam('cat', sub.name)}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      <div className="shop-toolbar">
        <select
          className="select"
          aria-label="Sort products"
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <div className="shop-toolbar-actions">
          <button
            type="button"
            className="chip"
            onClick={() => setFilterOpen(true)}
          >
            <FilterIcon width={14} height={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>
      </div>

      {catalogLoading && (!catalogLive || products.length === 0) ? (
        <ProductGridSkeleton count={6} />
      ) : (
        <div className="grid">
          {pagedList.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}

      {!catalogLoading && list.length === 0 && (
        <div className="shop-empty">
          <p className="muted">No {audience === 'men' ? "men's" : "women's"} pieces match your filters.</p>
          {activeFilterCount > 0 && (
            <button type="button" className="btn btn-sm" onClick={clearAll}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="pagination" aria-label="Pagination">
          <button
            type="button"
            className="page-btn"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
          >
            Prev
          </button>
          <div className="page-numbers">
            {pageNumbers.map((item, idx) =>
              item === '...' ? (
                <span key={`ellipsis-${idx}`} className="page-ellipsis">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`page-btn ${item === currentPage ? 'active' : ''}`}
                  aria-current={item === currentPage ? 'page' : undefined}
                  onClick={() => goToPage(item)}
                >
                  {item}
                </button>
              )
            )}
          </div>
          <button
            type="button"
            className="page-btn"
            disabled={currentPage >= totalPages}
            onClick={() => goToPage(currentPage + 1)}
          >
            Next
          </button>
        </nav>
      )}

      <button
        type="button"
        className="floating-filter-btn"
        onClick={() => setFilterOpen(true)}
        aria-label="Filter and sort products"
      >
        <FilterIcon width={18} height={18} />
        <span>Filter &amp; Sort</span>
        {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
      </button>

      <div className={`scrim ${filterOpen ? 'show' : ''}`} onClick={() => setFilterOpen(false)} />
      <aside
        className={`drawer filter-drawer ${filterOpen ? 'open' : ''}`}
        aria-hidden={!filterOpen}
        aria-label="Filter and sort"
      >
        <div className="drawer-head">
          <h2>Filter &amp; Sort</h2>
          <button className="icon-btn" aria-label="Close filters" onClick={() => setFilterOpen(false)}>
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <div className="filter-body">
          <div className="filter-group">
            <h3>Sort by</h3>
            <div className="filter-options">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`chip ${sort === opt.value ? 'active' : ''}`}
                  onClick={() => updateParam('sort', opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <h3>Category</h3>
            <div className="filter-options">
              {categoryNames.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip ${cat === c ? 'active' : ''}`}
                  onClick={() => updateParam('cat', c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <h3>Price range</h3>
            <div className="price-inputs">
              <label className="price-field">
                <span>Min</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={minPrice}
                  onChange={(e) => updateParam('min', e.target.value)}
                />
              </label>
              <label className="price-field">
                <span>Max</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={maxPrice}
                  onChange={(e) => updateParam('max', e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="filter-group">
            <label className="stock-toggle">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => updateParam('stock', e.target.checked ? '1' : '')}
              />
              <span>In stock only</span>
            </label>
          </div>
        </div>

        <div className="drawer-foot filter-foot">
          <button
            type="button"
            className="btn-ghost"
            onClick={clearAll}
            disabled={activeFilterCount === 0}
          >
            Clear all
          </button>
          <button type="button" className="btn wide" onClick={() => setFilterOpen(false)}>
            Show {list.length} {list.length === 1 ? 'item' : 'items'}
          </button>
        </div>
      </aside>
    </section>
  )
}
