export function Skeleton({ className = '', style }) {
  return <span className={`sk ${className}`} style={style} aria-hidden="true" />
}

export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card">
          <Skeleton className="sk-media" />
          <div className="card-body" style={{ gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <Skeleton className="sk-line" style={{ width: '42%' }} />
              <Skeleton className="sk-line" style={{ width: '20%' }} />
            </div>
            <Skeleton className="sk-line" style={{ width: '78%', height: 15 }} />
            <Skeleton className="sk-line" style={{ width: '34%', height: 14 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function HomePageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading storefront">
      <section className="hero-bento">
        <div className="hero">
          <div className="hero-copy">
            <div style={{ display: 'grid', gap: 12 }}>
              <Skeleton className="sk-title" style={{ width: '78%', height: 36 }} />
              <Skeleton className="sk-title" style={{ width: '62%', height: 36 }} />
              <Skeleton className="sk-line" style={{ width: '88%', marginTop: 8 }} />
              <Skeleton className="sk-line" style={{ width: '70%' }} />
              <Skeleton className="sk-btn" style={{ width: 156, marginTop: 12 }} />
            </div>
            <div className="hero-proof">
              <div style={{ display: 'grid', gap: 8, flex: 1 }}>
                <Skeleton className="sk-title" style={{ width: 90 }} />
                <Skeleton className="sk-line" style={{ width: '80%' }} />
              </div>
            </div>
          </div>
          <Skeleton className="sk-hero-art" />
        </div>

        <div className="hero-strip">
          <Skeleton className="sk-strip" />
          <Skeleton className="sk-strip" />
          <div className="strip-cta">
            <Skeleton className="sk-title" style={{ width: '60%' }} />
            <Skeleton className="sk-btn" style={{ width: 120, height: 38 }} />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <Skeleton className="sk-title" style={{ width: 210 }} />
          <Skeleton className="sk-line" style={{ width: 80 }} />
        </div>
        <div className="cat-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="sk-cat" />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head centered">
          <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
            <Skeleton className="sk-title" style={{ width: 220 }} />
            <Skeleton className="sk-line" style={{ width: 260 }} />
          </div>
        </div>
        <div className="chips centered">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="sk-pill" />
          ))}
        </div>
        <ProductGridSkeleton count={6} />
      </section>
    </div>
  )
}

export function ProductDetailSkeleton() {
  return (
    <section className="pdp" aria-busy="true" aria-label="Loading product">
      <Skeleton className="sk-pdp-media" />
      <div className="pdp-info">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <Skeleton className="sk-title" style={{ width: '65%', height: 32 }} />
          <Skeleton className="sk-line" style={{ width: 52, height: 22 }} />
        </div>
        <Skeleton className="sk-line" style={{ width: '95%' }} />
        <Skeleton className="sk-line" style={{ width: '82%' }} />
        <Skeleton className="sk-line" style={{ width: '60%' }} />
        <div style={{ marginTop: 8, display: 'grid', gap: 10 }}>
          <Skeleton className="sk-line" style={{ width: 70 }} />
          <div style={{ display: 'flex', gap: 8 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} style={{ width: 56, height: 38, borderRadius: 12 }} />
            ))}
          </div>
        </div>
        <div className="buy" style={{ marginTop: 12 }}>
          <div style={{ display: 'grid', gap: 6 }}>
            <Skeleton className="sk-line" style={{ width: 50 }} />
            <Skeleton className="sk-title" style={{ width: 100 }} />
          </div>
          <Skeleton className="sk-btn" style={{ flex: 1 }} />
        </div>
      </div>
    </section>
  )
}

export function CardsListSkeleton({ count = 3 }) {
  return (
    <div className="account-stack" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="account-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <Skeleton className="sk-title" style={{ width: '40%', height: 18 }} />
            <Skeleton className="sk-pill" style={{ width: 82, height: 24 }} />
          </div>
          <Skeleton className="sk-line" style={{ width: '72%' }} />
          <Skeleton className="sk-line" style={{ width: '56%' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
            <Skeleton className="sk-line" style={{ width: '35%' }} />
            <Skeleton className="sk-line" style={{ width: '22%' }} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function AccountPageSkeleton() {
  return (
    <section className="section account-page" aria-busy="true" aria-label="Loading account">
      <div className="section-head">
        <div style={{ display: 'grid', gap: 8 }}>
          <Skeleton className="sk-title" style={{ width: 190, height: 28 }} />
          <Skeleton className="sk-line" style={{ width: 220 }} />
        </div>
        <Skeleton className="sk-pill" style={{ width: 96, height: 36 }} />
      </div>
      <div className="chips">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="sk-pill" style={{ width: 112 }} />
        ))}
      </div>
      <CardsListSkeleton count={3} />
    </section>
  )
}

export function CheckoutSummarySkeleton() {
  return (
    <div style={{ display: 'grid', gap: 10 }} aria-busy="true" aria-label="Calculating total">
      <div className="row">
        <Skeleton className="sk-line" style={{ width: 80 }} />
        <Skeleton className="sk-line" style={{ width: 64 }} />
      </div>
      <div className="row">
        <Skeleton className="sk-line" style={{ width: 72 }} />
        <Skeleton className="sk-line" style={{ width: 52 }} />
      </div>
      <div className="row">
        <Skeleton className="sk-line" style={{ width: 90 }} />
        <Skeleton className="sk-line" style={{ width: 56 }} />
      </div>
      <div className="row total">
        <Skeleton className="sk-title" style={{ width: 64, height: 18 }} />
        <Skeleton className="sk-title" style={{ width: 84, height: 18 }} />
      </div>
    </div>
  )
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="sk-table" aria-busy="true" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          className="sk-table-row"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <Skeleton
              key={cIdx}
              className="sk-line"
              style={{
                width: cIdx === 0 ? '85%' : cIdx === cols - 1 ? '65%' : '72%',
                height: cIdx === 0 ? 16 : 12,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export function ProductFormSkeleton() {
  return (
    <div style={{ display: 'grid', gap: 16 }} aria-busy="true" aria-label="Loading product form">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Skeleton className="sk-title" style={{ width: 240, height: 28 }} />
        <Skeleton className="sk-pill" style={{ width: 130, height: 38 }} />
      </div>
      <div className="admin-card">
        <div className="admin-grid-2">
          <Skeleton style={{ height: 42, borderRadius: 10 }} />
          <Skeleton style={{ height: 42, borderRadius: 10 }} />
        </div>
        <Skeleton style={{ height: 96, borderRadius: 10 }} />
        <div className="admin-grid-3">
          <Skeleton style={{ height: 42, borderRadius: 10 }} />
          <Skeleton style={{ height: 42, borderRadius: 10 }} />
          <Skeleton style={{ height: 42, borderRadius: 10 }} />
        </div>
      </div>
    </div>
  )
}

export function AdminShellSkeleton() {
  return (
    <div className="sk-admin-shell" aria-busy="true" aria-label="Loading admin panel">
      <aside className="sk-admin-side">
        <Skeleton className="sk-title" style={{ width: 120, height: 28, marginBottom: 12 }} />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} style={{ height: 38, borderRadius: 10 }} />
        ))}
      </aside>
      <div className="sk-admin-body">
        <Skeleton className="sk-title" style={{ width: 220, height: 28 }} />
        <div className="admin-card">
          <TableSkeleton rows={6} cols={5} />
        </div>
      </div>
    </div>
  )
}
