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

export const formatPrice = (price) =>
  Number(price || 0).toLocaleString('en-IN')

export const getDiscount = (mrp, offerPrice) => {
  const original = Number(mrp)
  const selling = Number(offerPrice)

  if (!original || original <= selling) return 0

  return Math.round(((original - selling) / original) * 100)
}
