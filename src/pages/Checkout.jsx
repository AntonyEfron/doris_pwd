import { useState } from 'react'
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

  if (done) {
    return (
      <section className="section center">
        <h2>Thank you, {done.name}</h2>
        <p className="muted">
          Order <strong>{done.orderNumber}</strong> is confirmed and paid ({money(done.total)}).
        </p>
        <p className="muted" style={{ fontSize: 13 }}>
          Razorpay Payment ID: {done.paymentId}
        </p>
        <Link to="/shop" className="btn">Continue shopping</Link>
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

  return (
    <section className="section checkout">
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
        <div className="row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
        <div className="row"><span>Shipping</span><span>{shipping ? money(shipping) : 'Free'}</span></div>
        <div className="row"><span>Est. Tax (18% GST)</span><span>{money(estimatedTax)}</span></div>
        <div className="row total"><strong>Estimated Total</strong><strong>{money(estimatedTotal)}</strong></div>
        <p className="muted" style={{ fontSize: 12 }}>
          Final total (including any coupon discount) is verified on the server before Razorpay opens.
        </p>
      </aside>
    </section>
  )
}
