import { Link } from 'react-router-dom'
import { usePageMeta } from '../utils/seo'

export default function InfoPage() {
  usePageMeta({
    title: 'Shipping, Returns & Store Policies — Doris | Kaloor, Kochi',
    description: 'Shipping timelines, 7-day returns, and giveaway coupon policies for Doris Women’s Clothing Store, Kaloor, Kochi.',
    path: '/shipping',
  })
  return (
    <section className="section account-page">
      <div className="section-head">
        <h2>Shipping, Returns &amp; Store Policies</h2>
      </div>
      <div className="account-card">
        <h3>Shipping</h3>
        <p className="muted">
          Orders above ₹999 qualify for free standard shipping. Standard delivery takes 3–7 business days.
          You can track your order anytime using your Order Number or Phone Number on the{' '}
          <Link to="/track" className="link">Track Order</Link> page.
        </p>
      </div>
      <div className="account-card">
        <h3>Returns &amp; Giveaway Coupons</h3>
        <p className="muted">
          Eligible items can be returned within 7 days of delivery in unused condition with original tags.
          Giveaway coupons are issued automatically when orders above ₹500 are delivered, and are voided if an order is cancelled or returned.
        </p>
      </div>
    </section>
  )
}
