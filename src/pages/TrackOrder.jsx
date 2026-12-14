import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../api/client'
import { useStore } from '../context/StoreContext'
import { CardsListSkeleton } from '../components/Skeletons'
import { usePageMeta } from '../utils/seo'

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
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const runSearch = useCallback(async (qVal) => {
    const clean = String(qVal || '').trim()
    if (!clean) return
    setLoading(true)
    setError('')
    setSearched(true)
    try {
      const res = await apiFetch(`/orders/track?q=${encodeURIComponent(clean)}`)
      setOrders(Array.isArray(res?.data?.orders) ? res.data.orders : [])
    } catch (err) {
      setError(err.message || 'Could not look up order')
      setOrders([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialQ) {
      runSearch(initialQ)
    }
  }, [initialQ, runSearch])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setParams({ q: query.trim() })
    runSearch(query.trim())
  }

  return (
    <section className="section account-page">
      <div className="section-head">
        <div>
          <h2>Track Order &amp; Giveaway Coupons</h2>
          <p className="muted">
            Enter your Order Number (e.g. ORD-20261210-ABCD) or Phone Number.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="track-search-form">
        <input
          type="text"
          placeholder="Order Number or Phone Number..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          required
        />
        <button type="submit" className="btn btn-sm" disabled={loading}>
          {loading ? 'Searching...' : 'Track'}
        </button>
      </form>

      {error && <div className="form-alert error">{error}</div>}

      {loading && <CardsListSkeleton count={2} />}

      {searched && !loading && orders.length === 0 && !error && (
        <div className="account-card">
          <p className="muted">
            No orders found for &ldquo;{params.get('q') || query}&rdquo;. Please double-check your Order Number or Phone Number.
          </p>
        </div>
      )}

      <div className="account-stack">
        {orders.map((order) => (
          <article key={order._id} className="account-card">
            <div className="order-card-head">
              <div>
                <strong>{order.orderNumber}</strong>
                <div className="muted" style={{ fontSize: 13 }}>
                  {order.shippingAddress?.fullName} · {order.shippingAddress?.city},{' '}
                  {order.shippingAddress?.state}
                  <br />
                  Placed {new Date(order.createdAt).toLocaleDateString()} · Payment:{' '}
                  {order.payment?.method?.toUpperCase()} ({order.payment?.status})
                </div>
              </div>
              <span className={`status-pill status-${order.status}`}>{order.status}</span>
            </div>

            {order.giveawayTicket && (
              <div className="giveaway-winner">
                Giveaway Coupon: <strong>{order.giveawayTicket.ticketCode}</strong> (
                {order.giveawayTicket.status})
                {order.giveawayTicket.campaign?.title
                  ? ` — ${order.giveawayTicket.campaign.title}`
                  : ''}
              </div>
            )}

            <ul className="order-items-list">
              {order.items?.map((item, idx) => (
                <li key={item._id || idx} className="row">
                  <span>
                    {item.name}
                    {item.optionValues?.length > 0
                      ? ` (${item.optionValues.map((ov) => ov.value).join(', ')})`
                      : ''}{' '}
                    × {item.quantity}
                  </span>
                  <span>{money(item.lineTotal)}</span>
                </li>
              ))}
            </ul>

            {order.tracking?.trackingNumber && (
              <div className="muted" style={{ fontSize: 13 }}>
                Shipment: {order.tracking.carrier} · <strong>{order.tracking.trackingNumber}</strong>
                {order.tracking.url && (
                  <>
                    {' '}
                    ·{' '}
                    <a href={order.tracking.url} target="_blank" rel="noreferrer" className="link">
                      Track package
                    </a>
                  </>
                )}
              </div>
            )}

            {Array.isArray(order.statusHistory) && order.statusHistory.length > 0 && (
              <div className="muted" style={{ fontSize: 12 }}>
                Latest update:{' '}
                {order.statusHistory[order.statusHistory.length - 1].note || order.status} (
                {new Date(order.statusHistory[order.statusHistory.length - 1].at).toLocaleString()})
              </div>
            )}

            <div className="order-card-foot">
              <span className="muted" style={{ fontSize: 13 }}>
                Subtotal {money(order.pricing?.subtotal)} · Tax {money(order.pricing?.tax)} · Shipping{' '}
                {order.pricing?.shipping ? money(order.pricing.shipping) : 'Free'}
              </span>
              <strong>Total: {money(order.pricing?.total)}</strong>
            </div>
          </article>
        ))}
      </div>

      <div>
        <Link to="/shop" className="link">← Back to Shop</Link>
      </div>
    </section>
  )
}
