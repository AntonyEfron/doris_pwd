import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductArt from '../components/ProductArt'
import { ArrowLeft, HeartIcon, ShareIcon, StarIcon } from '../components/Icons'
import { useStore } from '../context/StoreContext'
import { apiFetch } from '../api/client'
import { normalizeProduct } from '../api/catalog'
import { ProductDetailSkeleton } from '../components/Skeletons'
import { usePageMeta } from '../utils/seo'

export default function Product() {
  const { id } = useParams()
  const nav = useNavigate()
  const { getProduct, addToCart, toggleWish, wishlist, setCartOpen, money } = useStore()

  const cachedProduct = getProduct(id)
  const [liveProduct, setLiveProduct] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(!cachedProduct)
  const [selectedOptions, setSelectedOptions] = useState({})
  const [size, setSize] = useState(null)
  const [activeImageIdx, setActiveImageIdx] = useState(0)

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
    image: product?.images?.[0] || product?.image,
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

  const availableStock = product.hasVariants
    ? matchedVariant
      ? matchedVariant.stock
      : 0
    : product.stock

  const canAdd = product.hasVariants
    ? Boolean(matchedVariant && matchedVariant.isActive !== false && matchedVariant.stock > 0)
    : Boolean(size && (!product.soldOut || !product.soldOut.includes(size)))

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

  const galleryImages = useMemo(() => {
    if (Array.isArray(product?.images) && product.images.length > 0) {
      return product.images.filter((img) => img && img.url)
    }
    return []
  }, [product])

  useEffect(() => {
    setActiveImageIdx(0)
  }, [product?.id])

  const activeImage = galleryImages[activeImageIdx]?.url || product?.image || ''

  return (
    <section className="pdp">
      <div className="pdp-gallery">
        <div className="pdp-media">
          {activeImage ? (
            <img src={activeImage} alt={product.name} />
          ) : (
            <ProductArt product={product} />
          )}
          <div className="pdp-bar">
            <button className="glass" aria-label="Back" onClick={() => nav(-1)}><ArrowLeft /></button>
            <div>
              <button className="glass" aria-label="Share" onClick={share}><ShareIcon /></button>
              <button className={`glass ${liked ? 'on' : ''}`} aria-label="Wishlist" onClick={() => toggleWish(product.id)}>
                <HeartIcon filled={liked} />
              </button>
            </div>
          </div>
        </div>
        {galleryImages.length > 1 && (
          <div className="pdp-thumbs" role="list" aria-label="Product images">
            {galleryImages.map((img, idx) => (
              <button
                key={img.url + idx}
                type="button"
                className={`pdp-thumb ${idx === activeImageIdx ? 'active' : ''}`}
                onClick={() => setActiveImageIdx(idx)}
                aria-label={`View image ${idx + 1}`}
              >
                <img src={img.url} alt={img.alt || `${product.name} ${idx + 1}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pdp-info">
        <div className="pdp-title">
          <h1>{product.name}</h1>
          <span className="rating"><StarIcon /> {product.rating || 0}</span>
        </div>
        <p className="desc">{product.description}</p>

        {product.hasVariants && product.options?.length > 0 ? (
          product.options.map((opt) => (
            <div key={opt.name} style={{ marginBottom: 14 }}>
              <div className="label">{opt.name.toUpperCase()}</div>
              <div className="sizes">
                {opt.values.map((val) => {
                  const active = selectedOptions[opt.name] === val
                  return (
                    <button
                      key={val}
                      className={`size ${active ? 'active' : ''}`}
                      onClick={() => setSelectedOptions((prev) => ({ ...prev, [opt.name]: val }))}
                      aria-pressed={active}
                    >
                      {val}
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        ) : (
          <>
            <div className="label">SIZE</div>
            <div className="sizes">
              {product.sizes.map((s) => {
                const out = product.soldOut?.includes(s)
                return (
                  <button
                    key={s}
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
          </>
        )}

        <div className="buy">
          <div>
            <div className="label">PRICE</div>
            <div className="price">{money(displayPrice, product.currency)}</div>
            {product.hasVariants && (
              <span className="muted" style={{ fontSize: 12 }}>
                {availableStock > 0 ? `${availableStock} in stock` : 'Out of stock'}
              </span>
            )}
          </div>
          <button className="btn wide" disabled={!canAdd} onClick={add}>
            {canAdd ? 'Add to Cart' : product.hasVariants ? 'Out of Stock' : 'Select a size'}
          </button>
        </div>
      </div>
    </section>
  )
}
