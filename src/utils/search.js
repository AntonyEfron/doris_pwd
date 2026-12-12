/**
 * Shared client-side product, category, and keyword search helpers.
 */

export function matchesCategory(product, category = 'All') {
  if (!category || category === 'All') return true
  const catLower = category.toLowerCase()
  return (
    product.category === category ||
    (product.categorySlug && product.categorySlug.toLowerCase() === catLower) ||
    (Array.isArray(product.tags) &&
      product.tags.some((t) => String(t).toLowerCase() === catLower))
  )
}

export function tokenizeQuery(query) {
  return String(query || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
}

function getSearchableText(product) {
  const optionValues = Array.isArray(product.options)
    ? product.options.flatMap((o) => o?.values || [])
    : []
  const parts = [
    product.name,
    product.category,
    product.categorySlug,
    product.brand,
    ...(Array.isArray(product.tags) ? product.tags : []),
    ...optionValues,
    product.shortDescription,
    product.description,
  ]
  return parts.filter(Boolean).join(' ').toLowerCase()
}

export function matchesSearchQuery(product, query) {
  const tokens = tokenizeQuery(query)
  if (tokens.length === 0) return true
  const haystack = getSearchableText(product)
  return tokens.every((token) => haystack.includes(token))
}

function scoreProduct(product, tokens) {
  if (tokens.length === 0) return product.isFeatured ? 2 : 1
  const name = (product.name || '').toLowerCase()
  const category = (product.category || '').toLowerCase()
  const brand = (product.brand || '').toLowerCase()
  const tags = Array.isArray(product.tags)
    ? product.tags.map((t) => String(t).toLowerCase())
    : []

  let score = 0
  const joined = tokens.join(' ')
  if (name === joined) score += 100
  else if (name.startsWith(joined)) score += 60
  else if (name.includes(joined)) score += 40

  for (const token of tokens) {
    if (name.includes(token)) score += 20
    if (category.includes(token)) score += 14
    if (tags.some((t) => t.includes(token))) score += 12
    if (brand.includes(token)) score += 8
  }

  if (product.isFeatured) score += 2
  score += Math.min(Number(product.rating || 0), 5) * 0.5
  return score
}

function extractKeywordPool(products) {
  const counts = new Map()
  const addKeyword = (raw, weight = 1) => {
    const clean = String(raw || '').trim()
    if (clean.length < 2) return
    const key = clean.toLowerCase()
    const existing = counts.get(key)
    if (existing) {
      existing.count += weight
    } else {
      counts.set(key, { label: clean, key, count: weight })
    }
  }

  for (const p of products) {
    if (Array.isArray(p.tags)) {
      for (const tag of p.tags) addKeyword(tag, 3)
    }
    if (p.brand && p.brand.toLowerCase() !== 'doris') {
      addKeyword(p.brand, 2)
    }
    if (Array.isArray(p.options)) {
      for (const opt of p.options) {
        if (opt?.name?.toLowerCase() !== 'size' && Array.isArray(opt.values)) {
          for (const val of opt.values) addKeyword(val, 2)
        }
      }
    }
    const nameWords = String(p.name || '')
      .split(/[\s\-/,]+/)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
      .filter((w) => w.length >= 3)
    for (const word of nameWords) {
      addKeyword(word, 1)
    }
  }

  return Array.from(counts.values()).sort((a, b) => b.count - a.count)
}

export function getSearchSuggestions({
  products = [],
  categoryNames = [],
  query = '',
  selectedCategory = 'All',
}) {
  const tokens = tokenizeQuery(query)
  const cleanCategories = categoryNames.filter((c) => c && c !== 'All')

  // Matching categories
  const categories = cleanCategories
    .map((cat) => {
      const catLower = cat.toLowerCase()
      const count = products.filter((p) => matchesCategory(p, cat)).length
      const matched =
        tokens.length === 0 || tokens.every((t) => catLower.includes(t))
      return matched ? { name: cat, count } : null
    })
    .filter(Boolean)
    .slice(0, tokens.length === 0 ? 6 : 5)

  const scopedProducts = products.filter((p) =>
    matchesCategory(p, selectedCategory)
  )

  // Matching keywords from tags, attributes, and product titles
  const categoryKeySet = new Set(cleanCategories.map((c) => c.toLowerCase()))
  const keywordPool = extractKeywordPool(scopedProducts).filter(
    (item) => !categoryKeySet.has(item.key)
  )

  const keywords = keywordPool
    .filter((item) =>
      tokens.length === 0
        ? true
        : tokens.some((t) => item.key.includes(t))
    )
    .slice(0, 8)
    .map((item) => item.label)

  // Matching products (shown when user has typed a query)
  const matchedProducts =
    tokens.length === 0
      ? []
      : scopedProducts
          .filter((p) => matchesSearchQuery(p, query))
          .map((p) => ({ product: p, score: scoreProduct(p, tokens) }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map((entry) => entry.product)

  return {
    categories,
    keywords,
    products: matchedProducts,
  }
}
