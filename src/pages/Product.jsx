import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductArt from '../components/ProductArt'
import ProductCard from '../components/ProductCard'
import { ArrowLeft, CloseIcon, HeartIcon, ShareIcon, StarIcon } from '../components/Icons'
import { useStore } from '../context/StoreContext'
import { apiFetch } from '../api/client'
import { normalizeProduct } from '../api/catalog'
import { ProductDetailSkeleton } from '../components/Skeletons'
import { usePageMeta } from '../utils/seo'

const SWATCH_COLORS = {
  ivory: '#f6f2ea',
  white: '#ffffff',
  cream: '#f3eadc',
  sand: '#cbbba3',
  beige: '#d9cbb5',
  black: '#191716',
  noir: '#191716',
  charcoal: '#363638',
  navy: '#1e324d',
  blue: '#5d82a8',
  sky: '#9ebce0',
  rose: '#9d4358',
  burgundy: '#6e2234',
  olive: '#5c6648',
  camel: '#b6895b',
}

function resolveSwatchColor(name) {
  const clean = String(name || '').trim().toLowerCase()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(clean)) return clean
  for (const [key, hex] of Object.entries(SWATCH_COLORS)) {
    if (clean.includes(key)) return hex
  }
  return '#d6cdc0'
}

const SIZE_CHART = [
  { size: 'XS', bust: '32"', waist: '25"', hip: '35"' },
  { size: 'S', bust: '34"', waist: '27"', hip: '37"' },
  { size: 'M', bust: '36"', waist: '29"', hip: '39"' },
  { size: 'L', bust: '38"', waist: '31"', hip: '41"' },
  { size: 'XL', bust: '40"', waist: '33"', hip: '43"' },
]

