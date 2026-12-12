import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { CardsListSkeleton, TableSkeleton } from '../../components/Skeletons'

const DEFAULT_FORM = {
  title: 'Doris Mega Giveaway',
  description: 'Every delivered order above the qualifying amount earns 1 giveaway coupon.',
  minOrderAmount: 500,
  isActive: true,
  milestones: [
    { targetCount: 5000, title: 'Milestone 1', prizeName: 'Giveaway Prize 1' },
    { targetCount: 80000, title: 'Grand Milestone', prizeName: 'Grand Giveaway Prize' },
  ],
}

export default function Giveaways() {
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)
  const [drawingKey, setDrawingKey] = useState('')

  const [ticketsModal, setTicketsModal] = useState(null) // { campaign, tickets }
  const [ticketsLoading, setTicketsLoading] = useState(false)

  const loadCampaigns = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiFetch('/giveaways')
      setCampaigns(Array.isArray(res?.data?.campaigns) ? res.data.campaigns : [])
    } catch (err) {
      setError(err.message || 'Failed to load giveaway campaigns')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCampaigns()
  }, [loadCampaigns])

  const openCreate = () => {
    setEditingId(null)
    setForm(DEFAULT_FORM)
    setShowForm(true)
    setError('')
    setSuccess('')
  }

  const openEdit = (c) => {
    setEditingId(c._id)
    setForm({
      title: c.title,
      description: c.description || '',
      minOrderAmount: c.minOrderAmount,
      isActive: c.isActive,
      milestones: c.milestones.map((m) => ({
        _id: m._id,
        targetCount: m.targetCount,
        title: m.title || '',
        prizeName: m.prizeName,
        status: m.status,
      })),
    })
    setShowForm(true)
    setError('')
    setSuccess('')
  }

  const updateMilestoneField = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m, i) => (i === idx ? { ...m, [key]: value } : m)),
    }))
  }

  const addMilestoneRow = () => {
    setForm((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        { targetCount: 10000, title: '', prizeName: '' },
      ],
    }))
  }

  const removeMilestoneRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== idx),
    }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        minOrderAmount: Number(form.minOrderAmount),
        isActive: Boolean(form.isActive),
        milestones: form.milestones.map((m) => ({
          ...(m._id ? { _id: m._id } : {}),
          targetCount: Number(m.targetCount),
          title: (m.title || '').trim(),
          prizeName: (m.prizeName || '').trim(),
        })),
      }

      if (editingId) {
        await apiFetch(`/giveaways/${editingId}`, { method: 'PATCH', body: payload })
        setSuccess('Giveaway campaign updated')
      } else {
        await apiFetch('/giveaways', { method: 'POST', body: payload })
        setSuccess('Giveaway campaign created')
      }
      setShowForm(false)
      setEditingId(null)
      await loadCampaigns()
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Failed to save campaign')
    } finally {
      setSaving(false)
    }
  }

  const handleDrawWinner = async (campaignId, milestone) => {
    if (
      !window.confirm(
        `Draw a random winner for "${milestone.prizeName}" (${milestone.targetCount} coupons)? Previous winners in this campaign are excluded automatically.`
      )
    ) {
      return
    }
    const key = `${campaignId}-${milestone._id}`
    setDrawingKey(key)
    setError('')
    setSuccess('')
    try {
      const res = await apiFetch(
        `/giveaways/${campaignId}/milestones/${milestone._id}/draw`,
        { method: 'POST' }
      )
      const wt = res?.data?.winnerTicket
      setSuccess(
        `Winner drawn! Ticket ${wt?.ticketCode} (${wt?.user?.name || 'Customer'}) won "${milestone.prizeName}"`
      )
      await loadCampaigns()
    } catch (err) {
      setError(err.message || 'Failed to draw winner')
    } finally {
      setDrawingKey('')
    }
  }

  const openTickets = async (campaign) => {
    setTicketsLoading(true)
    setTicketsModal({ campaign, tickets: [] })
    try {
      const res = await apiFetch(`/giveaways/${campaign._id}/tickets?limit=100`)
      setTicketsModal({
        campaign,
        tickets: Array.isArray(res?.data) ? res.data : [],
      })
    } catch (err) {
      setError(err.message || 'Failed to load tickets')
    } finally {
      setTicketsLoading(false)
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Giveaways</h1>
          <p className="muted">
            Configure qualifying order amounts, global coupon milestones, and draw winners.
          </p>
        </div>
        <button type="button" className="admin-btn" onClick={openCreate}>
          + New Campaign
        </button>
      </div>

      {error && <div className="admin-alert error">{error}</div>}
      {success && <div className="admin-alert success">{success}</div>}

      {showForm && (
        <form onSubmit={handleSave} className="admin-card">
          <div className="admin-head">
            <h2>{editingId ? 'Edit Campaign' : 'Create Campaign'}</h2>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>

          <div className="admin-grid-2">
            <div className="admin-field">
              <label>Campaign Title</label>
              <input
                className="admin-input"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div className="admin-field">
              <label>Minimum Order Total (₹ incl. tax)</label>
              <input
                className="admin-input"
                type="number"
                min="0"
                step="1"
                value={form.minOrderAmount}
                onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="admin-field">
            <label>Description</label>
            <input
              className="admin-input"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <label className="check-row">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            <span>Active campaign (shown on storefront &amp; earns tickets on delivery)</span>
          </label>

          <div style={{ display: 'grid', gap: 10 }}>
            <div className="row" style={{ alignItems: 'center' }}>
              <strong>Milestones</strong>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={addMilestoneRow}
              >
                + Add Milestone
              </button>
            </div>
            {form.milestones.map((m, idx) => (
              <div key={m._id || idx} className="admin-grid-3" style={{ alignItems: 'end' }}>
                <div className="admin-field">
                  <label>Target Coupons</label>
                  <input
                    className="admin-input"
                    type="number"
                    min="1"
                    value={m.targetCount}
                    onChange={(e) => updateMilestoneField(idx, 'targetCount', e.target.value)}
                    required
                  />
                </div>
                <div className="admin-field">
                  <label>Prize Name</label>
                  <input
                    className="admin-input"
                    value={m.prizeName}
                    onChange={(e) => updateMilestoneField(idx, 'prizeName', e.target.value)}
                    placeholder="e.g. iPhone / Voucher"
                    required
                  />
                </div>
                <div className="admin-actions">
                  <input
                    className="admin-input"
                    value={m.title || ''}
                    onChange={(e) => updateMilestoneField(idx, 'title', e.target.value)}
                    placeholder="Label (optional)"
                  />
                  {form.milestones.length > 1 && m.status !== 'drawn' && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-sm"
                      onClick={() => removeMilestoneRow(idx)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div>
            <button type="submit" className="admin-btn" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Campaign'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <CardsListSkeleton count={2} />
      ) : campaigns.length === 0 ? (
        <div className="admin-card">
          <p className="muted">No giveaway campaigns yet. Create one to start issuing coupons on delivered orders.</p>
        </div>
      ) : (
        campaigns.map((c) => (
          <div key={c._id} className="admin-card">
            <div className="admin-head">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2>{c.title}</h2>
                  <span className={`admin-badge ${c.isActive ? 'active' : 'inactive'}`}>
                    {c.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="muted" style={{ fontSize: 13 }}>
                  Qualifying order: <strong>{formatMoney(c.minOrderAmount)}</strong> (incl. tax) ·{' '}
                  Active coupons: <strong>{c.activeTicketsCount}</strong> · Voided: {c.voidedTicketsCount}
                </p>
              </div>
              <div className="admin-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => openTickets(c)}
                >
                  View Coupons
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => openEdit(c)}
                >
                  Edit
                </button>
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Target</th>
                    <th>Prize</th>
                    <th>Status</th>
                    <th>Winner</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {c.milestones.map((m) => {
                    const canDraw =
                      m.status !== 'drawn' &&
                      (m.status === 'reached' || c.activeTicketsCount >= m.targetCount)
                    const key = `${c._id}-${m._id}`
                    return (
                      <tr key={m._id}>
                        <td><strong>{m.targetCount.toLocaleString('en-IN')}</strong></td>
                        <td>
                          {m.prizeName}
                          {m.title ? <div className="muted" style={{ fontSize: 12 }}>{m.title}</div> : null}
                        </td>
                        <td>
                          <span className={`status-pill status-${m.status === 'drawn' ? 'delivered' : m.status === 'reached' ? 'confirmed' : 'pending'}`}>
                            {m.status}
                          </span>
                        </td>
                        <td>
                          {m.status === 'drawn' && m.winnerTicket ? (
                            <div>
                              <strong>{m.winnerTicket.ticketCode}</strong>
                              <div className="muted" style={{ fontSize: 12 }}>
                                {m.winnerUser?.name} ({m.winnerUser?.email})
                              </div>
                            </div>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td>
                          {m.status === 'drawn' ? (
                            <span className="muted" style={{ fontSize: 12 }}>
                              Drawn {new Date(m.drawnAt).toLocaleDateString()}
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn admin-btn-sm"
                              disabled={!canDraw || drawingKey === key}
                              onClick={() => handleDrawWinner(c._id, m)}
                            >
                              {drawingKey === key ? 'Drawing...' : 'Draw Winner'}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      {ticketsModal && (
        <div className="admin-modal-backdrop" onClick={() => setTicketsModal(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <div>
                <h2>Coupons — {ticketsModal.campaign.title}</h2>
                <span className="muted" style={{ fontSize: 13 }}>
                  Latest 100 issued coupons
                </span>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={() => setTicketsModal(null)}
              >
                Close
              </button>
            </div>
            <div className="admin-modal-body">
              {ticketsLoading ? (
                <TableSkeleton rows={4} cols={5} />
              ) : ticketsModal.tickets.length === 0 ? (
                <p className="muted">No coupons issued for this campaign yet.</p>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Customer</th>
                      <th>Order #</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ticketsModal.tickets.map((t) => (
                      <tr key={t._id}>
                        <td><strong>{t.ticketCode}</strong></td>
                        <td>
                          {t.user?.name || '—'}
                          <div className="muted" style={{ fontSize: 12 }}>{t.user?.email}</div>
                        </td>
                        <td>{t.orderNumber}</td>
                        <td>{formatMoney(t.orderTotal)}</td>
                        <td>
                          <span className={`status-pill status-${t.status === 'active' ? 'delivered' : 'cancelled'}`}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
