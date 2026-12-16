import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { ArrowUpRight, CloseIcon } from './Icons'
import { Skeleton } from './Skeletons'

export default function GiveawayBanner() {
  const { money, activeGiveaway, giveawayLoading, giveawayError } = useStore()
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    if (!modalOpen) return undefined
    const onKey = (e) => e.key === 'Escape' && setModalOpen(false)
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [modalOpen])

  if (giveawayLoading && !activeGiveaway) {
    return (
      <section className="section giveaway-banner giveaway-compact" aria-busy="true" aria-label="Loading giveaway">
        <Skeleton className="sk-line" style={{ width: '45%' }} />
        <Skeleton className="sk-line" style={{ height: 10, width: '100%' }} />
      </section>
    )
  }

  const campaign = activeGiveaway?.campaign
  if (!campaign) {
    return (
      <section className="section giveaway-banner giveaway-compact" aria-label="Giveaway">
        <div className="giveaway-compact-top">
          <div className="giveaway-compact-title">
            <span className="giveaway-live-dot" aria-hidden="true" />
            <strong>Doris Giveaway</strong>
            <span className="giveaway-compact-rule">
              {giveawayError
                ? '1 Coupon on orders above ₹500'
                : 'New giveaway round starting soon'}
            </span>
          </div>
          <Link to="/track" className="giveaway-compact-link">
            My Coupons ↗
          </Link>
        </div>
      </section>
    )
  }

  const activeCount = Number(activeGiveaway?.activeTicketsCount || 0)
  const nextMilestone = activeGiveaway?.nextMilestone
  const lastMilestone = campaign.milestones?.[campaign.milestones.length - 1]
  const target = nextMilestone?.targetCount || lastMilestone?.targetCount || 5000
  const rawPct = target > 0 ? Math.min(100, (activeCount / target) * 100) : 0
  const fillWidth = activeCount > 0 ? Math.max(1.8, rawPct) : 0
  const remaining = Math.max(0, target - activeCount)
  const minOrder = Number(campaign.minOrderAmount || 500)
  const drawnWinner = campaign.milestones?.find((m) => m.status === 'drawn' && m.winnerTicketCode)

  return (
    <>
      <section
        className="section giveaway-banner giveaway-compact giveaway-clickable"
        aria-label="Live giveaway progress — click for details"
        role="button"
        tabIndex={0}
        onClick={() => setModalOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setModalOpen(true)
          }
        }}
      >
        <div className="giveaway-compact-top">
          <div className="giveaway-compact-title">
            <span className="giveaway-live-dot" aria-hidden="true" />
            <strong>{campaign.title}</strong>
            <span className="giveaway-compact-rule">
              1 Coupon on {money(minOrder)}+ online &amp; in-store
            </span>
          </div>

          <div className="giveaway-compact-right">
            <span className="giveaway-compact-count">
              <strong>{activeCount.toLocaleString('en-IN')}</strong>
              <span>/ {target.toLocaleString('en-IN')}</span>
            </span>
            <Link
              to="/track"
              className="giveaway-compact-link giveaway-desktop-only"
              onClick={(e) => e.stopPropagation()}
            >
              My Coupons ↗
            </Link>
          </div>
        </div>

        <div
          className="giveaway-bar"
          role="progressbar"
          aria-valuenow={activeCount}
          aria-valuemin={0}
          aria-valuemax={target}
          aria-label={`${activeCount} of ${target} giveaway coupons reached`}
        >
          <div className="giveaway-bar-fill" style={{ width: `${fillWidth}%` }} />
        </div>

        <div className="giveaway-compact-foot">
          <span className="giveaway-foot-copy">
            Orders {money(minOrder)}+ earn 1 coupon · Tap for details
          </span>
          {drawnWinner ? (
            <span className="giveaway-compact-winner">
              Winner: {drawnWinner.winnerName} ({drawnWinner.winnerTicketCode})
            </span>
          ) : (
            <>
              <Link
                to="/track"
                className="giveaway-compact-link giveaway-mobile-only"
                onClick={(e) => e.stopPropagation()}
              >
                My Coupons ↗
              </Link>
              <Link
                to="/shop"
                className="giveaway-compact-shop giveaway-desktop-only"
                onClick={(e) => e.stopPropagation()}
              >
                Shop to enter →
              </Link>
            </>
          )}
        </div>
      </section>

      {modalOpen && (
        <div
          className="giveaway-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="giveaway-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div className="giveaway-modal" onClick={(e) => e.stopPropagation()}>
            <div className="giveaway-modal-head">
              <div>
                <span className="giveaway-live-pill">
                  <i className="giveaway-live-dot" aria-hidden="true" />
                  Live Giveaway
                </span>
                <h2 id="giveaway-modal-title">{campaign.title}</h2>
              </div>
              <button
                type="button"
                className="giveaway-modal-close"
                aria-label="Close giveaway details"
                onClick={() => setModalOpen(false)}
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <p className="giveaway-modal-desc">
              {campaign.description ||
                `Every delivered order above ${money(minOrder)} automatically earns 1 Giveaway Coupon.`}
            </p>

            <div className="giveaway-modal-progress">
              <div className="giveaway-modal-stats">
                <div>
                  <span className="giveaway-modal-stat-label">Coupons Issued</span>
                  <strong className="giveaway-modal-big-num">
                    {activeCount.toLocaleString('en-IN')}
                  </strong>
                  <span className="giveaway-modal-target">
                    / {target.toLocaleString('en-IN')} target
                  </span>
                </div>
                <div className="giveaway-modal-rem">
                  <span>Remaining</span>
                  <strong>{remaining.toLocaleString('en-IN')}</strong>
                </div>
              </div>
              <div className="giveaway-bar">
                <div className="giveaway-bar-fill" style={{ width: `${fillWidth}%` }} />
              </div>
            </div>

            <div className="giveaway-modal-steps">
              <div className="giveaway-step-item">
                <span>1</span>
                <div>
                  <strong>Shop {money(minOrder)}+</strong>
                  <p>Buy online or at our Kaloor store.</p>
                </div>
              </div>
              <div className="giveaway-step-item">
                <span>2</span>
                <div>
                  <strong>Get 1 Coupon</strong>
                  <p>Issued on online delivery or at the store counter.</p>
                </div>
              </div>
              <div className="giveaway-step-item">
                <span>3</span>
                <div>
                  <strong>Milestone Draw</strong>
                  <p>Winner is drawn when {target.toLocaleString('en-IN')} coupons are reached.</p>
                </div>
              </div>
            </div>

            {campaign.milestones?.length > 0 && (
              <div className="giveaway-modal-milestones">
                {campaign.milestones.map((m) => (
                  <div key={m._id} className="giveaway-modal-milestone">
                    <div className="row" style={{ alignItems: 'center' }}>
                      <strong>{m.targetCount.toLocaleString('en-IN')} Coupons</strong>
                      <span
                        className={`status-pill status-${
                          m.status === 'drawn' ? 'delivered' : m.status === 'reached' ? 'confirmed' : 'pending'
                        }`}
                      >
                        {m.status === 'drawn'
                          ? 'Winner Drawn'
                          : m.status === 'reached'
                            ? 'Unlocked'
                            : 'In Progress'}
                      </span>
                    </div>
                    <div className="giveaway-modal-prize">
                      {m.title ? `${m.title} · ` : ''}
                      {m.prizeName}
                    </div>
                    {m.status === 'drawn' && m.winnerTicketCode && (
                      <div className="giveaway-winner">
                        Winner: <strong>{m.winnerName}</strong> ({m.winnerTicketCode})
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="giveaway-modal-actions">
              <Link
                to="/shop"
                className="btn btn-sm giveaway-btn-gold"
                onClick={() => setModalOpen(false)}
              >
                <span>Shop Now</span>
                <ArrowUpRight width={14} height={14} />
              </Link>
              <Link
                to="/track"
                className="btn btn-sm giveaway-btn-ghost"
                onClick={() => setModalOpen(false)}
              >
                Track My Coupons
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
