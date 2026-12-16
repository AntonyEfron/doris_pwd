import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { useStore } from '../../context/StoreContext'
import { CardsListSkeleton } from '../../components/Skeletons'
import { CopyIcon, GiftIcon, RefreshIcon, StoreIcon } from '../components/AdminIcons'
import { AlertBanner, ConfirmModal } from '../components/AdminUI'

function buildWhatsAppUrl(ticket, campaignTitle) {
  const digits = String(ticket?.customerPhone || '').replace(/\D/g, '')
  if (digits.length < 6) return ''
  const waNumber = digits.length === 10 ? `91${digits}` : digits
  const name =
    ticket.customerName && ticket.customerName !== 'Walk-in Customer'
      ? ` ${ticket.customerName}`
      : ''
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://www.dorisfashion.in'
  const trackUrl = `${origin}/track?q=${encodeURIComponent(ticket.ticketCode)}`
  const msg =
    `Hi${name}, thank you for shopping at Doris! 🎉\n` +
    `Your *${campaignTitle || 'Doris Giveaway'}* Entry Coupon: *${ticket.ticketCode}*\n` +
    `Bill: ${ticket.orderNumber} (${formatMoney(ticket.orderTotal)})\n` +
    `View your entry anytime: ${trackUrl}`
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`
}

function formatTime(val) {
  if (!val) return '—'
  return new Date(val).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function CounterGiveaway() {
  const { refreshGiveaway } = useStore()
  const phoneInputRef = useRef(null)
  const nameManualRef = useRef(false)

  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billNumber, setBillNumber] = useState('')
  const [customerHint, setCustomerHint] = useState(null)
  const [lookingUp, setLookingUp] = useState(false)

  const [issuing, setIssuing] = useState(false)
  const [issuedTicket, setIssuedTicket] = useState(null)
  const [copiedCode, setCopiedCode] = useState('')
  const [voidingId, setVoidingId] = useState('')
  const [voidModal, setVoidModal] = useState(null)

  const loadSummary = useCallback(async () => {
    setError('')
    try {
      const res = await apiFetch('/giveaways/counter/summary')
      setSummary(res?.data || null)
    } catch (err) {
      setError(err.message || 'Failed to load store counter data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  useEffect(() => {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 6) {
      setCustomerHint(null)
      if (!nameManualRef.current) setName('')
      return undefined
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      setLookingUp(true)
      try {
        const res = await apiFetch(
          `/giveaways/counter/customer?phone=${encodeURIComponent(phone.trim())}`
        )
        if (cancelled) return
        const data = res?.data || null
        setCustomerHint(data?.found ? data : null)
        if (data?.customerName && !nameManualRef.current) {
          setName(data.customerName)
        }
      } catch {
        if (!cancelled) setCustomerHint(null)
      } finally {
        if (!cancelled) setLookingUp(false)
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [phone])

  const campaign = summary?.campaign
  const minAmount = Number(campaign?.minOrderAmount ?? 500)
  const numericAmount = Number(billAmount || 0)
  const qualifies = Number.isFinite(numericAmount) && numericAmount >= minAmount

  const resetForNext = () => {
    setPhone('')
    setName('')
    setBillAmount('')
    setBillNumber('')
    setCustomerHint(null)
    setIssuedTicket(null)
    setError('')
    nameManualRef.current = false
    setTimeout(() => phoneInputRef.current?.focus(), 0)
  }

  const handleIssue = async (e) => {
    e.preventDefault()
    if (!campaign?._id) return
    setError('')
    setIssuing(true)
    try {
      const res = await apiFetch(`/giveaways/${campaign._id}/tickets/in-store`, {
        method: 'POST',
        body: {
          customerPhone: phone.trim(),
          customerName: name.trim(),
          billAmount: Number(billAmount),
          billNumber: billNumber.trim() || undefined,
        },
      })
      const ticket = res?.data?.ticket
      setIssuedTicket(ticket || null)
      setPhone('')
      setName('')
      setBillAmount('')
      setBillNumber('')
      setCustomerHint(null)
      nameManualRef.current = false
      await Promise.all([loadSummary(), refreshGiveaway()])
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Could not issue giveaway coupon')
    } finally {
      setIssuing(false)
    }
  }

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 2000)
    } catch {
      /* Clipboard unavailable */
    }
  }

  const confirmVoid = async (reasonInput) => {
    if (!voidModal) return
    const ticket = voidModal
    setVoidingId(ticket._id)
    setError('')
    try {
      await apiFetch(`/giveaways/tickets/${ticket._id}/void`, {
        method: 'PATCH',
        body: { reason: (reasonInput || '').trim() || 'Voided by store counter' },
      })
      if (issuedTicket?._id === ticket._id) {
        setIssuedTicket(null)
      }
      setVoidModal(null)
      await Promise.all([loadSummary(), refreshGiveaway()])
    } catch (err) {
      setError(err.message || 'Could not void coupon')
      setVoidModal(null)
    } finally {
      setVoidingId('')
    }
  }

  if (loading) {
    return (
      <>
        <div className="admin-head">
          <div>
            <h1>Store Counter</h1>
            <p className="admin-sub">Loading active giveaway campaign...</p>
          </div>
        </div>
        <CardsListSkeleton count={2} />
      </>
    )
  }

  if (!campaign) {
    return (
      <>
        <div className="admin-head">
          <div>
            <h1>Store Counter</h1>
            <p className="admin-sub">Issue giveaway coupons for physical shop purchases.</p>
          </div>
          <Link to="/admin/giveaways" className="admin-btn admin-btn-sm">
            <GiftIcon width={15} height={15} />
            <span>Manage Campaigns</span>
          </Link>
        </div>
        <div className="admin-card">
          <h3>No Active Giveaway Campaign</h3>
          <p className="muted">
            Activate or create a giveaway campaign in Giveaways before issuing physical store coupons.
          </p>
        </div>
      </>
    )
  }

  const amountPresets = [minAmount, minAmount * 2, minAmount * 3, minAmount * 4].filter(
    (v, idx, arr) => v > 0 && arr.indexOf(v) === idx
  )

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Store Counter</h1>
          <p className="admin-sub">
            {campaign.title} · Qualifying bill: <strong>{formatMoney(minAmount)}+</strong>
          </p>
        </div>
        <Link to="/admin/giveaways" className="admin-btn admin-btn-secondary admin-btn-sm">
          <GiftIcon width={15} height={15} />
          <span>Campaigns</span>
        </Link>
      </div>

      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <span className="admin-kpi-label">Issued Today</span>
          <strong className="admin-kpi-value">{summary?.todayInStoreCount || 0}</strong>
        </div>
        <div className="admin-kpi-card">
          <span className="admin-kpi-label">Today&apos;s Bills</span>
          <strong className="admin-kpi-value">
            {formatMoney(summary?.todayInStoreRevenue || 0)}
          </strong>
        </div>
        <div className="admin-kpi-card">
          <span className="admin-kpi-label">Total Active</span>
          <strong className="admin-kpi-value">
            {(summary?.activeTicketsCount || 0).toLocaleString('en-IN')}
          </strong>
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      {issuedTicket && (
        <div className="admin-counter-result">
          <div className="admin-counter-result-main">
            <span className="admin-counter-eyebrow">Coupon Issued · Ready for Draw</span>
            <div className="admin-counter-code-row">
              <strong className="admin-counter-code">{issuedTicket.ticketCode}</strong>
              <span className="admin-source-badge in-store">In-Store</span>
            </div>
            <p className="muted" style={{ fontSize: 13 }}>
              {issuedTicket.customerName} ({issuedTicket.customerPhone}) · Bill{' '}
              <strong>{issuedTicket.orderNumber}</strong> · {formatMoney(issuedTicket.orderTotal)}
            </p>
          </div>
          <div className="admin-actions">
            {buildWhatsAppUrl(issuedTicket, campaign.title) && (
              <a
                href={buildWhatsAppUrl(issuedTicket, campaign.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn admin-btn-wa"
              >
                Send on WhatsApp ↗
              </a>
            )}
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => handleCopy(issuedTicket.ticketCode)}
            >
              <CopyIcon width={15} height={15} />
              <span>{copiedCode === issuedTicket.ticketCode ? 'Copied ✓' : 'Copy'}</span>
            </button>
            <button type="button" className="admin-btn" onClick={resetForNext}>
              Next Customer
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleIssue} className="admin-card">
        <div className="admin-section-title">
          <div>
            <h2>New In-Store Coupon</h2>
            <p>Only Phone &amp; Bill Amount are required for 10-second entry.</p>
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="counter-phone">Customer Phone *</label>
            <input
              id="counter-phone"
              ref={phoneInputRef}
              className="admin-input"
              type="tel"
              inputMode="tel"
              autoFocus
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            {lookingUp ? (
              <span className="muted" style={{ fontSize: 12 }}>
                Checking customer history...
              </span>
            ) : customerHint ? (
              <span className="admin-hint-ok">
                Returning customer{customerHint.customerName ? `: ${customerHint.customerName}` : ''} ·{' '}
                {customerHint.existingTicketsCount} active coupon
                {customerHint.existingTicketsCount === 1 ? '' : 's'}
              </span>
            ) : null}
          </div>

          <div className="admin-field">
            <label htmlFor="counter-amount">Bill Amount (₹) *</label>
            <input
              id="counter-amount"
              className="admin-input"
              type="number"
              inputMode="decimal"
              min="1"
              step="1"
              placeholder={`Minimum ${minAmount}`}
              value={billAmount}
              onChange={(e) => setBillAmount(e.target.value)}
              required
            />
            <div className="admin-chip-row">
              {amountPresets.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`admin-chip ${Number(billAmount) === amt ? 'active' : ''}`}
                  onClick={() => setBillAmount(String(amt))}
                >
                  {formatMoney(amt)}
                </button>
              ))}
              {billAmount !== '' && (
                <span className={qualifies ? 'admin-hint-ok' : 'admin-hint-warn'}>
                  {qualifies
                    ? 'Qualifies ✓ (1 coupon)'
                    : `Needs ${formatMoney(Math.max(0, minAmount - numericAmount))} more`}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label htmlFor="counter-name">Customer Name (optional)</label>
            <input
              id="counter-name"
              className="admin-input"
              type="text"
              placeholder="Auto-fills for returning customers"
              value={name}
              onChange={(e) => {
                nameManualRef.current = e.target.value.trim().length > 0
                setName(e.target.value)
              }}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="counter-bill">POS Bill / Receipt # (optional)</label>
            <input
              id="counter-bill"
              className="admin-input"
              type="text"
              placeholder="Auto-generated if blank"
              value={billNumber}
              onChange={(e) => setBillNumber(e.target.value)}
            />
          </div>
        </div>

        <div className="admin-actions">
          <button
            type="submit"
            className="admin-btn"
            disabled={issuing || !qualifies || phone.replace(/\D/g, '').length < 6}
          >
            <StoreIcon width={16} height={16} />
            <span>{issuing ? 'Issuing Coupon...' : 'Issue Giveaway Coupon'}</span>
          </button>
          {(phone || name || billAmount || billNumber) && (
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={resetForNext}
            >
              Clear
            </button>
          )}
        </div>
      </form>

      <div className="admin-card">
        <div className="admin-section-title">
          <div>
            <h2>Recent Store Entries</h2>
            <p>Latest 20 in-store coupons for {campaign.title}</p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={loadSummary}
          >
            <RefreshIcon width={14} height={14} />
            <span>Refresh</span>
          </button>
        </div>

        {!summary ? (
          <CardsListSkeleton count={3} />
        ) : summary.recentInStoreTickets?.length === 0 ? (
          <p className="muted">No physical store coupons issued yet for this campaign.</p>
        ) : (
          <div className="admin-cards-stack">
            {summary.recentInStoreTickets.map((t) => {
              const waUrl = buildWhatsAppUrl(t, campaign.title)
              return (
                <div key={t._id} className="admin-card-subtle">
                  <div className="admin-entity-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15 }}>{t.ticketCode}</strong>
                      <span className={`admin-badge ${t.status === 'active' ? 'active' : 'inactive'}`}>
                        {t.status}
                      </span>
                    </div>
                    <strong>{formatMoney(t.orderTotal)}</strong>
                  </div>

                  <div className="admin-entity-meta">
                    <span>
                      <strong style={{ color: 'var(--ink)' }}>
                        {t.customerName || 'Walk-in Customer'}
                      </strong>{' '}
                      · {t.customerPhone}
                    </span>
                    <span>
                      Bill {t.orderNumber} · {formatTime(t.issuedAt)}
                    </span>
                  </div>

                  <div className="admin-actions">
                    {t.status === 'active' && waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-btn admin-btn-wa admin-btn-sm"
                      >
                        WhatsApp ↗
                      </a>
                    )}
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={() => handleCopy(t.ticketCode)}
                    >
                      <CopyIcon width={13} height={13} />
                      <span>{copiedCode === t.ticketCode ? 'Copied' : 'Copy'}</span>
                    </button>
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
              )
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(voidModal)}
        title={`Void Coupon ${voidModal?.ticketCode || ''}`}
        message={`Void coupon for ${voidModal?.customerName || voidModal?.customerPhone || 'customer'}?`}
        confirmLabel="Void Coupon"
        tone="danger"
        busy={Boolean(voidingId)}
        inputConfig={{
          label: 'Reason',
          placeholder: 'In-store return / cancelled',
          defaultValue: 'In-store return / cancelled',
          required: true,
        }}
        onConfirm={confirmVoid}
        onClose={() => setVoidModal(null)}
      />
    </>
  )
}
