import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiFetch, apiUpload } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { useStore } from '../../context/StoreContext'
import { TableSkeleton } from '../../components/Skeletons'

const EMPTY_FORM = {
  name: '',
  parent: '',
  description: '',
  image: '',
  audience: 'unisex',
  sortOrder: 0,
  isActive: true,
}

function flattenTree(nodes, depth = 0) {
  const rows = []
  for (const node of nodes || []) {
    rows.push({ ...node, depth })
    if (Array.isArray(node.children) && node.children.length > 0) {
      rows.push(...flattenTree(node.children, depth + 1))
    }
  }
  return rows
}

export default function Categories() {
  const { refreshCatalog } = useStore()
  const [tree, setTree] = useState([])
  const [flatList, setFlatList] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Reassign & Delete modal state
  const [deleteModal, setDeleteModal] = useState(null)
  const [bulkTargetId, setBulkTargetId] = useState('')
  const [rowTargets, setRowTargets] = useState({})
  const [modalBusy, setModalBusy] = useState(false)
  const [modalError, setModalError] = useState('')

  const loadCategories = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [treeRes, flatRes] = await Promise.all([
        apiFetch('/categories?tree=true'),
        apiFetch('/categories?limit=100'),
      ])
      setTree(Array.isArray(treeRes?.data) ? treeRes.data : [])
      setFlatList(Array.isArray(flatRes?.data) ? flatRes.data : [])
    } catch (err) {
      setError(err.message || 'Failed to load categories')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const treeRows = useMemo(() => flattenTree(tree), [tree])

  const selectableParents = useMemo(() => {
    if (!editingId) return flatList
    return flatList.filter((cat) => {
      if (cat._id === editingId) return false
      const isDescendant = (cat.ancestors || []).some((a) => a._id === editingId)
      return !isDescendant
    })
  }, [flatList, editingId])

  const otherCategories = useMemo(() => {
    if (!deleteModal) return []
    return flatList.filter((c) => c._id !== deleteModal.category._id)
  }, [flatList, deleteModal])

  const startEdit = (cat) => {
    setEditingId(cat._id)
    setSuccess('')
    setError('')
    setForm({
      name: cat.name || '',
      parent: cat.parent?._id || cat.parent || '',
      description: cat.description || '',
      image: cat.image || '',
      audience: cat.audience || 'unisex',
      sortOrder: cat.sortOrder ?? 0,
      isActive: cat.isActive !== false,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resetForm = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    const payload = {
      name: form.name.trim(),
      parent: form.parent || null,
      description: form.description.trim() || undefined,
      image: form.image.trim() || undefined,
      audience: form.audience || 'unisex',
      sortOrder: Number(form.sortOrder) || 0,
      isActive: Boolean(form.isActive),
    }

    try {
      if (editingId) {
        await apiFetch(`/categories/${editingId}`, { method: 'PATCH', body: payload })
        setSuccess(`Updated category "${payload.name}"`)
      } else {
        await apiFetch('/categories', { method: 'POST', body: payload })
        setSuccess(`Created category "${payload.name}"`)
      }
      resetForm()
      await loadCategories()
      await refreshCatalog()
    } catch (err) {
      const detail = err.errors?.map((x) => `${x.field}: ${x.message}`).join('; ')
      setError(detail ? `${err.message} (${detail})` : err.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (cat) => {
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/categories/${cat._id}`, {
        method: 'PATCH',
        body: { isActive: !cat.isActive },
      })
      setSuccess(`${cat.name} marked ${cat.isActive ? 'inactive' : 'active'}`)
      await loadCategories()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to update category status')
    }
  }

  const handleDeleteClick = async (cat) => {
    setError('')
    setSuccess('')
    try {
      const res = await apiFetch(`/categories/${cat._id}/products`)
      const products = res?.data?.products || []
      const childrenCount = res?.data?.childrenCount || 0

      if (products.length === 0 && childrenCount === 0) {
        if (!window.confirm(`Delete category "${cat.name}"?`)) return
        await apiFetch(`/categories/${cat._id}`, { method: 'DELETE' })
        if (editingId === cat._id) resetForm()
        setSuccess(`Deleted category "${cat.name}"`)
        await loadCategories()
        await refreshCatalog()
        return
      }

      const availableTargets = flatList.filter((c) => c._id !== cat._id)
      const defaultTarget = availableTargets[0]?._id || ''
      const initialRowTargets = {}
      for (const prod of products) {
        const isPrimary = String(prod.category) === String(cat._id)
        initialRowTargets[prod._id] = isPrimary ? defaultTarget : ''
      }

      setBulkTargetId(defaultTarget)
      setRowTargets(initialRowTargets)
      setModalError('')
      setDeleteModal({
        category: cat,
        products,
        childrenCount,
      })
    } catch (err) {
      setError(err.message || 'Could not delete category')
    }
  }

  const handleApplyBulkTarget = () => {
    if (!deleteModal || !bulkTargetId) return
    const next = {}
    for (const prod of deleteModal.products) {
      next[prod._id] = bulkTargetId
    }
    setRowTargets(next)
  }

  const handleReassignSubmit = async ({ deleteAfter }) => {
    if (!deleteModal) return
    const sourceId = deleteModal.category._id

    const reassignments = deleteModal.products.map((prod) => ({
      productId: prod._id,
      targetCategoryId: rowTargets[prod._id] || null,
    }))

    const missingPrimary = deleteModal.products.find(
      (prod) => String(prod.category) === String(sourceId) && !rowTargets[prod._id]
    )
    if (missingPrimary) {
      setModalError(`Please select a target category for "${missingPrimary.name}".`)
      return
    }

    setModalBusy(true)
    setModalError('')
    try {
      const res = await apiFetch(`/categories/${sourceId}/reassign`, {
        method: 'POST',
        body: { reassignments, deleteAfter },
      })

      if (editingId === sourceId && res?.data?.deleted) {
        resetForm()
      }

      const count = res?.data?.reassignedCount ?? 0
      const catName = deleteModal.category.name
      setDeleteModal(null)
      setSuccess(
        res?.data?.deleted
          ? `Reassigned ${count} product(s) and deleted category "${catName}".`
          : `Reassigned ${count} product(s) from "${catName}".`
      )
      await loadCategories()
      await refreshCatalog()
    } catch (err) {
      setModalError(err.message || 'Failed to reassign products')
    } finally {
      setModalBusy(false)
    }
  }

  const handleDeactivateFromModal = async () => {
    if (!deleteModal) return
    const cat = deleteModal.category
    setModalBusy(true)
    setModalError('')
    try {
      await apiFetch(`/categories/${cat._id}`, {
        method: 'PATCH',
        body: { isActive: false },
      })
      setDeleteModal(null)
      setSuccess(`Deactivated category "${cat.name}"`)
      await loadCategories()
      await refreshCatalog()
    } catch (err) {
      setModalError(err.message || 'Failed to deactivate category')
    } finally {
      setModalBusy(false)
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Categories</h1>
          <p className="muted" style={{ fontSize: 14 }}>
            Create and organize nested storefront categories.
          </p>
        </div>
      </div>

      {error && <div className="admin-alert error">{error}</div>}
      {success && <div className="admin-alert success">{success}</div>}

      <form className="admin-card" onSubmit={handleSubmit}>
        <div className="admin-head">
          <h3>{editingId ? 'Edit Category' : 'Add New Category'}</h3>
          {editingId && (
            <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <div className="admin-grid-3">
          <div className="admin-field">
            <label htmlFor="cat-name">Name *</label>
            <input
              id="cat-name"
              className="admin-input"
              required
              minLength={2}
              maxLength={80}
              placeholder="e.g. Tailored Suits"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="cat-parent">Parent Category</label>
            <select
              id="cat-parent"
              className="admin-select"
              value={form.parent}
              onChange={(e) => setForm((f) => ({ ...f, parent: e.target.value }))}
            >
              <option value="">None (Top-level)</option>
              {selectableParents.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.ancestors?.length ? `${p.ancestors.map((a) => a.name).join(' / ')} / ` : ''}
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="cat-audience">Context (Men / Women)</label>
            <select
              id="cat-audience"
              className="admin-select"
              value={form.audience}
              onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value }))}
            >
              <option value="unisex">Both (Men &amp; Women)</option>
              <option value="women">Women</option>
              <option value="men">Men</option>
            </select>
          </div>
        </div>

        <div className="admin-grid-3">
          <div className="admin-field">
            <label htmlFor="cat-sort">Sort Order</label>
            <input
              id="cat-sort"
              className="admin-input"
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="cat-image">Image URL</label>
            <div className="admin-toolbar">
              <input
                id="cat-image"
                className="admin-input"
                style={{ flex: '1 1 200px' }}
                placeholder="https://... or /images/classic-white-suit.jpg"
                value={form.image}
                onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
              />
              <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                {uploadingImage ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  disabled={uploadingImage}
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    setUploadingImage(true)
                    setError('')
                    try {
                      const fd = new FormData()
                      fd.append('image', file)
                      fd.append('folder', 'doris/categories')
                      const res = await apiUpload('/uploads/image', fd)
                      const url = res?.data?.optimizedUrl || res?.data?.url || ''
                      if (url) setForm((f) => ({ ...f, image: url }))
                    } catch (err) {
                      setError(err.message || 'Image upload failed')
                    } finally {
                      setUploadingImage(false)
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="cat-desc">Description</label>
            <input
              id="cat-desc"
              className="admin-input"
              placeholder="Short category summary"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
        </div>

        <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            Active on storefront
          </label>

          <button className="admin-btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
          </button>
        </div>
      </form>

      <div className="admin-card">
        <div className="admin-head">
          <h3>Category Tree ({flatList.length})</h3>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : treeRows.length === 0 ? (
          <p className="muted">No categories yet. Add your first category above.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Context</th>
                  <th>Slug</th>
                  <th>Order</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {treeRows.map((cat) => (
                  <tr key={cat._id}>
                    <td>
                      <span style={{ paddingLeft: cat.depth * 18 }}>
                        {cat.depth > 0 && <span className="admin-tree-indent">└─</span>}
                        <strong>{cat.name}</strong>
                      </span>
                    </td>
                    <td>
                      <span className="admin-badge" style={{ background: 'var(--subtle)', color: 'var(--ink)' }}>
                        {cat.audience === 'men' ? 'Men' : cat.audience === 'women' ? 'Women' : 'Both'}
                      </span>
                    </td>
                    <td className="muted">{cat.slug}</td>
                    <td>{cat.sortOrder ?? 0}</td>
                    <td>
                      <span className={`admin-badge ${cat.isActive ? 'active' : 'inactive'}`}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          onClick={() => startEdit(cat)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          onClick={() => handleToggleActive(cat)}
                        >
                          {cat.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDeleteClick(cat)}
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

      {deleteModal && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reassign-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !modalBusy) setDeleteModal(null)
          }}
        >
          <div className="admin-modal">
            <div className="admin-modal-head">
              <div>
                <h3 id="reassign-modal-title">
                  Reassign Products in “{deleteModal.category.name}”
                </h3>
                <p className="muted" style={{ fontSize: 13 }}>
                  {deleteModal.products.length} assigned product
                  {deleteModal.products.length === 1 ? '' : 's'}
                  {deleteModal.childrenCount > 0
                    ? ` · ${deleteModal.childrenCount} subcategor${deleteModal.childrenCount === 1 ? 'y' : 'ies'}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={modalBusy}
                onClick={() => setDeleteModal(null)}
              >
                ✕
              </button>
            </div>

            <div className="admin-modal-body">
              {modalError && <div className="admin-alert error">{modalError}</div>}

              {deleteModal.childrenCount > 0 && (
                <div className="admin-alert error">
                  This category has {deleteModal.childrenCount} subcategor
                  {deleteModal.childrenCount === 1 ? 'y' : 'ies'}. You can reassign its products
                  below now, then move or delete the subcategories before deleting this category.
                </div>
              )}

              {deleteModal.products.length > 0 && otherCategories.length === 0 ? (
                <div className="admin-alert error">
                  No other category exists to move these products into. Create another category
                  first, or deactivate “{deleteModal.category.name}” instead.
                </div>
              ) : (
                deleteModal.products.length > 0 && (
                  <>
                    <div
                      className="admin-toolbar"
                      style={{
                        background: 'var(--subtle)',
                        padding: 12,
                        borderRadius: 12,
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 600 }}>Move all to:</span>
                      <select
                        className="admin-select"
                        style={{ flex: '1 1 200px' }}
                        value={bulkTargetId}
                        onChange={(e) => setBulkTargetId(e.target.value)}
                      >
                        <option value="">Select target category...</option>
                        {otherCategories.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.ancestors?.length
                              ? `${c.ancestors.map((a) => a.name).join(' / ')} / `
                              : ''}
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        disabled={!bulkTargetId || modalBusy}
                        onClick={handleApplyBulkTarget}
                      >
                        Apply to All
                      </button>
                    </div>

                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Assignment</th>
                            <th>Status</th>
                            <th>Move To Category</th>
                          </tr>
                        </thead>
                        <tbody>
                          {deleteModal.products.map((prod) => {
                            const thumb = (
                              prod.images?.find((i) => i.isPrimary) || prod.images?.[0]
                            )?.url
                            const isPrimary =
                              String(prod.category) === String(deleteModal.category._id)
                            const effective =
                              prod.salePrice != null && prod.salePrice < prod.basePrice
                                ? prod.salePrice
                                : prod.basePrice
                            return (
                              <tr key={prod._id}>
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
                                        {prod.sku || prod.slug} ·{' '}
                                        {formatMoney(effective, prod.currency)}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="muted" style={{ fontSize: 12 }}>
                                  {isPrimary ? 'Primary Category' : 'Subcategory'}
                                </td>
                                <td>
                                  <span className={`admin-badge ${prod.status || 'active'}`}>
                                    {prod.status || 'active'}
                                  </span>
                                </td>
                                <td>
                                  <select
                                    className="admin-select"
                                    style={{ minWidth: 190 }}
                                    value={rowTargets[prod._id] || ''}
                                    onChange={(e) =>
                                      setRowTargets((prev) => ({
                                        ...prev,
                                        [prod._id]: e.target.value,
                                      }))
                                    }
                                  >
                                    {!isPrimary && (
                                      <option value="">Clear subcategory (None)</option>
                                    )}
                                    {isPrimary && (
                                      <option value="">Select category...</option>
                                    )}
                                    {otherCategories.map((c) => (
                                      <option key={c._id} value={c._id}>
                                        {c.ancestors?.length
                                          ? `${c.ancestors.map((a) => a.name).join(' / ')} / `
                                          : ''}
                                        {c.name}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )
              )}
            </div>

            <div className="admin-modal-foot">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={modalBusy}
                onClick={() => setDeleteModal(null)}
              >
                Cancel
              </button>
              {deleteModal.category.isActive && (
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={modalBusy}
                  onClick={handleDeactivateFromModal}
                >
                  Deactivate Instead
                </button>
              )}
              {deleteModal.products.length > 0 && otherCategories.length > 0 && (
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={modalBusy}
                  onClick={() => handleReassignSubmit({ deleteAfter: false })}
                >
                  {modalBusy ? 'Saving...' : 'Reassign Only'}
                </button>
              )}
              {deleteModal.childrenCount === 0 &&
                (deleteModal.products.length === 0 || otherCategories.length > 0) && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger"
                    disabled={modalBusy}
                    onClick={() => handleReassignSubmit({ deleteAfter: true })}
                  >
                    {modalBusy ? 'Processing...' : 'Reassign & Delete Category'}
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
