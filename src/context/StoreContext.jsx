import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { getProduct } from '../data'

const StoreContext = createContext(null)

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

export function StoreProvider({ children }) {
  const [cart, setCart] = usePersisted('doris-cart', []) // [{id,size,qty}]
  const [wishlist, setWishlist] = usePersisted('doris-wishlist', []) // [id]
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState('')

  const flash = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2000)
  }, [])

  const addToCart = useCallback(
    (id, size, qty = 1) => {
      setCart((c) => {
        const i = c.findIndex((l) => l.id === id && l.size === size)
        if (i >= 0) return c.map((l, idx) => (idx === i ? { ...l, qty: l.qty + qty } : l))
        return [...c, { id, size, qty }]
      })
      flash('Added to cart')
    },
    [setCart, flash]
  )

  const updateQty = (id, size, qty) =>
    setCart((c) =>
      qty <= 0
        ? c.filter((l) => !(l.id === id && l.size === size))
        : c.map((l) => (l.id === id && l.size === size ? { ...l, qty } : l))
    )

  const removeLine = (id, size) => setCart((c) => c.filter((l) => !(l.id === id && l.size === size)))
  const clearCart = () => setCart([])

  const toggleWish = (id) =>
    setWishlist((w) => {
      const has = w.includes(id)
      flash(has ? 'Removed from wishlist' : 'Saved to wishlist')
      return has ? w.filter((x) => x !== id) : [...w, id]
    })

  const lines = useMemo(
    () => cart.map((l) => ({ ...l, product: getProduct(l.id) })).filter((l) => l.product),
    [cart]
  )
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const subtotal = lines.reduce((n, l) => n + l.qty * l.product.price, 0)

  const value = {
    lines, count, subtotal, wishlist,
    addToCart, updateQty, removeLine, clearCart, toggleWish,
    cartOpen, setCartOpen, toast,
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
