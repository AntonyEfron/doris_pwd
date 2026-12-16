import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api/client'
import { useStore } from '../context/StoreContext'
import { CheckoutSummarySkeleton } from '../components/Skeletons'
import { BagIcon, ChevronRight } from '../components/Icons'
import { usePageMeta } from '../utils/seo'

let razorpayScriptPromise = null

function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true)
  }
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => {
        razorpayScriptPromise = null
        resolve(false)
      }
      document.body.appendChild(script)
    })
  }
  return razorpayScriptPromise
}

const PAYMENT_METHODS = [
  {
    id: 'razorpay',
    label: 'Pay Online',
    sub: 'UPI, Cards, Netbanking & Wallets via Razorpay',
  },
  {
    id: 'cod',
    label: 'Cash on Delivery',
    sub: 'Pay in cash or UPI at your doorstep',
  },
]

export default function Checkout() {
  usePageMeta({
    title: 'Checkout — Doris',
    description: 'Complete your Doris Women’s Clothing Store order.',
    path: '/checkout',
    noindex: true,
  })
  const { lines, subtotal, clearCart, refreshCatalog, money, audience, flash } = useStore()
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  })
  const [paymentMethod, setPaymentMethod] = useState('razorpay')
  const [note, setNote] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponBusy, setCouponBusy] = useState(false)
  const [pricing, setPricing] = useState(null)
  const [pricingLoading, setPricingLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdOrder, setCreatedOrder] = useState(null)
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!lines.length) {
      setPricing(null)
      return undefined
    }
    const items = lines.map((l) => ({
      productId: l.productId || l.product?._id || l.product?.id,
      variantId: l.variantId || null,
      quantity: l.qty,
    }))
    setPricingLoading(true)
    apiFetch('/orders/preview', {
      method: 'POST',
      body: { items, couponCode: appliedCoupon?.code || undefined },
    })
      .then((res) => {
        if (!cancelled && res?.data?.pricing) {
          setPricing(res.data.pricing)
        }
      })
      .catch(() => {
        /* fallback to client estimate when offline */
      })
      .finally(() => {
        if (!cancelled) setPricingLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [lines, appliedCoupon])

  const handleApplyCoupon = async (e) => {
    e.preventDefault()
    const code = couponInput.trim().toUpperCase()
    if (!code) return
    setCouponBusy(true)
    setError('')
    try {
      const items = lines.map((l) => ({
        productId: l.productId || l.product?._id || l.product?.id,
        variantId: l.variantId || null,
        quantity: l.qty,
      }))
      const res = await apiFetch('/orders/preview', {
        method: 'POST',
        body: { items, couponCode: code },
      })
      if (res?.data?.pricing) {
        setPricing(res.data.pricing)
      }
      setAppliedCoupon({ code })
      setCouponInput('')
      flash?.(`Coupon ${code} applied`)
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Invalid coupon code')
    } finally {
      setCouponBusy(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    const items = lines.map((l) => ({
      productId: l.productId || l.product?._id || l.product?.id,
      variantId: l.variantId || null,
      quantity: l.qty,
    }))

    const shippingAddress = {
      fullName: form.fullName.trim(),
      email: form.email.trim() || undefined,
      phone: form.phone.trim(),
      line1: form.line1.trim(),
      line2: form.line2.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.postalCode.trim(),
      country: form.country.trim() || 'India',
    }

    if (paymentMethod === 'cod') {
      try {
        const res = await apiFetch('/orders/guest', {
          method: 'POST',
          body: {
            items,
            email: shippingAddress.email,
            shippingAddress,
            paymentMethod: 'cod',
            couponCode: appliedCoupon?.code || undefined,
            note: note.trim() || undefined,
          },
        })
        setCreatedOrder(res?.data?.order || null)
        clearCart()
        await refreshCatalog?.().catch(() => {})
      } catch (err) {
        setError(err?.errors?.[0]?.message || err.message || 'Failed to place order')
      } finally {
        setSubmitting(false)
      }
      return
    }

    // Razorpay online checkout
    try {
      const sdkLoaded = await loadRazorpayScript()
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.')
      }

      const createRes = await apiFetch('/payments/razorpay/create-order', {
        method: 'POST',
        body: {
          items,
          couponCode: appliedCoupon?.code || undefined,
        },
      })

      const { keyId, razorpayOrderId, amount, currency, pricing: rzpPricing } = createRes.data

      const options = {
        key: keyId,
        amount,
        currency: currency || 'INR',
        name: 'Doris — The Clothing Store',
        description: `Order (${lines.reduce((n, l) => n + l.qty, 0)} item${lines.length === 1 ? '' : 's'})`,
        order_id: razorpayOrderId,
        prefill: {
          name: shippingAddress.fullName,
          email: shippingAddress.email || '',
          contact: shippingAddress.phone,
        },
        notes: {
          city: shippingAddress.city,
          subtotal: String(rzpPricing?.subtotal ?? subtotal),
        },
        theme: {
          color: audience === 'men' ? '#121417' : '#161412',
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false)
          },
        },
        handler: async (response) => {
          try {
            const verifyRes = await apiFetch('/payments/razorpay/verify', {
              method: 'POST',
              body: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                items,
                shippingAddress,
                couponCode: appliedCoupon?.code || undefined,
              },
            })

            setCreatedOrder(verifyRes?.data?.order || null)
            clearCart()
            await refreshCatalog?.().catch(() => {})
          } catch (verifyErr) {
            setError(
              verifyErr.message ||
                'Payment succeeded, but order verification failed. Please contact support.'
            )
          } finally {
            setSubmitting(false)
          }
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.')
        setSubmitting(false)
      })
      rzp.open()
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Unable to start Razorpay checkout.')
      setSubmitting(false)
    }
  }

  if (createdOrder) {
    return (
      <section className="section checkout-confirm">
        <div className="checkout-confirm-card">
          <span className="eyebrow">Order Confirmed</span>
          <h2>Thank you, {createdOrder.shippingAddress?.fullName}</h2>
          <p className="muted">
            Order <strong>{createdOrder.orderNumber}</strong> is{' '}
            <strong>{createdOrder.status}</strong> (
            <strong>{money(createdOrder.pricing?.total)}</strong>).
          </p>
          {createdOrder.payment?.razorpayPaymentId && (
            <p className="muted checkout-confirm-meta">
              Razorpay Payment ID: {createdOrder.payment.razorpayPaymentId}
            </p>
          )}
          <p className="muted checkout-confirm-meta">
            Save your order number <strong>{createdOrder.orderNumber}</strong> or phone number to
            track your delivery and view your giveaway coupon once delivered.
          </p>
          <div className="account-head-actions" style={{ justifyContent: 'center' }}>
            <Link to={`/track?q=${encodeURIComponent(createdOrder.orderNumber)}`} className="btn">
              Track Order
            </Link>
            <Link to="/shop" className="chip">Continue shopping</Link>
          </div>
        </div>
      </section>
    )
  }

  if (!lines.length) {
    return (
      <section className="section center">
        <h2>Your bag is empty</h2>
        <Link to="/shop" className="btn">Shop the collection</Link>
      </section>
    )
  }

  const fallbackTax = Math.round((subtotal * 0.18 + Number.EPSILON) * 100) / 100
  const fallbackShipping = subtotal >= 999 || subtotal === 0 ? 0 : 99
  const displayPricing = pricing || {
    subtotal,
    discount: 0,
    shipping: fallbackShipping,
    tax: fallbackTax,
    total: subtotal + fallbackShipping + fallbackTax,
  }

  const totalItems = lines.reduce((n, l) => n + l.qty, 0)

  const summaryBody = (
    <>
      <div className="summary-items">
        {lines.map((l) => (
          <div className="summary-item" key={`${l.id}-${l.size}-${l.variantId || ''}`}>
            <div className="summary-item-thumb">
              {l.product.image && <img src={l.product.image} alt={l.product.name} loading="lazy" />}
              <span className="summary-item-qty">{l.qty}</span>
            </div>
            <div className="summary-item-info">
              <strong>{l.product.name}</strong>
              <span className="muted">Size: {l.size}</span>
            </div>
            <span className="summary-item-price tabular">
              {money(l.unitPrice * l.qty, l.product.currency)}
            </span>
          </div>
        ))}
      </div>

      <div className="coupon-box">
        {appliedCoupon ? (
          <div className="row" style={{ alignItems: 'center' }}>
            <span className="muted">Coupon: <strong>{appliedCoupon.code}</strong></span>
            <button
              type="button"
              className="link"
              onClick={() => { setAppliedCoupon(null); flash?.('Coupon removed') }}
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

      {pricingLoading && !pricing ? (
        <CheckoutSummarySkeleton />
      ) : (
        <div className="summary-totals">
          <div className="row">
            <span className="muted">Subtotal</span>
            <span className="tabular">{money(displayPricing.subtotal)}</span>
          </div>
          {displayPricing.discount > 0 && (
            <div className="row">
              <span className="muted">Discount</span>
              <span className="tabular">−{money(displayPricing.discount)}</span>
            </div>
          )}
          <div className="row">
            <span className="muted">Shipping</span>
            <span className="tabular">
              {displayPricing.shipping ? money(displayPricing.shipping) : 'Free'}
            </span>
          </div>
          <div className="row">
            <span className="muted">Tax (incl. in total)</span>
            <span className="tabular">{money(displayPricing.tax)}</span>
          </div>
          <div className="row total">
            <strong>Total</strong>
            <strong className="tabular">{money(displayPricing.total)}</strong>
          </div>
        </div>
      )}
    </>
  )

  return (
    <section className="section checkout-wrap">
      <div className="checkout-head">
        <div>
          <span className="eyebrow">Express Checkout</span>
          <h1>Checkout</h1>
        </div>
        <Link to="/shop" className="link">← Continue shopping</Link>
      </div>

      <div className="checkout-mobile-summary">
        <button
          type="button"
          className="checkout-mobile-toggle"
          aria-expanded={mobileSummaryOpen}
          onClick={() => setMobileSummaryOpen((o) => !o)}
        >
          <span className="checkout-mobile-toggle-left">
            <BagIcon width={17} height={17} />
            <span>
              {mobileSummaryOpen ? 'Hide' : 'Show'} order summary ({totalItems}{' '}
              {totalItems === 1 ? 'item' : 'items'})
            </span>
            <ChevronRight
              width={15}
              height={15}
              className={`checkout-chevron ${mobileSummaryOpen ? 'open' : ''}`}
            />
          </span>
          <strong className="tabular">{money(displayPricing.total)}</strong>
        </button>
        {mobileSummaryOpen && <div className="checkout-mobile-body">{summaryBody}</div>}
      </div>

      <div className="checkout">
        <form onSubmit={handleSubmit} className="checkout-form">
          {error && <div className="form-alert error">{error}</div>}

          <div className="checkout-card">
            <div className="checkout-card-head">
              <span className="checkout-step">1</span>
              <h2>Contact Information</h2>
            </div>
            <div className="checkout-fields">
              <div className="two">
                <label className="checkout-field">
                  <span>Full name *</span>
                  <input
                    placeholder="e.g. Priya Nair"
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    required
                    autoComplete="name"
                  />
                </label>
                <label className="checkout-field">
                  <span>Phone number *</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    required
                    autoComplete="tel"
                  />
                </label>
              </div>
              <label className="checkout-field">
                <span>Email (for order updates)</span>
                <input
                  type="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  autoComplete="email"
                />
              </label>
            </div>
          </div>

          <div className="checkout-card">
            <div className="checkout-card-head">
              <span className="checkout-step">2</span>
              <h2>Delivery Address</h2>
            </div>
            <div className="checkout-fields">
              <label className="checkout-field">
                <span>Address line 1 *</span>
                <input
                  placeholder="House / Flat no., Building, Street"
                  value={form.line1}
                  onChange={(e) => setForm((f) => ({ ...f, line1: e.target.value }))}
                  required
                  autoComplete="street-address"
                />
              </label>
              <label className="checkout-field">
                <span>Landmark / Area (optional)</span>
                <input
                  placeholder="Apartment, suite, landmark"
                  value={form.line2}
                  onChange={(e) => setForm((f) => ({ ...f, line2: e.target.value }))}
                />
              </label>
              <div className="two">
                <label className="checkout-field">
                  <span>City *</span>
                  <input
                    placeholder="Kochi"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    required
                    autoComplete="address-level2"
                  />
                </label>
                <label className="checkout-field">
                  <span>State *</span>
                  <input
                    placeholder="Kerala"
                    value={form.state}
                    onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                    required
                    autoComplete="address-level1"
                  />
                </label>
              </div>
              <div className="two">
                <label className="checkout-field">
                  <span>PIN / Postal code *</span>
                  <input
                    inputMode="numeric"
                    placeholder="682017"
                    value={form.postalCode}
                    onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
                    required
                    autoComplete="postal-code"
                  />
                </label>
                <label className="checkout-field">
                  <span>Country *</span>
                  <input
                    placeholder="India"
                    value={form.country}
                    onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                    required
                    autoComplete="country-name"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="checkout-card">
            <div className="checkout-card-head">
              <span className="checkout-step">3</span>
              <h2>Payment Method</h2>
            </div>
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
                  <div className="payment-option-copy">
                    <strong>{pm.label}</strong>
                    <span className="muted">{pm.sub}</span>
                  </div>
                </label>
              ))}
            </div>

            <label className="checkout-field" style={{ marginTop: 4 }}>
              <span>Order note (optional)</span>
              <input
                placeholder="Delivery instructions or gift note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
              />
            </label>
          </div>

          <div className="checkout-submit-wrap">
            <button className="btn wide checkout-submit-btn" type="submit" disabled={submitting}>
              {submitting
                ? paymentMethod === 'razorpay'
                  ? 'Opening Razorpay...'
                  : 'Placing order...'
                : paymentMethod === 'razorpay'
                  ? `Pay with Razorpay · ${money(displayPricing.total)}`
                  : `Place COD Order · ${money(displayPricing.total)}`}
            </button>
            <p className="muted checkout-trust-note">
              Free shipping on orders above {money(999)} · Encrypted &amp; secure checkout
            </p>
          </div>
        </form>

        <aside className="summary checkout-desktop-summary">
          <h3>Order Summary ({totalItems})</h3>
          {summaryBody}
        </aside>
      </div>
    </section>
  )
}
