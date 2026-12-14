import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api/client'
import { useStore } from '../context/StoreContext'
import { Skeleton } from './Skeletons'

export default function GiveawayBanner() {
  const { money } = useStore()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/giveaways/active')
      setData(res?.data || null)
    } catch {
      /* ignore if backend unavailable */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 30000)
    return () => clearInterval(timer)
  }, [load])

  if (loading && !data) {
    return (
      <section className="section giveaway-banner" aria-busy="true" aria-label="Loading giveaway">
        <Skeleton className="sk-line" style={{ width: 110 }} />
        <Skeleton className="sk-title" style={{ width: '48%' }} />
        <Skeleton className="sk-line" style={{ width: '75%' }} />
        <Skeleton className="sk-line" style={{ height: 10, width: '100%' }} />
      </section>
    )
  }

  const campaign = data?.campaign
  if (!campaign) return null

  const activeCount = Number(data?.activeTicketsCount || 0)
  const nextMilestone = data?.nextMilestone
  const target = nextMilestone?.targetCount || 1
  const pct = Math.min(100, Math.round((activeCount / target) * 100))

  return (
    <section className="section giveaway-banner" aria-label="Live giveaway progress">
      <div className="giveaway-head">
        <div>
          <span className="eyebrow">Live Giveaway</span>
          <h2>{campaign.title}</h2>
          <p className="muted">
            {campaign.description ||
              `Every delivered order of ${money(campaign.minOrderAmount)} or more (incl. tax) earns 1 giveaway coupon.`}
          </p>
        </div>
        <Link to="/track" className="btn btn-sm btn-ivory">
          Track Coupons
        </Link>
      </div>

      <div className="giveaway-progress-wrap">
        <div className="row" style={{ fontSize: 13 }}>
          <span>
            <strong>{activeCount.toLocaleString('en-IN')}</strong> /{' '}
            {target.toLocaleString('en-IN')} coupons issued
          </span>
          <span className="muted">{pct}% to {nextMilestone?.prizeName || 'next giveaway'}</span>
        </div>
        <div
          className="giveaway-bar"
          role="progressbar"
          aria-valuenow={activeCount}
          aria-valuemin={0}
          aria-valuemax={target}
        >
          <div className="giveaway-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="giveaway-milestones">
        {campaign.milestones.map((m) => (
          <div key={m._id} className={`giveaway-milestone status-${m.status}`}>
            <div className="row" style={{ alignItems: 'center' }}>
              <strong>{m.targetCount.toLocaleString('en-IN')} Coupons</strong>
              <span className={`status-pill status-${m.status === 'drawn' ? 'delivered' : m.status === 'reached' ? 'confirmed' : 'pending'}`}>
                {m.status === 'drawn' ? 'Winner Drawn' : m.status === 'reached' ? 'Unlocked' : 'Upcoming'}
              </span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>
              {m.title ? `${m.title} · ` : ''}{m.prizeName}
            </div>
            {m.status === 'drawn' && m.winnerTicketCode && (
              <div className="giveaway-winner">
                Winner: <strong>{m.winnerName}</strong> ({m.winnerTicketCode})
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
