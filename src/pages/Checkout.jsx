import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api/client'
import { useStore } from '../context/StoreContext'
import { CheckoutSummarySkeleton } from '../components/Skeletons'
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
  { id: 'razorpay', label: 'Pay Online (Razorpay · UPI / Card / Netbanking)' },
  { id: 'cod', label: 'Cash on Delivery (COD)' },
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
      <section className="section center">
        <h2>Thank you, {createdOrder.shippingAddress?.fullName}</h2>
        <p className="muted">
          Order <strong>{createdOrder.orderNumber}</strong> is {createdOrder.status} (
          <strong>{money(createdOrder.pricing?.total)}</strong>).
        </p>
        {createdOrder.payment?.razorpayPaymentId && (
          <p className="muted" style={{ fontSize: 13 }}>
            Razorpay Payment ID: {createdOrder.payment.razorpayPaymentId}
          </p>
        )}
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
          {submitting
            ? paymentMethod === 'razorpay'
              ? 'Opening Razorpay...'
              : 'Placing order...'
            : paymentMethod === 'razorpay'
              ? `Pay with Razorpay · ${money(displayPricing.total)}`
              : `Place COD order · ${money(displayPricing.total)}`}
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
          <>
            <div className="row"><span>Subtotal</span><span>{money(displayPricing.subtotal)}</span></div>
            {displayPricing.discount > 0 && (
              <div className="row"><span>Discount</span><span>−{money(displayPricing.discount)}</span></div>
            )}
            <div className="row"><span>Shipping</span><span>{displayPricing.shipping ? money(displayPricing.shipping) : 'Free'}</span></div>
            <div className="row"><span>Tax (incl. in total)</span><span>{money(displayPricing.tax)}</span></div>
            <div className="row total"><strong>Total</strong><strong>{money(displayPricing.total)}</strong></div>
          </>
        )}
      </aside>
    </section>
  )
}
