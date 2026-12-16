import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { useStore } from '../../context/StoreContext'
import { ProductCardGridSkeleton } from '../../components/Skeletons'
import {
  CheckIcon,
  CloseIcon,
  FilterIcon,
  ImageIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
} from '../components/AdminIcons'
import { AlertBanner, ConfirmModal, EmptyState } from '../components/AdminUI'
import ProductQuickModal from '../components/ProductQuickModal'

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]

function getTotalStock(prod) {
  if (prod.hasVariants) {
    const vars = Array.isArray(prod.variants) ? prod.variants : []
    return vars.reduce((sum, v) => sum + Number(v.stock ?? 0), 0)
  }
  return Number(prod.stock ?? 0)
}

export default function Products() {
  const { refreshCatalog } = useStore()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [gender, setGender] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('-createdAt')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [cols, setCols] = useState(3) // 2 | 3 | 4 columns on mobile (scales up on desktop)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [bulkBusy, setBulkBusy] = useState(false)

  // Quick-inspect modal when clicking any product image card
  const [activeProductId, setActiveProductId] = useState('')

  const [confirmState, setConfirmState] = useState(null)
  const [confirmBusy, setConfirmBusy] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1)
      setQ(searchInput)
    }, 260)
    return () => clearTimeout(t)
  }, [searchInput])

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '24',
        includeArchived: 'true',
        sort,
      })
      if (q.trim()) qs.set('q', q.trim())
      if (category) qs.set('category', category)
      if (gender) qs.set('gender', gender)
      if (status) qs.set('status', status)

      const res = await apiFetch(`/products?${qs.toString()}`)
      const list = Array.isArray(res?.data) ? res.data : []
      setProducts(list)
      setSelectedIds((prev) => prev.filter((id) => list.some((p) => p._id === id)))
      setPages(res?.pages || 1)
      setTotal(res?.total || 0)
    } catch (err) {
      setError(err.message || 'Failed to load products')
    } finally {
      setLoading(false)
    }
  }, [page, q, category, gender, status, sort])

  useEffect(() => {
    apiFetch('/categories?limit=100')
      .then((res) => setCategories(Array.isArray(res?.data) ? res.data : []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const activeFiltersCount = [category, gender, sort !== '-createdAt' ? sort : ''].filter(Boolean).length

  const clearAllFilters = () => {
    setSearchInput('')
    setQ('')
    setCategory('')
    setGender('')
    setStatus('')
    setSort('-createdAt')
    setPage(1)
  }

  const requestArchive = (prod) => {
    setConfirmState({
      title: 'Archive Product',
      message: `Archive "${prod.name}"? It will be hidden from customers on the storefront, and you can restore it anytime.`,
      confirmLabel: 'Archive Product',
      tone: 'danger',
      action: async () => {
        await apiFetch(`/products/${prod._id}`, { method: 'DELETE' })
        setSuccess(`Archived "${prod.name}"`)
        await loadProducts()
        await refreshCatalog()
      },
    })
  }

  const handleRestore = async (prod) => {
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/products/${prod._id}`, {
        method: 'PATCH',
        body: { status: 'active', isActive: true },
      })
      setSuccess(`Restored "${prod.name}" to Active`)
      await loadProducts()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to restore product')
    }
  }

  const allSelectedOnPage =
    products.length > 0 && products.every((p) => selectedIds.includes(p._id))

  const toggleSelectAll = () => {
    if (allSelectedOnPage) {
      setSelectedIds([])
    } else {
      setSelectedIds(products.map((p) => p._id))
    }
  }

  const toggleSelectOne = (productId) => {
    setSelectedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    )
  }

  const requestBulkAction = (mode) => {
    if (selectedIds.length === 0) return
    const isArchive = mode === 'archive'
    setConfirmState({
      title: isArchive ? 'Archive Selected Products' : 'Delete Selected Products',
      message: isArchive
        ? `Archive ${selectedIds.length} selected product(s)? They will be hidden from the storefront.`
        : `Permanently delete ${selectedIds.length} selected product(s)? Products with past orders will be safely archived instead.`,
      confirmLabel: isArchive
        ? `Archive (${selectedIds.length})`
        : `Delete (${selectedIds.length})`,
      tone: 'danger',
      action: async () => {
        setBulkBusy(true)
        try {
          const res = await apiFetch('/products/bulk-delete', {
            method: 'POST',
            body: { ids: selectedIds, mode },
          })
          const { deletedCount = 0, archivedCount = 0 } = res?.data || {}
          const parts = []
          if (deletedCount > 0) parts.push(`deleted ${deletedCount}`)
          if (archivedCount > 0) parts.push(`archived ${archivedCount}`)
          setSuccess(
            parts.length > 0
              ? `Successfully ${parts.join(' and ')} product(s).`
              : 'Bulk action completed.'
          )
          setSelectedIds([])
          setSelectMode(false)
          await loadProducts()
          await refreshCatalog()
        } finally {
          setBulkBusy(false)
        }
      },
    })
  }

  const executeConfirm = async () => {
    if (!confirmState?.action) return
    setConfirmBusy(true)
    setError('')
    setSuccess('')
    try {
      await confirmState.action()
      setConfirmState(null)
    } catch (err) {
      setError(err.message || 'Action failed')
      setConfirmState(null)
    } finally {
      setConfirmBusy(false)
    }
  }

  const activeModalProduct =
    activeProductId ? products.find((p) => p._id === activeProductId) || null : null

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Products ({total})</h1>
          <p className="admin-sub">
            Tap any photo to view details, adjust stock, or edit.
          </p>
        </div>
        <div className="admin-actions">
          <button
            type="button"
            className={`admin-btn admin-btn-sm ${
              selectMode ? '' : 'admin-btn-secondary'
            }`}
            onClick={() => {
              setSelectMode((v) => !v)
              if (selectMode) setSelectedIds([])
            }}
          >
            <CheckIcon width={14} height={14} />
            <span>{selectMode ? 'Done' : 'Select'}</span>
          </button>
          <Link to="/admin/products/new" className="admin-btn admin-btn-sm">
            <PlusIcon width={15} height={15} />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      {/* Compact Search, Status Tabs, Density Switcher & Filters */}
      <div className="admin-card" style={{ gap: 10, padding: 12 }}>
        <div className="admin-toolbar" style={{ flexWrap: 'nowrap' }}>
          <div className="admin-input-group" style={{ flex: 1, minWidth: 0 }}>
            <span className="admin-input-icon-left">
              <SearchIcon width={15} height={15} />
            </span>
            <input
              className="admin-input with-icon"
              style={{ minHeight: 40 }}
              placeholder="Search name, SKU, tag..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                className="admin-input-clear"
                aria-label="Clear search"
                onClick={() => setSearchInput('')}
              >
                <CloseIcon width={13} height={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm admin-mobile-only"
            style={{ minHeight: 40, padding: '0 10px' }}
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-label="Toggle filters"
          >
            <FilterIcon width={15} height={15} />
            {activeFiltersCount > 0 && <span>({activeFiltersCount})</span>}
          </button>

          {/* Column Density Switcher (2C | 3C | 4C) */}
          <div className="admin-density-switch" role="group" aria-label="Grid columns">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                className={`admin-density-btn ${cols === n ? 'active' : ''}`}
                onClick={() => setCols(n)}
                title={`${n} columns on mobile`}
              >
                {n}C
              </button>
            ))}
          </div>
        </div>

        <div className="admin-tabs-scroll" role="tablist" aria-label="Filter by product status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={`admin-tab-pill ${status === tab.value ? 'active' : ''}`}
              style={{ minHeight: 34, padding: '4px 12px', fontSize: 12.5 }}
              onClick={() => {
                setPage(1)
                setStatus(tab.value)
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className={`admin-filter-row ${filtersOpen ? '' : 'is-collapsed'}`}>
          <select
            className="admin-select"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setPage(1)
              setCategory(e.target.value)
            }}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.ancestors?.length ? `${c.ancestors.map((a) => a.name).join(' / ')} / ` : ''}
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="admin-select"
            aria-label="Filter by collection"
            value={gender}
            onChange={(e) => {
              setPage(1)
              setGender(e.target.value)
            }}
          >
            <option value="">All Collections</option>
            <option value="women">Women</option>
            <option value="men">Men</option>
            <option value="unisex">Men &amp; Women</option>
          </select>

          <select
            className="admin-select"
            aria-label="Sort products"
            value={sort}
            onChange={(e) => {
              setPage(1)
              setSort(e.target.value)
            }}
          >
            <option value="-createdAt">Newest first</option>
            <option value="basePrice">Price: Low to High</option>
            <option value="-basePrice">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
            <option value="stock">Stock: Low to High</option>
          </select>

          {(q || category || gender || status || sort !== '-createdAt') ? (
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={clearAllFilters}
            >
              Reset Filters
            </button>
          ) : (
            <div className="admin-desktop-only-flex" />
          )}
        </div>

        {selectMode && products.length > 0 && (
          <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
            <button type="button" className="admin-chip" onClick={toggleSelectAll}>
              <CheckIcon width={13} height={13} />
              <span>{allSelectedOnPage ? 'Unselect page' : 'Select all on page'}</span>
            </button>
            <span className="muted" style={{ fontSize: 12 }}>
              Tap photos to select
            </span>
          </div>
        )}
      </div>

      {/* Bulk action sticky bar */}
      {selectedIds.length > 0 && (
        <div className="admin-bulk-bar">
          <strong style={{ fontSize: 13.5 }}>
            {selectedIds.length} selected
          </strong>
          <div className="admin-actions">
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-sm"
              disabled={bulkBusy}
              onClick={() => requestBulkAction('archive')}
            >
              Archive
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-danger-solid admin-btn-sm"
              disabled={bulkBusy}
              onClick={() => requestBulkAction('delete')}
            >
              Delete ({selectedIds.length})
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-sm"
              disabled={bulkBusy}
              onClick={() => setSelectedIds([])}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Image-Only Product Cards Grid */}
      {loading ? (
        <ProductCardGridSkeleton count={12} />
      ) : products.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            icon={<PackageIcon width={24} height={24} />}
            title="No products found"
            description={
              q || category || gender || status
                ? 'Try clearing your search or changing the active filters.'
                : 'Add your first piece to start building the Doris catalog.'
            }
            action={
              q || category || gender || status ? (
                <button type="button" className="admin-btn admin-btn-secondary" onClick={clearAllFilters}>
                  Clear Filters
                </button>
              ) : (
                <Link to="/admin/products/new" className="admin-btn">
                  <PlusIcon width={16} height={16} />
                  <span>Add First Product</span>
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className={`admin-img-grid cols-${cols}`}>
          {products.map((prod) => {
            const thumb = (prod.images?.find((i) => i.isPrimary) || prod.images?.[0])?.url
            const effective =
              prod.salePrice != null && prod.salePrice < prod.basePrice
                ? prod.salePrice
                : prod.basePrice
            const totalStock = getTotalStock(prod)
            const isSelected = selectedIds.includes(prod._id)

            return (
              <button
                key={prod._id}
                type="button"
                className={`admin-img-card ${isSelected ? 'is-selected' : ''}`}
                title={prod.name}
                aria-label={prod.name}
                onClick={() => {
                  if (selectMode) {
                    toggleSelectOne(prod._id)
                  } else {
                    setActiveProductId(prod._id)
                  }
                }}
              >
                {thumb ? (
                  <img src={thumb} alt={prod.name} loading="lazy" />
                ) : (
                  <div className="admin-img-card-empty">
                    <ImageIcon width={24} height={24} />
                    <span>{prod.name}</span>
                  </div>
                )}

                {selectMode && (
                  <span className={`admin-img-card-check ${isSelected ? 'checked' : ''}`}>
                    <CheckIcon width={14} height={14} />
                  </span>
                )}

                {prod.status && prod.status !== 'active' && (
                  <span className="admin-img-card-status">{prod.status}</span>
                )}

                {totalStock <= 0 && (
                  <span
                    className="admin-img-card-outdot"
                    title="Out of stock"
                    aria-label="Out of stock"
                  />
                )}

                <span className="admin-img-card-hover">
                  <span>{prod.name}</span>
                  <span>{formatMoney(effective, prod.currency)}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="admin-card" style={{ padding: '12px 16px' }}>
          <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
            <span className="muted" style={{ fontSize: 13 }}>
              Page <strong>{page}</strong> of <strong>{pages}</strong>
            </span>
            <div className="admin-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Quick View & Actions Modal (opens when tapping any image card) */}
      <ProductQuickModal
        product={activeModalProduct}
        open={Boolean(activeModalProduct)}
        onClose={() => setActiveProductId('')}
        onProductUpdated={async () => {
          await loadProducts()
          await refreshCatalog()
        }}
        onRequestArchive={requestArchive}
        onRestore={handleRestore}
        onToastSuccess={(msg) => {
          setError('')
          setSuccess(msg)
        }}
        onError={(msg) => setError(msg)}
      />

      {/* Confirmation Dialog */}
      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        tone={confirmState?.tone || 'primary'}
        busy={confirmBusy || bulkBusy}
        onConfirm={executeConfirm}
        onClose={() => setConfirmState(null)}
      />
    </>
  )
}
