const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const SearchIcon = (p) => (<svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>)
export const BagIcon = (p) => (<svg {...base} {...p}><path d="M6 8h12l1 12H5L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>)
export const HeartIcon = ({ filled, ...p }) => (<svg {...base} fill={filled ? 'currentColor' : 'none'} {...p}><path d="M12 20s-7-4.4-9-9.2C1.700 7.600 3.800 5 6.600 5c1.900 0 3.500 1 5.400 3 1.900-2 3.500-3 5.400-3 2.800 0 4.900 2.600 3.600 5.800-2 4.800-9 9.200-9 9.200Z" /></svg>)
export const HomeIcon = (p) => (<svg {...base} {...p}><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4v-9Z" /></svg>)
export const GridIcon = (p) => (<svg {...base} {...p}><rect x="4" y="4" width="7" height="7" rx="1.500" /><rect x="13" y="4" width="7" height="7" rx="1.500" /><rect x="4" y="13" width="7" height="7" rx="1.500" /><rect x="13" y="13" width="7" height="7" rx="1.500" /></svg>)
export const ArrowLeft = (p) => (<svg {...base} {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>)
export const ArrowUpRight = (p) => (<svg {...base} {...p}><path d="M7 17 17 7M8 7h9v9" /></svg>)
export const ShareIcon = (p) => (<svg {...base} {...p}><path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" /></svg>)
export const CloseIcon = (p) => (<svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>)
export const StarIcon = (p) => (<svg width="14" height="14" viewBox="0 0 24 24" fill="#f2a413" {...p}><path d="m12 2 3 6.600 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.200l1.400-7L2 9.400l7-.8L12 2Z" /></svg>)
export const MenuIcon = (p) => (<svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>)