export default function Product() {
  const { id } = useParams()
  const nav = useNavigate()
  const { products, audience, getProduct, addToCart, toggleWish, wishlist, setCartOpen, money } = useStore()

  const cachedProduct = getProduct(id)
  const [liveProduct, setLiveProduct] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(!cachedProduct)
  const [selectedOptions, setSelectedOptions] = useState({})
  const [size, setSize] = useState(null)
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)

  const trackRef = useRef(null)
  const slideRefs = useRef([])

  useEffect(() => {
    let cancelled = false
    setLoadingDetail(!cachedProduct)
    apiFetch(`/products/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!cancelled && res?.data?.product) {
          setLiveProduct(normalizeProduct(res.data.product))
        }
      })
      .catch(() => {
        /* fallback to cached catalog item */
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, cachedProduct])

  const product = liveProduct || cachedProduct

  usePageMeta({
    title: product ? `${product.name} — Doris Women’s Clothing Store` : 'Piece Not Found — Doris',
    description: product?.description
      ? `${product.description} Shop online at Doris by Sabi Christy or visit us in Kaloor, Kochi.`
      : 'Shop timeless suits, fluid dresses & blazers at Doris Women’s Clothing Store, Kaloor, Kochi.',
    path: `/product/${encodeURIComponent(product?.slug || product?.id || id)}`,
    image: product?.images?.[0]?.url || product?.image,
    type: product ? 'product' : 'website',
    noindex: !product && !loadingDetail,
  })

  useEffect(() => {
    if (!product) return
    if (product.hasVariants && product.options?.length) {
      const defaults = {}
      const activeVariant = product.variants?.find((v) => v.isActive !== false && v.stock > 0) || product.variants?.[0]
      if (activeVariant?.optionValues?.length) {
        for (const ov of activeVariant.optionValues) {
          defaults[ov.name] = ov.value
        }
      } else {
        for (const opt of product.options) {
          if (opt.values?.length) defaults[opt.name] = opt.values[0]
        }
      }
      setSelectedOptions(defaults)
    } else {
      setSize(product.sizes?.find((s) => !product.soldOut?.includes(s)) || null)
    }
  }, [product?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const matchedVariant = useMemo(() => {
    if (!product?.hasVariants || !product.variants?.length) return null
    return product.variants.find((v) =>
      product.options.every((opt) => {
        const chosen = selectedOptions[opt.name]
        return v.optionValues?.some((ov) => ov.name === opt.name && ov.value === chosen)
      })
    )
  }, [product, selectedOptions])

  const galleryImages = useMemo(() => {
    if (Array.isArray(product?.images) && product.images.length > 0) {
      return product.images.filter((img) => img && img.url)
    }
    if (product?.image) return [{ url: product.image, alt: product.name }]
    return []
  }, [product])

  useEffect(() => {
    setActiveImageIdx(0)
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' })
    }
  }, [product?.id])

  useEffect(() => {
    const track = trackRef.current
    if (!track || galleryImages.length <= 1) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute('data-index'))
            if (!Number.isNaN(idx)) setActiveImageIdx(idx)
          }
        }
      },
      { root: track, threshold: 0.6 }
    )
    slideRefs.current.slice(0, galleryImages.length).forEach((el) => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [galleryImages.length])

  const related = useMemo(() => {
    if (!product) return []
    return products
      .filter((p) => p.id !== product.id)
      .sort((a, b) => (a.category === product.category ? -1 : 1) - (b.category === product.category ? -1 : 1))
      .slice(0, 4)
  }, [products, product])

  if (!product && loadingDetail) {
    return <ProductDetailSkeleton />
  }

  if (!product) {
    return (
      <section className="section">
        <h2>Piece not found</h2>
        <Link to="/shop" className="link">Back to shop</Link>
      </section>
    )
  }

  const liked = wishlist.includes(product.id) || wishlist.includes(product._id)

  const displayPrice = matchedVariant
    ? matchedVariant.salePrice != null && matchedVariant.salePrice < matchedVariant.price
      ? matchedVariant.salePrice
      : matchedVariant.price
    : product.price

  const comparePrice = matchedVariant
    ? matchedVariant.salePrice != null && matchedVariant.salePrice < matchedVariant.price
      ? matchedVariant.price
      : null
    : product.salePrice != null && product.basePrice > 0 && product.salePrice < product.basePrice
      ? product.basePrice
      : null

  const savingsPct = comparePrice
    ? Math.round(((comparePrice - displayPrice) / comparePrice) * 100)
    : 0

  const availableStock = product.hasVariants
    ? matchedVariant
      ? matchedVariant.stock
      : 0
    : product.stock

  const canAdd = product.hasVariants
    ? Boolean(matchedVariant && matchedVariant.isActive !== false && matchedVariant.stock > 0)
    : Boolean(size && (!product.soldOut || !product.soldOut.includes(size)))

  const selectedLabel = product.hasVariants
    ? Object.values(selectedOptions).filter(Boolean).join(' · ')
    : size || 'Select size'

  const selectGalleryImage = (idx) => {
    setActiveImageIdx(idx)
    const el = slideRefs.current[idx]
    if (el && trackRef.current) {
      trackRef.current.scrollTo({ left: el.offsetLeft, behavior: 'smooth' })
    }
  }

  const share = async () => {
    const data = { title: `Doris — ${product.name}`, url: location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else await navigator.clipboard.writeText(location.href)
    } catch { /* cancelled */ }
  }

  const add = async () => {
    if (!canAdd) return
    let ok = false
    if (product.hasVariants && matchedVariant) {
      const label = matchedVariant.optionValues.map((ov) => `${ov.name}: ${ov.value}`).join(' / ')
      ok = await addToCart(product.id, label, 1, {
        productId: product._id,
        variantId: matchedVariant._id,
        unitPrice: displayPrice,
      })
    } else {
      ok = await addToCart(product.id, size, 1, {
        productId: product._id,
        unitPrice: displayPrice,
      })
    }
    if (ok) setCartOpen(true)
  }

  const audienceLabel = audience === 'men' ? 'Men' : 'Women'

  return (
    <>
      <section className="pdp">
        <div className="pdp-gallery">
          {galleryImages.length > 1 && (
            <div className="pdp-thumbs pdp-thumbs-rail" role="list" aria-label="Product images">
              {galleryImages.map((img, idx) => (
                <button
                  key={img.url + idx}
                  type="button"
                  className={`pdp-thumb ${idx === activeImageIdx ? 'active' : ''}`}
                  onClick={() => selectGalleryImage(idx)}
                  aria-label={`View image ${idx + 1}`}
                >
                  <img src={img.url} alt={img.alt || `${product.name} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}

          <div className="pdp-media">
            {galleryImages.length > 0 ? (
              <div className="pdp-track" ref={trackRef}>
                {galleryImages.map((img, idx) => (
                  <div
                    key={img.url + idx}
                    ref={(el) => {
                      slideRefs.current[idx] = el
                    }}
                    data-index={idx}
                    className="pdp-slide"
                  >
                    <img src={img.url} alt={img.alt || `${product.name} ${idx + 1}`} />
                  </div>
                ))}
              </div>
            ) : (
              <ProductArt product={product} />
            )}

            <div className="pdp-bar">
              <button type="button" className="glass" aria-label="Back" onClick={() => nav(-1)}>
                <ArrowLeft width={18} height={18} />
              </button>
              <div>
                <button type="button" className="glass" aria-label="Share" onClick={share}>
                  <ShareIcon width={17} height={17} />
                </button>
                <button
                  type="button"
                  className={`glass ${liked ? 'on' : ''}`}
                  aria-label="Wishlist"
                  onClick={() => toggleWish(product.id)}
                >
                  <HeartIcon filled={liked} width={17} height={17} />
                </button>
              </div>
            </div>

            {galleryImages.length > 1 && (
              <>
                <div className="pdp-dots" aria-hidden="true">
                  {galleryImages.map((img, idx) => (
                    <span key={img.url + idx} className={idx === activeImageIdx ? 'active' : ''} />
                  ))}
                </div>
                <span className="pdp-counter" aria-hidden="true">
                  {String(activeImageIdx + 1).padStart(2, '0')} / {String(galleryImages.length).padStart(2, '0')}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="pdp-info">
          <div className="pdp-kicker-row">
            <span className="eyebrow">
              {audienceLabel} {product.category ? ` / ${product.category}` : ''}
            </span>
            {product.rating > 0 && (
              <span className="pdp-rating-inline">
                <StarIcon /> {Number(product.rating).toFixed(1)}
                {product.ratingsCount > 0 && <span className="muted"> ({product.ratingsCount})</span>}
              </span>
            )}
          </div>

          <div className="pdp-title">
            <h1>{product.name}</h1>
          </div>

          <div className="pdp-price-block">
            <div className="pdp-price-row">
              <span className="price">{money(displayPrice, product.currency)}</span>
              {comparePrice && (
                <>
                  <span className="pdp-compare">{money(comparePrice, product.currency)}</span>
                  <span className="pdp-save-pill">Save {savingsPct}%</span>
                </>
              )}
            </div>
            <p className="pdp-perk-note">
              Inclusive of all taxes · Get 1 Giveaway Coupon on orders above ₹500
            </p>
          </div>

          {product.hasVariants && product.options?.length > 0 ? (
            product.options.map((opt) => {
              const isColor = /colou?r/i.test(opt.name)
              const activeVal = selectedOptions[opt.name]
              return (
                <div key={opt.name} className="pdp-option-block">
                  <div className="pdp-option-head">
                    <span className="label">
                      {opt.name.toUpperCase()}
                      {isColor && activeVal ? ` — ${activeVal.toUpperCase()}` : ''}
                    </span>
                    {opt.name.toLowerCase() === 'size' && (
                      <button type="button" className="link" onClick={() => setSizeGuideOpen(true)}>
                        Size Guide
                      </button>
                    )}
                  </div>
                  {isColor ? (
                    <div className="pdp-swatches">
                      {opt.values.map((val) => {
                        const active = activeVal === val
                        return (
                          <button
                            key={val}
                            type="button"
                            className={`pdp-swatch ${active ? 'active' : ''}`}
                            style={{ background: resolveSwatchColor(val) }}
                            onClick={() => setSelectedOptions((prev) => ({ ...prev, [opt.name]: val }))}
                            aria-label={`${opt.name}: ${val}`}
                            aria-pressed={active}
                            title={val}
                          />
                        )
                      })}
                    </div>
                  ) : (
                    <div className="sizes">
                      {opt.values.map((val) => {
                        const active = activeVal === val
                        return (
                          <button
                            key={val}
                            type="button"
                            className={`size ${active ? 'active' : ''}`}
                            onClick={() => setSelectedOptions((prev) => ({ ...prev, [opt.name]: val }))}
                            aria-pressed={active}
                          >
                            {val}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })
          ) : (
            <div className="pdp-option-block">
              <div className="pdp-option-head">
                <span className="label">Select Size</span>
                <button type="button" className="link" onClick={() => setSizeGuideOpen(true)}>
                  Size Guide
                </button>
              </div>
              <div className="sizes">
                {product.sizes.map((s) => {
                  const out = product.soldOut?.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={out}
                      className={`size ${size === s ? 'active' : ''}`}
                      onClick={() => setSize(s)}
                      aria-pressed={size === s}
                    >
                      {s}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {product.hasVariants && availableStock > 0 && availableStock <= 3 && (
            <p className="pdp-low-stock">Only {availableStock} pieces remaining</p>
          )}

          <div className="pdp-cta-row">
            <button type="button" className="btn wide" disabled={!canAdd} onClick={add}>
              {canAdd
                ? `Add to Bag — ${money(displayPrice, product.currency)}`
                : product.hasVariants
                  ? 'Out of Stock'
                  : 'Select a size'}
            </button>
            <button
              type="button"
              className={`pdp-wish-btn ${liked ? 'on' : ''}`}
              aria-label={liked ? 'Remove from saved' : 'Save piece'}
              onClick={() => toggleWish(product.id)}
            >
              <HeartIcon filled={liked} width={19} height={19} />
            </button>
          </div>

          <div className="pdp-accordions">
            <details open className="pdp-acc">
              <summary>Atelier Notes &amp; Silhouette</summary>
              <div className="pdp-acc-body">
                <p>{product.description}</p>
                <p className="muted">Curated by film costume designer &amp; stylist Sabi Christy.</p>
              </div>
            </details>

            <details className="pdp-acc">
              <summary>Fit &amp; Studio Alterations</summary>
              <div className="pdp-acc-body">
                <p>
                  Cut to a refined, true-to-size tailored fit. Complimentary first-fit alterations
                  are available at our studio near JLN Metro Station, Kaloor, Kochi.
                </p>
              </div>
            </details>

            <details className="pdp-acc">
              <summary>Delivery, Returns &amp; Giveaway</summary>
              <div className="pdp-acc-body">
                <p>
                  Dispatched within 24–48 hours with pan-India delivery. 7-day effortless exchanges.
                  Orders above ₹500 automatically get 1 Giveaway Coupon upon delivery.
                </p>
              </div>
            </details>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Style It With</span>
              <h2>Complete the Look</h2>
            </div>
            <Link to="/shop" className="link">View all</Link>
          </div>
          <div className="pdp-related-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky mobile bottom purchase bar */}
      <div className="pdp-sticky-bar">
        <div className="pdp-sticky-meta">
          <strong className="pdp-sticky-name">{product.name}</strong>
          <span className="pdp-sticky-sub">
            {selectedLabel} · {money(displayPrice, product.currency)}
          </span>
        </div>
        <button type="button" className="btn btn-sm" disabled={!canAdd} onClick={add}>
          {canAdd ? 'Add to Bag' : 'Unavailable'}
        </button>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <>
          <div
            className="scrim show"
            onClick={() => setSizeGuideOpen(false)}
            aria-hidden="true"
          />
          <div
            className="size-guide-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Size guide"
          >
            <div className="size-guide-head">
              <div>
                <span className="eyebrow">Atelier Measurements</span>
                <h3>Size Guide</h3>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close size guide"
                onClick={() => setSizeGuideOpen(false)}
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>
            <table className="size-guide-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Bust / Chest</th>
                  <th>Waist</th>
                  <th>Hip</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_CHART.map((row) => (
                  <tr key={row.size}>
                    <td><strong>{row.size}</strong></td>
                    <td>{row.bust}</td>
                    <td>{row.waist}</td>
                    <td>{row.hip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted" style={{ fontSize: 12 }}>
              Between sizes? Select your preferred fit or visit our Kaloor, Kochi studio for bespoke tailoring.
            </p>
          </div>
        </>
      )}
    </>
  )
}
