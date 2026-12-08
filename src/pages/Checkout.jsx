import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'

// Demo checkout: no payment is processed. Connect Stripe / Razorpay here for real payments.
export default function Checkout() {
  const { lines, subtotal, clearCart, money } = useStore()
  const [done, setDone] = useState(null)
  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 99
  const total = subtotal + shipping

  const submit = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    setDone({ name: f.get('name'), order: 'DR-' + Math.floor(100000 + Math.random() * 900000) })
    clearCart()
  }

  if (done) {
    return (
      <section className="section center">
        <h2>Thank you, {done.name}</h2>
        <p className="muted">Order {done.order} is confirmed (demo order — no payment taken).</p>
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
        <h2>Delivery details</h2>
        <input name="name" placeholder="Full name" required autoComplete="name" />
        <input name="email" type="email" placeholder="Email" required autoComplete="email" />
        <input name="phone" type="tel" placeholder="Phone" required autoComplete="tel" />
        <input name="address" placeholder="Address" required autoComplete="street-address" />
        <div className="two">
          <input name="city" placeholder="City" required />
          <input name="zip" placeholder="Postal code" required />
        </div>
        <button className="btn wide" type="submit">Place order · {money(total)}</button>
      </form>
      <aside className="summary">
        <h3>Summary</h3>
        {lines.map((l) => (
          <div className="row" key={`${l.id}-${l.size}-${l.variantId || ''}`}>
            <span>{l.product.name} · {l.size} × {l.qty}</span>
            <span>{money(l.unitPrice * l.qty, l.product.currency)}</span>
          </div>
        ))}
        <div className="row"><span>Shipping</span><span>{shipping ? money(shipping) : 'Free'}</span></div>
        <div className="row total"><strong>Total</strong><strong>{money(total)}</strong></div>
      </aside>
    </section>
  )
}
