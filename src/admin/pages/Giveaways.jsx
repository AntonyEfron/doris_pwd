import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { CardsListSkeleton } from '../../components/Skeletons'
import {
  CloseIcon,
  EditIcon,
  GiftIcon,
  PlusIcon,
  SearchIcon,
  StoreIcon,
  TrashIcon,
} from '../components/AdminIcons'
import { AlertBanner, ConfirmModal, EmptyState, SwitchToggle } from '../components/AdminUI'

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

  const [drawConfirm, setDrawConfirm] = useState(null) // { campaignId, milestone }
  const [voidModal, setVoidModal] = useState(null) // ticket
  const [voidingId, setVoidingId] = useState('')

  const [ticketsModal, setTicketsModal] = useState(null) // { campaign, tickets }
  const [ticketsLoading, setTicketsLoading] = useState(false)
  const [ticketQuery, setTicketQuery] = useState('')
  const [ticketSource, setTicketSource] = useState('all')
  const [ticketStatus, setTicketStatus] = useState('all')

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
    window.scrollTo({ top: 0, behavior: 'smooth' })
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
    window.scrollTo({ top: 0, behavior: 'smooth' })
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

  const confirmDrawWinner = async () => {
    if (!drawConfirm) return
    const { campaignId, milestone } = drawConfirm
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
        `Winner drawn! Ticket ${wt?.ticketCode} (${wt?.user?.name || wt?.customerName || 'Customer'}) won "${milestone.prizeName}"`
      )
      setDrawConfirm(null)
      await loadCampaigns()
    } catch (err) {
      setError(err.message || 'Failed to draw winner')
      setDrawConfirm(null)
    } finally {
      setDrawingKey('')
    }
  }

  const fetchModalTickets = useCallback(async (campaign, qVal = '', sourceVal = 'all', statusVal = 'all') => {
    setTicketsLoading(true)
    try {
      const qs = new URLSearchParams({ limit: '100' })
      if (qVal.trim()) qs.set('q', qVal.trim())
      if (sourceVal !== 'all') qs.set('source', sourceVal)
      if (statusVal !== 'all') qs.set('status', statusVal)
      const res = await apiFetch(`/giveaways/${campaign._id}/tickets?${qs.toString()}`)
      setTicketsModal({
        campaign,
        tickets: Array.isArray(res?.data) ? res.data : [],
      })
    } catch (err) {
      setError(err.message || 'Failed to load tickets')
    } finally {
      setTicketsLoading(false)
    }
  }, [])

  const openTickets = async (campaign) => {
    setTicketQuery('')
    setTicketSource('all')
    setTicketStatus('all')
    setTicketsModal({ campaign, tickets: [] })
    await fetchModalTickets(campaign, '', 'all', 'all')
  }

  const confirmVoidTicket = async (reasonInput) => {
    if (!voidModal) return
    const ticket = voidModal
    setVoidingId(ticket._id)
    setError('')
    try {
      await apiFetch(`/giveaways/tickets/${ticket._id}/void`, {
        method: 'PATCH',
        body: { reason: (reasonInput || '').trim() || 'Voided by admin' },
      })
      setVoidModal(null)
      await Promise.all([
        loadCampaigns(),
        ticketsModal?.campaign
          ? fetchModalTickets(ticketsModal.campaign, ticketQuery, ticketSource, ticketStatus)
          : Promise.resolve(),
      ])
    } catch (err) {
      setError(err.message || 'Failed to void coupon')
      setVoidModal(null)
    } finally {
      setVoidingId('')
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Giveaways</h1>
          <p className="admin-sub">
            Configure qualifying order totals, milestone prizes, and run random winner draws.
          </p>
        </div>
        <div className="admin-actions">
          <Link to="/admin/counter" className="admin-btn admin-btn-secondary admin-btn-sm">
            <StoreIcon width={15} height={15} />
            <span>Store Counter</span>
          </Link>
          <button type="button" className="admin-btn admin-btn-sm" onClick={openCreate}>
            <PlusIcon width={15} height={15} />
            <span>New Campaign</span>
          </button>
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      {showForm && (
        <form onSubmit={handleSave} className="admin-card">
          <div className="admin-section-title">
            <div>
              <h2>{editingId ? 'Edit Campaign' : 'Create Campaign'}</h2>
            </div>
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
              <label>Campaign Title *</label>
              <input
                className="admin-input"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div className="admin-field">
              <label>Minimum Order Total (₹ incl. tax) *</label>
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

          <SwitchToggle
            id="giveaway-active"
            checked={form.isActive}
            onChange={(val) => setForm((f) => ({ ...f, isActive: val }))}
            label="Active Campaign"
            hint="Displayed on storefront and issues coupons automatically on order delivery."
          />

          <div className="admin-cards-stack">
            <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 14 }}>Milestones ({form.milestones.length})</strong>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={addMilestoneRow}
              >
                <PlusIcon width={14} height={14} />
                <span>Add Milestone</span>
              </button>
            </div>

            {form.milestones.map((m, idx) => (
              <div key={m._id || idx} className="admin-card-subtle">
                <div className="admin-grid-3">
                  <div className="admin-field">
                    <label>Target Coupons *</label>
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
                    <label>Prize Name *</label>
                    <input
                      className="admin-input"
                      value={m.prizeName}
                      onChange={(e) => updateMilestoneField(idx, 'prizeName', e.target.value)}
                      placeholder="e.g. iPhone / Voucher"
                      required
                    />
                  </div>
                  <div className="admin-field">
                    <label>Label (optional)</label>
                    <input
                      className="admin-input"
                      value={m.title || ''}
                      onChange={(e) => updateMilestoneField(idx, 'title', e.target.value)}
                      placeholder="e.g. Grand Draw"
                    />
                  </div>
                </div>
                {form.milestones.length > 1 && m.status !== 'drawn' && (
                  <div>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-sm"
                      onClick={() => removeMilestoneRow(idx)}
                    >
                      <TrashIcon width={14} height={14} />
                      <span>Remove Milestone</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="admin-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setShowForm(false)}>
              Cancel
            </button>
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
          <EmptyState
            icon={<GiftIcon width={24} height={24} />}
            title="No giveaway campaigns yet"
            description="Create a campaign to reward delivered online and in-store orders with draw coupons."
            action={
              <button type="button" className="admin-btn" onClick={openCreate}>
                <PlusIcon width={16} height={16} />
                <span>New Campaign</span>
              </button>
            }
          />
        </div>
      ) : (
        <div className="admin-cards-stack">
          {campaigns.map((c) => (
            <div key={c._id} className="admin-card">
              <div className="admin-head">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: 20 }}>{c.title}</h2>
                    <span className={`admin-badge ${c.isActive ? 'active' : 'inactive'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="admin-sub">
                    Min bill: <strong>{formatMoney(c.minOrderAmount)}</strong> · Active coupons:{' '}
                    <strong>{c.activeTicketsCount}</strong> · Voided: {c.voidedTicketsCount}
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
                    <EditIcon width={14} height={14} />
                    <span>Edit</span>
                  </button>
                </div>
              </div>

              <div className="admin-cards-stack">
                {c.milestones.map((m) => {
                  const pct = m.targetCount > 0 ? Math.min(100, Math.round((c.activeTicketsCount / m.targetCount) * 100)) : 0
                  const canDraw =
                    m.status !== 'drawn' &&
                    (m.status === 'reached' || c.activeTicketsCount >= m.targetCount)
                  const key = `${c._id}-${m._id}`

                  return (
                    <div key={m._id} className="admin-card-subtle">
                      <div className="admin-entity-head">
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 15 }}>{m.prizeName}</strong>
                            <span
                              className={`status-pill status-${
                                m.status === 'drawn'
                                  ? 'delivered'
                                  : m.status === 'reached'
                                    ? 'confirmed'
                                    : 'pending'
                              }`}
                            >
                              {m.status}
                            </span>
                          </div>
                          <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                            {m.title ? `${m.title} · ` : ''}
                            Target: <strong>{m.targetCount.toLocaleString('en-IN')}</strong> coupons ({pct}%)
                          </div>
                        </div>

                        {m.status === 'drawn' ? (
                          <span className="muted" style={{ fontSize: 12 }}>
                            Drawn {new Date(m.drawnAt).toLocaleDateString()}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm"
                            disabled={!canDraw || drawingKey === key}
                            onClick={() => setDrawConfirm({ campaignId: c._id, milestone: m })}
                          >
                            {drawingKey === key ? 'Drawing...' : 'Draw Winner'}
                          </button>
                        )}
                      </div>

                      <div className="admin-progress-track">
                        <div className="admin-progress-fill" style={{ width: `${pct}%` }} />
                      </div>

                      {m.status === 'drawn' && m.winnerTicket && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 8,
                            paddingTop: 4,
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: 14 }}>{m.winnerTicket.ticketCode}</strong>{' '}
                            <span
                              className={`admin-source-badge ${
                                m.winnerTicket.source === 'in_store' ? 'in-store' : 'online'
                              }`}
                            >
                              {m.winnerTicket.source === 'in_store' ? 'In-Store' : 'Online'}
                            </span>
                          </div>
                          <span className="muted" style={{ fontSize: 12.5 }}>
                            {m.winnerUser?.name || m.winnerTicket.customerName || 'Walk-in Customer'}
                            {m.winnerUser?.phone || m.winnerTicket.customerPhone || m.winnerUser?.email
                              ? ` · ${m.winnerUser?.phone || m.winnerTicket.customerPhone || m.winnerUser?.email}`
                              : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Issued Coupons Modal */}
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
                className="admin-icon-btn"
                onClick={() => setTicketsModal(null)}
                aria-label="Close"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>
            <div className="admin-modal-body">
              <form
                className="admin-cards-stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  fetchModalTickets(ticketsModal.campaign, ticketQuery, ticketSource, ticketStatus)
                }}
              >
                <div className="admin-toolbar">
                  <div className="admin-input-group" style={{ flex: '1 1 200px' }}>
                    <span className="admin-input-icon-left">
                      <SearchIcon width={15} height={15} />
                    </span>
                    <input
                      className="admin-input with-icon"
                      placeholder="Code, customer, phone, bill #..."
                      value={ticketQuery}
                      onChange={(e) => setTicketQuery(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="admin-btn admin-btn-secondary">
                    Search
                  </button>
                </div>

                <div className="admin-grid-2">
                  <select
                    className="admin-select"
                    value={ticketSource}
                    onChange={(e) => {
                      const next = e.target.value
                      setTicketSource(next)
                      fetchModalTickets(ticketsModal.campaign, ticketQuery, next, ticketStatus)
                    }}
                  >
                    <option value="all">All Sources</option>
                    <option value="online">Online Orders</option>
                    <option value="in_store">In-Store Counter</option>
                  </select>
                  <select
                    className="admin-select"
                    value={ticketStatus}
                    onChange={(e) => {
                      const next = e.target.value
                      setTicketStatus(next)
                      fetchModalTickets(ticketsModal.campaign, ticketQuery, ticketSource, next)
                    }}
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="voided">Voided</option>
                  </select>
                </div>
              </form>

              {ticketsLoading ? (
                <CardsListSkeleton count={3} />
              ) : ticketsModal.tickets.length === 0 ? (
                <p className="muted">No coupons match this filter.</p>
              ) : (
                <div className="admin-cards-stack">
                  {ticketsModal.tickets.map((t) => (
                    <div key={t._id} className="admin-card-subtle">
                      <div className="admin-entity-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 15 }}>{t.ticketCode}</strong>
                          <span className={`admin-source-badge ${t.source === 'in_store' ? 'in-store' : 'online'}`}>
                            {t.source === 'in_store' ? 'In-Store' : 'Online'}
                          </span>
                          <span className={`status-pill status-${t.status === 'active' ? 'delivered' : 'cancelled'}`}>
                            {t.status}
                          </span>
                        </div>
                        <strong>{formatMoney(t.orderTotal)}</strong>
                      </div>

                      <div className="admin-entity-foot" style={{ paddingTop: 8 }}>
                        <div className="muted" style={{ fontSize: 12.5 }}>
                          <strong style={{ color: 'var(--ink)' }}>
                            {t.user?.name || t.customerName || 'Walk-in Customer'}
                          </strong>{' '}
                          · {t.customerPhone || t.user?.phone || t.user?.email || t.customerEmail || '—'}
                          <br />
                          Ref: {t.orderNumber}
                        </div>

                        {t.status === 'active' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn-danger admin-btn-sm"
                            disabled={voidingId === t._id}
                            onClick={() => setVoidModal(t)}
                          >
                            {voidingId === t._id ? '...' : 'Void'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Draw Winner Confirm */}
      <ConfirmModal
        open={Boolean(drawConfirm)}
        title="Draw Giveaway Winner"
        message={
          drawConfirm
            ? `Draw a random winner for "${drawConfirm.milestone.prizeName}" (${drawConfirm.milestone.targetCount.toLocaleString('en-IN')} coupons)? Previous winners in this campaign are excluded automatically.`
            : ''
        }
        confirmLabel="Draw Random Winner"
        busy={Boolean(drawingKey)}
        onConfirm={confirmDrawWinner}
        onClose={() => setDrawConfirm(null)}
      />

      {/* Void Ticket Modal (replaces window.prompt) */}
      <ConfirmModal
        open={Boolean(voidModal)}
        title={`Void Coupon ${voidModal?.ticketCode || ''}`}
        message="Voiding removes this coupon from active counts and winner draws."
        confirmLabel="Void Coupon"
        tone="danger"
        busy={Boolean(voidingId)}
        inputConfig={{
          label: 'Reason',
          placeholder: 'Cancelled / returned',
          defaultValue: 'Cancelled / returned',
          required: true,
        }}
        onConfirm={confirmVoidTicket}
        onClose={() => setVoidModal(null)}
      />
    </>
  )
}
