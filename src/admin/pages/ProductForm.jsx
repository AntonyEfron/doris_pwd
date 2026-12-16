import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { apiFetch, apiUpload } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { useStore } from '../../context/StoreContext'
import { ProductFormSkeleton } from '../../components/Skeletons'
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ExternalLinkIcon,
  ImageIcon,
  LayersIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from '../components/AdminIcons'
import {
  AlertBanner,
  ConfirmModal,
  SwitchToggle,
  resolveColorHex,
} from '../components/AdminUI'

const SIZE_QUICK_VALUES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size']
const COLOR_QUICK_VALUES = [
  'Black',
  'White',
  'Ivory',
  'Cream',
  'Beige',
  'Sand',
  'Navy',
  'Burgundy',
  'Olive',
  'Sky',
]
const TAG_QUICK_VALUES = ['new in', 'bestseller', 'tailored', 'festive', 'limited']

const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
}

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
  gender: 'women',
  status: 'active',
  isFeatured: false,
  isActive: true,
  tags: [],
  images: [],
  options: [],
}

function buildSkuPrefix(name, sku) {
  if (sku && sku.trim()) return sku.trim().toUpperCase()
  const clean = String(name || 'DRS')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 10)
  return clean || 'DRS'
}

function serializeOptionsForCompare(opts) {
  return JSON.stringify(
    (opts || [])
      .map((o) => ({
        name: String(o.name || '').trim().toLowerCase(),
        values: (o.values || []).map((v) => String(v).trim().toLowerCase()).filter(Boolean),
      }))
      .filter((o) => o.name && o.values.length > 0)
  )
}

function MediaThumbnail({ url, alt }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    setBroken(false)
  }, [url])

  if (!url || broken) {
    return (
      <div className="admin-prod-card-placeholder" style={{ fontSize: 11, padding: 8, textAlign: 'center' }}>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 4 }}>
          <ImageIcon width={22} height={22} />
          <span>{broken ? 'Image preview failed' : 'No preview'}</span>
        </div>
      </div>
    )
  }

  return <img src={url} alt={alt || 'Product photo'} onError={() => setBroken(true)} />
}

