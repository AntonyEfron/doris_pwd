import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, CloseIcon, SearchIcon } from './Icons'
import ProductArt from './ProductArt'
import { useStore } from '../context/StoreContext'
import { getSearchSuggestions } from '../utils/search'

export default function HomeSearchBar({ open, onClose }) {
  const { audience, products, categoryNames, money } = useStore()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')

  const inputRef = useRef(null)

  useEffect(() => {
    setSelectedCategory('All')
  }, [audience])

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 40)
    return () => clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const suggestions = useMemo(
    () =>
      getSearchSuggestions({
        products,
        categoryNames,
        query,
        selectedCategory,
      }),
    [products, categoryNames, query, selectedCategory]
  )

  if (!open) return null

  const navigateToShop = (nextQuery, nextCat) => {
    const params = new URLSearchParams()
    const cleanQ = String(nextQuery || '').trim()
    if (nextCat && nextCat !== 'All') params.set('cat', nextCat)
    if (cleanQ) params.set('q', cleanQ)
    const search = params.toString()
    onClose?.()
    navigate(search ? `/shop?${search}` : '/shop')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!query.trim() && selectedCategory === 'All') {
      inputRef.current?.focus()
      return
    }
    navigateToShop(query, selectedCategory)
  }

  const handleKeywordClick = (keyword) => {
    setQuery(keyword)
    navigateToShop(keyword, selectedCategory)
  }

  const handleClose = () => {
    setQuery('')
    setSelectedCategory('All')
    onClose?.()
  }

  const hasQuery = query.trim().length > 0
  const hasAnySuggestion =
    suggestions.categories.length > 0 ||
    suggestions.keywords.length > 0 ||
    suggestions.products.length > 0

  return (
    <div
      className="search-studio"
      role="dialog"
      aria-modal="true"
      aria-label="Search Doris catalog"
    >
      <div className="search-studio-inner">
        <div className="search-studio-top">
          <span className="eyebrow">
            Search · {audience === 'men' ? "Men's Collection" : "Women's Collection"}
          </span>
          <button
            type="button"
            className="search-studio-close"
            onClick={handleClose}
            aria-label="Close search"
          >
            <span>Close</span>
            <CloseIcon width={16} height={16} />
          </button>
        </div>

        <form className="search-studio-form" onSubmit={handleSubmit} role="search">
          <SearchIcon width={19} height={19} className="search-studio-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search suits, blazers, linen dresses..."
            aria-label="Search by category or keyword"
            autoComplete="off"
          />
          {hasQuery && (
            <button
              type="button"
              className="search-studio-clear"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
            >
              Clear
            </button>
          )}
        </form>

        <div className="search-studio-scopes" role="tablist" aria-label="Scope search by category">
          {categoryNames.map((catName) => (
            <button
              key={catName}
              type="button"
              role="tab"
              aria-selected={selectedCategory === catName}
              className={`chip ${selectedCategory === catName ? 'active' : ''}`}
              onClick={() => setSelectedCategory(catName)}
            >
              {catName}
            </button>
          ))}
        </div>

        <div className="search-studio-body">
          {!hasAnySuggestion ? (
            <div className="search-studio-empty">
              <p className="muted">
                No matching pieces found for &ldquo;{query.trim()}&rdquo;.
              </p>
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setSelectedCategory('All')}
                >
                  Search across All Categories
                </button>
              )}
            </div>
          ) : (
            <>
              {suggestions.keywords.length > 0 && (
                <div className="search-studio-section">
                  <span className="search-studio-label">
                    {hasQuery ? 'Suggested Keywords' : 'Trending Searches'}
                  </span>
                  <div className="search-studio-tags">
                    {suggestions.keywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        className="search-tag-pill"
                        onClick={() => handleKeywordClick(kw)}
                      >
                        <span>{kw}</span>
                        <ArrowUpRight width={13} height={13} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {suggestions.products.length > 0 && (
                <div className="search-studio-section">
                  <div className="search-studio-head">
                    <span className="search-studio-label">
                      {hasQuery ? 'Matching Pieces' : 'Curated Pieces'}
                    </span>
                    <button
                      type="button"
                      className="link"
                      onClick={() => navigateToShop(query, selectedCategory)}
                    >
                      View all ↗
                    </button>
                  </div>
                  <div className="search-studio-grid">
                    {suggestions.products.map((product) => (
                      <Link
                        key={product.id}
                        to={`/product/${product.id}`}
                        className="search-studio-card"
                        onClick={handleClose}
                      >
                        <div className="search-studio-thumb">
                          <ProductArt product={product} />
                        </div>
                        <span className="card-cat">{product.category}</span>
                        <strong className="search-studio-card-title">{product.name}</strong>
                        <span className="card-price">{money(product.price, product.currency)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {(hasQuery || selectedCategory !== 'All') && (
          <div className="search-studio-foot">
            <button
              type="button"
              className="btn wide"
              onClick={() => navigateToShop(query, selectedCategory)}
            >
              <span>
                {hasQuery
                  ? `View results for “${query.trim()}”`
                  : `Browse ${selectedCategory}`}
              </span>
              <ArrowUpRight width={16} height={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
