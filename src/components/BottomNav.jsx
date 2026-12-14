import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { GridIcon, HeartIcon, HomeIcon, BagIcon, UserIcon } from './Icons'
import { useStore } from '../context/StoreContext'

const SCROLL_STOP_DELAY_MS = 900

export default function BottomNav() {
  const { count, setCartOpen } = useStore()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(false)
  const hiddenRef = useRef(false)
  const stopTimerRef = useRef(null)
  const lastYRef = useRef(0)

  const setNavHidden = (next) => {
    if (hiddenRef.current !== next) {
      hiddenRef.current = next
      setHidden(next)
    }
  }

  useEffect(() => {
    setNavHidden(false)
    lastYRef.current = typeof window !== 'undefined' ? window.scrollY : 0
  }, [pathname])

  useEffect(() => {
    if (pathname.startsWith('/product/')) return undefined

    lastYRef.current = window.scrollY

    const onScroll = () => {
      const y = window.scrollY
      const delta = y - lastYRef.current
      lastYRef.current = y

      if (y < 48) {
        if (stopTimerRef.current) clearTimeout(stopTimerRef.current)
        setNavHidden(false)
        return
      }

      if (delta > 4) {
        setNavHidden(true)
      } else if (delta < -10) {
        setNavHidden(false)
      }

      if (stopTimerRef.current) clearTimeout(stopTimerRef.current)
      stopTimerRef.current = setTimeout(() => {
        setNavHidden(false)
      }, SCROLL_STOP_DELAY_MS)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current)
    }
  }, [pathname])

  if (pathname.startsWith('/product/')) {
    return null
  }

  return (
    <nav className={`bottom-nav ${hidden ? 'is-hidden' : ''}`} aria-label="Mobile">
      <NavLink to="/" end><HomeIcon /><span>Home</span></NavLink>
      <NavLink to="/shop"><GridIcon /><span>Shop</span></NavLink>
      <NavLink to="/wishlist"><HeartIcon /><span>Saved</span></NavLink>
      <NavLink to="/track"><UserIcon /><span>Track</span></NavLink>
      <button onClick={() => setCartOpen(true)}>
        <BagIcon />
        <span>Bag</span>
        {count > 0 && <i className="badge">{count}</i>}
      </button>
    </nav>
  )
}
