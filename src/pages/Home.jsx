import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import ProductCard from '../components/ProductCard'
import ProductArt from '../components/ProductArt'
import GiveawayBanner from '../components/GiveawayBanner'
import { ArrowUpRight } from '../components/Icons'
import { useStore } from '../context/StoreContext'
import { HomePageSkeleton } from '../components/Skeletons'
import { usePageMeta } from '../utils/seo'

export default function Home() {
  const { audience, products, categories, categoryNames, catalogLive, catalogLoading } = useStore()
  const [tab, setTab] = useState('All')

  usePageMeta({
    title:
      audience === 'men'
        ? "Doris Men's Edit — Tailored Suits & Blazers by Sabi Christy | Kaloor, Kochi"
        : "Doris — Women's Clothing Store & Designer Tailoring | Kaloor, Kochi",
    description:
      audience === 'men'
        ? "Shop Doris Men's Edit by Sabi Christy: structured suits, linen blazers & tailored essentials online or near JLN Metro Station, Kaloor, Kochi."
        : "Doris Women's Clothing Store by film costume designer & stylist Sabi Christy. Shop timeless suits, fluid dresses & blazers online or visit us near JLN Metro Station, Metro Pillar No. 559A, Kaloor, Kochi.",
    path: '/',
  })

  useEffect(() => {
    setTab('All')
  }, [audience])

  const list = useMemo(
    () =>
      products
        .filter(
          (p) =>
            tab === 'All' ||
            p.category === tab ||
            p.tags.includes(tab) ||
            p.tags.includes(tab.toLowerCase())
        )
        .slice(0, 6),
    [products, tab]
  )

  const featuredProducts = useMemo(() => {
    const feat = products.filter((p) => p.isFeatured)
    return feat.length ? feat : products
  }, [products])

  const hero = featuredProducts[0] || products[0]
  const stripLeft = featuredProducts[1] || products[1] || hero
  const stripMid = featuredProducts[2] || products[2] || hero
  const promoLeft = products[3] || stripLeft || hero
  const promoRight = products[4] || stripMid || hero
  const proofItems = products.slice(0, 4)

  const categoryCards = useMemo(() => {
    if (catalogLive && categories.length > 0) {
      return categories.slice(0, 4).map((cat) => {
        const matching = products.filter(
          (p) => p.categoryId === cat._id || p.category === cat.name
        )
        const sample = matching[0] || products[0]
        return {
          cat: cat.name,
          title: cat.name,
          product: sample,
          image: cat.image || sample?.image,
          count: matching.length,
        }
      })
    }
    const defaults = categoryNames.filter((c) => c !== 'All' && c !== 'New In').slice(0, 4)
    return defaults.map((name) => {
      const matching = products.filter((p) => p.category === name)
      return {
        cat: name,
        title: name,
        product: matching[0] || products[0],
        count: matching.length,
      }
    })
  }, [catalogLive, categories, categoryNames, products])

  const collectionCards = useMemo(() => {
    return categoryCards.slice(0, 5).map((card, idx) => ({
      cat: card.cat,
      label: card.title,
      product: products[idx] || card.product,
      featured: idx === 0,
    }))
  }, [categoryCards, products])

  if (catalogLoading && !catalogLive) {
    return <HomePageSkeleton />
  }

  return (
    <>
      <section className="hero-bento">
        <div className="hero">
          <div className="hero-copy">
            <div>
              <h1>
                {audience === 'men' ? (
                  <>Sharp Tailoring.<br />The Men&apos;s Doris Edit.</>
                ) : (
                  <>Unleash Your Style.<br />The Women&apos;s Doris Edit.</>
                )}
              </h1>
              <p>
                {audience === 'men'
                  ? 'Structured suits, breathable linen blazers, and crisp everyday essentials cut for modern polish.'
                  : 'Discover timeless suits and fluid dresses crafted with effortless silhouettes for everyday polish.'}
              </p>
              <Link to="/shop" className="cta-pair">
                <span className="btn">
                  {audience === 'men' ? 'Shop Men' : 'Shop Women'}
                </span>
                <span className="cta-circle" aria-hidden="true"><ArrowUpRight width={18} height={18} /></span>
              </Link>
            </div>

            <div className="hero-proof">
              <div>
                <strong>12,000+</strong>
                <p>
                  {audience === 'men'
                    ? 'Reviews from clients wearing our structured suits and tailored blazers.'
                    : 'Real reviews from happy clients wearing our tailored suits and evening pieces.'}
                </p>
              </div>
              <div className="avatars" aria-hidden="true">
                {proofItems.map((p) =>
                  p?.image ? <img key={p.id} src={p.image} alt="" /> : null
                )}
              </div>
            </div>
          </div>

          <div className="hero-art">
            <ProductArt product={hero} />
          </div>
        </div>

        <div className="hero-strip">
          {stripLeft && (
            <Link to={`/product/${stripLeft.id}`} className="strip-photo">
              <ProductArt product={stripLeft} />
            </Link>
          )}
          {stripMid && (
            <Link to={`/product/${stripMid.id}`} className="strip-photo">
              <ProductArt product={stripMid} />
            </Link>
          )}
          <div className="strip-cta">
            <h3>
              {audience === 'men' ? (
                <>Tailored looks<br />for every occasion</>
              ) : (
                <>Models wearing<br />full outfits</>
              )}
            </h3>
            <Link to="/shop" className="btn btn-sm">Explore more</Link>
          </div>
        </div>
      </section>

      <GiveawayBanner />

      {categoryCards.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>{audience === 'men' ? "Men's Categories" : "Women's Categories"}</h2>
            <Link to="/shop" className="link">Browse all</Link>
          </div>
          <div className="cat-grid">
            {categoryCards.map(({ cat, title, product, image, count }) => (
              <Link key={cat} to={`/shop?cat=${encodeURIComponent(cat)}`} className="cat-card">
                {image ? (
                  <img src={image} alt={title} loading="lazy" />
                ) : (
                  <ProductArt product={product} />
                )}
                <div className="cat-overlay">
                  <strong>{title}</strong>
                  <span>{count} {count === 1 ? 'item' : 'items'}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head centered">
          <div>
            <h2>{audience === 'men' ? "Men's Collection" : "Women's Collection"}</h2>
            <p className="muted">Recently added pieces from the new edit</p>
          </div>
        </div>
        <div className="chips centered" role="tablist">
          {categoryNames.map((c) => (
            <button key={c} role="tab" aria-selected={tab === c} className={`chip ${tab === c ? 'active' : ''}`} onClick={() => setTab(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="grid">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
          {list.length === 0 && (
            <p className="muted">
              No {audience === 'men' ? "men's" : "women's"} pieces added in this category yet.
            </p>
          )}
        </div>
      </section>

      <section className="promo">
        <div className="promo-media left"><ProductArt product={promoLeft} /></div>
        <div className="promo-copy">
          <span className="eyebrow">Season offer</span>
          <h2>Get 50% Off</h2>
          <p>
            {audience === 'men'
              ? 'On selected tailored suits and blazers from the men’s edit.'
              : 'On selected tailored pieces from the winter edit.'}
          </p>
          <Link to="/shop" className="cta-pair">
            <span className="btn">Shop Now</span>
            <span className="cta-circle" aria-hidden="true"><ArrowUpRight width={18} height={18} /></span>
          </Link>
        </div>
        <div className="promo-media right"><ProductArt product={promoRight} /></div>
      </section>

      {collectionCards.length > 0 && (
        <section className="section">
          <div className="section-head centered">
            <div>
              <h2>Featured {audience === 'men' ? "Men's" : "Women's"} Edits</h2>
              <p className="muted">Curated silhouettes across tailoring, dresses, and essentials</p>
            </div>
          </div>
          <div className="collections">
            {collectionCards.map(({ cat, label, product, featured }) => (
              <Link
                key={label}
                to={`/shop?cat=${encodeURIComponent(cat)}`}
                className={`collection ${featured ? 'featured' : ''}`}
              >
                <ProductArt product={product} />
                <div className="collection-bar">
                  <span className="collection-pill">{label}</span>
                  <span className="collection-arrow" aria-hidden="true"><ArrowUpRight width={16} height={16} /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
