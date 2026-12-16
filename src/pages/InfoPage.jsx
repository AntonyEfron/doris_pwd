import { Link } from 'react-router-dom'
import { usePageMeta } from '../utils/seo'

const PAGES = {
  shipping: {
    title: 'Shipping, Returns & Cancellation Policy — Doris | Kaloor, Kochi',
    description:
      'Shipping timelines, 7-day returns, cancellations, and giveaway coupon policies for Doris, Kaloor, Kochi.',
    path: '/shipping',
    heading: 'Shipping, Returns & Cancellation Policy',
  },
  terms: {
    title: 'Terms & Conditions — Doris | Kaloor, Kochi',
    description:
      'Terms and conditions governing purchases, pricing, payments, and store usage on Doris (dorisfashion.in).',
    path: '/terms',
    heading: 'Terms & Conditions',
  },
  privacy: {
    title: 'Privacy Policy — Doris | Kaloor, Kochi',
    description:
      'How Doris collects, uses, and protects your personal information during browsing, checkout, and order delivery.',
    path: '/privacy',
    heading: 'Privacy Policy',
  },
}

export default function InfoPage({ page = 'shipping' }) {
  const meta = PAGES[page] || PAGES.shipping
  usePageMeta(meta)

  return (
    <section className="section account-page">
      <div className="section-head">
        <h2>{meta.heading}</h2>
      </div>

      {page === 'shipping' && (
        <>
          <div className="account-card">
            <h3>Shipping &amp; Delivery</h3>
            <p className="muted">
              Orders above ₹999 qualify for free standard shipping across India. Standard delivery
              takes 3–7 business days from dispatch, depending on your delivery pincode. You can
              track your order anytime using your Order Number or Phone Number on the{' '}
              <Link to="/track" className="link">Track Order</Link> page.
            </p>
          </div>
          <div className="account-card">
            <h3>Returns, Exchanges &amp; Refunds</h3>
            <p className="muted">
              Eligible items can be returned or exchanged within 7 days of delivery, provided they
              are unused, unwashed, and have all original tags and packaging intact. Custom-tailored
              or altered pieces are not eligible for return unless received damaged or defective.
              Approved refunds for prepaid orders are processed back to the original payment method
              within 5–7 business days.
            </p>
          </div>
          <div className="account-card">
            <h3>Order Cancellations &amp; Giveaway Coupons</h3>
            <p className="muted">
              Orders may be cancelled prior to dispatch by contacting our store team. Giveaway
              coupons are issued automatically when eligible orders above ₹500 are delivered, and
              are voided if an order is cancelled or returned.
            </p>
          </div>
        </>
      )}

      {page === 'terms' && (
        <>
          <div className="account-card">
            <h3>1. General</h3>
            <p className="muted">
              Welcome to Doris (<strong>dorisfashion.in</strong>), operated from our atelier near
              JLN Metro Station, Metro Pillar No: 559A, Kaloor, Kochi - 682017. By accessing this
              website or placing an order, you agree to be bound by these Terms &amp; Conditions.
            </p>
          </div>
          <div className="account-card">
            <h3>2. Products, Pricing &amp; Availability</h3>
            <p className="muted">
              All prices are listed in Indian Rupees (INR) and are inclusive of applicable taxes
              unless stated otherwise. We make every effort to display garment colors and textures
              accurately, though slight variations may occur due to screen settings or studio
              lighting. All orders are subject to stock availability.
            </p>
          </div>
          <div className="account-card">
            <h3>3. Orders &amp; Payments</h3>
            <p className="muted">
              Online payments (UPI, cards, netbanking, and wallets) are processed securely via
              Razorpay. We reserve the right to cancel or refuse any order in the event of pricing
              errors, suspected fraud, or stock unavailability, in which case any amount paid will
              be refunded in full.
            </p>
          </div>
          <div className="account-card">
            <h3>4. Shipping, Returns &amp; Governing Law</h3>
            <p className="muted">
              Delivery timelines, returns, and cancellations are governed by our{' '}
              <Link to="/shipping" className="link">Shipping &amp; Returns Policy</Link>. These
              terms are governed by the laws of India, with courts in Kochi, Kerala having
              jurisdiction over any disputes.
            </p>
          </div>
        </>
      )}

      {page === 'privacy' && (
        <>
          <div className="account-card">
            <h3>1. Information We Collect</h3>
            <p className="muted">
              When you browse or place an order on Doris, we collect only the details needed to
              fulfill your order and support your account—such as your name, phone number, email
              address, shipping address, and order history.
            </p>
          </div>
          <div className="account-card">
            <h3>2. How We Use Your Information</h3>
            <p className="muted">
              Your information is used to process and deliver orders, send order status updates,
              issue giveaway or promotional coupons, and respond to customer support requests. We do
              not sell or rent your personal data to third parties.
            </p>
          </div>
          <div className="account-card">
            <h3>3. Payment Security &amp; Third-Party Services</h3>
            <p className="muted">
              Online payments are handled by Razorpay using encrypted payment flows; Doris does not
              store your full card or UPI credentials on our servers. Delivery partners receive only
              the contact and address details necessary to complete your shipment.
            </p>
          </div>
          <div className="account-card">
            <h3>4. Contact &amp; Data Requests</h3>
            <p className="muted">
              To update or delete your stored order/account contact details, please visit our
              atelier at Near JLN Metro Station, Metro Pillar No: 559A, Kaloor, Kochi - 682017 or
              reach out via our official Instagram{' '}
              <a
                href="https://www.instagram.com/doris_womens/"
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                @doris_womens
              </a>.
            </p>
          </div>
        </>
      )}
    </section>
  )
}
