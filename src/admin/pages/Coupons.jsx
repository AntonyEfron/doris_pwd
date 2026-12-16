import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { CardsListSkeleton } from '../../components/Skeletons'
import {
  CloseIcon,
  CopyIcon,
  EditIcon,
  PlusIcon,
  TicketIcon,
  TrashIcon,
} from '../components/AdminIcons'
import { AlertBanner, ConfirmModal, EmptyState, SwitchToggle } from '../components/AdminUI'

const EMPTY_FORM = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  minOrderAmount: 0,
  maxDiscountAmount: '',
  usageLimit: '',
  isActive: true,
}

export default function Coupons() {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [copiedId, setCopiedId] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadCoupons = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiFetch('/coupons?limit=50')
      setCoupons(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      setError(err.message || 'Failed to load coupons')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCoupons()
  }, [loadCoupons])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openEdit = (c) => {
    setEditingId(c._id)
    setForm({
      code: c.code || '',
      description: c.description || '',
      discountType: c.discountType || 'percentage',
      discountValue: c.discountValue ?? 10,
      minOrderAmount: c.minOrderAmount ?? 0,
      maxDiscountAmount: c.maxDiscountAmount ?? '',
      usageLimit: c.usageLimit ?? '',
      isActive: c.isActive !== false,
    })
    setShowForm(true)
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      const body = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        isActive: Boolean(form.isActive),
        maxDiscountAmount: form.maxDiscountAmount !== '' ? Number(form.maxDiscountAmount) : null,
        usageLimit: form.usageLimit !== '' ? Number(form.usageLimit) : null,
      }

      if (editingId) {
        await apiFetch(`/coupons/${editingId}`, { method: 'PATCH', body })
        setSuccess(`Updated coupon ${body.code}`)
      } else {
        await apiFetch('/coupons', { method: 'POST', body })
        setSuccess(`Created coupon ${body.code}`)
      }
      closeForm()
      await loadCoupons()
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Failed to save coupon')
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (c) => {
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/coupons/${c._id}`, {
        method: 'PATCH',
        body: { isActive: !c.isActive },
      })
      setSuccess(`${c.code} ${!c.isActive ? 'enabled' : 'disabled'}`)
      await loadCoupons()
    } catch (err) {
      setError(err.message || 'Failed to update coupon')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/coupons/${deleteTarget._id}`, { method: 'DELETE' })
      setSuccess(`Deleted ${deleteTarget.code}`)
      setDeleteTarget(null)
      await loadCoupons()
    } catch (err) {
      setError(err.message || 'Failed to delete coupon')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const copyCode = async (c) => {
    try {
      await navigator.clipboard.writeText(c.code)
      setCopiedId(c._id)
      setTimeout(() => setCopiedId((prev) => (prev === c._id ? '' : prev)), 1800)
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Promo Coupons</h1>
          <p className="admin-sub">Create and manage checkout discount codes.</p>
        </div>
        <button
          type="button"
          className="admin-btn"
          onClick={showForm && !editingId ? closeForm : openCreate}
        >
          {showForm && !editingId ? (
            <>
              <CloseIcon width={16} height={16} />
              <span>Close</span>
            </>
          ) : (
            <>
              <PlusIcon width={16} height={16} />
              <span>New Coupon</span>
            </>
          )}
        </button>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      {showForm && (
        <form onSubmit={handleSave} className="admin-card">
          <div className="admin-section-title">
            <div>
              <h2>{editingId ? `Edit Coupon: ${form.code}` : 'Create Promo Coupon'}</h2>
            </div>
            <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={closeForm}>
              Cancel
            </button>
          </div>

          <div className="admin-grid-3">
            <div className="admin-field">
              <label>Code *</label>
              <input
                className="admin-input"
                placeholder="e.g. DORIS10"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                required
                minLength={3}
                maxLength={32}
              />
            </div>
            <div className="admin-field">
              <label>Discount Type</label>
              <select
                className="admin-select"
                value={form.discountType}
                onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div className="admin-field">
              <label>Discount Value *</label>
              <input
                className="admin-input"
                type="number"
                min="1"
                step="0.01"
                value={form.discountValue}
                onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="admin-grid-3">
            <div className="admin-field">
              <label>Min Order Amount (₹)</label>
              <input
                className="admin-input"
                type="number"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
              />
            </div>
            <div className="admin-field">
              <label>Max Discount Cap (₹, optional)</label>
              <input
                className="admin-input"
                type="number"
                min="0"
                placeholder="No cap"
                value={form.maxDiscountAmount}
                onChange={(e) => setForm((f) => ({ ...f, maxDiscountAmount: e.target.value }))}
              />
            </div>
            <div className="admin-field">
              <label>Usage Limit (optional)</label>
              <input
                className="admin-input"
                type="number"
                min="1"
                placeholder="Unlimited"
                value={form.usageLimit}
                onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))}
              />
            </div>
          </div>

          <div className="admin-field">
            <label>Description (optional)</label>
            <input
              className="admin-input"
              placeholder="e.g. Welcome 10% off on orders above ₹1,500"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <SwitchToggle
            id="coupon-active-toggle"
            checked={form.isActive}
            onChange={(val) => setForm((f) => ({ ...f, isActive: val }))}
            label="Active Coupon"
            hint="Shoppers can apply this code during checkout."
          />

          <div className="admin-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={closeForm}>
              Cancel
            </button>
            <button type="submit" className="admin-btn" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Coupon'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <CardsListSkeleton count={3} />
      ) : coupons.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            icon={<TicketIcon width={24} height={24} />}
            title="No promo coupons yet"
            description="Create a percentage or flat discount code for checkout."
            action={
              <button type="button" className="admin-btn" onClick={openCreate}>
                <PlusIcon width={16} height={16} />
                <span>Create First Coupon</span>
              </button>
            }
          />
        </div>
      ) : (
        <div className="admin-coupons-grid">
          {coupons.map((c) => {
            const discountText =
              c.discountType === 'percentage'
                ? `${c.discountValue}% OFF`
                : `${formatMoney(c.discountValue)} OFF`
            return (
              <article key={c._id} className="admin-entity-card">
                <div className="admin-entity-head">
                  <button
                    type="button"
                    className="admin-coupon-code"
                    title="Copy code"
                    onClick={() => copyCode(c)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <span>{c.code}</span>
                    <CopyIcon width={13} height={13} />
                  </button>
                  <span className={`admin-badge ${c.isActive ? 'active' : 'inactive'}`}>
                    {c.isActive ? 'Active' : 'Disabled'}
                  </span>
                </div>

                {copiedId === c._id && (
                  <span className="admin-hint-ok">Copied {c.code} to clipboard</span>
                )}

                <div>
                  <strong style={{ fontSize: 18 }}>{discountText}</strong>
                  {c.description && (
                    <p className="muted" style={{ fontSize: 13, marginTop: 2 }}>{c.description}</p>
                  )}
                </div>

                <div className="admin-entity-meta">
                  <span>Min order: {formatMoney(c.minOrderAmount || 0)}</span>
                  <span>
                    Used: {c.usedCount || 0}
                    {c.usageLimit ? ` / ${c.usageLimit}` : ''}
                  </span>
                  {c.maxDiscountAmount != null && (
                    <span>Max cap: {formatMoney(c.maxDiscountAmount)}</span>
                  )}
                </div>

                <div className="admin-entity-foot">
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={() => openEdit(c)}
                  >
                    <EditIcon width={14} height={14} />
                    <span>Edit</span>
                  </button>
                  <div className="admin-actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={() => toggleActive(c)}
                    >
                      {c.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn bordered danger"
                      style={{ width: 36, height: 36 }}
                      aria-label={`Delete ${c.code}`}
                      onClick={() => setDeleteTarget(c)}
                    >
                      <TrashIcon width={15} height={15} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Coupon"
        message={deleteTarget ? `Delete promo coupon "${deleteTarget.code}"?` : ''}
        confirmLabel="Delete Coupon"
        tone="danger"
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  )
}
