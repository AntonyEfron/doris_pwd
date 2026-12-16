import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import ProductArt from './ProductArt'
import { ArrowUpRight, BagIcon, CloseIcon } from './Icons'

const FREE_SHIPPING_THRESHOLD = 2999
const GIVEAWAY_THRESHOLD = 500

export default function CartDrawer() {
  const { cartOpen, setCartOpen, lines, count, subtotal, updateQty, removeLine, money, activeGiveaway } = useStore()
  const nav = useNavigate()

  useEffect(() => {
    if (!cartOpen) return undefined
    const onKey = (e) => e.key === 'Escape' && setCartOpen(false)
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [cartOpen, setCartOpen])

  const shippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
  const shippingPct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100))
  const giveawayThreshold = Number(activeGiveaway?.campaign?.minOrderAmount || GIVEAWAY_THRESHOLD)
  const giveawayRemaining = Math.max(0, giveawayThreshold - subtotal)
  const qualifiesGiveaway = subtotal >= giveawayThreshold
  const nextPrize = activeGiveaway?.nextMilestone?.prizeName

  const closeAndGo = (path) => {
    setCartOpen(false)
    nav(path)
  }

  return (
    <>
      <div className={`scrim ${cartOpen ? 'show' : ''}`} onClick={() => setCartOpen(false)} />
      <aside className={`drawer ${cartOpen ? 'open' : ''}`} aria-hidden={!cartOpen} aria-label="Shopping bag">
        <div className="drawer-head">
          <div className="drawer-title-group">
            <h2>Your Bag</h2>
            {count > 0 && (
              <span className="muted" style={{ fontSize: 12 }}>
                {count} {count === 1 ? 'piece' : 'pieces'}
              </span>
            )}
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => setCartOpen(false)}>
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        {lines.length > 0 && (
          <div className="drawer-perk-bar">
            <div className="drawer-perk-text">
              <span>
                {shippingRemaining === 0
                  ? '✓ Complimentary shipping unlocked'
                  : `Add ${money(shippingRemaining)} for complimentary shipping`}
              </span>
            </div>
            <div className="drawer-perk-track" aria-hidden="true">
              <div className="drawer-perk-fill" style={{ width: `${shippingPct}%` }} />
            </div>

            <div className={`drawer-pass-card ${qualifiesGiveaway ? 'is-unlocked' : 'is-locked'}`}>
              <div className="drawer-pass-head">
                <span className="drawer-pass-title">
                  {qualifiesGiveaway
                    ? '✓ 1 Giveaway Coupon unlocked'
                    : `Add ${money(giveawayRemaining)} more for 1 Giveaway Coupon`}
                </span>
                <span className="drawer-pass-pill">
                  {qualifiesGiveaway ? 'Unlocked' : `${money(giveawayThreshold)}+`}
                </span>
              </div>
              <p className="drawer-pass-desc">
                {qualifiesGiveaway
                  ? nextPrize
                    ? `You get 1 Giveaway Coupon on delivery — chance to win ${nextPrize}.`
                    : 'You get 1 Giveaway Coupon when your order is delivered.'
                  : nextPrize
                    ? `Orders above ${money(giveawayThreshold)} get 1 Giveaway Coupon to win ${nextPrize}.`
                    : `Orders above ${money(giveawayThreshold)} get 1 Giveaway Coupon on delivery.`}
              </p>
            </div>
          </div>
        )}

        {lines.length === 0 ? (
          <div className="drawer-empty">
            <div className="drawer-empty-icon" aria-hidden="true">
              <BagIcon width={24} height={24} />
            </div>
            <h3>Your bag is empty</h3>
            <p className="muted">
              Discover tailored suits, fluid dresses, and studio blazers crafted by Sabi Christy.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => closeAndGo('/shop')}
            >
              <span>Explore Collection</span>
              <ArrowUpRight width={15} height={15} />
            </button>
            <div className="drawer-empty-cats">
              <button type="button" className="chip" onClick={() => closeAndGo('/shop?cat=Suits')}>Suits</button>
              <button type="button" className="chip" onClick={() => closeAndGo('/shop?cat=Dresses')}>Dresses</button>
              <button type="button" className="chip" onClick={() => closeAndGo('/shop?cat=Blazers')}>Blazers</button>
            </div>
          </div>
        ) : (
          <>
            <ul className="lines">
              {lines.map((l) => (
                <li key={l.itemId || `${l.id}-${l.size}-${l.variantId || ''}`}>
                  <Link
                    to={`/product/${l.product.id}`}
                    className="thumb"
                    onClick={() => setCartOpen(false)}
                  >
                    <ProductArt product={l.product} />
                  </Link>
                  <div className="line-info">
                    <div className="line-head">
                      <div>
                        {l.product.category && (
                          <span className="card-cat">{l.product.category}</span>
                        )}
                        <Link
                          to={`/product/${l.product.id}`}
                          className="line-name"
                          onClick={() => setCartOpen(false)}
                        >
                          {l.product.name}
                        </Link>
                      </div>
                      <button
                        type="button"
                        className="line-remove"
                        onClick={() => removeLine(l.id, l.size, l.variantId, l.itemId)}
                      >
                        Remove
                      </button>
                    </div>

                    <span className="line-size-tag">{l.size}</span>

                    {l.outOfStock && (
                      <span className="stock-warn">
                        {l.availableStock > 0
                          ? `Only ${l.availableStock} left in stock`
                          : 'Currently out of stock'}
                      </span>
                    )}

                    <div className="line-foot">
                      <div className="qty-capsule">
                        <button
                          type="button"
                          aria-label="Decrease"
                          onClick={() => updateQty(l.id, l.size, l.qty - 1, l.variantId, l.itemId)}
                        >
                          −
                        </button>
                        <span className="tabular">{l.qty}</span>
                        <button
                          type="button"
                          aria-label="Increase"
                          onClick={() => updateQty(l.id, l.size, l.qty + 1, l.variantId, l.itemId)}
                        >
                          +
                        </button>
                      </div>
                      <strong className="line-price tabular">
                        {money(l.unitPrice * l.qty, l.product.currency)}
                      </strong>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="drawer-foot">
              <div className="drawer-summary">
                <div className="row" style={{ fontSize: 12 }}>
                  <span className="muted">Shipping</span>
                  <span>{shippingRemaining === 0 ? 'Complimentary' : 'Calculated at checkout'}</span>
                </div>
                <div className="row drawer-subtotal">
                  <span>Subtotal</span>
                  <strong className="tabular">{money(subtotal)}</strong>
                </div>
                <p className="muted" style={{ fontSize: 11 }}>
                  Promo codes &amp; taxes calculated at checkout.
                </p>
              </div>
              <button
                type="button"
                className="btn wide"
                onClick={() => closeAndGo('/checkout')}
              >
                <span>Proceed to Checkout</span>
                <ArrowUpRight width={16} height={16} />
              </button>
              <button
                type="button"
                className="drawer-continue"
                onClick={() => setCartOpen(false)}
              >
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  )
}
