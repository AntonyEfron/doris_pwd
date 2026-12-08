import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiFetch, apiUpload } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { useStore } from '../../context/StoreContext'

const EMPTY_PRODUCT = {
  name: '',
  shortDescription: '',
  description: '',
  category: '',
  subCategory: '',
  brand: '',
  basePrice: '',
  salePrice: '',
  currency: 'INR',
  sku: '',
  stock: 0,
  lowStockThreshold: 5,
  gender: 'unisex',
  status: 'active',
  isFeatured: false,
  isActive: true,
  tagsText: '',
  images: [{ url: '', alt: '', isPrimary: true }],
  options: [],
}

export default function ProductForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { refreshCatalog } = useStore()

  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [variants, setVariants] = useState([])
  const [savedOptions, setSavedOptions] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [variantBusy, setVariantBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Bulk variant generator form
  const [bulkForm, setBulkForm] = useState({
    skuPrefix: '',
    price: '',
    salePrice: '',
    stock: 10,
  })

  // Single variant creation form
  const [singleVariant, setSingleVariant] = useState({
    sku: '',
    price: '',
    salePrice: '',
    stock: 10,
    optionMap: {},
  })

  const loadFormContext = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [catRes, brandRes] = await Promise.all([
        apiFetch('/categories?limit=100'),
        apiFetch('/brands?limit=100'),
      ])
      setCategories(Array.isArray(catRes?.data) ? catRes.data : [])
      setBrands(Array.isArray(brandRes?.data) ? brandRes.data : [])

      if (isEdit) {
        const [prodRes, varRes] = await Promise.all([
          apiFetch(`/products/${id}`),
          apiFetch(`/products/${id}/variants?limit=100`),
        ])
        const p = prodRes?.data?.product
        if (p) {
          const opts = Array.isArray(p.options)
            ? p.options.map((o) => ({ name: o.name, valuesText: (o.values || []).join(', ') }))
            : []
          setSavedOptions(p.options || [])
          setForm({
            name: p.name || '',
            shortDescription: p.shortDescription || '',
            description: p.description || '',
            category: p.category?._id || p.category || '',
            subCategory: p.subCategory?._id || p.subCategory || '',
            brand: p.brand?._id || p.brand || '',
            basePrice: p.basePrice ?? '',
            salePrice: p.salePrice ?? '',
            currency: p.currency || 'INR',
            sku: p.sku || '',
            stock: p.stock ?? 0,
            lowStockThreshold: p.lowStockThreshold ?? 5,
            gender: p.gender || 'unisex',
            status: p.status || 'active',
            isFeatured: Boolean(p.isFeatured),
            isActive: p.isActive !== false,
            tagsText: (p.tags || []).join(', '),
            images:
              p.images && p.images.length > 0
                ? p.images
                : [{ url: '', alt: '', isPrimary: true }],
            options: opts,
          })

          const defaultMap = {}
          for (const o of p.options || []) {
            if (o.values?.length) defaultMap[o.name] = o.values[0]
          }
          setBulkForm((b) => ({
            ...b,
            skuPrefix: p.sku || '',
            price: p.basePrice ?? '',
            salePrice: p.salePrice ?? '',
          }))
          setSingleVariant((sv) => ({
            ...sv,
            price: p.basePrice ?? '',
            salePrice: p.salePrice ?? '',
            optionMap: defaultMap,
          }))
        }
        setVariants(Array.isArray(varRes?.data) ? varRes.data : [])
      }
    } catch (err) {
      setError(err.message || 'Failed to load product data')
    } finally {
      setLoading(false)
    }
  }, [id, isEdit])

  useEffect(() => {
    loadFormContext()
  }, [loadFormContext])

  const reloadVariants = async () => {
    if (!isEdit) return
    const res = await apiFetch(`/products/${id}/variants?limit=100`)
    setVariants(Array.isArray(res?.data) ? res.data : [])
  }

  const handleProductSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    const cleanImages = form.images
      .filter((img) => img.url && img.url.trim())
      .map((img, idx, arr) => ({
        url: img.url.trim(),
        alt: (img.alt || form.name).trim(),
        isPrimary: arr.some((x) => x.isPrimary) ? Boolean(img.isPrimary) : idx === 0,
      }))

    const cleanOptions = form.options
      .filter((o) => o.name.trim() && o.valuesText.trim())
      .map((o) => ({
        name: o.name.trim(),
        values: o.valuesText
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean),
      }))
      .filter((o) => o.values.length > 0)

    const cleanTags = form.tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)

    const payload = {
      name: form.name.trim(),
      shortDescription: form.shortDescription.trim() || undefined,
      description: form.description.trim(),
      category: form.category,
      subCategory: form.subCategory || null,
      brand: form.brand || null,
      basePrice: Number(form.basePrice),
      salePrice: form.salePrice !== '' && form.salePrice !== null ? Number(form.salePrice) : null,
      currency: form.currency || 'INR',
      sku: form.sku.trim() || undefined,
      stock: Number(form.stock) || 0,
      lowStockThreshold: Number(form.lowStockThreshold) || 5,
      gender: form.gender || 'unisex',
      status: form.status,
      isFeatured: Boolean(form.isFeatured),
      isActive: Boolean(form.isActive),
      tags: cleanTags,
      images: cleanImages,
      options: cleanOptions,
    }

    try {
      if (isEdit) {
        await apiFetch(`/products/${id}`, { method: 'PATCH', body: payload })
        setSavedOptions(cleanOptions)
        setSuccess('Product saved successfully.')
        await refreshCatalog()
        await loadFormContext()
      } else {
        const res = await apiFetch('/products', { method: 'POST', body: payload })
        const created = res?.data?.product
        await refreshCatalog()
        navigate(`/admin/products/${created._id}`, { replace: true })
      }
    } catch (err) {
      const detail = err.errors?.map((x) => `${x.field}: ${x.message}`).join('; ')
      setError(detail ? `${err.message} (${detail})` : err.message || 'Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  const handleBulkGenerate = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setVariantBusy(true)
    try {
      const body = {
        stock: Number(bulkForm.stock) || 0,
      }
      if (bulkForm.skuPrefix.trim()) body.skuPrefix = bulkForm.skuPrefix.trim()
      if (bulkForm.price !== '') body.price = Number(bulkForm.price)
      if (bulkForm.salePrice !== '') body.salePrice = Number(bulkForm.salePrice)

      const res = await apiFetch(`/products/${id}/variants/bulk`, {
        method: 'POST',
        body,
      })
      const createdCount = res?.data?.createdCount ?? 0
      const skippedCount = res?.data?.skippedCount ?? 0
      setSuccess(`Generated ${createdCount} variant(s) (${skippedCount} existing skipped).`)
      await reloadVariants()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Bulk variant generation failed')
    } finally {
      setVariantBusy(false)
    }
  }

  const handleCreateSingleVariant = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setVariantBusy(true)
    try {
      const optionValues = savedOptions.map((opt) => ({
        name: opt.name,
        value: singleVariant.optionMap[opt.name] || opt.values[0],
      }))
      await apiFetch(`/products/${id}/variants`, {
        method: 'POST',
        body: {
          sku: singleVariant.sku.trim(),
          optionValues,
          price: Number(singleVariant.price || form.basePrice),
          salePrice:
            singleVariant.salePrice !== '' ? Number(singleVariant.salePrice) : null,
          stock: Number(singleVariant.stock) || 0,
        },
      })
      setSingleVariant((sv) => ({ ...sv, sku: '' }))
      setSuccess('Variant added.')
      await reloadVariants()
      await refreshCatalog()
    } catch (err) {
      const detail = err.errors?.map((x) => `${x.field}: ${x.message}`).join('; ')
      setError(detail ? `${err.message} (${detail})` : err.message || 'Failed to add variant')
    } finally {
      setVariantBusy(false)
    }
  }

  const handleUpdateVariantField = (variantId, field, value) => {
    setVariants((prev) =>
      prev.map((v) => (v._id === variantId ? { ...v, [field]: value } : v))
    )
  }

  const handleSaveVariantRow = async (v) => {
    setError('')
    setSuccess('')
    setVariantBusy(true)
    try {
      await apiFetch(`/variants/${v._id}`, {
        method: 'PATCH',
        body: {
          sku: v.sku,
          price: Number(v.price),
          salePrice:
            v.salePrice !== '' && v.salePrice !== null && v.salePrice !== undefined
              ? Number(v.salePrice)
              : null,
          stock: Number(v.stock),
          isActive: Boolean(v.isActive),
        },
      })
      setSuccess(`Updated variant ${v.sku}`)
      await reloadVariants()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to update variant')
    } finally {
      setVariantBusy(false)
    }
  }

  const handleDeleteVariant = async (v) => {
    if (!window.confirm(`Delete variant "${v.sku}"?`)) return
    setError('')
    setSuccess('')
    setVariantBusy(true)
    try {
      await apiFetch(`/variants/${v._id}`, { method: 'DELETE' })
      setSuccess(`Deleted variant ${v.sku}`)
      await reloadVariants()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to delete variant')
    } finally {
      setVariantBusy(false)
    }
  }

  if (loading) {
    return <p className="muted">Loading product...</p>
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>{isEdit ? `Edit: ${form.name}` : 'Add New Product'}</h1>
          <p className="muted" style={{ fontSize: 14 }}>
            {isEdit
              ? 'Update product fields or manage its variants below.'
              : 'Save the product first, then generate or add variants if needed.'}
          </p>
        </div>
        <Link to="/admin/products" className="admin-btn admin-btn-secondary">
          ← Back to Products
        </Link>
      </div>

      {error && <div className="admin-alert error">{error}</div>}
      {success && <div className="admin-alert success">{success}</div>}

      <form className="admin-card" onSubmit={handleProductSubmit}>
        <h3>Product Details</h3>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="prod-name">Product Name *</label>
            <input
              id="prod-name"
              className="admin-input"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="prod-short">Short Description</label>
            <input
              id="prod-short"
              className="admin-input"
              value={form.shortDescription}
              onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
            />
          </div>
        </div>

        <div className="admin-field">
          <label htmlFor="prod-desc">Description *</label>
          <textarea
            id="prod-desc"
            className="admin-textarea"
            required
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>

        <div className="admin-grid-3">
          <div className="admin-field">
            <label htmlFor="prod-cat">Category *</label>
            <select
              id="prod-cat"
              className="admin-select"
              required
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.ancestors?.length ? `${c.ancestors.map((a) => a.name).join(' / ')} / ` : ''}
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="prod-subcat">Subcategory</label>
            <select
              id="prod-subcat"
              className="admin-select"
              value={form.subCategory}
              onChange={(e) => setForm((f) => ({ ...f, subCategory: e.target.value }))}
            >
              <option value="">None</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="prod-brand">Brand</label>
            <select
              id="prod-brand"
              className="admin-select"
              value={form.brand}
              onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
            >
              <option value="">None</option>
              {brands.map((b) => (
                <option key={b._id} value={b._id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="admin-grid-3">
          <div className="admin-field">
            <label htmlFor="prod-base-price">Base Price ({form.currency}) *</label>
            <input
              id="prod-base-price"
              className="admin-input"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.basePrice}
              onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="prod-sale-price">Sale Price (optional)</label>
            <input
              id="prod-sale-price"
              className="admin-input"
              type="number"
              min="0"
              step="0.01"
              value={form.salePrice}
              onChange={(e) => setForm((f) => ({ ...f, salePrice: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="prod-currency">Currency</label>
            <input
              id="prod-currency"
              className="admin-input"
              maxLength={3}
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))}
            />
          </div>
        </div>

        <div className="admin-grid-3">
          <div className="admin-field">
            <label htmlFor="prod-sku">SKU (Simple Product)</label>
            <input
              id="prod-sku"
              className="admin-input"
              placeholder="e.g. DRS-SUIT-01"
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="prod-stock">Stock (Simple Product)</label>
            <input
              id="prod-stock"
              className="admin-input"
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="prod-gender">Collection (Men / Women)</label>
            <select
              id="prod-gender"
              className="admin-select"
              value={form.gender}
              onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
            >
              <option value="unisex">Both (Men &amp; Women)</option>
              <option value="women">Women</option>
              <option value="men">Men</option>
            </select>
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="prod-status">Status</label>
            <select
              id="prod-status"
              className="admin-select"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="prod-tags">Tags (comma-separated)</label>
            <input
              id="prod-tags"
              className="admin-input"
              placeholder="suits, new in, tailoring"
              value={form.tagsText}
              onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
            />
          </div>
        </div>

        <div className="admin-field">
          <div className="admin-head">
            <label>Images</label>
            <div className="admin-actions">
              <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                {uploadingImages ? 'Uploading...' : '+ Upload Files'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  disabled={uploadingImages}
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || [])
                    e.target.value = ''
                    if (files.length === 0) return
                    setUploadingImages(true)
                    setError('')
                    try {
                      const fd = new FormData()
                      for (const f of files.slice(0, 8)) fd.append('images', f)
                      fd.append('folder', 'doris/products')
                      const res = await apiUpload('/uploads/images', fd)
                      const uploaded = (res?.data?.images || []).map((img) => ({
                        url: img.optimizedUrl || img.url,
                        alt: form.name || '',
                        isPrimary: false,
                      }))
                      if (uploaded.length > 0) {
                        setForm((prev) => {
                          const existing = prev.images.filter((x) => x.url && x.url.trim())
                          const merged = [...existing, ...uploaded]
                          if (!merged.some((x) => x.isPrimary) && merged[0]) {
                            merged[0] = { ...merged[0], isPrimary: true }
                          }
                          return { ...prev, images: merged }
                        })
                      }
                    } catch (err) {
                      setError(err.message || 'Image upload failed')
                    } finally {
                      setUploadingImages(false)
                    }
                  }}
                />
              </label>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    images: [...f.images, { url: '', alt: '', isPrimary: false }],
                  }))
                }
              >
                + Add Image URL
              </button>
            </div>
          </div>
          {form.images.map((img, idx) => (
            <div key={idx} className="admin-toolbar">
              <input
                className="admin-input"
                style={{ flex: '2 1 240px' }}
                placeholder="/images/classic-white-suit.jpg or https://..."
                value={img.url}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    images: f.images.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)),
                  }))
                }
              />
              <input
                className="admin-input"
                style={{ flex: '1 1 140px' }}
                placeholder="Alt text"
                value={img.alt}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    images: f.images.map((x, i) => (i === idx ? { ...x, alt: e.target.value } : x)),
                  }))
                }
              />
              <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                Upload
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  disabled={uploadingImages}
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    setUploadingImages(true)
                    setError('')
                    try {
                      const fd = new FormData()
                      fd.append('image', file)
                      fd.append('folder', 'doris/products')
                      const res = await apiUpload('/uploads/image', fd)
                      const url = res?.data?.optimizedUrl || res?.data?.url || ''
                      if (url) {
                        setForm((f) => ({
                          ...f,
                          images: f.images.map((x, i) => (i === idx ? { ...x, url } : x)),
                        }))
                      }
                    } catch (err) {
                      setError(err.message || 'Image upload failed')
                    } finally {
                      setUploadingImages(false)
                    }
                  }}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <input
                  type="radio"
                  name="primaryImage"
                  checked={Boolean(img.isPrimary)}
                  onChange={() =>
                    setForm((f) => ({
                      ...f,
                      images: f.images.map((x, i) => ({ ...x, isPrimary: i === idx })),
                    }))
                  }
                />
                Primary
              </label>
              {form.images.length > 1 && (
                <button
                  type="button"
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      images: f.images.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="admin-field">
          <div className="admin-head">
            <div>
              <label>Variant Options (Option Type &amp; Choices)</label>
              <p className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                Example: Row 1 → Option Type: <strong>Color</strong>, Choices: <strong>Red, Black</strong> · Row 2 → Option Type: <strong>Size</strong>, Choices: <strong>S, M, L</strong>
              </p>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  options: [...f.options, { name: '', valuesText: '' }],
                }))
              }
            >
              + Add Option
            </button>
          </div>
          {form.options.length === 0 && (
            <p className="muted" style={{ fontSize: 13 }}>
              No options defined (simple product). Click <strong>+ Add Option</strong> to add choices like <strong>Color</strong> or <strong>Size</strong>.
            </p>
          )}
          {form.options.map((opt, idx) => (
            <div key={idx} className="admin-toolbar" style={{ alignItems: 'flex-end' }}>
              <div className="admin-field" style={{ flex: '1 1 150px' }}>
                <label style={{ fontSize: 11 }}>Option Type</label>
                <input
                  className="admin-input"
                  placeholder="e.g. Color or Size"
                  value={opt.name}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      options: f.options.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)),
                    }))
                  }
                />
              </div>
              <div className="admin-field" style={{ flex: '2 1 260px' }}>
                <label style={{ fontSize: 11 }}>Choices (comma-separated)</label>
                <input
                  className="admin-input"
                  placeholder="e.g. Red, Black  or  XS, S, M, L"
                  value={opt.valuesText}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      options: f.options.map((x, i) =>
                        i === idx ? { ...x, valuesText: e.target.value } : x
                      ),
                    }))
                  }
                />
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-btn-sm"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    options: f.options.filter((_, i) => i !== idx),
                  }))
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
          <div className="admin-toolbar">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
              />
              Featured product
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              Active
            </label>
          </div>

          <button className="admin-btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Product Changes' : 'Create Product'}
          </button>
        </div>
      </form>

      {isEdit && (
        <div className="admin-card">
          <div className="admin-head">
            <div>
              <h3>Variants ({variants.length})</h3>
              <p className="muted" style={{ fontSize: 13 }}>
                Save product options above first before generating or adding variants.
              </p>
            </div>
          </div>

          {savedOptions.length === 0 ? (
            <p className="muted" style={{ fontSize: 14 }}>
              This product has no saved options yet. Add an option above and click <strong>Save Product Changes</strong> to enable variants.
            </p>
          ) : (
            <>
              <form className="admin-card" style={{ background: 'var(--subtle)' }} onSubmit={handleBulkGenerate}>
                <div>
                  <strong>Option A: Auto-Create All Combinations at Once</strong>
                  <p className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    Generates every Color × Size combination automatically with the same starting price and stock.
                  </p>
                </div>
                <div className="admin-grid-3">
                  <div className="admin-field">
                    <label>SKU Prefix</label>
                    <input
                      className="admin-input"
                      placeholder="e.g. DRS-TEE"
                      value={bulkForm.skuPrefix}
                      onChange={(e) => setBulkForm((b) => ({ ...b, skuPrefix: e.target.value }))}
                    />
                  </div>
                  <div className="admin-field">
                    <label>Price ({form.currency})</label>
                    <input
                      className="admin-input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={bulkForm.price}
                      onChange={(e) => setBulkForm((b) => ({ ...b, price: e.target.value }))}
                    />
                  </div>
                  <div className="admin-field">
                    <label>Initial Stock</label>
                    <input
                      className="admin-input"
                      type="number"
                      min="0"
                      value={bulkForm.stock}
                      onChange={(e) => setBulkForm((b) => ({ ...b, stock: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <button className="admin-btn admin-btn-sm" type="submit" disabled={variantBusy}>
                    {variantBusy ? 'Working...' : 'Generate Missing Variants'}
                  </button>
                </div>
              </form>

              <form className="admin-card" style={{ background: 'var(--subtle)' }} onSubmit={handleCreateSingleVariant}>
                <div>
                  <strong>Option B: Add One Specific Combination Manually</strong>
                  <p className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    Use this if you only want to add one specific size/color with its own SKU, price, and stock.
                  </p>
                </div>
                <div className="admin-toolbar">
                  <input
                    className="admin-input"
                    style={{ flex: '1 1 160px' }}
                    required
                    placeholder="Variant SKU *"
                    value={singleVariant.sku}
                    onChange={(e) => setSingleVariant((sv) => ({ ...sv, sku: e.target.value }))}
                  />
                  {savedOptions.map((opt) => (
                    <select
                      key={opt.name}
                      className="admin-select"
                      style={{ flex: '1 1 130px' }}
                      value={singleVariant.optionMap[opt.name] || opt.values[0] || ''}
                      onChange={(e) =>
                        setSingleVariant((sv) => ({
                          ...sv,
                          optionMap: { ...sv.optionMap, [opt.name]: e.target.value },
                        }))
                      }
                    >
                      {opt.values.map((v) => (
                        <option key={v} value={v}>
                          {opt.name}: {v}
                        </option>
                      ))}
                    </select>
                  ))}
                  <input
                    className="admin-input"
                    style={{ width: 110 }}
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder="Price"
                    value={singleVariant.price}
                    onChange={(e) => setSingleVariant((sv) => ({ ...sv, price: e.target.value }))}
                  />
                  <input
                    className="admin-input"
                    style={{ width: 90 }}
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={singleVariant.stock}
                    onChange={(e) => setSingleVariant((sv) => ({ ...sv, stock: e.target.value }))}
                  />
                  <button className="admin-btn admin-btn-sm" type="submit" disabled={variantBusy}>
                    + Add Variant
                  </button>
                </div>
              </form>
            </>
          )}

          {variants.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Options</th>
                    <th>Price ({form.currency})</th>
                    <th>Sale Price</th>
                    <th>Stock</th>
                    <th>Active</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v) => (
                    <tr key={v._id}>
                      <td>
                        <input
                          className="admin-input"
                          style={{ minWidth: 130 }}
                          value={v.sku}
                          onChange={(e) => handleUpdateVariantField(v._id, 'sku', e.target.value)}
                        />
                      </td>
                      <td>
                        {(v.optionValues || [])
                          .map((ov) => `${ov.name}: ${ov.value}`)
                          .join(' · ')}
                        <div className="muted" style={{ fontSize: 12 }}>
                          {formatMoney(
                            v.salePrice != null && v.salePrice < v.price ? v.salePrice : v.price,
                            form.currency
                          )}
                        </div>
                      </td>
                      <td>
                        <input
                          className="admin-input"
                          style={{ width: 100 }}
                          type="number"
                          min="0"
                          step="0.01"
                          value={v.price}
                          onChange={(e) => handleUpdateVariantField(v._id, 'price', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          className="admin-input"
                          style={{ width: 100 }}
                          type="number"
                          min="0"
                          step="0.01"
                          value={v.salePrice ?? ''}
                          onChange={(e) =>
                            handleUpdateVariantField(v._id, 'salePrice', e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          className="admin-input"
                          style={{ width: 80 }}
                          type="number"
                          min="0"
                          value={v.stock}
                          onChange={(e) => handleUpdateVariantField(v._id, 'stock', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={v.isActive !== false}
                          onChange={(e) =>
                            handleUpdateVariantField(v._id, 'isActive', e.target.checked)
                          }
                        />
                      </td>
                      <td>
                        <div className="admin-actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm"
                            disabled={variantBusy}
                            onClick={() => handleSaveVariantRow(v)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-danger admin-btn-sm"
                            disabled={variantBusy}
                            onClick={() => handleDeleteVariant(v)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  )
}
