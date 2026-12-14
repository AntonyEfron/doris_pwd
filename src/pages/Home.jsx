import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import ProductCard from '../components/ProductCard'
import ProductArt from '../components/ProductArt'
import GiveawayBanner from '../components/GiveawayBanner'
import HeroCarousel from '../components/HeroCarousel'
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
        ? "Doris Men's Collection — Tailored Suits & Blazers by Sabi Christy | Kaloor, Kochi"
        : "Doris — Women's Clothing Store & Designer Tailoring | Kaloor, Kochi",
    description:
      audience === 'men'
        ? "Shop Doris Men's Collection by Sabi Christy: structured suits, linen blazers & tailored essentials online or near JLN Metro Station, Kaloor, Kochi."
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
  const promoLeft = products[3] || featuredProducts[1] || hero
  const promoRight = products[4] || featuredProducts[2] || hero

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
      <HeroCarousel />

      <div className="atelier-strip" aria-label="Atelier highlights">
        <span className="atelier-strip-item">
          <i className="atelier-strip-dot" aria-hidden="true" />
          Curated by Sabi Christy
        </span>
        <span className="atelier-strip-item">
          <i className="atelier-strip-dot" aria-hidden="true" />
          12,000+ Tailored Looks
        </span>
        <span className="atelier-strip-item">
          <i className="atelier-strip-dot" aria-hidden="true" />
          Atelier: Kaloor, Kochi · Pan-India Delivery
        </span>
      </div>

      {categoryCards.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Explore</span>
              <h2>{audience === 'men' ? "Men's Categories" : "Women's Categories"}</h2>
            </div>
            <Link to="/shop" className="link">View all</Link>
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
                  <span>{count} {count === 1 ? 'piece' : 'pieces'} ↗</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head centered">
          <div>
            <span className="eyebrow">Curated Arrivals</span>
            <h2>{audience === 'men' ? "Men's Collection" : "Women's Collection"}</h2>
            <p className="muted">Recently added silhouettes crafted for effortless polish</p>
          </div>
        </div>
        <div className="chips centered" role="tablist">
          {categoryNames.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={tab === c}
              className={`chip ${tab === c ? 'active' : ''}`}
              onClick={() => setTab(c)}
            >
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

      <GiveawayBanner />

      <section className="promo">
        <div className="promo-media left"><ProductArt product={promoLeft} /></div>
        <div className="promo-copy">
          <span className="eyebrow">Season Offer</span>
          <h2>Up to 50% Off</h2>
          <p>
            {audience === 'men'
              ? 'On selected tailored suits and linen blazers from the men’s collection.'
              : 'On selected tailored suits and fluid silhouettes from the season drop.'}
          </p>
          <Link to="/shop" className="btn btn-sm btn-ivory">
            <span>Shop the Offer</span>
            <ArrowUpRight width={15} height={15} />
          </Link>
        </div>
        <div className="promo-media right"><ProductArt product={promoRight} /></div>
      </section>

      {collectionCards.length > 0 && (
        <section className="section">
          <div className="section-head centered">
            <div>
              <span className="eyebrow">Lookbook</span>
              <h2>Featured {audience === 'men' ? "Men's" : "Women's"} Drops</h2>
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
                  <span className="collection-arrow" aria-hidden="true">
                    <ArrowUpRight width={16} height={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
