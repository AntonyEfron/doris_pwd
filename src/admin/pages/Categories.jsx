import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiFetch, apiUpload } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { CardsListSkeleton } from '../../components/Skeletons'
import { useStore } from '../../context/StoreContext'
import {
  CloseIcon,
  EditIcon,
  FolderTreeIcon,
  ImageIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
} from '../components/AdminIcons'
import { AlertBanner, ConfirmModal, EmptyState, SwitchToggle } from '../components/AdminUI'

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

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Confirm delete (for empty categories)
  const [simpleDeleteCat, setSimpleDeleteCat] = useState(null)
  const [simpleDeleteBusy, setSimpleDeleteBusy] = useState(false)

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

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const startEdit = (cat) => {
    setEditingId(cat._id)
    setFormOpen(true)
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
    setFormOpen(false)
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
        setSimpleDeleteCat(cat)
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
      setError(err.message || 'Could not inspect category')
    }
  }

  const confirmSimpleDelete = async () => {
    if (!simpleDeleteCat) return
    setSimpleDeleteBusy(true)
    try {
      await apiFetch(`/categories/${simpleDeleteCat._id}`, { method: 'DELETE' })
      if (editingId === simpleDeleteCat._id) resetForm()
      setSuccess(`Deleted category "${simpleDeleteCat.name}"`)
      setSimpleDeleteCat(null)
      await loadCategories()
      await refreshCatalog()
    } catch (err) {
      setError(err.message || 'Failed to delete category')
      setSimpleDeleteCat(null)
    } finally {
      setSimpleDeleteBusy(false)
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
          <p className="admin-sub">
            {flatList.length} categor{flatList.length === 1 ? 'y' : 'ies'} · Organize nested Men &amp; Women storefront groups.
          </p>
        </div>
        <button
          type="button"
          className="admin-btn"
          onClick={formOpen && !editingId ? resetForm : openCreate}
        >
          {formOpen && !editingId ? (
            <>
              <CloseIcon width={16} height={16} />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <PlusIcon width={16} height={16} />
              <span>New Category</span>
            </>
          )}
        </button>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      {formOpen && (
        <form className="admin-card" onSubmit={handleSubmit}>
          <div className="admin-section-title">
            <div>
              <h2>{editingId ? 'Edit Category' : 'Add New Category'}</h2>
              <p>Set name, collection audience, parent hierarchy, and thumbnail photo.</p>
            </div>
            <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={resetForm}>
              Cancel
            </button>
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
              <label htmlFor="cat-audience">Collection (Men / Women)</label>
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
              <label htmlFor="cat-desc">Description</label>
              <input
                id="cat-desc"
                className="admin-input"
                placeholder="Short category summary"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="cat-image">Cover Image</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {form.image ? (
                  <img
                    className="admin-thumb"
                    src={form.image}
                    alt="Category preview"
                    onError={(e) => { e.currentTarget.style.opacity = '0.25' }}
                    onLoad={(e) => { e.currentTarget.style.opacity = '1' }}
                  />
                ) : (
                  <div className="admin-thumb" style={{ display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
                    <ImageIcon width={18} height={18} />
                  </div>
                )}
                <input
                  id="cat-image"
                  className="admin-input"
                  style={{ flex: 1 }}
                  placeholder="URL or upload..."
                  value={form.image}
                  onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                />
                <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                  <UploadIcon width={14} height={14} />
                  <span>{uploadingImage ? '...' : 'Upload'}</span>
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
          </div>

          <SwitchToggle
            id="cat-active-toggle"
            checked={form.isActive}
            onChange={(val) => setForm((f) => ({ ...f, isActive: val }))}
            label="Active on Storefront"
            hint="Inactive categories are hidden from customer navigation."
          />

          <div className="admin-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={resetForm}>
              Cancel
            </button>
            <button className="admin-btn" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <CardsListSkeleton count={4} />
      ) : treeRows.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            icon={<FolderTreeIcon width={24} height={24} />}
            title="No categories yet"
            description="Create top-level or nested categories to organize your collections."
            action={
              <button type="button" className="admin-btn" onClick={openCreate}>
                <PlusIcon width={16} height={16} />
                <span>Add First Category</span>
              </button>
            }
          />
        </div>
      ) : (
        <div className="admin-cards-stack">
          {treeRows.map((cat) => (
            <div
              key={cat._id}
              className="admin-cat-item"
              style={{ paddingLeft: 14 + cat.depth * 20 }}
            >
              <div className="admin-cat-main">
                {cat.depth > 0 && <span className="admin-tree-indent">└─</span>}
                {cat.image ? (
                  <img className="admin-thumb" src={cat.image} alt={cat.name} />
                ) : (
                  <div className="admin-thumb" style={{ display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
                    <FolderTreeIcon width={18} height={18} />
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 15 }}>{cat.name}</strong>
                    <span className="admin-badge">
                      {cat.audience === 'men' ? 'Men' : cat.audience === 'women' ? 'Women' : 'Both'}
                    </span>
                    <span className={`admin-badge ${cat.isActive ? 'active' : 'inactive'}`}>
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    /{cat.slug} · Order: {cat.sortOrder ?? 0}
                  </div>
                </div>
              </div>

              <div className="admin-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => startEdit(cat)}
                >
                  <EditIcon width={14} height={14} />
                  <span>Edit</span>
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
                  className="admin-icon-btn bordered danger"
                  style={{ width: 36, height: 36 }}
                  aria-label={`Delete ${cat.name}`}
                  onClick={() => handleDeleteClick(cat)}
                >
                  <TrashIcon width={15} height={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Simple Delete Confirmation */}
      <ConfirmModal
        open={Boolean(simpleDeleteCat)}
        title="Delete Category"
        message={
          simpleDeleteCat
            ? `Permanently delete "${simpleDeleteCat.name}"? No products or subcategories are assigned to it.`
            : ''
        }
        confirmLabel="Delete Category"
        tone="danger"
        busy={simpleDeleteBusy}
        onConfirm={confirmSimpleDelete}
        onClose={() => setSimpleDeleteCat(null)}
      />

      {/* Reassign & Delete Modal */}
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
                  Reassign Products in &ldquo;{deleteModal.category.name}&rdquo;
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
                className="admin-icon-btn"
                disabled={modalBusy}
                onClick={() => setDeleteModal(null)}
                aria-label="Close"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <div className="admin-modal-body">
              <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

              {deleteModal.childrenCount > 0 && (
                <div className="admin-alert warn">
                  This category has {deleteModal.childrenCount} subcategor
                  {deleteModal.childrenCount === 1 ? 'y' : 'ies'}. Reassign its products below now, then move or delete the subcategories before deleting this category.
                </div>
              )}

              {deleteModal.products.length > 0 && otherCategories.length === 0 ? (
                <div className="admin-alert error">
                  No other category exists to move these products into. Create another category first, or deactivate &ldquo;{deleteModal.category.name}&rdquo; instead.
                </div>
              ) : (
                deleteModal.products.length > 0 && (
                  <>
                    <div className="admin-card-subtle">
                      <span style={{ fontSize: 13, fontWeight: 700 }}>Move all products to:</span>
                      <div className="admin-toolbar">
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
                    </div>

                    <div className="admin-cards-stack">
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
                          <div key={prod._id} className="admin-entity-card" style={{ padding: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              {thumb ? (
                                <img className="admin-thumb" src={thumb} alt={prod.name} />
                              ) : (
                                <div className="admin-thumb" />
                              )}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <strong style={{ fontSize: 14 }}>{prod.name}</strong>
                                <div className="muted" style={{ fontSize: 12 }}>
                                  {isPrimary ? 'Primary Category' : 'Subcategory'} ·{' '}
                                  {formatMoney(effective, prod.currency)}
                                </div>
                              </div>
                              <span className={`admin-badge ${prod.status || 'active'}`}>
                                {prod.status || 'active'}
                              </span>
                            </div>

                            <select
                              className="admin-select"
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
                          </div>
                        )
                      })}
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
                    className="admin-btn admin-btn-danger-solid"
                    disabled={modalBusy}
                    onClick={() => handleReassignSubmit({ deleteAfter: true })}
                  >
                    {modalBusy ? 'Processing...' : 'Reassign & Delete'}
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