function OptionChipInput({ option, onUpdateValues }) {
  const [draft, setDraft] = useState('')
  const isSizeOpt = /size/i.test(option.name)
  const isColorOpt = /colou?r/i.test(option.name)

  const addValues = (raw) => {
    const incoming = String(raw || '')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
    if (incoming.length === 0) return
    const existingLower = new Set(option.values.map((v) => v.toLowerCase()))
    const merged = [...option.values]
    for (const item of incoming) {
      if (!existingLower.has(item.toLowerCase())) {
        existingLower.add(item.toLowerCase())
        merged.push(item)
      }
    }
    onUpdateValues(merged)
    setDraft('')
  }

  const toggleQuickValue = (val) => {
    const exists = option.values.some((v) => v.toLowerCase() === val.toLowerCase())
    if (exists) {
      onUpdateValues(option.values.filter((v) => v.toLowerCase() !== val.toLowerCase()))
    } else {
      onUpdateValues([...option.values, val])
    }
  }

  return (
    <div className="admin-field">
      <span className="admin-field-label">Choices</span>

      {option.values.length > 0 && (
        <div className="admin-tag-chips">
          {option.values.map((val, vIdx) => {
            const dotColor = isColorOpt ? resolveColorHex(val) : ''
            return (
              <span key={`${val}-${vIdx}`} className="admin-value-chip">
                {dotColor && <span className="admin-swatch-dot" style={{ background: dotColor }} />}
                <span>{val}</span>
                <button
                  type="button"
                  aria-label={`Remove ${val}`}
                  onClick={() => onUpdateValues(option.values.filter((_, i) => i !== vIdx))}
                >
                  <CloseIcon width={11} height={11} />
                </button>
              </span>
            )
          })}
        </div>
      )}

      <div className="admin-toolbar" style={{ gap: 8 }}>
        <input
          className="admin-input"
          style={{ flex: '1 1 180px' }}
          placeholder={
            isSizeOpt
              ? 'Type size (e.g. XS, S, M) and press Enter'
              : isColorOpt
                ? 'Type color (e.g. Ivory, Noir) and press Enter'
                : 'Type choice and press Enter (or comma-separated)'
          }
          value={draft}
          onChange={(e) => {
            const val = e.target.value
            if (val.includes(',')) {
              addValues(val)
            } else {
              setDraft(val)
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addValues(draft)
            }
          }}
        />
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          disabled={!draft.trim()}
          onClick={() => addValues(draft)}
        >
          Add
        </button>
      </div>

      {isSizeOpt && (
        <div className="admin-chip-row">
          <span className="muted" style={{ fontSize: 11.5 }}>Quick sizes:</span>
          {SIZE_QUICK_VALUES.map((sz) => {
            const active = option.values.some((v) => v.toLowerCase() === sz.toLowerCase())
            return (
              <button
                key={sz}
                type="button"
                className={`admin-chip ${active ? 'active' : ''}`}
                onClick={() => toggleQuickValue(sz)}
              >
                {sz}
              </button>
            )
          })}
        </div>
      )}

      {isColorOpt && (
        <div className="admin-chip-row">
          <span className="muted" style={{ fontSize: 11.5 }}>Quick colors:</span>
          {COLOR_QUICK_VALUES.map((clr) => {
            const active = option.values.some((v) => v.toLowerCase() === clr.toLowerCase())
            const dotColor = resolveColorHex(clr)
            return (
              <button
                key={clr}
                type="button"
                className={`admin-chip ${active ? 'active' : ''}`}
                onClick={() => toggleQuickValue(clr)}
              >
                {dotColor && <span className="admin-swatch-dot" style={{ background: dotColor }} />}
                <span>{clr}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function ProductForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const { refreshCatalog } = useStore()

  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [productSlug, setProductSlug] = useState('')
  const [productMode, setProductMode] = useState('simple') // 'simple' | 'variants'
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [variants, setVariants] = useState([])
  const [origVariantsMap, setOrigVariantsMap] = useState({})
  const [savedOptions, setSavedOptions] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [variantBusy, setVariantBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(() => location.state?.flashSuccess || '')

  // Media URL adder
  const [urlInput, setUrlInput] = useState('')
  const [tagDraft, setTagDraft] = useState('')

  // Variant setup on NEW product creation
  const [autoGenerateOnCreate, setAutoGenerateOnCreate] = useState(true)
  const [createVariantDefaults, setCreateVariantDefaults] = useState({
    skuPrefix: '',
    price: '',
    stock: 10,
  })

  // Existing product variant generator tabs
  const [generatorTab, setGeneratorTab] = useState('bulk') // 'bulk' | 'single'
  const [bulkForm, setBulkForm] = useState({
    skuPrefix: '',
    price: '',
    salePrice: '',
    stock: 10,
  })
  const [singleVariant, setSingleVariant] = useState({
    sku: '',
    price: '',
    salePrice: '',
    stock: 10,
    optionMap: {},
  })

  // Batch variant tools & search
  const [variantFilter, setVariantFilter] = useState('')
  const [batchStockInput, setBatchStockInput] = useState('10')
  const [confirmDeleteVariant, setConfirmDeleteVariant] = useState(null)

  const syncVariantsState = useCallback((list) => {
    setVariants(list)
    const map = {}
    for (const v of list) {
      map[v._id] = {
        sku: v.sku || '',
        price: String(v.price ?? ''),
        salePrice: v.salePrice !== null && v.salePrice !== undefined ? String(v.salePrice) : '',
        stock: Number(v.stock ?? 0),
        isActive: v.isActive !== false,
      }
    }
    setOrigVariantsMap(map)
  }, [])

  const loadFormContext = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [catRes, brandRes] = await Promise.all([
        apiFetch('/categories?limit=100'),
        apiFetch('/brands?limit=50').catch(() => null),
      ])
      setCategories(Array.isArray(catRes?.data) ? catRes.data : [])
      setBrands(Array.isArray(brandRes?.data) ? brandRes.data : [])

      if (isEdit) {
        const [prodRes, varRes] = await Promise.all([
          apiFetch(`/products/${id}`),
          apiFetch(`/products/${id}/variants?limit=100`),
        ])
        const p = prodRes?.data?.product
        const varList = Array.isArray(varRes?.data) ? varRes.data : []

        if (p) {
          const opts = Array.isArray(p.options)
            ? p.options.map((o) => ({
                name: o.name || '',
                values: Array.isArray(o.values) ? o.values.filter(Boolean) : [],
              }))
            : []
          setSavedOptions(opts)
          setProductSlug(p.slug || p._id)
          setProductMode(p.hasVariants || opts.length > 0 || varList.length > 0 ? 'variants' : 'simple')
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
            tags: Array.isArray(p.tags) ? p.tags : [],
            images: Array.isArray(p.images) ? p.images : [],
            options: opts,
          })

          const defaultMap = {}
          for (const o of opts) {
            if (o.values?.length) defaultMap[o.name] = o.values[0]
          }
          setBulkForm((b) => ({
            ...b,
            skuPrefix: p.sku || buildSkuPrefix(p.name, p.sku),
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
        syncVariantsState(varList)
      } else {
        setForm(EMPTY_PRODUCT)
        setProductSlug('')
        setProductMode('simple')
        setSavedOptions([])
        setCreateVariantDefaults({ skuPrefix: '', price: '', stock: 10 })
        syncVariantsState([])
      }
    } catch (err) {
      setError(err.message || 'Failed to load product data')
    } finally {
      setLoading(false)
    }
  }, [id, isEdit, syncVariantsState])

  useEffect(() => {
    if (location.state?.flashSuccess) {
      setSuccess(location.state.flashSuccess)
    } else if (!isEdit) {
      setSuccess('')
    }
  }, [id, isEdit, location.state])

  useEffect(() => {
    loadFormContext()
  }, [loadFormContext])

  const reloadVariants = async () => {
    if (!isEdit) return
    const res = await apiFetch(`/products/${id}/variants?limit=100`)
    syncVariantsState(Array.isArray(res?.data) ? res.data : [])
  }

  // Computed metrics & validations
  const currencySymbol = CURRENCY_SYMBOLS[form.currency] || `${form.currency || 'INR'} `
  const numBase = Number(form.basePrice)
  const hasSaleInput = form.salePrice !== '' && form.salePrice !== null && form.salePrice !== undefined
  const numSale = hasSaleInput ? Number(form.salePrice) : null
  const saleInvalid = hasSaleInput && Number.isFinite(numBase) && Number.isFinite(numSale) && numSale > numBase
  const discountPct =
    !saleInvalid && hasSaleInput && numBase > 0 && numSale < numBase
      ? Math.round(((numBase - numSale) / numBase) * 100)
      : 0

  const cleanOptions = useMemo(
    () =>
      form.options
        .map((o) => ({
          name: o.name.trim(),
          values: o.values.map((v) => v.trim()).filter(Boolean),
        }))
        .filter((o) => o.name && o.values.length > 0),
    [form.options]
  )

  const combinationCount = useMemo(() => {
    if (cleanOptions.length === 0) return 0
    return cleanOptions.reduce((acc, o) => acc * o.values.length, 1)
  }, [cleanOptions])

  const optionsChanged = useMemo(() => {
    if (!isEdit) return false
    return serializeOptionsForCompare(cleanOptions) !== serializeOptionsForCompare(savedOptions)
  }, [isEdit, cleanOptions, savedOptions])

  const orderedSubCategories = useMemo(() => {
    const eligible = categories.filter((c) => c._id !== form.category)
    const directChildren = eligible.filter(
      (c) => String(c.parent?._id || c.parent || '') === String(form.category || '')
    )
    const others = eligible.filter(
      (c) => String(c.parent?._id || c.parent || '') !== String(form.category || '')
    )
    return { directChildren, others }
  }, [categories, form.category])

  const dirtyVariants = useMemo(() => {
    return variants.filter((v) => {
      const orig = origVariantsMap[v._id]
      if (!orig) return false
      const currSale =
        v.salePrice !== null && v.salePrice !== undefined && v.salePrice !== ''
          ? String(v.salePrice)
          : ''
      return (
        String(v.sku || '') !== orig.sku ||
        String(v.price ?? '') !== orig.price ||
        currSale !== orig.salePrice ||
        Number(v.stock ?? 0) !== orig.stock ||
        Boolean(v.isActive !== false) !== orig.isActive
      )
    })
  }, [variants, origVariantsMap])

  const filteredVariants = useMemo(() => {
    const term = variantFilter.trim().toLowerCase()
    if (!term) return variants
    return variants.filter((v) => {
      const skuMatch = String(v.sku || '').toLowerCase().includes(term)
      const optMatch = (v.optionValues || []).some(
        (ov) =>
          ov.name.toLowerCase().includes(term) || ov.value.toLowerCase().includes(term)
      )
      return skuMatch || optMatch
    })
  }, [variants, variantFilter])

  // Image handlers
  const handleMultiFileUpload = async (fileList) => {
    const files = Array.from(fileList || [])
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
          const merged = [...prev.images, ...uploaded]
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
  }

  const handleAddImageUrl = () => {
    const trimmed = urlInput.trim()
    if (!trimmed) return
    setForm((prev) => {
      const hasPrimary = prev.images.some((x) => x.isPrimary)
      return {
        ...prev,
        images: [
          ...prev.images,
          { url: trimmed, alt: prev.name || '', isPrimary: !hasPrimary },
        ],
      }
    })
    setUrlInput('')
  }

  const moveImage = (idx, dir) => {
    const target = idx + dir
    setForm((prev) => {
      if (target < 0 || target >= prev.images.length) return prev
      const next = [...prev.images]
      const [item] = next.splice(idx, 1)
      next.splice(target, 0, item)
      return { ...prev, images: next }
    })
  }

  const setPrimaryImage = (idx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((x, i) => ({ ...x, isPrimary: i === idx })),
    }))
  }

  const removeImage = (idx) => {
    setForm((prev) => {
      const remaining = prev.images.filter((_, i) => i !== idx)
      if (remaining.length > 0 && !remaining.some((x) => x.isPrimary)) {
        remaining[0] = { ...remaining[0], isPrimary: true }
      }
      return { ...prev, images: remaining }
    })
  }

  // Option preset helpers
  const addOptionPreset = (presetType) => {
    setProductMode('variants')
    setForm((prev) => {
      const next = [...prev.options]
      const hasOption = (name) => next.some((o) => o.name.trim().toLowerCase() === name.toLowerCase())

      if (presetType === 'sizes-standard') {
        if (!hasOption('Size')) next.push({ name: 'Size', values: ['XS', 'S', 'M', 'L', 'XL'] })
      } else if (presetType === 'sizes-plus') {
        if (!hasOption('Size')) next.push({ name: 'Size', values: ['S', 'M', 'L', 'XL', 'XXL'] })
      } else if (presetType === 'color') {
        if (!hasOption('Color')) next.push({ name: 'Color', values: [] })
      } else {
        next.push({ name: '', values: [] })
      }
      return { ...prev, options: next }
    })
  }

  // Tag helpers
  const addTag = (raw) => {
    const items = String(raw || '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
    if (items.length === 0) return
    setForm((prev) => {
      const set = new Set(prev.tags)
      for (const t of items) set.add(t)
      return { ...prev, tags: Array.from(set) }
    })
    setTagDraft('')
  }

  const toggleQuickTag = (tag) => {
    const lower = tag.toLowerCase()
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(lower)
        ? prev.tags.filter((t) => t !== lower)
        : [...prev.tags, lower],
    }))
  }

  // Save Product (+ optional auto-variant creation on new product!)
  const handleProductSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const failWith = (msg) => {
      setError(msg)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    if (form.name.trim().length < 2) {
      failWith('Product name must be at least 2 characters.')
      return
    }
    if (!form.description.trim()) {
      failWith('Please enter a product description.')
      return
    }
    if (!form.category) {
      failWith('Please select a primary category.')
      return
    }
    if (form.basePrice === '' || Number.isNaN(Number(form.basePrice)) || Number(form.basePrice) < 0) {
      failWith('Please enter a valid non-negative base price.')
      return
    }
    if (saleInvalid) {
      failWith('Sale price must be less than or equal to base price.')
      return
    }
    if (isEdit && variants.length > 0 && cleanOptions.length === 0) {
      failWith('This product has existing variants. Delete variants first before removing all options.')
      return
    }

    setSaving(true)

    const cleanImages = form.images
      .filter((img) => img.url && img.url.trim())
      .map((img, idx, arr) => ({
        url: img.url.trim(),
        alt: (img.alt || form.name).trim(),
        isPrimary: arr.some((x) => x.isPrimary) ? Boolean(img.isPrimary) : idx === 0,
      }))

    const effectiveOptions =
      productMode === 'simple' && variants.length === 0 ? [] : cleanOptions

    const payload = {
      name: form.name.trim(),
      shortDescription: form.shortDescription.trim() || undefined,
      description: form.description.trim(),
      category: form.category,
      subCategory: form.subCategory && form.subCategory !== form.category ? form.subCategory : null,
      brand: form.brand || null,
      basePrice: Number(form.basePrice),
      salePrice: hasSaleInput ? Number(form.salePrice) : null,
      currency: form.currency || 'INR',
      sku: form.sku.trim() || undefined,
      stock: Number(form.stock) || 0,
      lowStockThreshold: Number(form.lowStockThreshold) || 5,
      gender: form.gender || 'unisex',
      status: form.status,
      isFeatured: Boolean(form.isFeatured),
      isActive: Boolean(form.isActive),
      tags: form.tags,
      images: cleanImages,
      options: effectiveOptions,
    }

    try {
      if (isEdit) {
        await apiFetch(`/products/${id}`, { method: 'PATCH', body: payload })
        setSavedOptions(effectiveOptions)
        setSuccess('Product details saved successfully.')
        await refreshCatalog()
        await loadFormContext()
      } else {
        const res = await apiFetch('/products', { method: 'POST', body: payload })
        const created = res?.data?.product

        let flashMsg = `Created "${created.name}".`
        if (
          productMode === 'variants' &&
          autoGenerateOnCreate &&
          effectiveOptions.length > 0
        ) {
          try {
            const prefix =
              createVariantDefaults.skuPrefix.trim() ||
              buildSkuPrefix(form.name, form.sku)
            const varBody = {
              skuPrefix: prefix,
              stock: Math.max(0, Number(createVariantDefaults.stock) || 0),
              price:
                createVariantDefaults.price !== ''
                  ? Number(createVariantDefaults.price)
                  : Number(form.basePrice),
            }
            if (hasSaleInput) varBody.salePrice = Number(form.salePrice)
            const bulkRes = await apiFetch(`/products/${created._id}/variants/bulk`, {
              method: 'POST',
              body: varBody,
            })
            const count = bulkRes?.data?.createdCount ?? 0
            flashMsg = `Created "${created.name}" with ${count} variant(s) ready!`
          } catch (varErr) {
            flashMsg = `Created "${created.name}", but auto-generating variants failed: ${varErr.message}`
          }
        }

        await refreshCatalog()
        navigate(`/admin/products/${created._id}`, {
          replace: true,
          state: { flashSuccess: flashMsg },
        })
      }
    } catch (err) {
      const detail = err.errors?.map((x) => `${x.field}: ${x.message}`).join('; ')
      setError(detail ? `${err.message} (${detail})` : err.message || 'Failed to save product')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
    }
  }

  // Variant actions on existing product
  const handleBulkGenerate = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setVariantBusy(true)
    try {
      const body = {
        stock: Math.max(0, Number(bulkForm.stock) || 0),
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
      setSuccess(`Generated ${createdCount} new variant(s) (${skippedCount} already existed).`)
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
          stock: Math.max(0, Number(singleVariant.stock) || 0),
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

  const patchVariant = (v) =>
    apiFetch(`/variants/${v._id}`, {
      method: 'PATCH',
      body: {
        sku: String(v.sku || '').trim(),
        price: Number(v.price),
        salePrice:
          v.salePrice !== '' && v.salePrice !== null && v.salePrice !== undefined
            ? Number(v.salePrice)
            : null,
        stock: Math.max(0, Math.trunc(Number(v.stock) || 0)),
        isActive: Boolean(v.isActive !== false),
      },
    })

  const handleSaveVariantRow = async (v) => {
    setError('')
    setSuccess('')
    setVariantBusy(true)
    try {
      await patchVariant(v)
      setSuccess(`Saved variant ${v.sku}`)
      await reloadVariants()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to update variant')
    } finally {
      setVariantBusy(false)
    }
  }

  const handleSaveAllDirtyVariants = async () => {
    if (dirtyVariants.length === 0) return
    setError('')
    setSuccess('')
    setVariantBusy(true)
    try {
      await Promise.all(dirtyVariants.map(patchVariant))
      setSuccess(`Saved changes for ${dirtyVariants.length} variant(s).`)
      await reloadVariants()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to save variant changes')
    } finally {
      setVariantBusy(false)
    }
  }

  const handleApplyBatchStock = () => {
    const qty = Math.max(0, Math.trunc(Number(batchStockInput) || 0))
    setVariants((prev) => prev.map((v) => ({ ...v, stock: qty })))
  }

  const handleApplyBasePriceToAll = () => {
    if (!Number.isFinite(numBase)) return
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        price: numBase,
        salePrice: hasSaleInput && !saleInvalid ? numSale : null,
      }))
    )
  }

  const confirmAndDeleteVariant = async () => {
    if (!confirmDeleteVariant) return
    setVariantBusy(true)
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/variants/${confirmDeleteVariant._id}`, { method: 'DELETE' })
      setSuccess(`Deleted variant ${confirmDeleteVariant.sku}`)
      setConfirmDeleteVariant(null)
      await reloadVariants()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to delete variant')
      setConfirmDeleteVariant(null)
    } finally {
      setVariantBusy(false)
    }
  }

  const scrollToSection = (secId) => {
    const el = document.getElementById(secId)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (loading) {
    return <ProductFormSkeleton />
  }

  const primaryPreviewImg =
    (form.images.find((i) => i.isPrimary) || form.images[0])?.url || ''
  const previewEffective =
    !saleInvalid && hasSaleInput && numSale < numBase ? numSale : numBase || 0

  return (
    <>
      {/* Header */}
      <div className="admin-head">
        <div>
          <h1>{isEdit ? form.name || 'Edit Product' : 'Add New Product'}</h1>
          <p className="admin-sub">
            {isEdit
              ? 'Edit product info, photos, pricing, or variant stock & SKUs.'
              : 'Fill in product details, upload photos, and optionally auto-generate size/color variants.'}
          </p>
        </div>
        <div className="admin-actions">
          {isEdit && productSlug && (
            <Link
              to={`/product/${productSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-secondary admin-btn-sm"
            >
              <ExternalLinkIcon width={14} height={14} />
              <span>View Live</span>
            </Link>
          )}
          <Link to="/admin/products" className="admin-btn admin-btn-secondary admin-btn-sm">
            <ArrowLeftIcon width={15} height={15} />
            <span>Products</span>
          </Link>
          <button
            type="submit"
            form="product-main-form"
            className="admin-btn admin-btn-sm admin-desktop-only-flex"
            disabled={saving || saleInvalid}
          >
            <CheckIcon width={15} height={15} />
            <span>{saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}</span>
          </button>
        </div>
      </div>

      {/* Quick Section Jump Pills */}
      <div className="admin-form-jumpbar">
        <div className="admin-tabs-scroll">
          {[
            { id: 'sec-details', label: '1. Details' },
            { id: 'sec-photos', label: `2. Photos (${form.images.length})` },
            { id: 'sec-pricing', label: '3. Pricing & Stock' },
            { id: 'sec-variants', label: `4. Variants${variants.length ? ` (${variants.length})` : ''}` },
            { id: 'sec-org', label: '5. Category & Tags' },
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              className="admin-tab-pill"
              onClick={() => scrollToSection(sec.id)}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      <form id="product-main-form" onSubmit={handleProductSubmit} className="admin-product-layout">
        {/* MAIN COLUMN */}
        <div className="admin-product-col">
          {/* 1. Details */}
          <section id="sec-details" className="admin-card admin-section-anchor">
            <div className="admin-section-title">
              <div>
                <h2>Product Details</h2>
                <p>Core title and editorial description shown to shoppers.</p>
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="prod-name">Product Name *</label>
              <input
                id="prod-name"
                className="admin-input"
                required
                minLength={2}
                placeholder="e.g. Classic Ivory Tailored Suit"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="prod-short">Short Summary (optional)</label>
              <input
                id="prod-short"
                className="admin-input"
                maxLength={500}
                placeholder="One-line highlight (e.g. Hand-finished Italian wool blend)"
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="prod-desc">Full Description *</label>
              <textarea
                id="prod-desc"
                className="admin-textarea"
                required
                placeholder="Describe silhouette, fabric, fit, and care details..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </section>

          {/* 2. Photos */}
          <section id="sec-photos" className="admin-card admin-section-anchor">
            <div className="admin-section-title">
              <div>
                <h2>Product Photos ({form.images.length})</h2>
                <p>First or primary photo appears on store cards. Tap arrows to reorder.</p>
              </div>
            </div>

            {/* Multi-file upload zone */}
            <label className="admin-upload-drop">
              <UploadIcon width={24} height={24} />
              <div>
                <strong style={{ fontSize: 14 }}>
                  {uploadingImages ? 'Uploading photos...' : 'Tap to upload photos from device'}
                </strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  Select up to 8 images at once (JPG, PNG, WebP)
                </div>
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                disabled={uploadingImages}
                onChange={(e) => {
                  const files = e.target.files
                  handleMultiFileUpload(files)
                  e.target.value = ''
                }}
              />
            </label>

            {/* Paste image URL */}
            <div className="admin-toolbar">
              <input
                className="admin-input"
                style={{ flex: '1 1 220px' }}
                placeholder="Or paste image URL (https://... or /images/classic-white-suit.jpg)"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddImageUrl()
                  }
                }}
              />
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={!urlInput.trim()}
                onClick={handleAddImageUrl}
              >
                <PlusIcon width={15} height={15} />
                <span>Add URL</span>
              </button>
            </div>

            {/* Visual Photo Grid */}
            {form.images.length > 0 && (
              <div className="admin-media-grid">
                {form.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className={`admin-media-card ${img.isPrimary ? 'is-primary' : ''}`}
                  >
                    <div className="admin-media-thumb-wrap">
                      <MediaThumbnail url={img.url} alt={img.alt || form.name} />
                      {img.isPrimary && <span className="admin-media-primary-pill">Primary</span>}
                    </div>

                    <div className="admin-media-card-body">
                      <input
                        className="admin-input"
                        placeholder="Alt text"
                        value={img.alt || ''}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            images: f.images.map((x, i) =>
                              i === idx ? { ...x, alt: e.target.value } : x
                            ),
                          }))
                        }
                      />

                      <div className="admin-media-card-foot">
                        {!img.isPrimary ? (
                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary admin-btn-xs"
                            onClick={() => setPrimaryImage(idx)}
                          >
                            Set Primary
                          </button>
                        ) : (
                          <span className="admin-hint-ok" style={{ fontSize: 11 }}>Cover photo</span>
                        )}

                        <div style={{ display: 'flex', gap: 2 }}>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            style={{ width: 28, height: 28 }}
                            disabled={idx === 0}
                            title="Move earlier"
                            aria-label="Move photo earlier"
                            onClick={() => moveImage(idx, -1)}
                          >
                            <ChevronLeftIcon width={14} height={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            style={{ width: 28, height: 28 }}
                            disabled={idx === form.images.length - 1}
                            title="Move later"
                            aria-label="Move photo later"
                            onClick={() => moveImage(idx, 1)}
                          >
                            <ChevronRightIcon width={14} height={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            style={{ width: 28, height: 28 }}
                            title="Remove photo"
                            aria-label="Remove photo"
                            onClick={() => removeImage(idx)}
                          >
                            <TrashIcon width={14} height={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Pricing & Stock Mode */}
          <section id="sec-pricing" className="admin-card admin-section-anchor">
            <div className="admin-section-title">
              <div>
                <h2>Pricing &amp; Inventory Type</h2>
                <p>Set base pricing, optional sale discounts, and choose Simple vs. Variant stock.</p>
              </div>
            </div>

            <div className="admin-grid-3">
              <div className="admin-field">
                <label htmlFor="prod-base-price">Base Price *</label>
                <div className="admin-input-group">
                  <span className="admin-input-prefix">{currencySymbol.trim()}</span>
                  <input
                    id="prod-base-price"
                    className="admin-input with-prefix"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    required
                    placeholder="2999"
                    value={form.basePrice}
                    onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="prod-sale-price">Sale Price (optional)</label>
                <div className="admin-input-group">
                  <span className="admin-input-prefix">{currencySymbol.trim()}</span>
                  <input
                    id="prod-sale-price"
                    className={`admin-input with-prefix ${saleInvalid ? 'has-error' : ''}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="Leave blank if no sale"
                    value={form.salePrice}
                    onChange={(e) => setForm((f) => ({ ...f, salePrice: e.target.value }))}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="prod-currency">Currency</label>
                <select
                  id="prod-currency"
                  className="admin-select"
                  value={form.currency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
            </div>

            {saleInvalid ? (
              <span className="admin-hint-err">
                Sale price cannot be higher than base price ({formatMoney(numBase, form.currency)}).
              </span>
            ) : discountPct > 0 ? (
              <span className="admin-hint-ok">
                {discountPct}% OFF · Shoppers pay {formatMoney(numSale, form.currency)} (save{' '}
                {formatMoney(numBase - numSale, form.currency)})
              </span>
            ) : null}

            {/* Simple vs Variants Switch */}
            <div className="admin-field">
              <span className="admin-field-label">Product Inventory Mode</span>
              <div className="admin-segmented">
                <button
                  type="button"
                  className={`admin-segmented-btn ${productMode === 'simple' ? 'active' : ''}`}
                  onClick={() => setProductMode('simple')}
                >
                  <PackageIcon width={15} height={15} />
                  <span>Simple (Single Stock)</span>
                </button>
                <button
                  type="button"
                  className={`admin-segmented-btn ${productMode === 'variants' ? 'active' : ''}`}
                  onClick={() => setProductMode('variants')}
                >
                  <LayersIcon width={15} height={15} />
                  <span>Sizes / Colors (Variants)</span>
                </button>
              </div>
            </div>

            {productMode === 'simple' ? (
              <>
                {variants.length > 0 && (
                  <AlertBanner
                    type="warn"
                    message={`This product currently has ${variants.length} active variant(s). Stock is controlled by those variants until you delete them below.`}
                  />
                )}
                <div className="admin-grid-3">
                  <div className="admin-field">
                    <label htmlFor="prod-sku">SKU (optional)</label>
                    <input
                      id="prod-sku"
                      className="admin-input"
                      placeholder="e.g. DRS-SUIT-01"
                      value={form.sku}
                      onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="prod-stock">Stock Quantity</label>
                    <div className="admin-stepper">
                      <button
                        type="button"
                        disabled={Number(form.stock) <= 0}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            stock: Math.max(0, Number(f.stock || 0) - 1),
                          }))
                        }
                        aria-label="Decrease stock"
                      >
                        −
                      </button>
                      <input
                        id="prod-stock"
                        type="number"
                        min="0"
                        value={form.stock}
                        onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            stock: Math.max(0, Number(f.stock || 0)) + 1,
                          }))
                        }
                        aria-label="Increase stock"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="admin-field">
                    <label htmlFor="prod-low-stock">Low Stock Alert At</label>
                    <input
                      id="prod-low-stock"
                      className="admin-input"
                      type="number"
                      min="0"
                      value={form.lowStockThreshold}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label htmlFor="prod-sku-var">Base SKU Prefix (optional)</label>
                  <input
                    id="prod-sku-var"
                    className="admin-input"
                    placeholder="e.g. DRS-SUIT"
                    value={form.sku}
                    onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor="prod-low-stock-var">Low Stock Alert Threshold</label>
                  <input
                    id="prod-low-stock-var"
                    className="admin-input"
                    type="number"
                    min="0"
                    value={form.lowStockThreshold}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}
          </section>

          {/* 4. Variant Options Builder */}
          <section id="sec-variants" className="admin-card admin-section-anchor">
            <div className="admin-section-title">
              <div>
                <h2>Variant Options &amp; Combinations</h2>
                <p>
                  Define options like Size and Color with tap-friendly presets, then generate SKUs and stock.
                </p>
              </div>
            </div>

            {/* 1-Tap Presets */}
            <div className="admin-chip-row">
              <span className="muted" style={{ fontSize: 12 }}>Quick add:</span>
              <button
                type="button"
                className="admin-chip"
                onClick={() => addOptionPreset('sizes-standard')}
              >
                + Sizes (XS–XL)
              </button>
              <button
                type="button"
                className="admin-chip"
                onClick={() => addOptionPreset('sizes-plus')}
              >
                + Sizes (S–XXL)
              </button>
              <button
                type="button"
                className="admin-chip"
                onClick={() => addOptionPreset('color')}
              >
                + Color
              </button>
              <button
                type="button"
                className="admin-chip"
                onClick={() => addOptionPreset('custom')}
              >
                + Custom Option
              </button>
            </div>

            {form.options.length === 0 ? (
              <div className="admin-card-subtle">
                <p className="muted" style={{ fontSize: 13.5 }}>
                  No variant options yet. Tap <strong>+ Sizes (XS–XL)</strong> or{' '}
                  <strong>+ Color</strong> above to turn this into a multi-size or multi-color piece.
                </p>
              </div>
            ) : (
              <div className="admin-cards-stack">
                {form.options.map((opt, idx) => (
                  <div key={idx} className="admin-option-card">
                    <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
                      <div className="admin-field" style={{ flex: '1 1 180px' }}>
                        <label>Option Name</label>
                        <input
                          className="admin-input"
                          placeholder="e.g. Size or Color"
                          value={opt.name}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              options: f.options.map((x, i) =>
                                i === idx ? { ...x, name: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger admin-btn-sm"
                        style={{ alignSelf: 'flex-end' }}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            options: f.options.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <TrashIcon width={14} height={14} />
                        <span>Remove</span>
                      </button>
                    </div>

                    <OptionChipInput
                      option={opt}
                      onUpdateValues={(nextValues) =>
                        setForm((f) => ({
                          ...f,
                          options: f.options.map((x, i) =>
                            i === idx ? { ...x, values: nextValues } : x
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Seamless One-Step Variant Auto-Creation when creating NEW product */}
            {!isEdit && cleanOptions.length > 0 && (
              <div className="admin-card-subtle">
                <SwitchToggle
                  id="auto-gen-variants"
                  checked={autoGenerateOnCreate}
                  onChange={setAutoGenerateOnCreate}
                  label={`Auto-generate all ${combinationCount} variant(s) on create`}
                  hint="Creates every combination immediately when you tap Create Product."
                />

                {autoGenerateOnCreate && (
                  <div className="admin-grid-3">
                    <div className="admin-field">
                      <label>SKU Prefix</label>
                      <input
                        className="admin-input"
                        placeholder={buildSkuPrefix(form.name, form.sku)}
                        value={createVariantDefaults.skuPrefix}
                        onChange={(e) =>
                          setCreateVariantDefaults((d) => ({ ...d, skuPrefix: e.target.value }))
                        }
                      />
                    </div>
                    <div className="admin-field">
                      <label>Variant Price ({form.currency})</label>
                      <input
                        className="admin-input"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={form.basePrice || 'Same as Base Price'}
                        value={createVariantDefaults.price}
                        onChange={(e) =>
                          setCreateVariantDefaults((d) => ({ ...d, price: e.target.value }))
                        }
                      />
                    </div>
                    <div className="admin-field">
                      <label>Starting Stock Each</label>
                      <input
                        className="admin-input"
                        type="number"
                        min="0"
                        value={createVariantDefaults.stock}
                        onChange={(e) =>
                          setCreateVariantDefaults((d) => ({ ...d, stock: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* SIDEBAR COLUMN (Organization, Visibility, Preview) */}
        <div className="admin-product-col admin-product-side">
          <section id="sec-org" className="admin-card admin-section-anchor">
            <div className="admin-section-title">
              <div>
                <h2>Category &amp; Visibility</h2>
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="prod-status">Publish Status</label>
              <select
                id="prod-status"
                className="admin-select"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                <option value="active">Active (Visible on store)</option>
                <option value="draft">Draft (Hidden while preparing)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="admin-field">
              <label htmlFor="prod-gender">Collection</label>
              <select
                id="prod-gender"
                className="admin-select"
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
              >
                <option value="women">Women</option>
                <option value="men">Men</option>
                <option value="unisex">Both (Men &amp; Women)</option>
              </select>
            </div>

            <div className="admin-field">
              <label htmlFor="prod-cat">Primary Category *</label>
              <select
                id="prod-cat"
                className="admin-select"
                required
                value={form.category}
                onChange={(e) => {
                  const nextCat = e.target.value
                  setForm((f) => ({
                    ...f,
                    category: nextCat,
                    subCategory: f.subCategory === nextCat ? '' : f.subCategory,
                  }))
                }}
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
              <label htmlFor="prod-subcat">Subcategory (optional)</label>
              <select
                id="prod-subcat"
                className="admin-select"
                value={form.subCategory}
                onChange={(e) => setForm((f) => ({ ...f, subCategory: e.target.value }))}
              >
                <option value="">None</option>
                {orderedSubCategories.directChildren.length > 0 && (
                  <optgroup label="Matching Subcategories">
                    {orderedSubCategories.directChildren.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </optgroup>
                )}
                <optgroup label={orderedSubCategories.directChildren.length > 0 ? 'Other Categories' : 'All Categories'}>
                  {orderedSubCategories.others.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.ancestors?.length ? `${c.ancestors.map((a) => a.name).join(' / ')} / ` : ''}
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {brands.length > 0 && (
              <div className="admin-field">
                <label htmlFor="prod-brand">Brand (optional)</label>
                <select
                  id="prod-brand"
                  className="admin-select"
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                >
                  <option value="">Default (Doris)</option>
                  {brands.map((b) => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Tags Builder */}
            <div className="admin-field">
              <label>Tags</label>
              {form.tags.length > 0 && (
                <div className="admin-tag-chips">
                  {form.tags.map((t) => (
                    <span key={t} className="admin-value-chip">
                      <span>{t}</span>
                      <button
                        type="button"
                        aria-label={`Remove tag ${t}`}
                        onClick={() =>
                          setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }))
                        }
                      >
                        <CloseIcon width={11} height={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="admin-toolbar" style={{ gap: 6 }}>
                <input
                  className="admin-input"
                  style={{ flex: '1 1 130px' }}
                  placeholder="Add tag + Enter"
                  value={tagDraft}
                  onChange={(e) => {
                    if (e.target.value.includes(',')) addTag(e.target.value)
                    else setTagDraft(e.target.value)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTag(tagDraft)
                    }
                  }}
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={!tagDraft.trim()}
                  onClick={() => addTag(tagDraft)}
                >
                  Add
                </button>
              </div>
              <div className="admin-chip-row">
                {TAG_QUICK_VALUES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`admin-chip ${form.tags.includes(t) ? 'active' : ''}`}
                    onClick={() => toggleQuickTag(t)}
                  >
                    {t === 'new in' ? '★ New In' : t}
                  </button>
                ))}
              </div>
              <span className="admin-field-hint">
                Adding &ldquo;new in&rdquo; displays the New In badge on storefront cards.
              </span>
            </div>

            <SwitchToggle
              id="prod-featured"
              checked={form.isFeatured}
              onChange={(val) => setForm((f) => ({ ...f, isFeatured: val }))}
              label="Featured Product"
              hint="Highlight on the home page showcase"
            />

            <SwitchToggle
              id="prod-active"
              checked={form.isActive}
              onChange={(val) => setForm((f) => ({ ...f, isActive: val }))}
              label="Active in Catalog"
              hint="Uncheck to temporarily hide without archiving"
            />
          </section>

          {/* Live Storefront Card Preview */}
          <section className="admin-card">
            <div className="admin-section-title">
              <div>
                <h3>Storefront Preview</h3>
              </div>
              <span className={`admin-badge ${form.status}`}>{form.status}</span>
            </div>

            <div className="admin-preview-card">
              <div className="admin-preview-media">
                <MediaThumbnail url={primaryPreviewImg} alt={form.name || 'Preview'} />
                {discountPct > 0 ? (
                  <span
                    className="admin-badge danger"
                    style={{ position: 'absolute', top: 8, left: 8 }}
                  >
                    -{discountPct}%
                  </span>
                ) : form.tags.includes('new in') ? (
                  <span
                    className="admin-badge featured"
                    style={{ position: 'absolute', top: 8, left: 8 }}
                  >
                    New In
                  </span>
                ) : null}
              </div>
              <div className="admin-preview-body">
                <strong style={{ fontSize: 14 }}>
                  {form.name.trim() || 'Untitled Piece'}
                </strong>
                <div className="admin-prod-price-row" style={{ paddingTop: 0 }}>
                  <span className="admin-prod-price" style={{ fontSize: 14 }}>
                    {formatMoney(previewEffective, form.currency)}
                  </span>
                  {discountPct > 0 && (
                    <span className="admin-prod-compare" style={{ fontSize: 12 }}>
                      {formatMoney(numBase, form.currency)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button className="admin-btn admin-btn-full" type="submit" disabled={saving || saleInvalid}>
              <CheckIcon width={16} height={16} />
              <span>
                {saving
                  ? 'Saving...'
                  : isEdit
                    ? 'Save Product Changes'
                    : productMode === 'variants' && autoGenerateOnCreate && cleanOptions.length > 0
                      ? `Create Product & ${combinationCount} Variants`
                      : 'Create Product'}
              </span>
            </button>
          </section>
        </div>
      </form>

      {/* Sticky Bottom Save Bar (Mobile & quick desktop save) */}
      <div className="admin-sticky-savebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 13.5 }}>
            {isEdit ? 'Editing product' : 'New product'}
          </strong>
          {optionsChanged && (
            <span className="admin-badge warn">Unsaved option changes</span>
          )}
          {saleInvalid && (
            <span className="admin-badge danger">Fix sale price</span>
          )}
        </div>
        <div className="admin-actions">
          <Link to="/admin/products" className="admin-btn admin-btn-secondary admin-btn-sm">
            Cancel
          </Link>
          <button
            type="submit"
            form="product-main-form"
            className="admin-btn admin-btn-sm"
            disabled={saving || saleInvalid}
          >
            {saving
              ? 'Saving...'
              : isEdit
                ? 'Save Changes'
                : 'Create Product'}
          </button>
        </div>
      </div>

      {/* Existing Product Variants Management Section */}
      {isEdit && (
        <section className="admin-card" style={{ marginTop: 4 }}>
          <div className="admin-section-title">
            <div>
              <h2>Manage Variants ({variants.length})</h2>
              <p>Generate combinations, adjust per-size/color stock, and batch-save edits.</p>
            </div>
            {dirtyVariants.length > 0 && (
              <button
                type="button"
                className="admin-btn admin-btn-sm"
                disabled={variantBusy}
                onClick={handleSaveAllDirtyVariants}
              >
                <CheckIcon width={14} height={14} />
                <span>
                  {variantBusy ? 'Saving...' : `Save All Changes (${dirtyVariants.length})`}
                </span>
              </button>
            )}
          </div>

          {optionsChanged && (
            <div className="admin-alert warn">
              <div className="admin-alert-body">
                You modified the Variant Options above. Save product changes first so variant generators use your updated options.
              </div>
              <button
                type="submit"
                form="product-main-form"
                className="admin-btn admin-btn-sm"
                disabled={saving}
              >
                Save Options Now
              </button>
            </div>
          )}

          {savedOptions.length === 0 ? (
            <div className="admin-card-subtle">
              <p className="muted" style={{ fontSize: 13.5 }}>
                This product has no saved options yet. Add an option (e.g. <strong>Size</strong> or{' '}
                <strong>Color</strong>) in Section 4 above and tap <strong>Save Changes</strong> to generate variants.
              </p>
            </div>
          ) : (
            <>
              {/* Segmented Generator Mode */}
              <div className="admin-segmented" style={{ maxWidth: 460 }}>
                <button
                  type="button"
                  className={`admin-segmented-btn ${generatorTab === 'bulk' ? 'active' : ''}`}
                  onClick={() => setGeneratorTab('bulk')}
                >
                  Auto-Generate Missing
                </button>
                <button
                  type="button"
                  className={`admin-segmented-btn ${generatorTab === 'single' ? 'active' : ''}`}
                  onClick={() => setGeneratorTab('single')}
                >
                  Add Single Combination
                </button>
              </div>

              {generatorTab === 'bulk' ? (
                <form className="admin-card-subtle" onSubmit={handleBulkGenerate}>
                  <div>
                    <strong style={{ fontSize: 14 }}>Auto-Create All Combinations</strong>
                    <p className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                      Generates every missing combination for{' '}
                      {savedOptions.map((o) => `${o.name} (${o.values.length})`).join(' × ')} without overwriting existing ones.
                    </p>
                  </div>
                  <div className="admin-grid-3">
                    <div className="admin-field">
                      <label>SKU Prefix</label>
                      <input
                        className="admin-input"
                        placeholder="e.g. DRS-SUIT"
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
                    <button className="admin-btn admin-btn-sm" type="submit" disabled={variantBusy || optionsChanged}>
                      <LayersIcon width={15} height={15} />
                      <span>{variantBusy ? 'Generating...' : 'Generate Missing Variants'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <form className="admin-card-subtle" onSubmit={handleCreateSingleVariant}>
                  <div>
                    <strong style={{ fontSize: 14 }}>Add One Specific Variant</strong>
                    <p className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                      Create an individual SKU combination with its own price and stock.
                    </p>
                  </div>
                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label>Variant SKU *</label>
                      <input
                        className="admin-input"
                        required
                        placeholder="e.g. DRS-SUIT-BLK-M"
                        value={singleVariant.sku}
                        onChange={(e) => setSingleVariant((sv) => ({ ...sv, sku: e.target.value }))}
                      />
                    </div>
                    {savedOptions.map((opt) => (
                      <div key={opt.name} className="admin-field">
                        <label>{opt.name}</label>
                        <select
                          className="admin-select"
                          value={singleVariant.optionMap[opt.name] || opt.values[0] || ''}
                          onChange={(e) =>
                            setSingleVariant((sv) => ({
                              ...sv,
                              optionMap: { ...sv.optionMap, [opt.name]: e.target.value },
                            }))
                          }
                        >
                          {opt.values.map((v) => (
                            <option key={v} value={v}>{v}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                    <div className="admin-field">
                      <label>Price ({form.currency}) *</label>
                      <input
                        className="admin-input"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={singleVariant.price}
                        onChange={(e) => setSingleVariant((sv) => ({ ...sv, price: e.target.value }))}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Initial Stock</label>
                      <input
                        className="admin-input"
                        type="number"
                        min="0"
                        value={singleVariant.stock}
                        onChange={(e) => setSingleVariant((sv) => ({ ...sv, stock: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div>
                    <button className="admin-btn admin-btn-sm" type="submit" disabled={variantBusy || optionsChanged}>
                      <PlusIcon width={15} height={15} />
                      <span>Add Variant</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* Batch Tools & Existing Variant Cards */}
          {variants.length > 0 && (
            <>
              <div className="admin-variant-batch">
                {variants.length > 4 && (
                  <div className="admin-input-group" style={{ flex: '1 1 200px' }}>
                    <span className="admin-input-icon-left">
                      <SearchIcon width={14} height={14} />
                    </span>
                    <input
                      className="admin-input with-icon"
                      style={{ minHeight: 38 }}
                      placeholder="Filter variants (SKU, size, color)..."
                      value={variantFilter}
                      onChange={(e) => setVariantFilter(e.target.value)}
                    />
                  </div>
                )}

                <div className="admin-actions">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      className="admin-input"
                      type="number"
                      min="0"
                      style={{ width: 82, minHeight: 36 }}
                      value={batchStockInput}
                      onChange={(e) => setBatchStockInput(e.target.value)}
                      aria-label="Stock amount for all variants"
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={handleApplyBatchStock}
                    >
                      Set All Stock
                    </button>
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={handleApplyBasePriceToAll}
                  >
                    Sync Base Price
                  </button>
                </div>
              </div>

              <div className="admin-variant-list">
                {filteredVariants.map((v) => {
                  const orig = origVariantsMap[v._id]
                  const currSale =
                    v.salePrice !== null && v.salePrice !== undefined && v.salePrice !== ''
                      ? String(v.salePrice)
                      : ''
                  const isDirty =
                    orig &&
                    (String(v.sku || '') !== orig.sku ||
                      String(v.price ?? '') !== orig.price ||
                      currSale !== orig.salePrice ||
                      Number(v.stock ?? 0) !== orig.stock ||
                      Boolean(v.isActive !== false) !== orig.isActive)

                  const vEffective =
                    v.salePrice != null && v.salePrice !== '' && Number(v.salePrice) < Number(v.price)
                      ? Number(v.salePrice)
                      : Number(v.price)

                  return (
                    <div
                      key={v._id}
                      className={`admin-variant-card ${isDirty ? 'is-dirty' : ''} ${
                        v.isActive === false ? 'is-inactive' : ''
                      }`}
                    >
                      <div className="admin-variant-head">
                        <div className="admin-tag-chips">
                          {(v.optionValues || []).map((ov) => {
                            const dot = /colou?r/i.test(ov.name) ? resolveColorHex(ov.value) : ''
                            return (
                              <span key={ov.name} className="admin-value-chip">
                                {dot && <span className="admin-swatch-dot" style={{ background: dot }} />}
                                <strong>{ov.name}:</strong> {ov.value}
                              </span>
                            )
                          })}
                          {isDirty && <span className="admin-badge warn">Modified</span>}
                        </div>

                        <div className="admin-actions">
                          <label className="admin-chip" style={{ cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={v.isActive !== false}
                              onChange={(e) =>
                                handleUpdateVariantField(v._id, 'isActive', e.target.checked)
                              }
                            />
                            <span>{v.isActive !== false ? 'Active' : 'Hidden'}</span>
                          </label>
                          <button
                            type="button"
                            className="admin-icon-btn bordered danger"
                            style={{ width: 34, height: 34 }}
                            disabled={variantBusy}
                            aria-label={`Delete variant ${v.sku}`}
                            onClick={() => setConfirmDeleteVariant(v)}
                          >
                            <TrashIcon width={14} height={14} />
                          </button>
                        </div>
                      </div>

                      <div className="admin-variant-grid">
                        <div className="admin-field">
                          <label>SKU</label>
                          <input
                            className="admin-input"
                            value={v.sku}
                            onChange={(e) => handleUpdateVariantField(v._id, 'sku', e.target.value)}
                          />
                        </div>

                        <div className="admin-field">
                          <label>Price ({form.currency})</label>
                          <input
                            className="admin-input"
                            type="number"
                            min="0"
                            step="0.01"
                            value={v.price}
                            onChange={(e) => handleUpdateVariantField(v._id, 'price', e.target.value)}
                          />
                        </div>

                        <div className="admin-field">
                          <label>Sale Price</label>
                          <input
                            className="admin-input"
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Optional"
                            value={v.salePrice ?? ''}
                            onChange={(e) =>
                              handleUpdateVariantField(v._id, 'salePrice', e.target.value)
                            }
                          />
                        </div>

                        <div className="admin-field">
                          <label>Stock</label>
                          <div className="admin-stepper">
                            <button
                              type="button"
                              disabled={Number(v.stock) <= 0}
                              onClick={() =>
                                handleUpdateVariantField(
                                  v._id,
                                  'stock',
                                  Math.max(0, Number(v.stock || 0) - 1)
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
                                handleUpdateVariantField(v._id, 'stock', e.target.value)
                              }
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateVariantField(
                                  v._id,
                                  'stock',
                                  Math.max(0, Number(v.stock || 0)) + 1
                                )
                              }
                              aria-label="Increase variant stock"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="admin-entity-foot" style={{ paddingTop: 8 }}>
                        <span className="muted" style={{ fontSize: 13 }}>
                          Selling at <strong>{formatMoney(vEffective, form.currency)}</strong>
                        </span>
                        <button
                          type="button"
                          className={`admin-btn admin-btn-sm ${
                            isDirty ? '' : 'admin-btn-secondary'
                          }`}
                          disabled={variantBusy}
                          onClick={() => handleSaveVariantRow(v)}
                        >
                          {isDirty ? 'Save Variant' : 'Saved'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {dirtyVariants.length > 0 && (
                <div className="admin-toolbar" style={{ justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="admin-btn"
                    disabled={variantBusy}
                    onClick={handleSaveAllDirtyVariants}
                  >
                    <CheckIcon width={16} height={16} />
                    <span>
                      {variantBusy
                        ? 'Saving...'
                        : `Save All Modified Variants (${dirtyVariants.length})`}
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Delete Variant Confirm Modal */}
      <ConfirmModal
        open={Boolean(confirmDeleteVariant)}
        title="Delete Variant"
        message={
          confirmDeleteVariant
            ? `Delete variant "${confirmDeleteVariant.sku}" (${(confirmDeleteVariant.optionValues || [])
                .map((ov) => ov.value)
                .join(' · ')})?`
            : ''
        }
        confirmLabel="Delete Variant"
        tone="danger"
        busy={variantBusy}
        onConfirm={confirmAndDeleteVariant}
        onClose={() => setConfirmDeleteVariant(null)}
      />
    </>
  )
}
