import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { useStore } from '../../context/StoreContext'
import { TableSkeleton } from '../../components/Skeletons'

export default function Products() {
  const { refreshCatalog } = useStore()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [gender, setGender] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState([])
  const [bulkBusy, setBulkBusy] = useState(false)

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '15',
        includeArchived: 'true',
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
  }, [page, q, category, gender, status])

  useEffect(() => {
    apiFetch('/categories?limit=100')
      .then((res) => setCategories(Array.isArray(res?.data) ? res.data : []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const handleArchive = async (prod) => {
    if (!window.confirm(`Archive "${prod.name}"? It will be hidden from the storefront.`)) return
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/products/${prod._id}`, { method: 'DELETE' })
      setSuccess(`Archived "${prod.name}"`)
      await loadProducts()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to archive product')
    }
  }

  const handleRestore = async (prod) => {
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/products/${prod._id}`, {
        method: 'PATCH',
        body: { status: 'active', isActive: true },
      })
      setSuccess(`Restored "${prod.name}"`)
      await loadProducts()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to restore product')
    }
  }

  const handleQuickStock = async (prod) => {
    const raw = window.prompt(
      `Enter new stock quantity for "${prod.name}" (current: ${prod.stock}):`,
      String(prod.stock ?? 0)
    )
    if (raw === null) return
    const nextStock = Number(raw)
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      setError('Stock must be a non-negative integer')
      return
    }
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/products/${prod._id}/stock`, {
        method: 'PATCH',
        body: { stock: nextStock, reason: 'manual' },
      })
      setSuccess(`Updated stock for "${prod.name}" to ${nextStock}`)
      await loadProducts()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to update stock')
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

  const handleBulkAction = async (mode) => {
    if (selectedIds.length === 0) return
    const label = mode === 'archive' ? 'archive' : 'delete'
    if (
      !window.confirm(
        `Are you sure you want to ${label} ${selectedIds.length} selected product(s)?`
      )
    ) {
      return
    }
    setBulkBusy(true)
    setError('')
    setSuccess('')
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
      await loadProducts()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || `Failed to ${label} selected products`)
    } finally {
      setBulkBusy(false)
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Products ({total})</h1>
          <p className="muted" style={{ fontSize: 14 }}>
            Manage catalog entries, pricing, stock, and product variants.
          </p>
        </div>
        <Link to="/admin/products/new" className="admin-btn">
          + Add Product
        </Link>
      </div>

      {error && <div className="admin-alert error">{error}</div>}
      {success && <div className="admin-alert success">{success}</div>}

      <div className="admin-card">
        <div className="admin-toolbar">
          <input
            className="admin-input"
            style={{ flex: '1 1 220px' }}
            placeholder="Search by name, SKU, or tag..."
            value={q}
            onChange={(e) => {
              setPage(1)
              setQ(e.target.value)
            }}
          />
          <select
            className="admin-select"
            style={{ width: 200 }}
            value={category}
            onChange={(e) => {
              setPage(1)
              setCategory(e.target.value)
            }}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
          <select
            className="admin-select"
            style={{ width: 150 }}
            value={gender}
            onChange={(e) => {
              setPage(1)
              setGender(e.target.value)
            }}
          >
            <option value="">Men &amp; Women</option>
            <option value="women">Women</option>
            <option value="men">Men</option>
          </select>
          <select
            className="admin-select"
            style={{ width: 150 }}
            value={status}
            onChange={(e) => {
              setPage(1)
              setStatus(e.target.value)
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="admin-bulk-bar">
            <strong style={{ fontSize: 13 }}>
              {selectedIds.length} product{selectedIds.length === 1 ? '' : 's'} selected
            </strong>
            <div className="admin-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={bulkBusy}
                onClick={() => handleBulkAction('archive')}
              >
                Archive Selected
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-btn-sm"
                disabled={bulkBusy}
                onClick={() => handleBulkAction('delete')}
              >
                {bulkBusy ? 'Working...' : `Delete Selected (${selectedIds.length})`}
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

        {loading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : products.length === 0 ? (
          <p className="muted">No products found.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      className="admin-radio-check"
                      aria-label="Select all products on page"
                      checked={allSelectedOnPage}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Inventory</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => {
                  const thumb = (prod.images?.find((i) => i.isPrimary) || prod.images?.[0])?.url
                  const effective =
                    prod.salePrice != null && prod.salePrice < prod.basePrice
                      ? prod.salePrice
                      : prod.basePrice
                  const variantCount = prod.variants?.length || 0
                  const isSelected = selectedIds.includes(prod._id)
                  return (
                    <tr key={prod._id} className={isSelected ? 'admin-row-selected' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          className="admin-radio-check"
                          aria-label={`Select ${prod.name}`}
                          checked={isSelected}
                          onChange={() => toggleSelectOne(prod._id)}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {thumb ? (
                            <img className="admin-thumb" src={thumb} alt={prod.name} />
                          ) : (
                            <div className="admin-thumb" />
                          )}
                          <div>
                            <strong>{prod.name}</strong>
                            <div className="muted" style={{ fontSize: 12 }}>
                              {prod.sku || prod.slug}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {prod.category?.name || '—'}
                        <div className="muted" style={{ fontSize: 12 }}>
                          {prod.gender === 'men' ? 'Men' : prod.gender === 'women' ? 'Women' : 'Men & Women'}
                        </div>
                      </td>
                      <td>
                        <strong>{formatMoney(effective, prod.currency)}</strong>
                        {prod.salePrice != null && prod.salePrice < prod.basePrice && (
                          <div className="muted" style={{ fontSize: 12, textDecoration: 'line-through' }}>
                            {formatMoney(prod.basePrice, prod.currency)}
                          </div>
                        )}
                      </td>
                      <td>
                        {prod.hasVariants ? (
                          <span>{variantCount} variant{variantCount === 1 ? '' : 's'}</span>
                        ) : (
                          <span>{prod.stock ?? 0} in stock</span>
                        )}
                      </td>
                      <td>
                        <span className={`admin-badge ${prod.status || 'active'}`}>
                          {prod.status || 'active'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-actions">
                          <Link
                            to={`/admin/products/${prod._id}`}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                          >
                            {prod.hasVariants ? 'Edit / Variants' : 'Edit'}
                          </Link>
                          {!prod.hasVariants && (
                            <button
                              type="button"
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => handleQuickStock(prod)}
                            >
                              Stock
                            </button>
                          )}
                          {prod.status === 'archived' ? (
                            <button
                              type="button"
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => handleRestore(prod)}
                            >
                              Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn admin-btn-danger admin-btn-sm"
                              onClick={() => handleArchive(prod)}
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
            <span className="muted" style={{ fontSize: 13 }}>
              Page {page} of {pages}
            </span>
            <div className="admin-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
