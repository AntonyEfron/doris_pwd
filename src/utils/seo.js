import { useEffect } from 'react'

export const SITE_URL = 'https://www.dorisfashion.in'
export const DEFAULT_TITLE = "Doris — Women's Clothing Store & Designer Tailoring | Kaloor, Kochi"
export const DEFAULT_DESCRIPTION =
  "Doris Women's Clothing Store by film costume designer & stylist Sabi Christy. Shop timeless suits, fluid dresses, tailored blazers & accessories online or visit us near JLN Metro Station, Metro Pillar No. 559A, Kaloor, Kochi - 682017."
export const DEFAULT_IMAGE = `${SITE_URL}/images/classic-white-suit.jpg`

function toAbsoluteUrl(pathOrUrl, fallback = DEFAULT_IMAGE) {
  const raw = typeof pathOrUrl === 'object' && pathOrUrl !== null ? pathOrUrl.url : pathOrUrl
  if (!raw || typeof raw !== 'string') return fallback
  if (/^https?:\/\//i.test(raw)) return raw
  const normalized = raw.startsWith('/') ? raw : `/${raw}`
  return `${SITE_URL}${normalized}`
}

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

/**
 * Synchronizes document title, canonical URL, robots, Open Graph, and Twitter tags per route.
 */
export function usePageMeta({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  image = DEFAULT_IMAGE,
  type = 'website',
  noindex = false,
} = {}) {
  useEffect(() => {
    const cleanTitle = title || DEFAULT_TITLE
    const cleanDesc = description || DEFAULT_DESCRIPTION
    const canonical = toAbsoluteUrl(path, `${SITE_URL}/`)
    const resolvedImage = toAbsoluteUrl(image, DEFAULT_IMAGE)
    const robots = noindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

    document.title = cleanTitle
    upsertMeta('name', 'description', cleanDesc)
    upsertMeta('name', 'robots', robots)
    upsertCanonical(canonical)

    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:title', cleanTitle)
    upsertMeta('property', 'og:description', cleanDesc)
    upsertMeta('property', 'og:url', canonical)
    upsertMeta('property', 'og:image', resolvedImage)

    upsertMeta('name', 'twitter:title', cleanTitle)
    upsertMeta('name', 'twitter:description', cleanDesc)
    upsertMeta('name', 'twitter:image', resolvedImage)
  }, [title, description, path, image, type, noindex])
}
