import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api/client'
import { useStore } from '../context/StoreContext'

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

export default function Checkout() {
  const { lines, subtotal, clearCart, refreshCatalog, money, audience } = useStore()
  const [done, setDone] = useState(null)
  const [couponCode, setCouponCode] = useState('')
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')

  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 99
  const estimatedTax = Math.round(subtotal * 0.18 * 100) / 100
  const estimatedTotal = Math.round((subtotal + shipping + estimatedTax) * 100) / 100

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setPaying(true)

    const f = new FormData(e.target)
    const shippingAddress = {
      fullName: String(f.get('name') || '').trim(),
      email: String(f.get('email') || '').trim(),
      phone: String(f.get('phone') || '').trim(),
      line1: String(f.get('address') || '').trim(),
      city: String(f.get('city') || '').trim(),
      state: String(f.get('state') || '').trim(),
      postalCode: String(f.get('zip') || '').trim(),
      country: 'India',
    }

    const items = lines.map((l) => ({
      productId: l.product._id || l.product.id,
      variantId: l.variantId || null,
      quantity: l.qty,
    }))

    try {
      const sdkLoaded = await loadRazorpayScript()
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.')
      }

      const createRes = await apiFetch('/payments/razorpay/create-order', {
        method: 'POST',
        body: {
          items,
          couponCode: couponCode.trim() || undefined,
        },
      })

      const { keyId, razorpayOrderId, amount, currency, pricing } = createRes.data

      const options = {
        key: keyId,
        amount,
        currency: currency || 'INR',
        name: 'Doris — The Clothing Store',
        description: `Order (${lines.reduce((n, l) => n + l.qty, 0)} item${lines.length === 1 ? '' : 's'})`,
        order_id: razorpayOrderId,
        prefill: {
          name: shippingAddress.fullName,
          email: shippingAddress.email,
          contact: shippingAddress.phone,
        },
        notes: {
          city: shippingAddress.city,
          subtotal: String(pricing?.subtotal ?? subtotal),
        },
        theme: {
          color: audience === 'men' ? '#1d4ed8' : '#e11d48',
        },
        modal: {
          ondismiss: () => {
            setPaying(false)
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
                couponCode: couponCode.trim() || undefined,
              },
            })

            const order = verifyRes?.data?.order
            clearCart()
            await refreshCatalog().catch(() => {})
            setDone({
              name: shippingAddress.fullName,
              orderNumber: order?.orderNumber || response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              total: order?.pricing?.total ?? pricing?.total ?? estimatedTotal,
            })
          } catch (verifyErr) {
            setError(
              verifyErr.message ||
                'Payment succeeded, but order verification failed. Please contact support.'
            )
          } finally {
            setPaying(false)
          }
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.')
        setPaying(false)
      })
      rzp.open()
    } catch (err) {
      setError(err.message || 'Unable to start Razorpay checkout.')
      setPaying(false)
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
<<<<<<< HEAD
        <h2>Thank you, {done.name}</h2>
        <p className="muted">
          Order <strong>{done.orderNumber}</strong> is confirmed and paid ({money(done.total)}).
        </p>
        <p className="muted" style={{ fontSize: 13 }}>
          Razorpay Payment ID: {done.paymentId}
        </p>
        <Link to="/shop" className="btn">Continue shopping</Link>
=======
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
>>>>>>> c28ff3df41d60384b9b02b6bad0037d4a5d6f59a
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
<<<<<<< HEAD
      <form onSubmit={submit} className="form">
        <h2>Delivery &amp; Payment</h2>
        {error && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}
        <input name="name" placeholder="Full name" required autoComplete="name" />
        <input name="email" type="email" placeholder="Email" required autoComplete="email" />
        <input name="phone" type="tel" placeholder="Phone (e.g. +919876543210)" required autoComplete="tel" />
        <input name="address" placeholder="Street address" required autoComplete="street-address" />
        <div className="two">
          <input name="city" placeholder="City" required />
          <input name="state" placeholder="State" required />
        </div>
        <div className="two">
          <input name="zip" placeholder="Postal code" required />
          <input
            name="coupon"
            placeholder="Coupon code (optional)"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
          />
        </div>
        <button className="btn wide" type="submit" disabled={paying}>
          {paying ? 'Opening Razorpay...' : `Pay with Razorpay · ${money(estimatedTotal)}`}
=======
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
>>>>>>> c28ff3df41d60384b9b02b6bad0037d4a5d6f59a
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
<<<<<<< HEAD
        <div className="row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
        <div className="row"><span>Shipping</span><span>{shipping ? money(shipping) : 'Free'}</span></div>
        <div className="row"><span>Est. Tax (18% GST)</span><span>{money(estimatedTax)}</span></div>
        <div className="row total"><strong>Estimated Total</strong><strong>{money(estimatedTotal)}</strong></div>
        <p className="muted" style={{ fontSize: 12 }}>
          Final total (including any coupon discount) is verified on the server before Razorpay opens.
        </p>
=======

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
>>>>>>> c28ff3df41d60384b9b02b6bad0037d4a5d6f59a
      </aside>
    </section>
  )
}
