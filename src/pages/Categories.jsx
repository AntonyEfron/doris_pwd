import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronRight, SearchIcon } from '../components/Icons'
import { useStore } from '../context/StoreContext'
import { usePageMeta } from '../utils/seo'

const isPngUrl = (url) => Boolean(url && /\.png(\?|$)/i.test(url))

export default function Categories() {
  const {
    audience,
    setAudience,
    categoryTree,
    topCategoryNames,
    products,
    catalogLive,
    matchesCategorySelection,
  } = useStore()

  const [activeParent, setActiveParent] = useState('')
  const [query, setQuery] = useState('')

  usePageMeta({
    title: `${audience === 'men' ? "Men's" : "Women's"} Categories — Doris | Kaloor, Kochi`,
    description: `Browse all ${audience === 'men' ? "men's" : "women's"} categories and subcategories at Doris: ethnic wear, western wear, footwear, bags & accessories.`,
    path: '/categories',
  })

  const groups = useMemo(() => {
    if (!catalogLive || categoryTree.length === 0) {
      return topCategoryNames
        .filter((name) => name !== 'All' && name !== 'New In')
        .map((name) => {
          const matching = products.filter((p) => matchesCategorySelection(p, name))
          return {
            _id: name,
            name,
            image: matching[0]?.image || '',
            description: '',
            totalCount: matching.length,
            children: [],
          }
        })
    }

    return categoryTree.map((parent) => {
      const parentMatching = products.filter((p) => matchesCategorySelection(p, parent.name))
      const childrenWithCounts = (parent.children || []).map((child) => ({
        ...child,
        count: products.filter((p) => matchesCategorySelection(p, child.name)).length,
      }))
      return {
        ...parent,
        totalCount: parentMatching.length,
        children: childrenWithCounts,
      }
    })
  }, [catalogLive, categoryTree, topCategoryNames, products, matchesCategorySelection])

  useEffect(() => {
    if (groups.length > 0 && !groups.some((g) => g.name === activeParent)) {
      setActiveParent(groups[0].name)
    }
  }, [groups, activeParent])

  useEffect(() => {
    setQuery('')
    if (groups.length > 0) setActiveParent(groups[0].name)
  }, [audience]) // eslint-disable-line react-hooks/exhaustive-deps

  const trimmedQuery = query.trim().toLowerCase()

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return []
    const hits = []
    for (const g of groups) {
      if (g.name.toLowerCase().includes(trimmedQuery)) {
        hits.push({
          _id: `parent-${g._id}`,
          name: `All ${g.name}`,
          target: g.name,
          image: g.image,
          count: g.totalCount,
          parentName: 'Top Category',
        })
      }
      for (const sub of g.children) {
        if (sub.name.toLowerCase().includes(trimmedQuery)) {
          hits.push({
            _id: sub._id,
            name: sub.name,
            target: sub.name,
            image: sub.image || g.image,
            count: sub.count,
            parentName: g.name,
          })
        }
      }
    }
    return hits
  }, [groups, trimmedQuery])

  const currentGroup = groups.find((g) => g.name === activeParent) || groups[0]

  return (
    <section className="section cats-page">
      <div className="cats-topbar">
        <div>
          <span className="eyebrow">Atelier Directory</span>
          <h1>{audience === 'men' ? "Men's Categories" : "Women's Categories"}</h1>
        </div>

        <div className="cats-head-actions">
          <div className="cats-search">
            <SearchIcon width={15} height={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search kurtis, jeans, sandals…"
              aria-label="Search categories"
            />
            {query && (
              <button
                type="button"
                className="cats-search-clear"
                aria-label="Clear category search"
                onClick={() => setQuery('')}
              >
                ×
              </button>
            )}
          </div>

          <div className="audience-switch" role="tablist" aria-label="Switch Women or Men categories">
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'women'}
              className={`audience-btn ${audience === 'women' ? 'active' : ''}`}
              onClick={() => setAudience('women')}
            >
              Women
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'men'}
              className={`audience-btn ${audience === 'men' ? 'active' : ''}`}
              onClick={() => setAudience('men')}
            >
              Men
            </button>
          </div>
        </div>
      </div>

      {trimmedQuery ? (
        <div className="cats-panel cats-search-panel">
          <div className="cats-panel-head">
            <div>
              <h2>Matches for &ldquo;{query.trim()}&rdquo;</h2>
              <p className="muted">
                {searchResults.length} {searchResults.length === 1 ? 'category' : 'categories'} found
              </p>
            </div>
            <button type="button" className="chip" onClick={() => setQuery('')}>
              Back to categories
            </button>
          </div>

          {searchResults.length > 0 ? (
            <div className="cats-tile-grid">
              {searchResults.map((item) => (
                <Link
                  key={item._id}
                  to={`/shop?cat=${encodeURIComponent(item.target)}`}
                  className="cats-tile"
                >
                  <div className={`cats-tile-media ${isPngUrl(item.image) ? 'is-png' : ''}`}>
                    {item.image ? (
                      <img src={item.image} alt={item.name} loading="lazy" />
                    ) : (
                      <span className="cats-tile-fallback">{item.name.slice(0, 2)}</span>
                    )}
                  </div>
                  <div className="cats-tile-body">
                    <strong>{item.name}</strong>
                    <span className="muted">{item.parentName}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="shop-empty">
              <p className="muted">No categories matched &ldquo;{query.trim()}&rdquo;.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="cats-workbench">
          <aside className="cats-rail" role="tablist" aria-label="Top categories" aria-orientation="vertical">
            {groups.map((g) => {
              const isActive = currentGroup?.name === g.name
              return (
                <button
                  key={g._id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`cats-rail-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveParent(g.name)}
                >
                  <div className={`cats-rail-media ${isPngUrl(g.image) ? 'is-png' : ''}`}>
                    {g.image ? (
                      <img src={g.image} alt="" loading="lazy" />
                    ) : (
                      <span className="cats-rail-fallback">{g.name.slice(0, 2)}</span>
                    )}
                  </div>
                  <div className="cats-rail-text">
                    <strong>{g.name}</strong>
                  </div>
                  <ChevronRight className="cats-rail-chevron" width={15} height={15} aria-hidden="true" />
                </button>
              )
            })}
          </aside>

          {currentGroup && (
            <div className="cats-panel" role="tabpanel" aria-label={currentGroup.name}>
              <div className="cats-panel-head">
                <div className="cats-panel-title">
                  <h2>{currentGroup.name}</h2>
                </div>
                <Link
                  to={`/shop?cat=${encodeURIComponent(currentGroup.name)}`}
                  className="cats-view-all"
                >
                  <span>View all{currentGroup.totalCount > 0 ? ` (${currentGroup.totalCount})` : ''}</span>
                  <ArrowUpRight width={13} height={13} />
                </Link>
              </div>

              {currentGroup.children.length > 0 ? (
                <div className="cats-tile-grid">
                  {currentGroup.children.map((sub) => {
                    const img = sub.image || currentGroup.image
                    return (
                      <Link
                        key={sub._id}
                        to={`/shop?cat=${encodeURIComponent(sub.name)}`}
                        className="cats-tile"
                      >
                        <div className={`cats-tile-media ${isPngUrl(img) ? 'is-png' : ''}`}>
                          {img ? (
                            <img src={img} alt={sub.name} loading="lazy" />
                          ) : (
                            <span className="cats-tile-fallback">{sub.name.slice(0, 2)}</span>
                          )}
                        </div>
                        <div className="cats-tile-body">
                          <strong>{sub.name}</strong>
                          <span className="muted">
                            {sub.count > 0
                              ? `${sub.count} ${sub.count === 1 ? 'piece' : 'pieces'}`
                              : 'Shop ↗'}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              ) : (
                <div className="cats-empty-sub">
                  <p className="muted">Browse every piece in {currentGroup.name}.</p>
                  <Link
                    to={`/shop?cat=${encodeURIComponent(currentGroup.name)}`}
                    className="btn btn-sm"
                  >
                    Open {currentGroup.name} ↗
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
