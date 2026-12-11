import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../api/client'
import CustomerAuthForm from '../components/CustomerAuthForm'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'

const CANCELLABLE = new Set(['pending', 'confirmed', 'processing'])

const EMPTY_ADDR = {
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  type: 'home',
  isDefault: false,
}

export default function Account() {
  const { user, isAuthenticated, isAdmin, loading, logout, updateProfile } = useAuth()
  const { money, flash } = useStore()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const redirect = params.get('redirect') || ''

  const [tab, setTab] = useState(() => params.get('tab') || 'orders')
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [tickets, setTickets] = useState([])
  const [ticketsLoading, setTicketsLoading] = useState(false)
  const [addresses, setAddresses] = useState([])
  const [addrLoading, setAddrLoading] = useState(false)
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR)
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [addrError, setAddrError] = useState('')
  const [addrBusy, setAddrBusy] = useState(false)

  const [profileName, setProfileName] = useState('')
  const [profilePhone, setProfilePhone] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)

  useEffect(() => {
    if (user) {
      setProfileName(user.name || '')
      setProfilePhone(user.phone || '')
    }
  }, [user])

  const loadOrders = useCallback(async () => {
    if (!isAuthenticated) return
    setOrdersLoading(true)
    try {
      const res = await apiFetch('/orders/my?limit=50')
      setOrders(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      flash(err.message || 'Failed to load orders')
    } finally {
      setOrdersLoading(false)
    }
  }, [isAuthenticated, flash])

  const loadAddresses = useCallback(async () => {
    if (!isAuthenticated) return
    setAddrLoading(true)
    try {
      const res = await apiFetch('/users/me/addresses?limit=50')
      setAddresses(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      flash(err.message || 'Failed to load addresses')
    } finally {
      setAddrLoading(false)
    }
  }, [isAuthenticated, flash])

  useEffect(() => {
    const urlTab = params.get('tab')
    if (urlTab) setTab(urlTab)
  }, [params])

  const loadTickets = useCallback(async () => {
    if (!isAuthenticated) return
    setTicketsLoading(true)
    try {
      const res = await apiFetch('/giveaways/my-tickets')
      setTickets(Array.isArray(res?.data?.tickets) ? res.data.tickets : [])
    } catch {
      /* ignore */
    } finally {
      setTicketsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) return
    loadOrders()
    loadAddresses()
    loadTickets()
  }, [isAuthenticated, loadOrders, loadAddresses, loadTickets])

  const handleCancelOrder = async (order) => {
    const reason = window.prompt(`Cancel order ${order.orderNumber}? Optional reason:`, '')
    if (reason === null) return
    try {
      await apiFetch(`/orders/${order._id}/cancel`, {
        method: 'PATCH',
        body: { reason: reason.trim() || 'Cancelled by customer' },
      })
      flash(`Order ${order.orderNumber} cancelled`)
      loadOrders()
    } catch (err) {
      flash(err.message || 'Could not cancel order')
    }
  }

  const handleAddAddress = async (e) => {
    e.preventDefault()
    setAddrError('')
    setAddrBusy(true)
    try {
      await apiFetch('/users/me/addresses', {
        method: 'POST',
        body: addrForm,
      })
      setAddrForm(EMPTY_ADDR)
      setShowAddrForm(false)
      flash('Address saved')
      loadAddresses()
    } catch (err) {
      setAddrError(err?.errors?.[0]?.message || err.message || 'Failed to save address')
    } finally {
      setAddrBusy(false)
    }
  }

  const handleSetDefaultAddr = async (id) => {
    try {
      await apiFetch(`/users/me/addresses/${id}/default`, { method: 'PATCH' })
      flash('Default address updated')
      loadAddresses()
    } catch (err) {
      flash(err.message || 'Failed to update default address')
    }
  }

  const handleDeleteAddr = async (id) => {
    if (!window.confirm('Delete this address?')) return
    try {
      await apiFetch(`/users/me/addresses/${id}`, { method: 'DELETE' })
      flash('Address deleted')
      loadAddresses()
    } catch (err) {
      flash(err.message || 'Failed to delete address')
    }
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setProfileBusy(true)
    try {
      await updateProfile({ name: profileName.trim(), phone: profilePhone.trim() })
      flash('Profile updated')
    } catch (err) {
      flash(err.message || 'Failed to update profile')
    } finally {
      setProfileBusy(false)
    }
  }

  if (loading) {
    return (
      <section className="section center">
        <p className="muted">Loading your account...</p>
      </section>
    )
  }

  if (!isAuthenticated) {
    return (
      <section className="section account-auth-wrap">
        <CustomerAuthForm
          onSuccess={() => {
            if (redirect) navigate(redirect, { replace: true })
          }}
        />
      </section>
    )
  }

  return (
    <section className="section account-page">
      <div className="section-head">
        <div>
          <h2>Hello, {user.name}</h2>
          <p className="muted">{user.email}</p>
        </div>
        <div className="account-head-actions">
          {isAdmin && (
            <Link to="/admin" className="btn btn-sm">
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            className="chip"
            onClick={async () => {
              await logout()
              flash('Signed out')
            }}
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="chips" role="tablist">
        <button
          type="button"
          className={`chip ${tab === 'orders' ? 'active' : ''}`}
          onClick={() => setTab('orders')}
        >
          My Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`chip ${tab === 'tickets' ? 'active' : ''}`}
          onClick={() => setTab('tickets')}
        >
          Giveaway Coupons ({tickets.length})
        </button>
        <button
          type="button"
          className={`chip ${tab === 'addresses' ? 'active' : ''}`}
          onClick={() => setTab('addresses')}
        >
          Addresses ({addresses.length})
        </button>
        <button
          type="button"
          className={`chip ${tab === 'profile' ? 'active' : ''}`}
          onClick={() => setTab('profile')}
        >
          Profile
        </button>
      </div>

      {tab === 'orders' && (
        <div className="account-stack">
          {ordersLoading ? (
            <p className="muted">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="account-card">
              <p className="muted">You haven&apos;t placed any orders yet.</p>
              <div>
                <Link to="/shop" className="btn btn-sm">Browse the edit</Link>
              </div>
            </div>
          ) : (
            orders.map((order) => (
              <article key={order._id} className="account-card">
                <div className="order-card-head">
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <div className="muted" style={{ fontSize: 13 }}>
                      Placed {new Date(order.createdAt).toLocaleDateString()} · Payment:{' '}
                      {order.payment?.method?.toUpperCase()} ({order.payment?.status})
                    </div>
                  </div>
                  <span className={`status-pill status-${order.status}`}>
                    {order.status}
                  </span>
                </div>

                <ul className="order-items-list">
                  {order.items.map((item, idx) => (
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
                    Tracking: {order.tracking.carrier} · {order.tracking.trackingNumber}
                  </div>
                )}

                <div className="order-card-foot">
                  <div>
                    <span className="muted" style={{ fontSize: 13 }}>
                      Total (incl. tax &amp; shipping):{' '}
                    </span>
                    <strong>{money(order.pricing?.total)}</strong>
                  </div>
                  {CANCELLABLE.has(order.status) && (
                    <button
                      type="button"
                      className="chip"
                      onClick={() => handleCancelOrder(order)}
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="account-stack">
          {ticketsLoading ? (
            <p className="muted">Loading your giveaway coupons...</p>
          ) : tickets.length === 0 ? (
            <div className="account-card">
              <p className="muted">
                You don&apos;t have any giveaway coupons yet. Qualifying delivered orders earn 1 coupon automatically.
              </p>
              <div>
                <Link to="/shop" className="btn btn-sm">Shop now</Link>
              </div>
            </div>
          ) : (
            <div className="addr-grid">
              {tickets.map((t) => (
                <article key={t._id} className="account-card">
                  <div className="row" style={{ alignItems: 'center' }}>
                    <strong style={{ fontSize: 16, letterSpacing: '0.04em' }}>{t.ticketCode}</strong>
                    <span className={`status-pill status-${t.status === 'active' ? 'delivered' : 'cancelled'}`}>
                      {t.status}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {t.campaignTitle}<br />
                    Order {t.orderNumber} · {money(t.orderTotal)}<br />
                    Issued {new Date(t.issuedAt || t.createdAt).toLocaleDateString()}
                  </div>
                  {t.wonPrize && (
                    <div className="giveaway-winner">
                      Winner: <strong>{t.wonPrize}</strong>
                    </div>
                  )}
                  {t.status === 'voided' && t.voidReason && (
                    <div className="muted" style={{ fontSize: 12 }}>
                      Voided: {t.voidReason}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="account-stack">
          <div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => { setShowAddrForm((v) => !v); setAddrError('') }}
            >
              {showAddrForm ? 'Close Form' : '+ Add New Address'}
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={handleAddAddress} className="account-card form">
              <h3>New Delivery Address</h3>
              {addrError && <div className="form-alert error">{addrError}</div>}
              <div className="two">
                <input
                  placeholder="Full name"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm((f) => ({ ...f, fullName: e.target.value }))}
                  required
                />
                <input
                  placeholder="Phone"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm((f) => ({ ...f, phone: e.target.value }))}
                  required
                />
              </div>
              <input
                placeholder="Address line 1"
                value={addrForm.line1}
                onChange={(e) => setAddrForm((f) => ({ ...f, line1: e.target.value }))}
                required
              />
              <input
                placeholder="Address line 2 (optional)"
                value={addrForm.line2}
                onChange={(e) => setAddrForm((f) => ({ ...f, line2: e.target.value }))}
              />
              <div className="two">
                <input
                  placeholder="City"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm((f) => ({ ...f, city: e.target.value }))}
                  required
                />
                <input
                  placeholder="State"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm((f) => ({ ...f, state: e.target.value }))}
                  required
                />
              </div>
              <div className="two">
                <input
                  placeholder="Postal code"
                  value={addrForm.postalCode}
                  onChange={(e) => setAddrForm((f) => ({ ...f, postalCode: e.target.value }))}
                  required
                />
                <input
                  placeholder="Country"
                  value={addrForm.country}
                  onChange={(e) => setAddrForm((f) => ({ ...f, country: e.target.value }))}
                  required
                />
              </div>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm((f) => ({ ...f, isDefault: e.target.checked }))}
                />
                <span>Set as default address</span>
              </label>
              <button type="submit" className="btn btn-sm" disabled={addrBusy}>
                {addrBusy ? 'Saving...' : 'Save Address'}
              </button>
            </form>
          )}

          {addrLoading ? (
            <p className="muted">Loading addresses...</p>
          ) : addresses.length === 0 ? (
            <p className="muted">No saved addresses yet.</p>
          ) : (
            <div className="addr-grid">
              {addresses.map((addr) => (
                <article key={addr._id} className="account-card">
                  <div className="row">
                    <strong>{addr.fullName}</strong>
                    {addr.isDefault && <span className="status-pill status-delivered">Default</span>}
                  </div>
                  <p className="muted" style={{ fontSize: 13 }}>
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ''}
                    <br />
                    {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                    <br />
                    {addr.phone}
                  </p>
                  <div className="account-head-actions">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        className="link"
                        onClick={() => handleSetDefaultAddr(addr._id)}
                      >
                        Set default
                      </button>
                    )}
                    <button
                      type="button"
                      className="link"
                      onClick={() => handleDeleteAddr(addr._id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleProfileSave} className="account-card form" style={{ maxWidth: 480 }}>
          <h3>Profile Details</h3>
          <input
            placeholder="Full name"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            required
          />
          <input value={user.email} disabled />
          <input
            placeholder="Phone number"
            value={profilePhone}
            onChange={(e) => setProfilePhone(e.target.value)}
          />
          <button type="submit" className="btn btn-sm" disabled={profileBusy}>
            {profileBusy ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}
    </section>
  )
}
