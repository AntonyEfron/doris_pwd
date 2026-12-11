import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api/client'
import { useStore } from '../context/StoreContext'

const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery (COD)' },
  { id: 'upi', label: 'UPI' },
  { id: 'card', label: 'Credit / Debit Card' },
  { id: 'netbanking', label: 'Net Banking' },
  { id: 'wallet', label: 'Wallet' },
]

export default function Checkout() {
  const { lines, subtotal, clearCart, money, flash } = useStore()

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  })
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [note, setNote] = useState('')

  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponBusy, setCouponBusy] = useState(false)
  const [pricing, setPricing] = useState(null)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdOrder, setCreatedOrder] = useState(null)

  useEffect(() => {
    if (!lines.length) {
      setPricing(null)
      return
    }
    const items = lines.map((l) => ({
      productId: l.productId || l.product?._id,
      variantId: l.variantId || null,
      quantity: l.qty,
    }))
    if (items.some((i) => !/^[a-f\d]{24}$/i.test(String(i.productId || '')))) {
      const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 99
      const tax = Math.round((subtotal * 0.18 + Number.EPSILON) * 100) / 100
      setPricing({ subtotal, discount: 0, shipping, tax, total: subtotal + shipping + tax })
      return
    }

    apiFetch('/orders/preview', {
      method: 'POST',
      body: { items, couponCode: appliedCoupon?.code || undefined },
    })
      .then((res) => {
        if (res?.data?.pricing) setPricing(res.data.pricing)
      })
      .catch(() => {})
  }, [lines, subtotal, appliedCoupon])

  const handleApplyCoupon = async (e) => {
    e.preventDefault()
    if (!couponInput.trim()) return
    setError('')
    setCouponBusy(true)
    try {
      const items = lines.map((l) => ({
        productId: l.productId || l.product?._id,
        variantId: l.variantId || null,
        quantity: l.qty,
      }))
      const res = await apiFetch('/orders/preview', {
        method: 'POST',
        body: { items, couponCode: couponInput.trim() },
      })
      setAppliedCoupon(res?.data?.coupon || { code: couponInput.trim().toUpperCase() })
      if (res?.data?.pricing) setPricing(res.data.pricing)
      setCouponInput('')
      flash('Coupon applied')
    } catch (err) {
      setError(err.message || 'Invalid coupon code')
    } finally {
      setCouponBusy(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const items = lines.map((l) => ({
        productId: l.productId || l.product?._id,
        variantId: l.variantId || null,
        quantity: l.qty,
      }))
      const res = await apiFetch('/orders/guest', {
        method: 'POST',
        body: {
          items,
          email: form.email.trim() || undefined,
          shippingAddress: {
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            line1: form.line1.trim(),
            line2: form.line2.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            postalCode: form.postalCode.trim(),
            country: form.country.trim() || 'India',
          },
          paymentMethod,
          couponCode: appliedCoupon?.code || undefined,
          note: note.trim() || undefined,
        },
      })
      setCreatedOrder(res?.data?.order || null)
      clearCart()
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Failed to place order')
    } finally {
      setSubmitting(false)
    }
  }

  if (createdOrder) {
    return (
      <section className="section center">
        <h2>Thank you, {createdOrder.shippingAddress?.fullName}</h2>
        <p className="muted">
          Order <strong>{createdOrder.orderNumber}</strong> is placed ({createdOrder.status}).
          Total: <strong>{money(createdOrder.pricing?.total)}</strong>.
        </p>
        <p className="muted" style={{ fontSize: 13 }}>
          Save your order number <strong>{createdOrder.orderNumber}</strong> or phone number to track your order and view your giveaway coupon once delivered.
        </p>
        <div className="account-head-actions">
          <Link to={`/track?q=${encodeURIComponent(createdOrder.orderNumber)}`} className="btn">
            Track Order
          </Link>
          <Link to="/shop" className="chip">Continue shopping</Link>
        </div>
      </section>
    )
  }

  if (!lines.length) {
    return (
      <section className="section center">
        <h2>Your bag is empty</h2>
        <Link to="/shop" className="btn">Shop the edit</Link>
      </section>
    )
  }

  const displayPricing = pricing || {
    subtotal,
    discount: 0,
    shipping: subtotal >= 999 || subtotal === 0 ? 0 : 99,
    tax: Math.round((subtotal * 0.18 + Number.EPSILON) * 100) / 100,
    total: subtotal + (subtotal >= 999 || subtotal === 0 ? 0 : 99) + Math.round((subtotal * 0.18 + Number.EPSILON) * 100) / 100,
  }

  return (
    <section className="section checkout">
      <form onSubmit={handleSubmit} className="form">
        <h2>Delivery &amp; Payment</h2>
        {error && <div className="form-alert error">{error}</div>}

        <div className="two">
          <input
            placeholder="Full name"
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            required
            autoComplete="name"
          />
          <input
            type="tel"
            placeholder="Phone number"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            required
            autoComplete="tel"
          />
        </div>
        <input
          type="email"
          placeholder="Email (for order updates)"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          autoComplete="email"
        />
        <input
          placeholder="Address line 1"
          value={form.line1}
          onChange={(e) => setForm((f) => ({ ...f, line1: e.target.value }))}
          required
          autoComplete="street-address"
        />
        <input
          placeholder="Address line 2 (optional)"
          value={form.line2}
          onChange={(e) => setForm((f) => ({ ...f, line2: e.target.value }))}
        />
        <div className="two">
          <input
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            required
          />
          <input
            placeholder="State"
            value={form.state}
            onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
            required
          />
        </div>
        <div className="two">
          <input
            placeholder="Postal code"
            value={form.postalCode}
            onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
            required
          />
          <input
            placeholder="Country"
            value={form.country}
            onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
            required
          />
        </div>

        <h3 style={{ marginTop: 8 }}>Payment Method</h3>
        <div className="payment-grid">
          {PAYMENT_METHODS.map((pm) => (
            <label
              key={pm.id}
              className={`addr-option ${paymentMethod === pm.id ? 'selected' : ''}`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={pm.id}
                checked={paymentMethod === pm.id}
                onChange={() => setPaymentMethod(pm.id)}
              />
              <span>{pm.label}</span>
            </label>
          ))}
        </div>

        <input
          placeholder="Order note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
        />

        <button className="btn wide" type="submit" disabled={submitting}>
          {submitting ? 'Placing order...' : `Place order · ${money(displayPricing.total)}`}
        </button>
      </form>

      <aside className="summary">
        <h3>Summary</h3>
        {lines.map((l) => (
          <div className="row" key={`${l.id}-${l.size}-${l.variantId || ''}`}>
            <span>{l.product.name} · {l.size} × {l.qty}</span>
            <span>{money(l.unitPrice * l.qty, l.product.currency)}</span>
          </div>
        ))}

        <div className="coupon-box">
          {appliedCoupon ? (
            <div className="row" style={{ alignItems: 'center' }}>
              <span className="muted">Coupon: <strong>{appliedCoupon.code}</strong></span>
              <button
                type="button"
                className="link"
                onClick={() => { setAppliedCoupon(null); flash('Coupon removed') }}
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyCoupon} className="coupon-form">
              <input
                type="text"
                placeholder="Promo code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
              />
              <button type="submit" className="chip" disabled={couponBusy}>
                Apply
              </button>
            </form>
          )}
        </div>

        <div className="row"><span>Subtotal</span><span>{money(displayPricing.subtotal)}</span></div>
        {displayPricing.discount > 0 && (
          <div className="row"><span>Discount</span><span>−{money(displayPricing.discount)}</span></div>
        )}
        <div className="row"><span>Shipping</span><span>{displayPricing.shipping ? money(displayPricing.shipping) : 'Free'}</span></div>
        <div className="row"><span>Tax (incl. in total)</span><span>{money(displayPricing.tax)}</span></div>
        <div className="row total"><strong>Total</strong><strong>{money(displayPricing.total)}</strong></div>
      </aside>
    </section>
  )
}
