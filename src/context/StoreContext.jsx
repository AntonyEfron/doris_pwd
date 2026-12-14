import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { apiFetch } from '../api/client'
import { formatMoney, normalizeCategory, normalizeProduct } from '../api/catalog'
import {
  CATEGORIES as FALLBACK_CATEGORIES,
  FALLBACK_CATEGORY_AUDIENCE,
  PRODUCTS as FALLBACK_PRODUCTS,
} from '../data'

const StoreContext = createContext(null)

const isMongoId = (val) => /^[a-f\d]{24}$/i.test(String(val || ''))

function usePersisted(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage unavailable */
    }
  }, [key, value])
  return [value, setValue]
}

const STATIC_PRODUCTS = FALLBACK_PRODUCTS.map((p) => ({
  ...p,
  _id: p.id,
  slug: p.id,
  currency: 'INR',
  basePrice: p.price,
  salePrice: null,
  hasVariants: false,
  options: [],
  variants: [],
  inStock: true,
}))

export function StoreProvider({ children }) {
  const [audience, setAudienceState] = usePersisted('doris-audience', 'women') // 'women' | 'men'
  const [cart, setCart] = usePersisted('doris-cart', []) // [{id,productId,size,variantId,unitPrice,qty}]
  const [wishlist, setWishlist] = usePersisted('doris-wishlist', []) // [id]
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef(null)

  const [allProducts, setAllProducts] = useState(STATIC_PRODUCTS)
  const [allCategories, setAllCategories] = useState([])
  const [heroBanners, setHeroBanners] = useState([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogLive, setCatalogLive] = useState(false)

  useEffect(() => {
    const validAudience = audience === 'men' ? 'men' : 'women'
    document.documentElement.setAttribute('data-theme', validAudience)
  }, [audience])

  const setAudience = useCallback(
    (next) => {
      const normalized = next === 'men' ? 'men' : 'women'
      setAudienceState(normalized)
      document.documentElement.setAttribute('data-theme', normalized)
    },
    [setAudienceState]
  )

  const toggleAudience = useCallback(() => {
    setAudience(audience === 'men' ? 'women' : 'men')
  }, [audience, setAudience])

  const flash = useCallback((msg) => {
    setToast(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(''), 2600)
  }, [])

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true)
    try {
      const [catRes, prodRes, bannerRes] = await Promise.all([
        apiFetch('/categories?isActive=true&limit=100'),
        apiFetch('/products?limit=100'),
        apiFetch('/banners?activeOnly=true&position=hero&limit=6').catch(() => null),
      ])
      const liveCats = Array.isArray(catRes?.data)
        ? catRes.data.map(normalizeCategory).filter(Boolean)
        : []
      const liveProds = Array.isArray(prodRes?.data)
        ? prodRes.data.map(normalizeProduct).filter(Boolean)
        : []
      const liveBanners = Array.isArray(bannerRes?.data) ? bannerRes.data : []

      setAllCategories(liveCats)
      setAllProducts(liveProds)
      setHeroBanners(liveBanners)
      setCatalogLive(true)
    } catch {
      setCatalogLive(false)
    } finally {
      setCatalogLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshCatalog()
  }, [refreshCatalog])

  const categories = useMemo(
    () =>
      allCategories.filter(
        (c) => !c.audience || c.audience === 'unisex' || c.audience === audience
      ),
    [allCategories, audience]
  )

  const products = useMemo(
    () =>
      allProducts.filter((p) => {
        const g = p.gender || 'unisex'
        return g === 'unisex' || g === audience
      }),
    [allProducts, audience]
  )

  const categoryNames = useMemo(() => {
    if (catalogLive) {
      return categories.length > 0 ? ['All', ...categories.map((c) => c.name)] : ['All']
    }
    return FALLBACK_CATEGORIES.filter((name) => {
      if (name === 'All') return true
      const aud = FALLBACK_CATEGORY_AUDIENCE[name] || 'unisex'
      return aud === 'unisex' || aud === audience
    })
  }, [catalogLive, categories, audience])

  const getProduct = useCallback(
    (idOrSlug) =>
      allProducts.find(
        (p) => p.id === idOrSlug || p.slug === idOrSlug || p._id === idOrSlug
      ),
    [allProducts]
  )

  const addToCart = useCallback(
    (id, size, qty = 1, extra = {}) => {
      const matched = getProduct(id)
      const productId = extra.productId || matched?._id || id
      const keySize = size || 'One size'
      setCart((c) => {
        const i = c.findIndex(
          (l) =>
            l.id === id &&
            l.size === keySize &&
            String(l.variantId || '') === String(extra.variantId || '')
        )
        if (i >= 0) {
          return c.map((l, idx) => (idx === i ? { ...l, qty: l.qty + qty } : l))
        }
        return [
          ...c,
          {
            id,
            productId: isMongoId(productId) ? productId : null,
            size: keySize,
            qty,
            variantId: extra.variantId || null,
            unitPrice: extra.unitPrice ?? null,
          },
        ]
      })
      flash('Added to cart')
      return true
    },
    [getProduct, setCart, flash]
  )

  const updateQty = useCallback(
    (id, size, qty, variantId = null) =>
      setCart((c) =>
        qty <= 0
          ? c.filter(
              (l) =>
                !(
                  l.id === id &&
                  l.size === size &&
                  String(l.variantId || '') === String(variantId || '')
                )
            )
          : c.map((l) =>
              l.id === id &&
              l.size === size &&
              String(l.variantId || '') === String(variantId || '')
                ? { ...l, qty }
                : l
            )
      ),
    [setCart]
  )

  const removeLine = useCallback(
    (id, size, variantId = null) =>
      setCart((c) =>
        c.filter(
          (l) =>
            !(
              l.id === id &&
              l.size === size &&
              String(l.variantId || '') === String(variantId || '')
            )
        )
      ),
    [setCart]
  )

  const clearCart = useCallback(() => setCart([]), [setCart])

  const toggleWish = (id) =>
    setWishlist((w) => {
      const has = w.includes(id)
      flash(has ? 'Removed from wishlist' : 'Saved to wishlist')
      return has ? w.filter((x) => x !== id) : [...w, id]
    })

  const lines = useMemo(
    () =>
      cart
        .map((l) => {
          const product = getProduct(l.id)
          if (!product) return null
          const variant =
            l.variantId && Array.isArray(product.variants)
              ? product.variants.find((v) => v._id === l.variantId)
              : null
          const unitPrice = variant
            ? variant.salePrice != null && variant.salePrice < variant.price
              ? variant.salePrice
              : variant.price
            : l.unitPrice ?? product.price
          return {
            ...l,
            productId: l.productId || product._id,
            product,
            unitPrice,
            lineTotal: unitPrice * l.qty,
          }
        })
        .filter(Boolean),
    [cart, getProduct]
  )

  const count = lines.reduce((n, l) => n + l.qty, 0)
  const subtotal = lines.reduce((n, l) => n + l.qty * l.unitPrice, 0)
  const logoSrc = '/logo.png'

  const value = {
    audience,
    setAudience,
    toggleAudience,
    logoSrc,
    lines,
    count,
    subtotal,
    wishlist,
    products,
    allProducts,
    categories,
    allCategories,
    heroBanners,
    categoryNames,
    catalogLoading,
    catalogLive,
    refreshCatalog,
    getProduct,
    money: formatMoney,
    addToCart,
    updateQty,
    removeLine,
    clearCart,
    toggleWish,
    cartOpen,
    setCartOpen,
    toast,
    flash,
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
