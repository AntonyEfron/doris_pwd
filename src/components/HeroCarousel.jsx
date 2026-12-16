import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductArt from './ProductArt'
import { ArrowUpRight, ChevronLeft, ChevronRight } from './Icons'
import { useStore } from '../context/StoreContext'

const AUTOPLAY_MS = 5500

export default function HeroCarousel() {
  const { audience, products, heroBanners } = useStore()
  const trackRef = useRef(null)
  const slideRefs = useRef([])

  const [activeIndex, setActiveIndex] = useState(0)
  const [userInteracted, setUserInteracted] = useState(false)
  const [failedImages, setFailedImages] = useState({})

  const slides = useMemo(() => {
    const featured = products.filter((p) => p.isFeatured)
    const pool = featured.length >= 3 ? featured : products
    const p0 = pool[0] || products[0]
    const p1 = pool[1] || products[1] || p0
    const p2 = pool[2] || products[2] || p0
    const p3 = pool[3] || products[3] || p1 || p0

    const curated =
      audience === 'men'
        ? [
            {
              id: 'men-signature',
              kicker: "NEW SEASON · MEN'S DROP",
              titleTop: 'Sharp',
              titleItalic: 'Linen Tailoring',
              subtitle:
                'Structured suits and breathable silhouettes cut for modern polish.',
              ctaLabel: 'Shop Men',
              to: '/shop',
              secondaryLabel: 'Browse Suits',
              secondaryTo: '/shop?cat=Suits',
              image: '/images/carousel/men-linen.jpg',
              product: p0,
            },
            {
              id: 'men-noir',
              kicker: 'EVENING & FORMAL',
              titleTop: 'Noir',
              titleItalic: 'Structured Cuts',
              subtitle:
                'Precision-tailored jackets and trousers crafted for effortless presence.',
              ctaLabel: 'Explore Suits',
              to: '/shop?cat=Suits',
              secondaryLabel: 'All Pieces',
              secondaryTo: '/shop',
              image: '/images/carousel/men-noir.jpg',
              product: p1,
            },
            {
              id: 'men-atelier',
              kicker: 'ATELIER KOCHI · SABI CHRISTY',
              titleTop: 'Designer',
              titleItalic: 'Craftsmanship',
              subtitle:
                'Styled by film costume designer Sabi Christy in Kaloor, Kochi.',
              ctaLabel: 'View Blazers',
              to: '/shop?cat=Blazers',
              secondaryLabel: 'Track Order',
              secondaryTo: '/track',
              image: '/images/carousel/men-atelier.jpg',
              product: p2,
            },
          ]
        : [
            {
              id: 'women-signature',
              kicker: "NEW SEASON · WOMEN'S DROP",
              titleTop: 'Unleash Your',
              titleItalic: 'Signature Look',
              subtitle:
                'Timeless suits and fluid silhouettes crafted for everyday polish.',
              ctaLabel: 'Shop Women',
              to: '/shop',
              secondaryLabel: 'New Arrivals',
              secondaryTo: '/shop?cat=New%20In',
              image: '/images/carousel/women-signature.jpg',
              product: p0,
            },
            {
              id: 'women-dresses',
              kicker: 'FLUID DRAPE · EVENING',
              titleTop: 'Effortless',
              titleItalic: 'Asymmetry',
              subtitle:
                'Sculpted dresses designed to move with grace from day to dusk.',
              ctaLabel: 'Shop Dresses',
              to: '/shop?cat=Dresses',
              secondaryLabel: 'Explore All',
              secondaryTo: '/shop',
              image: '/images/carousel/women-dresses.jpg',
              product: p1,
            },
            {
              id: 'women-blazers',
              kicker: 'ATELIER KOCHI · SABI CHRISTY',
              titleTop: 'Artisanal',
              titleItalic: 'White Tailoring',
              subtitle:
                'Hand-finished blazers and studio pieces from our Kaloor atelier.',
              ctaLabel: 'Shop Blazers',
              to: '/shop?cat=Blazers',
              secondaryLabel: 'Suits',
              secondaryTo: '/shop?cat=Suits',
              image: '/images/carousel/women-blazers.jpg',
              product: p2,
            },
            {
              id: 'women-wrap',
              kicker: 'QUIET LUXURY · ESSENTIALS',
              titleTop: 'Modern',
              titleItalic: 'Ivory Drop',
              subtitle:
                'Crisp wrap tailoring and tonal separates for an elevated wardrobe.',
              ctaLabel: 'Shop This Look',
              to: p3 ? `/product/${p3.id}` : '/shop',
              secondaryLabel: 'Browse Shop',
              secondaryTo: '/shop',
              image: '/images/carousel/women-ivory.jpg',
              product: p3,
            },
          ]

    const validBanners = Array.isArray(heroBanners)
      ? heroBanners.filter((b) => b?.image && !/example\.com/i.test(b.image))
      : []

    if (validBanners.length > 0) {
      const apiSlides = validBanners.slice(0, 4).map((b, idx) => ({
        id: b._id || `banner-${idx}`,
        kicker: audience === 'men' ? "DORIS MEN'S COLLECTION" : "DORIS WOMEN'S COLLECTION",
        titleTop: b.title || 'The New',
        titleItalic: 'Collection',
        subtitle: 'Curated by film costume designer & stylist Sabi Christy.',
        ctaLabel: 'Explore Drop',
        to: b.link || '/shop',
        image: b.image,
        fallbackImage: curated[idx]?.image || '',
        product: pool[idx] || p0,
      }))
      return [...apiSlides, ...curated].slice(0, 4)
    }

    return curated
  }, [audience, products, heroBanners])

  useEffect(() => {
    setActiveIndex(0)
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' })
    }
  }, [audience])

  const goToSlide = useCallback(
    (idx, manual = true) => {
      if (manual) setUserInteracted(true)
      const total = slides.length
      if (!total) return
      const nextIdx = ((idx % total) + total) % total
      const node = slideRefs.current[nextIdx]
      if (node && trackRef.current) {
        trackRef.current.scrollTo({
          left: node.offsetLeft,
          behavior: 'smooth',
        })
      }
      setActiveIndex(nextIdx)
    },
    [slides.length]
  )

  useEffect(() => {
    const track = trackRef.current
    if (!track || slides.length <= 1) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number(entry.target.getAttribute('data-index'))
            if (!Number.isNaN(idx)) setActiveIndex(idx)
          }
        }
      },
      { root: track, threshold: 0.55 }
    )

    slideRefs.current.slice(0, slides.length).forEach((el) => {
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [slides.length, audience])

  useEffect(() => {
    if (userInteracted || slides.length <= 1) return
    const timer = setInterval(() => {
      goToSlide(activeIndex + 1, false)
    }, AUTOPLAY_MS)
    return () => clearInterval(timer)
  }, [activeIndex, goToSlide, slides.length, userInteracted])

  const stopAutoplay = () => {
    if (!userInteracted) setUserInteracted(true)
  }

  const counterText = `${String(activeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`

  return (
    <section
      className="hero-carousel-wrap"
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onTouchStart={stopAutoplay}
      onPointerDown={stopAutoplay}
    >
      <div className="hero-track" ref={trackRef}>
        {slides.map((slide, idx) => (
          <article
            key={slide.id}
            ref={(el) => {
              slideRefs.current[idx] = el
            }}
            data-index={idx}
            className={`hero-slide ${activeIndex === idx ? 'is-active' : ''}`}
            aria-roledescription="slide"
            aria-label={`${idx + 1} of ${slides.length}`}
          >
            <div className="hero-slide-media">
              {(() => {
                const imgSrc = failedImages[slide.id] ? slide.fallbackImage : slide.image
                if (imgSrc) {
                  return (
                    <img
                      src={imgSrc}
                      alt={slide.titleTop}
                      onError={() => {
                        if (!failedImages[slide.id]) {
                          setFailedImages((prev) => ({ ...prev, [slide.id]: true }))
                        }
                      }}
                    />
                  )
                }
                return <ProductArt product={slide.product} />
              })()}
            </div>
            <div className="hero-slide-scrim" aria-hidden="true" />
            <div className="hero-slide-content">
              <span className="hero-kicker">{slide.kicker}</span>
              <h1 className="hero-slide-title">
                {slide.titleTop}
                <br />
                <em>{slide.titleItalic}</em>
              </h1>
              <p className="hero-slide-sub">{slide.subtitle}</p>
              <div className="hero-slide-actions">
                <div className="hero-slide-links">
                  <Link to={slide.to} className="btn btn-sm btn-ivory">
                    <span>{slide.ctaLabel}</span>
                    <ArrowUpRight width={15} height={15} />
                  </Link>
                  {slide.secondaryLabel && slide.secondaryTo && (
                    <Link to={slide.secondaryTo} className="hero-secondary-link">
                      {slide.secondaryLabel}
                    </Link>
                  )}
                </div>
                <span className="hero-counter" aria-hidden="true">
                  {counterText}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="hero-arrow prev"
            aria-label="Previous slide"
            onClick={() => goToSlide(activeIndex - 1)}
          >
            <ChevronLeft width={20} height={20} />
          </button>
          <button
            type="button"
            className="hero-arrow next"
            aria-label="Next slide"
            onClick={() => goToSlide(activeIndex + 1)}
          >
            <ChevronRight width={20} height={20} />
          </button>

          <div className="hero-progress-bar" role="tablist" aria-label="Choose hero slide">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={activeIndex === idx}
                aria-label={`Go to slide ${idx + 1}`}
                className={`hero-progress-seg ${activeIndex === idx ? 'active' : ''} ${
                  activeIndex === idx && !userInteracted ? 'autoplaying' : ''
                }`}
                onClick={() => goToSlide(idx)}
              >
                <span />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
