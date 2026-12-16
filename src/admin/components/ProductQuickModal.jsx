import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { CardsListSkeleton } from '../../components/Skeletons'
import {
  ArchiveIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  EditIcon,
  ExternalLinkIcon,
  EyeIcon,
  ImageIcon,
  LayersIcon,
  PackageIcon,
  RestoreIcon,
} from './AdminIcons'

function getTotalStock(product, variants) {
  if (product?.hasVariants) {
    const list = Array.isArray(variants) && variants.length > 0 ? variants : product.variants || []
    return list.reduce((sum, v) => sum + Number(v.stock ?? 0), 0)
  }
  return Number(product?.stock ?? 0)
}

export default function ProductQuickModal({
  product,
  open,
  onClose,
  onProductUpdated,
  onRequestArchive,
  onRestore,
  onToastSuccess,
  onError,
}) {
  const [simpleStock, setSimpleStock] = useState(0)
  const [variants, setVariants] = useState([])
  const [origVariantStock, setOrigVariantStock] = useState({})
  const [loadingVariants, setLoadingVariants] = useState(false)
  const [savingStock, setSavingStock] = useState(false)
  const [savingStatus, setSavingStatus] = useState(false)
  const [copiedSku, setCopiedSku] = useState(false)

  // Fullscreen photo viewer
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [galleryIdx, setGalleryIdx] = useState(0)

  const images = useMemo(() => {
    if (!product?.images?.length) return []
    const primary = product.images.find((i) => i.isPrimary)
    const rest = product.images.filter((i) => i !== primary && i.url)
    return primary?.url ? [primary, ...rest] : rest
  }, [product])

  useEffect(() => {
    if (!open || !product) {
      setGalleryOpen(false)
      return
    }
    setSimpleStock(Number(product.stock ?? 0))
    setVariants(Array.isArray(product.variants) ? product.variants : [])
    setCopiedSku(false)

    if (!product.hasVariants) {
      setLoadingVariants(false)
      return
    }

    let cancelled = false
    setLoadingVariants(true)
    apiFetch(`/products/${product._id}/variants?limit=100`)
      .then((res) => {
        if (cancelled) return
        const list = Array.isArray(res?.data) ? res.data : []
        const orig = {}
        for (const v of list) orig[v._id] = Number(v.stock ?? 0)
        setVariants(list)
        setOrigVariantStock(orig)
      })
      .catch(() => {
        /* fallback to product.variants already shown */
      })
      .finally(() => {
        if (!cancelled) setLoadingVariants(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, product])

  // Keyboard handlers for gallery and modal
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (galleryOpen) setGalleryOpen(false)
        else onClose()
      } else if (galleryOpen && e.key === 'ArrowLeft') {
        setGalleryIdx((i) => Math.max(0, i - 1))
      } else if (galleryOpen && e.key === 'ArrowRight') {
        setGalleryIdx((i) => Math.min(images.length - 1, i + 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, galleryOpen, images.length, onClose])

  if (!open || !product) return null

  const coverUrl = images[0]?.url || ''
  const skuDisplay = product.sku || product.slug || ''
  const hasSale =
    product.salePrice != null && product.basePrice > 0 && product.salePrice < product.basePrice
  const effectivePrice = hasSale ? product.salePrice : product.basePrice
  const discountPct = hasSale
    ? Math.round(((product.basePrice - product.salePrice) / product.basePrice) * 100)
    : 0
  const totalStock = getTotalStock(product, variants)

  const simpleDirty =
    !product.hasVariants && Math.max(0, Math.trunc(Number(simpleStock) || 0)) !== Number(product.stock ?? 0)

  const changedVariants = product.hasVariants
    ? variants.filter(
        (v) =>
          origVariantStock[v._id] !== undefined &&
          Math.max(0, Math.trunc(Number(v.stock) || 0)) !== origVariantStock[v._id]
      )
    : []

  const handleCopySku = async () => {
    if (!skuDisplay) return
    try {
      await navigator.clipboard.writeText(skuDisplay)
      setCopiedSku(true)
      setTimeout(() => setCopiedSku(false), 1800)
    } catch {
      /* ignore */
    }
  }

  const handleSaveStock = async () => {
    setSavingStock(true)
    try {
      if (!product.hasVariants) {
        const nextQty = Math.max(0, Math.trunc(Number(simpleStock) || 0))
        await apiFetch(`/products/${product._id}/stock`, {
          method: 'PATCH',
          body: { stock: nextQty, reason: 'manual' },
        })
        onToastSuccess?.(`Updated stock for "${product.name}" to ${nextQty}`)
      } else if (changedVariants.length > 0) {
        await Promise.all(
          changedVariants.map((v) =>
            apiFetch(`/variants/${v._id}/stock`, {
              method: 'PATCH',
              body: {
                stock: Math.max(0, Math.trunc(Number(v.stock) || 0)),
                reason: 'manual',
              },
            })
          )
        )
        const nextOrig = {}
        for (const v of variants) {
          nextOrig[v._id] = Math.max(0, Math.trunc(Number(v.stock) || 0))
        }
        setOrigVariantStock(nextOrig)
        onToastSuccess?.(`Saved stock for ${changedVariants.length} variant(s)`)
      }
      await onProductUpdated?.()
    } catch (err) {
      onError?.(err.message || 'Failed to update stock')
    } finally {
      setSavingStock(false)
    }
  }

  const handleQuickStatus = async (nextStatus) => {
    if (nextStatus === product.status) return
    setSavingStatus(true)
    try {
      await apiFetch(`/products/${product._id}`, {
        method: 'PATCH',
        body: { status: nextStatus, isActive: nextStatus === 'active' },
      })
      onToastSuccess?.(`"${product.name}" marked ${nextStatus}`)
      await onProductUpdated?.()
      onClose()
    } catch (err) {
      onError?.(err.message || 'Failed to update status')
    } finally {
      setSavingStatus(false)
    }
  }

  return (
    <>
      <div
        className="admin-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-prod-title"
        onClick={(e) => {
          if (e.target === e.currentTarget && !savingStock && !savingStatus) onClose()
        }}
      >
        <div className="admin-modal" style={{ maxWidth: 560 }}>
          {/* Mobile sheet drag handle */}
          <div className="admin-sheet-handle" aria-hidden="true">
            <span />
          </div>

          {/* Header: Photo thumbnail + Product Name + SKU + Close */}
          <div className="admin-modal-head" style={{ alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
              <button
                type="button"
                className="admin-qm-thumb"
                onClick={() => {
                  if (images.length > 0) {
                    setGalleryIdx(0)
                    setGalleryOpen(true)
                  }
                }}
                title={images.length > 0 ? 'View full-size photos' : 'No photos'}
              >
                {coverUrl ? (
                  <img src={coverUrl} alt={product.name} />
                ) : (
                  <ImageIcon width={22} height={22} />
                )}
                {images.length > 0 && (
                  <>
                    <span className="admin-qm-count">{images.length}</span>
                    <span className="admin-qm-zoom">
                      <EyeIcon width={11} height={11} />
                    </span>
                  </>
                )}
              </button>

              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <h2
                    id="quick-prod-title"
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '100%',
                    }}
                  >
                    {product.name}
                  </h2>
                  <span className={`admin-badge ${product.status || 'active'}`}>
                    {product.status || 'active'}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginTop: 4,
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="muted" style={{ fontSize: 12.5 }}>
                    {product.category?.name || 'Uncategorized'} ·{' '}
                    {product.gender === 'men'
                      ? 'Men'
                      : product.gender === 'women'
                        ? 'Women'
                        : 'Unisex'}
                  </span>
                  {skuDisplay && (
                    <button
                      type="button"
                      className="admin-qm-sku-pill"
                      onClick={handleCopySku}
                      title="Copy SKU"
                    >
                      <span>{skuDisplay}</span>
                      {copiedSku ? (
                        <CheckIcon width={11} height={11} />
                      ) : (
                        <CopyIcon width={11} height={11} />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="admin-icon-btn bordered"
              onClick={onClose}
              aria-label="Close modal"
            >
              <CloseIcon width={18} height={18} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="admin-modal-body">
            {/* Price & Stock Overview Strip */}
            <div className="admin-qm-overview">
              <div>
                <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                  Price
                </div>
                <div className="admin-prod-price-row" style={{ paddingTop: 2 }}>
                  <strong style={{ fontSize: 20 }}>
                    {formatMoney(effectivePrice, product.currency)}
                  </strong>
                  {hasSale && (
                    <>
                      <span className="admin-prod-compare">
                        {formatMoney(product.basePrice, product.currency)}
                      </span>
                      <span className="admin-badge danger">-{discountPct}%</span>
                    </>
                  )}
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Stock
                </div>
                <div style={{ marginTop: 3 }}>
                  <span
                    className={`admin-badge ${
                      totalStock <= 0 ? 'out' : totalStock <= 5 ? 'warn' : 'ok'
                    }`}
                    style={{ fontSize: 12.5, padding: '4px 10px' }}
                  >
                    <PackageIcon width={12} height={12} />
                    <span>{totalStock} in stock</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Variant/Size Pill Summary Strip */}
            {product.hasVariants && variants.length > 0 && (
              <div className="admin-tabs-scroll">
                {variants.map((v) => {
                  const label = (v.optionValues || []).map((ov) => ov.value).join('/') || v.sku
                  const isOut = Number(v.stock ?? 0) <= 0
                  return (
                    <span
                      key={v._id}
                      className={`admin-badge ${isOut ? 'out' : 'ok'}`}
                      style={{ fontSize: 12, padding: '4px 10px' }}
                    >
                      <strong>{label}</strong>: {v.stock ?? 0}
                    </span>
                  )
                })}
              </div>
            )}

            {/* Inline Quick Stock Control */}
            <div className="admin-card-subtle">
              <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {product.hasVariants && <LayersIcon width={15} height={15} />}
                  <span>{product.hasVariants ? `Variant Stock (${variants.length})` : 'Quick Stock'}</span>
                </strong>
                {(simpleDirty || changedVariants.length > 0) && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-sm"
                    disabled={savingStock}
                    onClick={handleSaveStock}
                  >
                    <CheckIcon width={14} height={14} />
                    <span>
                      {savingStock
                        ? 'Saving...'
                        : product.hasVariants
                          ? `Save (${changedVariants.length})`
                          : 'Save Stock'}
                    </span>
                  </button>
                )}
              </div>

              {!product.hasVariants ? (
                <>
                  <div className="admin-stepper">
                    <button
                      type="button"
                      disabled={Number(simpleStock) <= 0}
                      onClick={() => setSimpleStock((s) => Math.max(0, Number(s || 0) - 1))}
                      aria-label="Decrease stock"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={simpleStock}
                      onChange={(e) => setSimpleStock(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setSimpleStock((s) => Math.max(0, Number(s || 0)) + 1)}
                      aria-label="Increase stock"
                    >
                      +
                    </button>
                  </div>
                  <div className="admin-chip-row">
                    {[0, 5, 10, 25, 50].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`admin-chip ${Number(simpleStock) === preset ? 'active' : ''}`}
                        onClick={() => setSimpleStock(preset)}
                      >
                        Set {preset}
                      </button>
                    ))}
                  </div>
                </>
              ) : loadingVariants ? (
                <CardsListSkeleton count={2} />
              ) : variants.length === 0 ? (
                <p className="muted" style={{ fontSize: 13 }}>
                  No variants generated yet. Tap <strong>Edit Product</strong> below to generate combinations.
                </p>
              ) : (
                <div className="admin-cards-stack" style={{ gap: 8 }}>
                  {variants.map((v) => {
                    const label =
                      (v.optionValues || []).map((ov) => ov.value).join(' · ') || v.sku
                    const vPrice =
                      v.salePrice != null && v.salePrice < v.price ? v.salePrice : v.price
                    return (
                      <div key={v._id} className="admin-qm-var-row">
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong style={{ fontSize: 13.5 }}>{label}</strong>
                          <div className="muted" style={{ fontSize: 11.5 }}>
                            {v.sku} · {formatMoney(vPrice, product.currency)}
                            {v.isActive === false ? ' · Hidden' : ''}
                          </div>
                        </div>

                        <div className="admin-stepper" style={{ width: 126, minHeight: 38 }}>
                          <button
                            type="button"
                            style={{ width: 32, height: 36 }}
                            disabled={Number(v.stock) <= 0}
                            onClick={() =>
                              setVariants((prev) =>
                                prev.map((item) =>
                                  item._id === v._id
                                    ? { ...item, stock: Math.max(0, Number(item.stock || 0) - 1) }
                                    : item
                                )
                              )
                            }
                            aria-label="Decrease variant stock"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={v.stock}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((item) =>
                                  item._id === v._id ? { ...item, stock: e.target.value } : item
                                )
                              )
                            }
                          />
                          <button
                            type="button"
                            style={{ width: 32, height: 36 }}
                            onClick={() =>
                              setVariants((prev) =>
                                prev.map((item) =>
                                  item._id === v._id
                                    ? { ...item, stock: Math.max(0, Number(item.stock || 0)) + 1 }
                                    : item
                                )
                              )
                            }
                            aria-label="Increase variant stock"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Quick Status Toggle */}
            <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
              <span className="muted" style={{ fontSize: 12.5, fontWeight: 600 }}>
                Visibility Status
              </span>
              <div className="admin-chip-row">
                {['active', 'draft'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={savingStatus}
                    className={`admin-chip ${product.status === st ? 'active' : ''}`}
                    onClick={() => handleQuickStatus(st)}
                  >
                    {st === 'active' ? 'Active' : 'Draft'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Action Buttons: Edit, View Live, Archive/Restore */}
          <div className="admin-modal-foot" style={{ justifyContent: 'space-between' }}>
            <div className="admin-actions">
              <Link
                to={`/product/${product.slug || product._id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                <ExternalLinkIcon width={14} height={14} />
                <span>View Live</span>
              </Link>

              {product.status === 'archived' ? (
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => {
                    onRestore?.(product)
                    onClose()
                  }}
                >
                  <RestoreIcon width={14} height={14} />
                  <span>Restore</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  onClick={() => {
                    onClose()
                    onRequestArchive?.(product)
                  }}
                >
                  <ArchiveIcon width={14} height={14} />
                  <span>Archive</span>
                </button>
              )}
            </div>

            <Link
              to={`/admin/products/${product._id}`}
              className="admin-btn"
              style={{ flex: '1 1 160px' }}
            >
              <EditIcon width={15} height={15} />
              <span>{product.hasVariants ? 'Edit Product & Variants' : 'Edit Product'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Fullscreen Photo Gallery Lightbox */}
      {galleryOpen && images.length > 0 && (
        <div
          className="admin-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Product photo viewer"
          onClick={() => setGalleryOpen(false)}
        >
          <div className="admin-lightbox-head" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="admin-lightbox-btn"
              onClick={() => setGalleryOpen(false)}
              aria-label="Close photo viewer"
            >
              <CloseIcon width={20} height={20} />
            </button>
            <div className="admin-lightbox-title">
              <strong>{product.name}</strong>
              {skuDisplay && <span>{skuDisplay}</span>}
            </div>
            <span className="admin-lightbox-counter">
              {galleryIdx + 1} / {images.length}
            </span>
          </div>

          <div className="admin-lightbox-stage" onClick={(e) => e.stopPropagation()}>
            <img src={images[galleryIdx]?.url} alt={product.name} />
            {images.length > 1 && galleryIdx > 0 && (
              <button
                type="button"
                className="admin-lightbox-nav prev"
                onClick={() => setGalleryIdx((i) => Math.max(0, i - 1))}
                aria-label="Previous photo"
              >
                <ChevronLeftIcon width={22} height={22} />
              </button>
            )}
            {images.length > 1 && galleryIdx < images.length - 1 && (
              <button
                type="button"
                className="admin-lightbox-nav next"
                onClick={() => setGalleryIdx((i) => Math.min(images.length - 1, i + 1))}
                aria-label="Next photo"
              >
                <ChevronRightIcon width={22} height={22} />
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="admin-lightbox-thumbs" onClick={(e) => e.stopPropagation()}>
              {images.map((img, i) => (
                <button
                  key={`${img.url}-${i}`}
                  type="button"
                  className={`admin-lightbox-thumb ${i === galleryIdx ? 'active' : ''}`}
                  onClick={() => setGalleryIdx(i)}
                >
                  <img src={img.url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
