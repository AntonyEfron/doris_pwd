import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { TableSkeleton } from '../../components/Skeletons'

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
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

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

  const handleCreate = async (e) => {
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
      }
      if (form.maxDiscountAmount !== '') body.maxDiscountAmount = Number(form.maxDiscountAmount)
      if (form.usageLimit !== '') body.usageLimit = Number(form.usageLimit)

      await apiFetch('/coupons', { method: 'POST', body })
      setForm(EMPTY_FORM)
      setShowForm(false)
      setSuccess(`Coupon ${body.code} created`)
      await loadCoupons()
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Failed to create coupon')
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
      setSuccess(`Updated ${c.code}`)
      await loadCoupons()
    } catch (err) {
      setError(err.message || 'Failed to update coupon')
    }
  }

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return
    setError('')
    setSuccess('')
    try {
      await apiFetch(`/coupons/${c._id}`, { method: 'DELETE' })
      setSuccess(`Deleted ${c.code}`)
      await loadCoupons()
    } catch (err) {
      setError(err.message || 'Failed to delete coupon')
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Promo Coupons</h1>
          <p className="muted">Create and manage checkout discount codes.</p>
        </div>
        <button
          type="button"
          className="admin-btn"
          onClick={() => { setShowForm((v) => !v); setError(''); setSuccess('') }}
        >
          {showForm ? 'Cancel' : '+ New Coupon'}
        </button>
      </div>

      {error && <div className="admin-alert error">{error}</div>}
      {success && <div className="admin-alert success">{success}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="admin-card">
          <h2>Create Promo Coupon</h2>
          <div className="admin-grid-3">
            <div className="admin-field">
              <label>Code</label>
              <input
                className="admin-input"
                placeholder="e.g. DORIS10"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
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
              <label>Discount Value</label>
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
                value={form.usageLimit}
                onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))}
              />
            </div>
          </div>

          <div className="admin-field">
            <label>Description (optional)</label>
            <input
              className="admin-input"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div>
            <button type="submit" className="admin-btn" disabled={saving}>
              {saving ? 'Creating...' : 'Create Coupon'}
            </button>
          </div>
        </form>
      )}

      <div className="admin-card">
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : coupons.length === 0 ? (
          <p className="muted">No promo coupons created yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Min Order</th>
                  <th>Used</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c._id}>
                    <td><strong>{c.code}</strong></td>
                    <td>
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}%`
                        : formatMoney(c.discountValue)}
                    </td>
                    <td>{formatMoney(c.minOrderAmount || 0)}</td>
                    <td>
                      {c.usedCount || 0}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ''}
                    </td>
                    <td>
                      <span className={`admin-badge ${c.isActive ? 'active' : 'inactive'}`}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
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
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDelete(c)}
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
    </>
  )
}
