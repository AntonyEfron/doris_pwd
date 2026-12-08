// Tonal placeholder artwork (silhouettes). Swap for real photography via product.image.
const light = (c) => ['#2b2927', '#33302d', '#1f1d1b', '#4a4642'].includes(c)

function Shape({ shape, fg, line }) {
  switch (shape) {
    case 'dress':
      return (
        <g fill={fg} stroke={line} strokeWidth="1">
          <path d="M82 40c6 14 14 22 18 22s12-8 18-22l6 3c-2 18-6 30-12 40l22 92c-14 8-36 12-52 12s-38-4-52-12l22-92c-6-10-10-22-12-40l6-3Z" />
          <circle cx="100" cy="30" r="14" fill={line} stroke="none" opacity=".35" />
        </g>
      )
    case 'blazer':
      return (
        <g fill={fg} stroke={line} strokeWidth="1">
          <circle cx="100" cy="30" r="14" fill={line} stroke="none" opacity=".35" />
          <path d="M66 52 90 46l10 38 10-38 24 6 14 30-8 110h-28l-4-70-8 4-8-4-4 70H60L52 82l14-30Z" />
          <path d="M90 46l10 38 10-38" fill="none" />
        </g>
      )
    case 'earring':
      return (
        <g fill={fg} stroke={line} strokeWidth="1.500">
          <path d="M80 50c0-10 8-18 18-18" fill="none" /><circle cx="80" cy="82" r="14" />
          <path d="M122 50c0-10-8-18-18-18" fill="none" /><circle cx="122" cy="82" r="14" />
          <path d="M80 50v18M122 50v18" fill="none" />
        </g>
      )
    case 'suit':
    default:
      return (
        <g fill={fg} stroke={line} strokeWidth="1">
          <circle cx="100" cy="30" r="14" fill={line} stroke="none" opacity=".35" />
          <path d="M66 52 90 46l10 40 10-40 24 6 12 34-10 28-12-6v90h-24l-6-92-6 92H78v-90l-12 6-10-28 10-34Z" />
          <path d="M90 46l10 40 10-40M100 86v30" fill="none" />
        </g>
      )
  }
}

export default function ProductArt({ product, className = '' }) {
  if (!product) return null
  if (product.image) return <img className={className} src={product.image} alt={product.name} loading="lazy" />
  const [a, b] = product.tone || ['#e9e3da', '#cfc6ba']
  const dark = light(a)
  const fg = dark ? '#d8d2ca' : '#fbf9f5'
  const line = dark ? '#8f877d' : '#b5ab9d'
  const id = `g-${product.id}`
  return (
    <svg className={className} viewBox="0 0 200 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label={product.name}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ddd6cd" />
          <stop offset="1" stopColor="#c9c0b4" />
        </linearGradient>
      </defs>
      <rect width="200" height="260" fill={`url(#${id})`} />
      <g transform="translate(0 6)">
        <Shape shape={product.shape} fg={product.shape === 'earring' ? '#f3eee6' : dark ? b : fg} line={line} />
      </g>
    </svg>
  )
}
