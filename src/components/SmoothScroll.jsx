import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

function isScrollableAncestor(el, deltaY) {
  let node = el
  while (node && node !== document.body && node !== document.documentElement) {
    if (node instanceof Element) {
      const style = window.getComputedStyle(node)
      const overflowY = style.overflowY
      if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
        const atTop = node.scrollTop <= 0
        const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1
        if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) {
          return true
        }
      }
    }
    node = node.parentNode
  }
  return false
}

export default function SmoothScroll() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarsePointer = window.matchMedia('(pointer: coarse)')
    if (reducedMotion.matches || coarsePointer.matches) return undefined

    let currentY = window.scrollY
    let targetY = window.scrollY
    let rafId = 0
    let isTicking = false

    const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const tick = () => {
      const diff = targetY - currentY
      if (Math.abs(diff) < 0.5) {
        isTicking = true
        window.scrollTo({ top: targetY, behavior: 'instant' })
        currentY = targetY
        rafId = 0
        requestAnimationFrame(() => {
          isTicking = false
        })
        return
      }

      currentY += diff * 0.14
      isTicking = true
      window.scrollTo({ top: currentY, behavior: 'instant' })
      requestAnimationFrame(() => {
        isTicking = false
      })
      rafId = requestAnimationFrame(tick)
    }

    const onWheel = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey) return
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      if (
        document.body.style.overflow === 'hidden' ||
        document.documentElement.style.overflow === 'hidden'
      ) {
        return
      }

      let delta = e.deltaY
      if (e.deltaMode === 1) delta *= 16
      else if (e.deltaMode === 2) delta *= window.innerHeight

      if (!delta) return
      if (isScrollableAncestor(e.target, delta)) return

      e.preventDefault()
      if (!rafId) {
        currentY = window.scrollY
        targetY = window.scrollY
      }
      targetY = Math.min(maxScroll(), Math.max(0, targetY + delta))
      if (!rafId) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const onScroll = () => {
      if (isTicking) return
      stop()
      currentY = window.scrollY
      targetY = window.scrollY
    }

    const onResize = () => {
      targetY = Math.min(maxScroll(), targetY)
      currentY = window.scrollY
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      stop()
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [pathname])

  return null
}
