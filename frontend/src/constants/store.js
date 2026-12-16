import { Capacitor } from '@capacitor/core'

export const getAuthRedirectUrl = (path) => {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  if (Capacitor.isNativePlatform()) {
    return `com.zentro.electronics://${cleanPath.slice(1)}`
  }
  return `${window.location.origin}${cleanPath}`
}

export const CATEGORIES = [
  'Computer Accessories',
  'Audio & Entertainment',
  'Mobile Accessories',
  'Storage & Memory',
  'Smart Devices',
  'Networking',
  'Monitors & Displays',
  'Gaming Accessories',
]

export const DEPARTMENTS = [
  {
    name: 'Computer Accessories',
    description: 'Keyboards, Mouse & Webcams',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600',
  },
  {
    name: 'Audio & Entertainment',
    description: 'Headphones & Speakers',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
  },
  {
    name: 'Mobile Accessories',
    description: 'Chargers, Cables & Power Banks',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600',
  },
  {
    name: 'Storage & Memory',
    description: 'Pen Drives, SSDs & Memory Cards',
    image: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600',
  },
  {
    name: 'Smart Devices',
    description: 'Smartwatches & Fitness Bands',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
  },
  {
    name: 'Networking',
    description: 'Routers, Hubs & Adapters',
    image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600',
  },
  {
    name: 'Monitors & Displays',
    description: 'Monitors & Gaming Displays',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600',
  },
  {
    name: 'Gaming Accessories',
    description: 'Gaming Mouse, Keyboards & More',
    image: 'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=600',
  },
]

export const SEASONAL_THEMES = {
  christmas: {
    id: 'christmas',
    label: 'Christmas Season',
    badge: 'Christmas Specials',
    imageUrl:
      'https://images.unsplash.com/photo-1482517967863-00e15c9b44be?auto=format&fit=crop&w=1600&q=80',
    overlayClass: 'from-[#172337]/85 via-[#5b1b1b]/65 to-[#123828]/85',
  },
  newYear: {
    id: 'new-year',
    label: 'New Year Season',
    badge: 'New Year Tech',
    imageUrl:
      'https://images.unsplash.com/photo-1467810563316-b5476525c0f9?auto=format&fit=crop&w=1600&q=80',
    overlayClass: 'from-[#172337]/85 via-blue-950/70 to-indigo-950/85',
  },
  winter: {
    id: 'winter',
    label: 'Winter Season',
    badge: 'Winter Tech Deals',
    imageUrl:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1600&q=80',
    overlayClass: 'from-slate-950/85 via-blue-950/70 to-slate-900/85',
  },
  spring: {
    id: 'spring',
    label: 'Spring Season',
    badge: 'Spring Refresh',
    imageUrl:
      'https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=1600&q=80',
    overlayClass: 'from-[#172337]/85 via-slate-900/65 to-pink-950/80',
  },
  summer: {
    id: 'summer',
    label: 'Summer Season',
    badge: 'Summer Gadgets',
    imageUrl:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80',
    overlayClass: 'from-[#172337]/85 via-blue-900/65 to-cyan-950/80',
  },
  festive: {
    id: 'festive',
    label: 'Festive Season',
    badge: 'Festive Lights Sale',
    imageUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1600&q=80',
    overlayClass: 'from-[#172337]/85 via-amber-950/65 to-slate-900/85',
  },
}

export const getLiveSeasonalTheme = (date = new Date()) => {
  const month = date.getMonth() // 0 = Jan ... 11 = Dec
  if (month === 11) return SEASONAL_THEMES.christmas
  if (month === 0) return SEASONAL_THEMES.newYear
  if (month === 1) return SEASONAL_THEMES.winter
  if (month >= 2 && month <= 4) return SEASONAL_THEMES.spring
  if (month >= 5 && month <= 7) return SEASONAL_THEMES.summer
  return SEASONAL_THEMES.festive
}

export const formatPrice = (price) =>
  Number(price || 0).toLocaleString('en-IN')

export const matchesProductSearch = (product, query) => {
  const tokens = (query || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) return true

  const haystack = [
    product?.name,
    product?.brand,
    product?.category,
    product?.description,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return tokens.every((token) => haystack.includes(token))
}

export const getDiscount = (mrp, offerPrice) => {
  const original = Number(mrp)
  const selling = Number(offerPrice)

  if (!original || original <= selling) return 0

  return Math.round(((original - selling) / original) * 100)
}
