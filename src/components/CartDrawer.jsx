import { useNavigate } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import ProductArt from './ProductArt'
import { CloseIcon } from './Icons'

export default function CartDrawer() {
  const { cartOpen, setCartOpen, lines, subtotal, updateQty, removeLine, money } = useStore()
  const nav = useNavigate()
  return (
    <>
      <div className={`scrim ${cartOpen ? 'show' : ''}`} onClick={() => setCartOpen(false)} />
      <aside className={`drawer ${cartOpen ? 'open' : ''}`} aria-hidden={!cartOpen} aria-label="Shopping bag">
        <div className="drawer-head">
          <h2>Your Bag</h2>
          <button className="icon-btn" aria-label="Close" onClick={() => setCartOpen(false)}><CloseIcon /></button>
        </div>
        {lines.length === 0 ? (
          <p className="muted pad">Your bag is empty.</p>
        ) : (
          <ul className="lines">
            {lines.map((l) => (
              <li key={l.itemId || `${l.id}-${l.size}-${l.variantId || ''}`}>
                <div className="thumb"><ProductArt product={l.product} /></div>
                <div className="line-info">
                  <strong>{l.product.name}</strong>
                  <span className="muted">{l.size}</span>
                  {l.outOfStock && (
                    <span className="stock-warn">
                      {l.availableStock > 0
                        ? `Only ${l.availableStock} left in stock`
                        : 'Currently out of stock'}
                    </span>
                  )}
                  <div className="qty">
                    <button aria-label="Decrease" onClick={() => updateQty(l.id, l.size, l.qty - 1, l.variantId, l.itemId)}>−</button>
                    <span>{l.qty}</span>
                    <button aria-label="Increase" onClick={() => updateQty(l.id, l.size, l.qty + 1, l.variantId, l.itemId)}>+</button>
                    <button className="link" onClick={() => removeLine(l.id, l.size, l.variantId, l.itemId)}>Remove</button>
                  </div>
                </div>
                <span>{money(l.unitPrice * l.qty, l.product.currency)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="drawer-foot">
          <div className="row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
          <button
            className="btn"
            disabled={!lines.length}
            onClick={() => { setCartOpen(false); nav('/checkout') }}
          >
            Checkout
          </button>
        </div>
      </aside>
    </>
  )
}
