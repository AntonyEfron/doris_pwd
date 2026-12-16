import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { CardsListSkeleton } from '../../components/Skeletons'
import {
  CloseIcon,
  PhoneIcon,
  RefreshIcon,
  SearchIcon,
  ShoppingBagIcon,
} from '../components/AdminIcons'
import { AlertBanner, EmptyState } from '../components/AdminUI'

const VALID_TRANSITIONS = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['returned'],
  cancelled: [],
  returned: [],
}

const ALL_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
]

function cap(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : ''
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [activeOrder, setActiveOrder] = useState(null)
  const [statusNote, setStatusNote] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('pending')
  const [transactionId, setTransactionId] = useState('')
  const [carrier, setCarrier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [trackingUrl, setTrackingUrl] = useState('')
  const [modalBusy, setModalBusy] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1)
      setQ(searchInput)
    }, 260)
    return () => clearTimeout(t)
  }, [searchInput])

  const loadStats = useCallback(async () => {
    try {
      const res = await apiFetch('/orders/stats')
      setStats(res?.data?.summary || null)
    } catch {
      /* ignore stats error */
    }
  }, [])

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '15',
      })
      if (q.trim()) qs.set('q', q.trim())
      if (statusFilter) qs.set('status', statusFilter)

      const res = await apiFetch(`/orders?${qs.toString()}`)
      setOrders(Array.isArray(res?.data) ? res.data : [])
      setPages(res?.pages || 1)
      setTotal(res?.total || 0)
    } catch (err) {
      setError(err.message || 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [page, q, statusFilter])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const openOrderModal = (order) => {
    setActiveOrder(order)
    setStatusNote('')
    setPaymentStatus(order.payment?.status || 'pending')
    setTransactionId(order.payment?.transactionId || '')
    setCarrier(order.tracking?.carrier || '')
    setTrackingNumber(order.tracking?.trackingNumber || '')
    setTrackingUrl(order.tracking?.url || '')
    setError('')
    setSuccess('')
  }

  const syncUpdatedOrder = (updated) => {
    setActiveOrder(updated)
    setOrders((prev) => prev.map((o) => (o._id === updated._id ? { ...o, ...updated } : o)))
    loadStats()
  }

  const handleQuickStatusMove = async (nextStatus) => {
    if (!activeOrder || !nextStatus) return
    setModalBusy(true)
    setError('')
    setSuccess('')
    try {
      const res = await apiFetch(`/orders/${activeOrder._id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus, note: statusNote.trim() || undefined },
      })
      const updated = res?.data?.order
      if (updated) syncUpdatedOrder(updated)
      setStatusNote('')
      setSuccess(`Order ${activeOrder.orderNumber} updated to "${nextStatus}"`)
    } catch (err) {
      setError(err.message || 'Failed to update order status')
    } finally {
      setModalBusy(false)
    }
  }

  const handlePaymentUpdate = async (e) => {
    e.preventDefault()
    if (!activeOrder) return
    setModalBusy(true)
    setError('')
    setSuccess('')
    try {
      const res = await apiFetch(`/orders/${activeOrder._id}/payment`, {
        method: 'PATCH',
        body: {
          status: paymentStatus,
          transactionId: transactionId.trim() || undefined,
        },
      })
      const updated = res?.data?.order
      if (updated) syncUpdatedOrder(updated)
      setSuccess(`Payment updated to "${paymentStatus}"`)
    } catch (err) {
      setError(err.message || 'Failed to update payment status')
    } finally {
      setModalBusy(false)
    }
  }

  const handleTrackingUpdate = async (e) => {
    e.preventDefault()
    if (!activeOrder) return
    setModalBusy(true)
    setError('')
    setSuccess('')
    try {
      const res = await apiFetch(`/orders/${activeOrder._id}/tracking`, {
        method: 'PATCH',
        body: {
          carrier: carrier.trim(),
          trackingNumber: trackingNumber.trim(),
          url: trackingUrl.trim() || undefined,
        },
      })
      const updated = res?.data?.order
      if (updated) syncUpdatedOrder(updated)
      setSuccess('Shipping tracking saved')
    } catch (err) {
      setError(err.message || 'Failed to update tracking')
    } finally {
      setModalBusy(false)
    }
  }

  const allowedTransitions = activeOrder ? VALID_TRANSITIONS[activeOrder.status] || [] : []

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Orders</h1>
          <p className="admin-sub">{total} order(s) matching current filter</p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-sm"
          onClick={() => {
            loadOrders()
            loadStats()
          }}
        >
          <RefreshIcon width={15} height={15} />
          <span>Refresh</span>
        </button>
      </div>

      {stats && (
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Total Orders</span>
            <strong className="admin-kpi-value">{stats.totalOrders}</strong>
          </div>
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Active Orders</span>
            <strong className="admin-kpi-value">{stats.activeOrders}</strong>
          </div>
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Revenue</span>
            <strong className="admin-kpi-value">{formatMoney(stats.totalRevenue)}</strong>
          </div>
        </div>
      )}

      {!activeOrder && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}
      {!activeOrder && <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />}

      <div className="admin-card">
        <div className="admin-tabs-scroll" role="tablist" aria-label="Filter orders by status">
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === ''}
            className={`admin-tab-pill ${statusFilter === '' ? 'active' : ''}`}
            onClick={() => {
              setStatusFilter('')
              setPage(1)
            }}
          >
            All
          </button>
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={statusFilter === st}
              className={`admin-tab-pill ${statusFilter === st ? 'active' : ''}`}
              onClick={() => {
                setStatusFilter(st)
                setPage(1)
              }}
            >
              {cap(st)}
            </button>
          ))}
        </div>

        <div className="admin-input-group">
          <span className="admin-input-icon-left">
            <SearchIcon width={16} height={16} />
          </span>
          <input
            className="admin-input with-icon"
            placeholder="Search by order # or customer name..."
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
              <CloseIcon width={14} height={14} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <CardsListSkeleton count={4} />
      ) : orders.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            icon={<ShoppingBagIcon width={24} height={24} />}
            title="No orders found"
            description="Orders placed by shoppers will appear here."
          />
        </div>
      ) : (
        <div className="admin-cards-stack">
          {orders.map((order) => {
            const itemCount = order.items?.reduce((s, i) => s + (i.quantity || 0), 0) || 0
            const itemPreview = (order.items || [])
              .slice(0, 2)
              .map((i) => `${i.name} ×${i.quantity}`)
              .join(', ')
            const extraCount = (order.items?.length || 0) - 2
            const customerName = order.user?.name || order.shippingAddress?.fullName || 'Guest Customer'
            const customerPhone = order.shippingAddress?.phone || order.user?.phone || ''

            return (
              <article key={order._id} className="admin-entity-card">
                <div className="admin-entity-head">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15 }}>{order.orderNumber}</strong>
                      <span className={`status-pill status-${order.status}`}>{order.status}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 12.5, marginTop: 3 }}>
                      {new Date(order.createdAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  <strong style={{ fontSize: 17, fontVariantNumeric: 'tabular-nums' }}>
                    {formatMoney(order.pricing?.total)}
                  </strong>
                </div>

                <div className="admin-entity-meta">
                  <span>
                    <strong>{customerName}</strong>
                    {order.user?.email ? ` · ${order.user.email}` : ''}
                  </span>
                  {customerPhone && (
                    <a
                      href={`tel:${customerPhone}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--ink)' }}
                    >
                      <PhoneIcon width={13} height={13} />
                      <span>{customerPhone}</span>
                    </a>
                  )}
                </div>

                <div className="muted" style={{ fontSize: 13 }}>
                  <strong>{itemCount} item{itemCount === 1 ? '' : 's'}:</strong> {itemPreview}
                  {extraCount > 0 ? ` +${extraCount} more` : ''}
                </div>

                <div className="admin-entity-foot">
                  <span className="admin-badge">
                    {order.payment?.method?.toUpperCase() || 'ORDER'} · {order.payment?.status || 'pending'}
                  </span>
                  <button
                    type="button"
                    className="admin-btn admin-btn-sm"
                    onClick={() => openOrderModal(order)}
                  >
                    Manage Order
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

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

      {activeOrder && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => !modalBusy && setActiveOrder(null)}
        >
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2>{activeOrder.orderNumber}</h2>
                  <span className={`status-pill status-${activeOrder.status}`}>{activeOrder.status}</span>
                </div>
                <span className="muted" style={{ fontSize: 12.5 }}>
                  Placed {new Date(activeOrder.createdAt).toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                className="admin-icon-btn"
                disabled={modalBusy}
                onClick={() => setActiveOrder(null)}
                aria-label="Close"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <div className="admin-modal-body">
              <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
              <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

              {/* 1-Tap Order Status Transitions */}
              <div className="admin-card-subtle">
                <strong style={{ fontSize: 14 }}>Order Status</strong>
                {allowedTransitions.length === 0 ? (
                  <p className="muted" style={{ fontSize: 13 }}>
                    No further status transitions allowed from &ldquo;{activeOrder.status}&rdquo;.
                  </p>
                ) : (
                  <>
                    <input
                      className="admin-input"
                      placeholder="Optional status note for customer / audit log..."
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                    />
                    <div className="admin-actions">
                      {allowedTransitions.map((st) => (
                        <button
                          key={st}
                          type="button"
                          className={`admin-btn admin-btn-sm ${
                            st === 'cancelled' || st === 'returned'
                              ? 'admin-btn-danger'
                              : st === 'delivered'
                                ? ''
                                : 'admin-btn-secondary'
                          }`}
                          disabled={modalBusy}
                          onClick={() => handleQuickStatusMove(st)}
                        >
                          Move to {cap(st)}
                        </button>
                      ))}
                    </div>
                    {allowedTransitions.includes('delivered') && (
                      <span className="muted" style={{ fontSize: 12 }}>
                        Moving to Delivered automatically issues a giveaway coupon if the order qualifies.
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="admin-grid-2">
                <div className="admin-card-subtle">
                  <strong style={{ fontSize: 13.5 }}>Shipping Address</strong>
                  <p className="muted" style={{ fontSize: 13, lineHeight: 1.55 }}>
                    <strong style={{ color: 'var(--ink)' }}>{activeOrder.shippingAddress?.fullName}</strong><br />
                    {activeOrder.shippingAddress?.line1}
                    {activeOrder.shippingAddress?.line2 ? `, ${activeOrder.shippingAddress.line2}` : ''}<br />
                    {activeOrder.shippingAddress?.city}, {activeOrder.shippingAddress?.state}{' '}
                    {activeOrder.shippingAddress?.postalCode}<br />
                    {activeOrder.shippingAddress?.phone && (
                      <a href={`tel:${activeOrder.shippingAddress.phone}`} style={{ color: 'var(--ink)', fontWeight: 600 }}>
                        {activeOrder.shippingAddress.phone}
                      </a>
                    )}
                  </p>
                </div>

                <div className="admin-card-subtle">
                  <strong style={{ fontSize: 13.5 }}>Pricing Breakdown</strong>
                  <div style={{ display: 'grid', gap: 4, fontSize: 13 }} className="muted">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Subtotal</span>
                      <span>{formatMoney(activeOrder.pricing?.subtotal)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Discount</span>
                      <span>−{formatMoney(activeOrder.pricing?.discount)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Shipping</span>
                      <span>{formatMoney(activeOrder.pricing?.shipping)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Tax</span>
                      <span>{formatMoney(activeOrder.pricing?.tax)}</span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        color: 'var(--ink)',
                        paddingTop: 6,
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      <strong>Total</strong>
                      <strong>{formatMoney(activeOrder.pricing?.total)}</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="admin-card-subtle">
                <strong style={{ fontSize: 13.5 }}>Items</strong>
                <ul className="order-items-list">
                  {activeOrder.items?.map((item, i) => (
                    <li key={item._id || i} className="row" style={{ gap: 10 }}>
                      <span>
                        {item.name}
                        {item.optionValues?.length > 0
                          ? ` (${item.optionValues.map((ov) => ov.value).join(', ')})`
                          : ''}{' '}
                        × {item.quantity}
                      </span>
                      <strong>{formatMoney(item.lineTotal)}</strong>
                    </li>
                  ))}
                </ul>
              </div>

              <form onSubmit={handlePaymentUpdate} className="admin-card-subtle">
                <strong style={{ fontSize: 13.5 }}>
                  Payment ({activeOrder.payment?.method?.toUpperCase()})
                </strong>
                <div className="admin-grid-2">
                  <select
                    className="admin-select"
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                  >
                    {['pending', 'paid', 'failed', 'refunded'].map((ps) => (
                      <option key={ps} value={ps}>{cap(ps)}</option>
                    ))}
                  </select>
                  <input
                    className="admin-input"
                    placeholder="Transaction ID (optional)"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                  />
                </div>
                <div>
                  <button type="submit" className="admin-btn admin-btn-secondary admin-btn-sm" disabled={modalBusy}>
                    Save Payment
                  </button>
                </div>
              </form>

              <form onSubmit={handleTrackingUpdate} className="admin-card-subtle">
                <strong style={{ fontSize: 13.5 }}>Shipping Tracking</strong>
                <div className="admin-grid-3">
                  <input
                    className="admin-input"
                    placeholder="Carrier (e.g. Delhivery)"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    required
                  />
                  <input
                    className="admin-input"
                    placeholder="Tracking Number"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    required
                  />
                  <input
                    className="admin-input"
                    placeholder="Tracking URL (optional)"
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                  />
                </div>
                <div>
                  <button type="submit" className="admin-btn admin-btn-secondary admin-btn-sm" disabled={modalBusy}>
                    Save Tracking
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
