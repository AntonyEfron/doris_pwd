import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../api/client'
import { useStore } from '../context/StoreContext'
import { CardsListSkeleton } from '../components/Skeletons'
import { ChevronDown, CloseIcon, SearchIcon } from '../components/Icons'
import { usePageMeta } from '../utils/seo'

const STEP_ORDER = ['pending', 'confirmed', 'shipped', 'delivered']
const STEP_LABELS = {
  pending: 'Placed',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
}

function getStepIndex(status) {
  if (status === 'processing') return 1
  const idx = STEP_ORDER.indexOf(status)
  return idx >= 0 ? idx : 0
}

function formatShortDate(val) {
  if (!val) return ''
  return new Date(val).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function TrackOrder() {
  usePageMeta({
    title: 'Track Order & Giveaway Coupons — Doris',
    description: 'Track your Doris Women’s Clothing Store order status and view giveaway coupons.',
    path: '/track',
  })
  const { money } = useStore()
  const [params, setParams] = useSearchParams()
  const initialQ = params.get('q') || ''

  const [query, setQuery] = useState(initialQ)
  const [orders, setOrders] = useState([])
  const [expandedIds, setExpandedIds] = useState({})
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copiedCode, setCopiedCode] = useState('')

  const runSearch = useCallback(async (qVal) => {
    const clean = String(qVal || '').trim()
    if (!clean) return
    setLoading(true)
    setError('')
    setSearched(true)
    try {
      const res = await apiFetch(`/orders/track?q=${encodeURIComponent(clean)}`)
      const list = Array.isArray(res?.data?.orders) ? res.data.orders : []
      setOrders(list)
      setExpandedIds(list.length > 0 ? { [list[0]._id]: true } : {})
    } catch (err) {
      setError(err.message || 'Could not look up order')
      setOrders([])
      setExpandedIds({})
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setQuery(initialQ)
    if (initialQ) {
      runSearch(initialQ)
    } else {
      setOrders([])
      setExpandedIds({})
      setSearched(false)
    }
  }, [initialQ, runSearch])

  const handleSubmit = (e) => {
    e.preventDefault()
    const clean = query.trim()
    if (!clean) return
    setParams({ q: clean })
    runSearch(clean)
  }

  const handleClear = () => {
    setQuery('')
    setParams({})
    setOrders([])
    setExpandedIds({})
    setSearched(false)
    setError('')
  }

  const toggleOrder = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const allExpanded = orders.length > 0 && orders.every((o) => Boolean(expandedIds[o._id]))
  const toggleAll = () => {
    if (allExpanded) {
      setExpandedIds({})
    } else {
      const next = {}
      orders.forEach((o) => {
        next[o._id] = true
      })
      setExpandedIds(next)
    }
  }

  const handleCopy = async (code) => {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <section className="section track-page">
      <header className="track-header">
        <span className="eyebrow">Order &amp; Coupon Lookup</span>
        <h2>Track Order &amp; Giveaway Coupons</h2>
        <p className="muted">
          Check live delivery status and your Giveaway Coupon using your Order Number or Phone Number.
        </p>

        <form onSubmit={handleSubmit} className="track-search-bar">
          <SearchIcon width={16} height={16} className="track-search-icon" aria-hidden="true" />
          <input
            type="text"
            placeholder="Order No. (ORD-...) or Phone Number"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Order Number or Phone Number"
            required
          />
          {query && (
            <button
              type="button"
              className="track-clear-btn"
              onClick={handleClear}
              aria-label="Clear search"
            >
              <CloseIcon width={14} height={14} />
            </button>
          )}
          <button type="submit" className="btn btn-sm track-submit-btn" disabled={loading}>
            {loading ? 'Finding...' : 'Track'}
          </button>
        </form>
      </header>

      {error && <div className="form-alert error">{error}</div>}

      {loading && <CardsListSkeleton count={1} />}

      {!searched && !loading && (
        <div className="track-empty-hint">
          <div className="track-hint-item">
            <strong>Order Number</strong>
            <span>Found in your checkout confirmation (e.g. ORD-20261216-2305)</span>
          </div>
          <div className="track-hint-item">
            <strong>Phone Number</strong>
            <span>10-digit mobile number used while placing your order</span>
          </div>
        </div>
      )}

      {searched && !loading && orders.length === 0 && !error && (
        <div className="track-not-found">
          <strong>No orders matched &ldquo;{params.get('q') || query}&rdquo;</strong>
          <p className="muted">
            Double-check your Order Number or 10-digit Phone Number and try again.
          </p>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <div className="track-results">
          {orders.length > 1 && (
            <div className="track-results-bar">
              <span>
                <strong>{orders.length}</strong> orders found
              </span>
              <button type="button" className="track-toggle-all" onClick={toggleAll}>
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </button>
            </div>
          )}

          {orders.map((order) => {
            const isOpen = orders.length === 1 || Boolean(expandedIds[order._id])
            const isTerminated = order.status === 'cancelled' || order.status === 'returned'
            const activeStep = getStepIndex(order.status)
            const latestNote =
              Array.isArray(order.statusHistory) && order.statusHistory.length > 0
                ? order.statusHistory[order.statusHistory.length - 1]
                : null
            const firstItemName = order.items?.[0]?.name || ''
            const extraItems = Math.max(0, (order.items?.length || 0) - 1)

            return (
              <article key={order._id} className={`track-order-card ${isOpen ? 'is-open' : 'is-collapsed'}`}>
                {/* Clickable Header */}
                <button
                  type="button"
                  className="track-card-toggle"
                  onClick={() => orders.length > 1 && toggleOrder(order._id)}
                  aria-expanded={isOpen}
                  disabled={orders.length === 1}
                >
                  <div className="track-card-id">
                    <div className="track-order-num-row">
                      <strong>{order.orderNumber}</strong>
                      <span className={`status-pill status-${order.status}`}>
                        {order.status}
                      </span>
                      {!isOpen && order.giveawayTicket?.ticketCode && (
                        <span className="track-mini-coupon">
                          Coupon: {order.giveawayTicket.ticketCode}
                        </span>
                      )}
                    </div>
                    <p className="track-meta-line">
                      {formatShortDate(order.createdAt)} · {order.shippingAddress?.fullName}
                      {!isOpen && firstItemName
                        ? ` · ${firstItemName}${extraItems > 0 ? ` +${extraItems}` : ''}`
                        : order.shippingAddress?.city
                          ? `, ${order.shippingAddress.city}`
                          : ''}
                    </p>
                  </div>
                  <div className="track-card-right">
                    <div className="track-card-total">
                      <span className="muted">Total</span>
                      <strong>{money(order.pricing?.total)}</strong>
                    </div>
                    {orders.length > 1 && (
                      <span className={`track-chevron ${isOpen ? 'is-open' : ''}`} aria-hidden="true">
                        <ChevronDown width={18} height={18} />
                      </span>
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="track-card-body">
                    {/* Compact Delivery Stepper */}
                    {!isTerminated ? (
                      <div className="track-stepper" aria-label="Order progress">
                        {STEP_ORDER.map((step, idx) => {
                          const done = idx <= activeStep
                          const current = idx === activeStep
                          return (
                            <div
                              key={step}
                              className={`track-step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}
                            >
                              <div className="track-step-track">
                                <span className="track-step-dot">{done ? '✓' : idx + 1}</span>
                                {idx < STEP_ORDER.length - 1 && (
                                  <span className={`track-step-line ${idx < activeStep ? 'is-done' : ''}`} />
                                )}
                              </div>
                              <span className="track-step-label">{STEP_LABELS[step]}</span>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="track-terminated-note">
                        Order {order.status}
                        {latestNote?.note ? ` · ${latestNote.note}` : ''}
                      </div>
                    )}

                    {/* Giveaway Coupon Ticket */}
                    {order.giveawayTicket ? (
                      <div className={`track-coupon-ticket status-${order.giveawayTicket.status}`}>
                        <div className="track-coupon-left">
                          <span className="track-coupon-eyebrow">
                            Giveaway Coupon · {order.giveawayTicket.campaign?.title || 'Doris Giveaway'}
                          </span>
                          <div className="track-coupon-code-row">
                            <strong className="track-coupon-code">{order.giveawayTicket.ticketCode}</strong>
                            <span className="track-coupon-status">
                              {order.giveawayTicket.status === 'active' ? 'Entered in Draw' : 'Voided'}
                            </span>
                          </div>
                          {order.giveawayTicket.status === 'voided' && order.giveawayTicket.voidReason && (
                            <span className="track-coupon-sub">{order.giveawayTicket.voidReason}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="track-copy-btn"
                          onClick={() => handleCopy(order.giveawayTicket.ticketCode)}
                        >
                          {copiedCode === order.giveawayTicket.ticketCode ? 'Copied ✓' : 'Copy Code'}
                        </button>
                      </div>
                    ) : (
                      !isTerminated &&
                      Number(order.pricing?.total || 0) >= 500 && (
                        <div className="track-coupon-pending">
                          1 Giveaway Coupon will be issued automatically once delivered.
                        </div>
                      )
                    )}

                    {/* Items List */}
                    <ul className="track-items">
                      {order.items?.map((item, idx) => (
                        <li key={item._id || idx} className="track-item">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="track-item-thumb"
                              loading="lazy"
                            />
                          )}
                          <div className="track-item-info">
                            <span className="track-item-name">{item.name}</span>
                            <span className="track-item-sub">
                              {item.optionValues?.length > 0
                                ? `${item.optionValues.map((ov) => ov.value).join(' · ')} · `
                                : ''}
                              Qty {item.quantity}
                            </span>
                          </div>
                          <strong className="track-item-price">{money(item.lineTotal)}</strong>
                        </li>
                      ))}
                    </ul>

                    {/* Optional Shipment Tracking */}
                    {order.tracking?.trackingNumber && (
                      <div className="track-shipment">
                        <span>
                          Courier: <strong>{order.tracking.carrier}</strong> ·{' '}
                          <code>{order.tracking.trackingNumber}</code>
                        </span>
                        {order.tracking.url && (
                          <a href={order.tracking.url} target="_blank" rel="noreferrer" className="link">
                            Live Link ↗
                          </a>
                        )}
                      </div>
                    )}

                    {/* Compact Footer */}
                    <div className="track-card-foot">
                      <span className="track-pay-chip">
                        {order.payment?.method?.toUpperCase()} · {order.payment?.status}
                      </span>
                      <span className="track-breakdown">
                        Subtotal {money(order.pricing?.subtotal)} · Tax {money(order.pricing?.tax)} ·{' '}
                        {order.pricing?.shipping ? `Shipping ${money(order.pricing.shipping)}` : 'Free Shipping'}
                      </span>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      <div className="track-back-row">
        <Link to="/shop" className="link">← Continue Shopping</Link>
      </div>
    </section>
  )
}
