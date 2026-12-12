import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../api/client'
import { formatMoney } from '../../api/catalog'
import { TableSkeleton } from '../../components/Skeletons'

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

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [activeOrder, setActiveOrder] = useState(null)
  const [statusNext, setStatusNext] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('pending')
  const [transactionId, setTransactionId] = useState('')
  const [carrier, setCarrier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [trackingUrl, setTrackingUrl] = useState('')
  const [modalBusy, setModalBusy] = useState(false)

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
    const allowed = VALID_TRANSITIONS[order.status] || []
    setStatusNext(allowed[0] || '')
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
    const allowed = VALID_TRANSITIONS[updated.status] || []
    setStatusNext(allowed[0] || '')
    setOrders((prev) => prev.map((o) => (o._id === updated._id ? { ...o, ...updated } : o)))
    loadStats()
  }

  const handleStatusUpdate = async (e) => {
    e.preventDefault()
    if (!activeOrder || !statusNext) return
    setModalBusy(true)
    setError('')
    setSuccess('')
    try {
      const res = await apiFetch(`/orders/${activeOrder._id}/status`, {
        method: 'PATCH',
        body: { status: statusNext, note: statusNote.trim() || undefined },
      })
      const updated = res?.data?.order
      if (updated) syncUpdatedOrder(updated)
      setStatusNote('')
      setSuccess(`Order ${activeOrder.orderNumber} moved to "${statusNext}"`)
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
      setSuccess(`Payment status updated to "${paymentStatus}"`)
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
      setSuccess('Tracking details saved')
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
          <p className="muted">{total} order(s) total</p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => { loadOrders(); loadStats() }}
        >
          Refresh
        </button>
      </div>

      {stats && (
        <div className="admin-grid-3">
          <div className="admin-card">
            <span className="muted" style={{ fontSize: 12 }}>TOTAL ORDERS</span>
            <strong style={{ fontSize: 24 }}>{stats.totalOrders}</strong>
          </div>
          <div className="admin-card">
            <span className="muted" style={{ fontSize: 12 }}>ACTIVE ORDERS</span>
            <strong style={{ fontSize: 24 }}>{stats.activeOrders}</strong>
          </div>
          <div className="admin-card">
            <span className="muted" style={{ fontSize: 12 }}>REVENUE</span>
            <strong style={{ fontSize: 24 }}>{formatMoney(stats.totalRevenue)}</strong>
          </div>
        </div>
      )}

      {error && !activeOrder && <div className="admin-alert error">{error}</div>}
      {success && !activeOrder && <div className="admin-alert success">{success}</div>}

      <div className="admin-card">
        <div className="admin-toolbar">
          <input
            className="admin-input"
            style={{ maxWidth: 260 }}
            placeholder="Search order # or customer..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
          />
          <select
            className="admin-select"
            style={{ maxWidth: 180 }}
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          >
            <option value="">All statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={8} />
        ) : orders.length === 0 ? (
          <p className="muted">No orders match your filters.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td><strong>{order.orderNumber}</strong></td>
                    <td>
                      <div>{order.user?.name || order.shippingAddress?.fullName || '—'}</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {order.user?.email || order.shippingAddress?.phone || ''}
                      </div>
                    </td>
                    <td>{order.items?.reduce((s, i) => s + (i.quantity || 0), 0) || 0}</td>
                    <td><strong>{formatMoney(order.pricing?.total)}</strong></td>
                    <td>
                      <span className="muted" style={{ fontSize: 12 }}>
                        {order.payment?.method?.toUpperCase()} · {order.payment?.status}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill status-${order.status}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="muted" style={{ fontSize: 12 }}>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => openOrderModal(order)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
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
        )}
      </div>

      {activeOrder && (
        <div className="admin-modal-backdrop" onClick={() => setActiveOrder(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <div>
                <h2>{activeOrder.orderNumber}</h2>
                <span className="muted" style={{ fontSize: 13 }}>
                  Placed {new Date(activeOrder.createdAt).toLocaleString()} · Current status:{' '}
                  <strong>{activeOrder.status}</strong>
                </span>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={() => setActiveOrder(null)}
              >
                Close
              </button>
            </div>

            <div className="admin-modal-body">
              {error && <div className="admin-alert error">{error}</div>}
              {success && <div className="admin-alert success">{success}</div>}

              <div className="admin-grid-2">
                <div>
                  <h4 style={{ marginBottom: 6 }}>Shipping Address</h4>
                  <p className="muted" style={{ fontSize: 13 }}>
                    {activeOrder.shippingAddress?.fullName}<br />
                    {activeOrder.shippingAddress?.line1}
                    {activeOrder.shippingAddress?.line2 ? `, ${activeOrder.shippingAddress.line2}` : ''}<br />
                    {activeOrder.shippingAddress?.city}, {activeOrder.shippingAddress?.state}{' '}
                    {activeOrder.shippingAddress?.postalCode}<br />
                    {activeOrder.shippingAddress?.phone}
                  </p>
                </div>
                <div>
                  <h4 style={{ marginBottom: 6 }}>Pricing</h4>
                  <p className="muted" style={{ fontSize: 13 }}>
                    Subtotal: {formatMoney(activeOrder.pricing?.subtotal)}<br />
                    Discount: −{formatMoney(activeOrder.pricing?.discount)}<br />
                    Shipping: {formatMoney(activeOrder.pricing?.shipping)}<br />
                    Tax: {formatMoney(activeOrder.pricing?.tax)}<br />
                    <strong>Total: {formatMoney(activeOrder.pricing?.total)}</strong>
                  </p>
                </div>
              </div>

              <div>
                <h4 style={{ marginBottom: 6 }}>Items</h4>
                <ul className="order-items-list">
                  {activeOrder.items?.map((item, i) => (
                    <li key={item._id || i} className="row">
                      <span>
                        {item.name}
                        {item.optionValues?.length > 0
                          ? ` (${item.optionValues.map((ov) => ov.value).join(', ')})`
                          : ''}{' '}
                        × {item.quantity}
                      </span>
                      <span>{formatMoney(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <form onSubmit={handleStatusUpdate} className="admin-card" style={{ padding: 14 }}>
                <h4>Update Order Status</h4>
                {allowedTransitions.length === 0 ? (
                  <p className="muted" style={{ fontSize: 13 }}>
                    No further status transitions allowed from &quot;{activeOrder.status}&quot;.
                  </p>
                ) : (
                  <>
                    <div className="admin-grid-2">
                      <select
                        className="admin-select"
                        value={statusNext}
                        onChange={(e) => setStatusNext(e.target.value)}
                      >
                        {allowedTransitions.map((st) => (
                          <option key={st} value={st}>
                            {st.charAt(0).toUpperCase() + st.slice(1)}
                          </option>
                        ))}
                      </select>
                      <input
                        className="admin-input"
                        placeholder="Status note (optional)"
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                      />
                    </div>
                    <div>
                      <button type="submit" className="admin-btn admin-btn-sm" disabled={modalBusy}>
                        Update Status
                      </button>
                    </div>
                  </>
                )}
              </form>

              <form onSubmit={handlePaymentUpdate} className="admin-card" style={{ padding: 14 }}>
                <h4>Update Payment ({activeOrder.payment?.method?.toUpperCase()})</h4>
                <div className="admin-grid-2">
                  <select
                    className="admin-select"
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                  >
                    {['pending', 'paid', 'failed', 'refunded'].map((ps) => (
                      <option key={ps} value={ps}>{ps}</option>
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

              <form onSubmit={handleTrackingUpdate} className="admin-card" style={{ padding: 14 }}>
                <h4>Shipping Tracking</h4>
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
