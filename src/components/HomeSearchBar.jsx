import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CloseIcon, SearchIcon } from './Icons'
import ProductArt from './ProductArt'
import { useStore } from '../context/StoreContext'
import { getSearchSuggestions } from '../utils/search'

export default function HomeSearchBar({ open, onClose }) {
  const { audience, products, categoryNames, money } = useStore()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [dropdownOpen, setDropdownOpen] = useState(true)

  const inputRef = useRef(null)

  useEffect(() => {
    setSelectedCategory('All')
  }, [audience])

  useEffect(() => {
    if (!open) return
    setDropdownOpen(true)
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 30)
    return () => clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (dropdownOpen) {
          setDropdownOpen(false)
        } else {
          onClose?.()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, dropdownOpen, onClose])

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
    setDropdownOpen(false)
    onClose?.()
    navigate(search ? `/shop?${search}` : '/shop')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!query.trim() && selectedCategory === 'All') {
      inputRef.current?.focus()
      setDropdownOpen(true)
      return
    }
    navigateToShop(query, selectedCategory)
  }

  const handleKeywordClick = (keyword) => {
    setQuery(keyword)
    navigateToShop(keyword, selectedCategory)
  }

  const handleCategoryClick = (catName) => {
    setSelectedCategory(catName)
    navigateToShop(query, catName)
  }

  const handleClose = () => {
    setQuery('')
    setSelectedCategory('All')
    setDropdownOpen(false)
    onClose?.()
  }

  const hasQuery = query.trim().length > 0
  const hasAnySuggestion =
    suggestions.categories.length > 0 ||
    suggestions.keywords.length > 0 ||
    suggestions.products.length > 0

  return (
    <div className="home-search-panel">
      <form
        className="home-search-form"
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search products by category and keyword"
      >
        <label className="home-search-cat">
          <span className="sr-only">Category</span>
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value)
              setDropdownOpen(true)
            }}
            aria-label="Filter search by category"
          >
            {categoryNames.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>
        </label>

        <div className="home-search-input-wrap">
          <SearchIcon
            width={17}
            height={17}
            className="home-search-leading-icon"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value)
              setDropdownOpen(true)
            }}
            placeholder="Type a category or keyword (e.g. linen, suit, blazer)..."
            aria-label="Search by category or keyword"
            autoComplete="off"
          />
          {hasQuery && (
            <button
              type="button"
              className="home-search-clear"
              onClick={() => {
                setQuery('')
                setDropdownOpen(true)
                inputRef.current?.focus()
              }}
              aria-label="Clear search query"
            >
              <CloseIcon width={14} height={14} />
            </button>
          )}
        </div>

        <button type="submit" className="btn btn-sm home-search-submit">
          Search
        </button>
        <button
          type="button"
          className="icon-btn home-search-close"
          onClick={handleClose}
          aria-label="Close search bar"
          title="Close search"
        >
          <CloseIcon width={16} height={16} />
        </button>
      </form>

      {dropdownOpen && (
        <div className="home-search-dropdown" role="region" aria-label="Search suggestions">
          {!hasAnySuggestion ? (
            <div className="home-search-empty">
              <p className="muted">
                No matching categories, keywords, or pieces for &ldquo;{query.trim()}&rdquo;.
              </p>
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  className="chip"
                  onClick={() => setSelectedCategory('All')}
                >
                  Search in All Categories
                </button>
              )}
            </div>
          ) : (
            <>
              {suggestions.categories.length > 0 && (
                <div className="home-search-group">
                  <span className="home-search-label">
                    {hasQuery ? 'Matching Categories' : 'Categories'}
                  </span>
                  <div className="home-search-chips">
                    {suggestions.categories.map(({ name, count }) => (
                      <button
                        key={name}
                        type="button"
                        className={`home-suggest-chip cat ${selectedCategory === name ? 'active' : ''}`}
                        onClick={() => handleCategoryClick(name)}
                      >
                        <span>{name}</span>
                        <small>{count}</small>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {suggestions.keywords.length > 0 && (
                <div className="home-search-group">
                  <span className="home-search-label">
                    {hasQuery ? 'Suggested Keywords' : 'Popular Keywords'}
                  </span>
                  <div className="home-search-chips">
                    {suggestions.keywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        className="home-suggest-chip"
                        onClick={() => handleKeywordClick(kw)}
                      >
                        <SearchIcon width={12} height={12} aria-hidden="true" />
                        <span>{kw}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {suggestions.products.length > 0 && (
                <div className="home-search-group">
                  <div className="home-search-group-head">
                    <span className="home-search-label">Matching Pieces</span>
                    <button
                      type="button"
                      className="link home-search-view-all"
                      onClick={() => navigateToShop(query, selectedCategory)}
                    >
                      View all results
                    </button>
                  </div>
                  <div className="home-search-results">
                    {suggestions.products.map((product) => (
                      <Link
                        key={product.id}
                        to={`/product/${product.id}`}
                        className="home-search-item"
                        onClick={() => {
                          setDropdownOpen(false)
                          onClose?.()
                        }}
                      >
                        <div className="home-search-thumb">
                          <ProductArt product={product} />
                        </div>
                        <div className="home-search-item-meta">
                          <strong>{product.name}</strong>
                          <span>{product.category}</span>
                        </div>
                        <span className="home-search-item-price">
                          {money(product.price)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
