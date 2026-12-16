
import { useEffect, useMemo, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { QRCodeCanvas } from 'qrcode.react'

import logo from './assets/images/zentro_logo.png'
import SignUp from './pages/SignUp'
import SignIn from './pages/SignIn'
import ResetPassword from './pages/ResetPassword'
import CustomerDashboard from './pages/CustomerDashboard'
import AdminDashboard from './pages/AdminDashboard'
import Checkout from './pages/Checkout'
import MyOrders from './pages/MyOrders'
import AdminRoute from './components/AdminRoute'
import ProductImage from './components/ProductImage'
import StoreHeader from './components/StoreHeader'
import ProductCard from './components/ProductCard'
import CartDrawer from './components/CartDrawer'
import StoreFooter from './components/StoreFooter'
import { useStorefront } from './hooks/useStorefront'
import { addOrSetCartItemForDirectBuy } from './utils/cartActions'
import {
  DEPARTMENTS,
  formatPrice,
  getDiscount,
} from './constants/store'
import { supabase } from './supabaseClient'

import {
  Heart,
  ShoppingCart,
  ShoppingBag,
  Plus,
  Minus,
  X,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Package,
  Star,
  AlertCircle,
  Smartphone,
  Download,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from 'lucide-react'

const NoticeBanner = ({ notice, onClose }) => {
  if (!notice?.text) return null

  const styles =
    notice.type === 'error'
      ? 'bg-red-50 border-red-200 text-red-700'
      : notice.type === 'success'
        ? 'bg-green-50 border-green-200 text-green-700'
        : 'bg-blue-50 border-blue-100 text-blue-700'

  return (
    <div className={`${styles} border rounded-lg px-4 py-3 flex justify-between items-center gap-3`}>
      <p className="text-sm">{notice.text}</p>
      <button onClick={onClose} aria-label="Close notice">
        <X size={18} />
      </button>
    </div>
  )
}

/* =========================================================
   HOME PAGE
========================================================= */

function HomePage() {
  const navigate = useNavigate()
  const {
    products,
    loadingProducts,
    wishlistIds,
    currentUser,
    isAdmin,
    wishlistLoadingId,
    notice,
    showNotice,
    cartProducts,
    cartCount,
    cartTotal,
    hasInvalidCartStock,
    cartOpen,
    setCartOpen,
    cartLoading,
    cartActionId,
    buyActionId,
    reviewStatsByProduct,
    handleWishlist,
    handleAddToCart,
    handleBuyNow,
    updateCartQuantity,
    removeCartItem,
  } = useStorefront()

  const [searchTerm, setSearchTerm] = useState('')
  const [apkAvailable, setApkAvailable] = useState(false)

  const publicBaseUrl = (
    import.meta.env.VITE_PUBLIC_URL || window.location.origin
  ).replace(/\/$/, '')
  const qrTargetUrl = apkAvailable
    ? `${publicBaseUrl}/downloads/zentro-electronics.apk`
    : publicBaseUrl

  const handleDownloadQr = () => {
    const canvas = document.getElementById('zentro-qr-canvas')
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = 'zentro-qr-code.png'
    link.click()
  }

  const handleCopyMobileUrl = async () => {
    try {
      await navigator.clipboard.writeText(qrTargetUrl)
      showNotice('ZENTRO mobile link copied to clipboard!', 'success')
    } catch {
      showNotice(`Mobile link: ${qrTargetUrl}`, 'info')
    }
  }

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return

    let active = true
    fetch('/downloads/zentro-electronics.apk', { method: 'HEAD' })
      .then((res) => {
        const contentType = res.headers.get('content-type') || ''
        if (active && res.ok && !contentType.includes('text/html')) {
          setApkAvailable(true)
        }
      })
      .catch(() => {
        // APK not yet hosted
      })

    return () => {
      active = false
    }
  }, [])

  const filteredProducts = products.filter((product) => {
    const search = searchTerm.toLowerCase()

    return (
      product.name?.toLowerCase().includes(search) ||
      product.brand?.toLowerCase().includes(search) ||
      product.category?.toLowerCase().includes(search)
    )
  })

  return (
    <div className="min-h-screen bg-[#F1F3F6]">
      <StoreHeader
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        currentUser={currentUser}
        isAdmin={isAdmin}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* NOTICE */}
      {notice?.text && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <NoticeBanner notice={notice} onClose={() => showNotice('')} />
        </div>
      )}

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 pt-6">
        <div className="bg-gradient-to-r from-blue-700 to-blue-500 rounded-2xl overflow-hidden text-white p-8 md:p-14">
          <div className="max-w-xl">
            <p className="text-blue-100 font-semibold mb-3">
              WELCOME TO ZENTRO ELECTRONICS
            </p>
            <h1 className="text-3xl md:text-5xl font-bold leading-tight">
              Your World. Your Technology.
            </h1>
            <p className="text-blue-100 mt-4 text-base md:text-lg">
              Discover quality electronics and accessories for your everyday needs.
            </p>
            <button
              onClick={() => {
                document.getElementById('products')?.scrollIntoView({
                  behavior: 'smooth',
                })
              }}
              className="mt-7 bg-white text-blue-700 px-6 py-3 rounded-lg font-bold hover:bg-blue-50 transition"
            >
              Explore Products
              <ArrowRight className="inline ml-2" size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* DEPARTMENTS */}
      <section className="max-w-7xl mx-auto px-4 mt-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-2xl font-bold text-[#172337]">
            Shop by Department
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {DEPARTMENTS.map((department) => (
            <button
              key={department.name}
              onClick={() =>
                navigate(`/department/${encodeURIComponent(department.name)}`)
              }
              className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition text-left group"
            >
              <div className="h-32 md:h-40 overflow-hidden">
                <img
                  src={department.image}
                  alt={department.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
              </div>
              <div className="p-3">
                <h3 className="font-bold text-sm md:text-base text-[#172337]">
                  {department.name}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {department.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* PRODUCTS */}
      <section id="products" className="max-w-7xl mx-auto px-4 mt-12">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#172337]">
              {searchTerm ? 'Search Results' : 'Featured Products'}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Explore our latest electronics and accessories.
            </p>
          </div>

          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="text-sm text-blue-600 font-semibold"
            >
              Clear Search
            </button>
          )}
        </div>

        {loadingProducts ? (
          <div className="text-center py-16 text-gray-500">
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center">
            <Package size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="font-semibold text-gray-700">No products found</p>
            <p className="text-sm text-gray-500 mt-1">
              Try another search.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isSaved={wishlistIds.includes(product.id)}
                wishlistLoading={wishlistLoadingId === product.id}
                cartLoading={cartActionId === product.id}
                buyLoading={buyActionId === product.id}
                ratingStats={reviewStatsByProduct[product.id]}
                onToggleWishlist={handleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
              />
            ))}
          </div>
        )}
      </section>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cartLoading={cartLoading}
        cartProducts={cartProducts}
        cartCount={cartCount}
        cartTotal={cartTotal}
        hasInvalidCartStock={hasInvalidCartStock}
        cartActionId={cartActionId}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeCartItem}
      />

      {/* MOBILE APP QR DOWNLOAD SECTION */}
      {!Capacitor.isNativePlatform() && (
        <section id="mobile-qr" className="max-w-7xl mx-auto px-4 mt-14">
          <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border border-gray-100">
            <div className="max-w-xl text-center md:text-left">
              <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full mb-3">
                <Smartphone size={14} />
                ZENTRO MOBILE &amp; ANDROID APP
              </div>
              <h2 className="text-2xl font-bold text-[#172337]">
                Open &amp; Shop ZENTRO on Your Phone
              </h2>
              <p className="text-sm text-gray-600 mt-2">
                {apkAvailable
                  ? 'Scan the QR code with your phone camera to open in Chrome or tap Download APK to install the ZENTRO Electronics Android app.'
                  : 'Scan the QR code with your phone camera or Google Lens to open ZENTRO Electronics directly in mobile Chrome.'}
              </p>
              <p className="text-xs text-blue-700 font-mono bg-blue-50 inline-block px-3 py-1.5 rounded-lg mt-3 break-all">
                {qrTargetUrl}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-3">
                {apkAvailable && (
                  <a
                    href="/downloads/zentro-electronics.apk"
                    download="ZENTRO-Electronics.apk"
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg text-sm font-semibold transition"
                  >
                    <Download size={17} />
                    Download Android APK
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="inline-flex items-center gap-2 bg-[#172337] hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition"
                >
                  <Download size={16} />
                  Download QR Code
                </button>

                <button
                  type="button"
                  onClick={handleCopyMobileUrl}
                  className="inline-flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-lg text-sm font-semibold transition"
                >
                  Copy Mobile Link
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center bg-[#F1F3F6] p-4 rounded-2xl border border-gray-200 shrink-0">
              <div className="bg-white p-3 rounded-xl shadow-xs">
                <QRCodeCanvas
                  id="zentro-qr-canvas"
                  value={qrTargetUrl}
                  size={156}
                  level="M"
                  includeMargin
                />
              </div>
              <p className="text-xs font-semibold text-[#172337] mt-3">
                {apkAvailable ? 'Scan to Download APK' : 'Scan to Open in Mobile Chrome'}
              </p>
            </div>
          </div>
        </section>
      )}

      <StoreFooter />
    </div>
  )
}

/* =========================================================
   DEPARTMENT PRODUCTS PAGE
========================================================= */

const PRICE_RANGE_OPTIONS = [
  { id: 'all', label: 'All Prices', min: null, max: null },
  { id: 'under-2000', label: 'Under ₹2,000', min: null, max: 1999 },
  { id: '2000-10000', label: '₹2,000 – ₹10,000', min: 2000, max: 10000 },
  { id: '10000-25000', label: '₹10,000 – ₹25,000', min: 10000, max: 25000 },
  { id: 'above-25000', label: 'Above ₹25,000', min: 25001, max: null },
]

function DepartmentPage() {
  const { category } = useParams()
  const decodedCategory = decodeURIComponent(category || '')
  return <DepartmentPageContent key={decodedCategory} decodedCategory={decodedCategory} />
}

function DepartmentPageContent({ decodedCategory }) {
  const navigate = useNavigate()

  const {
    products,
    loadingProducts,
    wishlistIds,
    currentUser,
    isAdmin,
    wishlistLoadingId,
    notice,
    showNotice,
    cartProducts,
    cartCount,
    cartTotal,
    hasInvalidCartStock,
    cartOpen,
    setCartOpen,
    cartLoading,
    cartActionId,
    buyActionId,
    reviewStatsByProduct,
    handleWishlist,
    handleAddToCart,
    handleBuyNow,
    updateCartQuantity,
    removeCartItem,
  } = useStorefront()

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedBrands, setSelectedBrands] = useState([])
  const [priceRange, setPriceRange] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minDiscount, setMinDiscount] = useState(0)
  const [minRating, setMinRating] = useState(0)
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortBy, setSortBy] = useState('featured')
  const [showMobileFilters, setShowMobileFilters] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [decodedCategory])

  const departmentInfo = DEPARTMENTS.find(
    (dept) => dept.name.toLowerCase() === decodedCategory.toLowerCase()
  )

  const categoryProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.category?.toLowerCase() === decodedCategory.toLowerCase()
      ),
    [products, decodedCategory]
  )

  const brandOptions = useMemo(() => {
    const counts = new Map()
    for (const product of categoryProducts) {
      const brandName = (product.brand || 'ZENTRO').trim()
      counts.set(brandName, (counts.get(brandName) || 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }))
  }, [categoryProducts])

  const toggleBrand = (brandName) => {
    setSelectedBrands((prev) =>
      prev.includes(brandName)
        ? prev.filter((item) => item !== brandName)
        : [...prev, brandName]
    )
  }

  const handleSelectPricePreset = (presetId) => {
    setPriceRange(presetId)
    setMinPrice('')
    setMaxPrice('')
  }

  const handleCustomPriceChange = (type, value) => {
    setPriceRange('custom')
    if (type === 'min') setMinPrice(value)
    else setMaxPrice(value)
  }

  const clearAllFilters = () => {
    setSearchTerm('')
    setSelectedBrands([])
    setPriceRange('all')
    setMinPrice('')
    setMaxPrice('')
    setMinDiscount(0)
    setMinRating(0)
    setInStockOnly(false)
    setSortBy('featured')
  }

  const hasCustomPrice = minPrice.trim() !== '' || maxPrice.trim() !== ''
  const activeFilterCount =
    selectedBrands.length +
    (priceRange !== 'all' || hasCustomPrice ? 1 : 0) +
    (minDiscount > 0 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0)

  const departmentProducts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()
    const preset = PRICE_RANGE_OPTIONS.find((opt) => opt.id === priceRange)
    const effectiveMin =
      minPrice.trim() !== '' ? Number(minPrice) : (preset?.min ?? null)
    const effectiveMax =
      maxPrice.trim() !== '' ? Number(maxPrice) : (preset?.max ?? null)

    const filtered = categoryProducts.filter((product) => {
      if (search) {
        const matchesSearch =
          product.name?.toLowerCase().includes(search) ||
          product.brand?.toLowerCase().includes(search)
        if (!matchesSearch) return false
      }

      if (selectedBrands.length > 0) {
        const brandName = (product.brand || 'ZENTRO').trim()
        if (!selectedBrands.includes(brandName)) return false
      }

      const offerPrice = Number(product.offer_price || 0)
      if (effectiveMin !== null && !Number.isNaN(effectiveMin) && offerPrice < effectiveMin) {
        return false
      }
      if (effectiveMax !== null && !Number.isNaN(effectiveMax) && offerPrice > effectiveMax) {
        return false
      }

      if (minDiscount > 0 && getDiscount(product.mrp, product.offer_price) < minDiscount) {
        return false
      }

      if (minRating > 0) {
        const rating = reviewStatsByProduct[product.id]?.avg || 0
        if (rating < minRating) return false
      }

      if (inStockOnly && Number(product.stock || 0) <= 0) {
        return false
      }

      return true
    })

    if (sortBy === 'price-asc') {
      return [...filtered].sort(
        (a, b) => Number(a.offer_price || 0) - Number(b.offer_price || 0)
      )
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort(
        (a, b) => Number(b.offer_price || 0) - Number(a.offer_price || 0)
      )
    }
    if (sortBy === 'discount-desc') {
      return [...filtered].sort(
        (a, b) =>
          getDiscount(b.mrp, b.offer_price) - getDiscount(a.mrp, a.offer_price)
      )
    }
    if (sortBy === 'rating-desc') {
      return [...filtered].sort(
        (a, b) =>
          (reviewStatsByProduct[b.id]?.avg || 0) -
          (reviewStatsByProduct[a.id]?.avg || 0)
      )
    }
    return filtered
  }, [
    categoryProducts,
    searchTerm,
    selectedBrands,
    priceRange,
    minPrice,
    maxPrice,
    minDiscount,
    minRating,
    inStockOnly,
    sortBy,
    reviewStatsByProduct,
  ])

  const renderFiltersPanel = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-base text-[#172337] flex items-center gap-2">
          <SlidersHorizontal size={17} className="text-blue-600" />
          Filter Products
        </h2>
        {(activeFilterCount > 0 || searchTerm) && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Reset All
          </button>
        )}
      </div>

      {/* Category Switcher */}
      <div className="border-t border-gray-100 pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
          Category
        </p>
        <select
          aria-label="Filter by Category"
          value={departmentInfo?.name || decodedCategory}
          onChange={(e) =>
            navigate(`/department/${encodeURIComponent(e.target.value)}`)
          }
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-[#172337] bg-white focus:outline-none focus:border-blue-600"
        >
          {DEPARTMENTS.map((dept) => (
            <option key={dept.name} value={dept.name}>
              {dept.name}
            </option>
          ))}
        </select>
      </div>

      {/* Brand Filter */}
      <div className="border-t border-gray-100 pt-4">
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Brand
          </p>
          {selectedBrands.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedBrands([])}
              className="text-xs text-blue-600 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        {brandOptions.length === 0 ? (
          <p className="text-xs text-gray-400">No brands available</p>
        ) : (
          <div className="space-y-2">
            {brandOptions.map(({ name, count }) => (
              <label
                key={name}
                className="flex items-center justify-between gap-2 text-sm text-gray-700 cursor-pointer hover:text-[#172337]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(name)}
                    onChange={() => toggleBrand(name)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="truncate">{name}</span>
                </span>
                <span className="text-xs text-gray-400">({count})</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Price Range Filter */}
      <div className="border-t border-gray-100 pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
          Price Range
        </p>
        <div className="space-y-2">
          {PRICE_RANGE_OPTIONS.map((option) => (
            <label
              key={option.id}
              className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:text-[#172337]"
            >
              <input
                type="radio"
                name="department-price-range"
                checked={priceRange === option.id && !hasCustomPrice}
                onChange={() => handleSelectPricePreset(option.id)}
                className="border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <div>
            <label className="block text-[11px] text-gray-500 mb-1">
              Min ₹
            </label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={minPrice}
              onChange={(e) => handleCustomPriceChange('min', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-[11px] text-gray-500 mb-1">
              Max ₹
            </label>
            <input
              type="number"
              min="0"
              placeholder="Any"
              value={maxPrice}
              onChange={(e) => handleCustomPriceChange('max', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Discount Filter */}
      <div className="border-t border-gray-100 pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
          Discount
        </p>
        <select
          aria-label="Filter by Discount"
          value={minDiscount}
          onChange={(e) => setMinDiscount(Number(e.target.value))}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-[#172337] bg-white focus:outline-none focus:border-blue-600"
        >
          <option value={0}>Any Discount</option>
          <option value={10}>10% off or more</option>
          <option value={20}>20% off or more</option>
          <option value={30}>30% off or more</option>
        </select>
      </div>

      {/* Customer Rating Filter */}
      <div className="border-t border-gray-100 pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
          Customer Rating
        </p>
        <select
          aria-label="Filter by Customer Rating"
          value={minRating}
          onChange={(e) => setMinRating(Number(e.target.value))}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-[#172337] bg-white focus:outline-none focus:border-blue-600"
        >
          <option value={0}>All Ratings</option>
          <option value={4}>4★ &amp; above</option>
          <option value={3}>3★ &amp; above</option>
        </select>
      </div>

      {/* Availability Filter */}
      <div className="border-t border-gray-100 pt-4">
        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>In Stock Only</span>
        </label>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F1F3F6] flex flex-col">
      <StoreHeader
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={`Search in ${decodedCategory}...`}
        activeCategory={departmentInfo?.name || decodedCategory}
        currentUser={currentUser}
        isAdmin={isAdmin}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {notice?.text && (
        <div className="max-w-7xl mx-auto w-full px-4 pt-4">
          <NoticeBanner notice={notice} onClose={() => showNotice('')} />
        </div>
      )}

      <main className="max-w-7xl mx-auto w-full px-4 pt-6 flex-1">
        <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm text-blue-600 font-semibold hover:underline mb-3"
            >
              <ArrowLeft size={16} />
              Back to Home
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#172337]">
              {departmentInfo?.name || decodedCategory}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {departmentInfo?.description ||
                'Explore products in this department.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm font-semibold text-blue-700 bg-blue-50 px-4 py-2 rounded-lg">
              {loadingProducts
                ? 'Loading...'
                : `${departmentProducts.length} of ${categoryProducts.length} ${
                    categoryProducts.length === 1 ? 'product' : 'products'
                  }`}
            </div>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-[#172337] bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount-desc">Highest Discount</option>
              <option value="rating-desc">Top Rated</option>
            </select>

            <button
              type="button"
              onClick={() => setShowMobileFilters((prev) => !prev)}
              className="lg:hidden inline-flex items-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 text-[#172337] px-3.5 py-2 rounded-lg text-sm font-semibold"
            >
              <SlidersHorizontal size={16} className="text-blue-600" />
              Filters
              {activeFilterCount > 0 && (
                <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Active filter chips */}
        {(activeFilterCount > 0 || searchTerm) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-xs font-medium text-gray-700 px-3 py-1.5 rounded-full hover:bg-gray-50"
              >
                Search: &ldquo;{searchTerm}&rdquo;
                <X size={13} />
              </button>
            )}
            {selectedBrands.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => toggleBrand(brand)}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-xs font-medium text-blue-700 px-3 py-1.5 rounded-full hover:bg-blue-100"
              >
                Brand: {brand}
                <X size={13} />
              </button>
            ))}
            {(priceRange !== 'all' || hasCustomPrice) && (
              <button
                type="button"
                onClick={() => handleSelectPricePreset('all')}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-xs font-medium text-blue-700 px-3 py-1.5 rounded-full hover:bg-blue-100"
              >
                Price:{' '}
                {hasCustomPrice
                  ? `₹${minPrice || 0} – ${maxPrice ? `₹${maxPrice}` : 'Any'}`
                  : PRICE_RANGE_OPTIONS.find((opt) => opt.id === priceRange)?.label}
                <X size={13} />
              </button>
            )}
            {minDiscount > 0 && (
              <button
                type="button"
                onClick={() => setMinDiscount(0)}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-xs font-medium text-blue-700 px-3 py-1.5 rounded-full hover:bg-blue-100"
              >
                {minDiscount}%+ Off
                <X size={13} />
              </button>
            )}
            {minRating > 0 && (
              <button
                type="button"
                onClick={() => setMinRating(0)}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-xs font-medium text-blue-700 px-3 py-1.5 rounded-full hover:bg-blue-100"
              >
                {minRating}★ &amp; above
                <X size={13} />
              </button>
            )}
            {inStockOnly && (
              <button
                type="button"
                onClick={() => setInStockOnly(false)}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-xs font-medium text-blue-700 px-3 py-1.5 rounded-full hover:bg-blue-100"
              >
                In Stock Only
                <X size={13} />
              </button>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-blue-600 hover:underline ml-1"
            >
              Clear All Filters
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-col lg:flex-row gap-6 items-start">
          {/* Mobile collapsible filter drawer */}
          {showMobileFilters && (
            <aside className="w-full lg:hidden bg-white rounded-2xl shadow-sm p-5 border border-gray-100">
              {renderFiltersPanel()}
            </aside>
          )}

          {/* Desktop sticky filter sidebar */}
          <aside className="hidden lg:block w-72 shrink-0 bg-white rounded-2xl shadow-sm p-5 border border-gray-100 sticky top-24">
            {renderFiltersPanel()}
          </aside>

          <section className="flex-1 w-full min-w-0">
            {loadingProducts ? (
              <div className="text-center py-16 text-gray-500">
                Loading products...
              </div>
            ) : departmentProducts.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center">
                <Package size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="font-semibold text-gray-700">
                  No products found in {decodedCategory}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {activeFilterCount > 0 || searchTerm
                    ? 'Try adjusting or clearing your active filters.'
                    : 'Check back soon or explore other departments.'}
                </p>
                {activeFilterCount > 0 || searchTerm ? (
                  <button
                    onClick={clearAllFilters}
                    className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-semibold"
                  >
                    Clear All Filters
                  </button>
                ) : (
                  <Link
                    to="/"
                    className="inline-block mt-4 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-semibold"
                  >
                    Browse All Departments
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {departmentProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isSaved={wishlistIds.includes(product.id)}
                    wishlistLoading={wishlistLoadingId === product.id}
                    cartLoading={cartActionId === product.id}
                    buyLoading={buyActionId === product.id}
                    ratingStats={reviewStatsByProduct[product.id]}
                    onToggleWishlist={handleWishlist}
                    onAddToCart={handleAddToCart}
                    onBuyNow={handleBuyNow}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cartLoading={cartLoading}
        cartProducts={cartProducts}
        cartCount={cartCount}
        cartTotal={cartTotal}
        hasInvalidCartStock={hasInvalidCartStock}
        cartActionId={cartActionId}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeCartItem}
      />

      <StoreFooter />
    </div>
  )
}

/* =========================================================
   PRODUCT DETAILS PAGE
========================================================= */

function ProductDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [currentUser, setCurrentUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [buyLoading, setBuyLoading] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [notice, setNotice] = useState(null)

  // Product review states
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(true)

  const showNotice = (text, type = 'info') => {
    setNotice(text ? { text, type } : null)
  }

  useEffect(() => {
    let mounted = true

    const loadProduct = async () => {
      setLoading(true)
      setReviewsLoading(true)
      setReviews([])
      showNotice('')

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single()

      if (!mounted) return

      if (error) {
        showNotice(error.message, 'error')
        setProduct(null)
      } else {
        setProduct(data)
      }

      // Load customer reviews for this product
      const { data: reviewData, error: reviewError } = await supabase
        .from('reviews')
        .select('id, user_id, rating, review_text, created_at')
        .eq('product_id', id)
        .order('created_at', { ascending: false })

      if (!mounted) return

      if (reviewError) {
        console.error('Unable to load reviews:', reviewError.message)
        setReviews([])
      } else {
        setReviews(reviewData || [])
      }

      setReviewsLoading(false)

      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user || null

      if (!mounted) return
      setCurrentUser(user)

      if (user) {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle()

        const adminUser = roleData?.role === 'admin'
        if (mounted) setIsAdmin(adminUser)

        if (adminUser) {
          if (mounted) setIsSaved(false)
        } else {
          const { data: wishlistData } = await supabase
            .from('wishlist')
            .select('product_id')
            .eq('user_id', user.id)
            .eq('product_id', id)
            .maybeSingle()

          if (mounted) setIsSaved(Boolean(wishlistData))
        }
      } else {
        setIsAdmin(false)
        setIsSaved(false)
      }

      if (mounted) setLoading(false)
    }

    loadProduct()

    return () => {
      mounted = false
    }
  }, [id])

  // Calculate average rating
  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce(
            (total, review) => total + Number(review.rating),
            0
          ) / reviews.length
        ).toFixed(1)
      : '0.0'

  const handleAddToCart = async () => {
    if (!currentUser) {
      navigate('/signin')
      return
    }

    if (isAdmin) {
      showNotice(
        'Signed in as Admin — customer cart is disabled in admin mode.',
        'info'
      )
      return
    }

    if (!product || Number(product.stock) < quantity) {
      showNotice('Requested quantity is not available.', 'error')
      return
    }

    setActionLoading(true)
    showNotice('')

    const { data: existingItem, error: findError } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', currentUser.id)
      .eq('product_id', product.id)
      .maybeSingle()

    if (findError) {
      showNotice(findError.message, 'error')
      setActionLoading(false)
      return
    }

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity

      if (newQuantity > Number(product.stock)) {
        showNotice('You have reached the available stock limit.', 'error')
        setActionLoading(false)
        return
      }

      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: newQuantity })
        .eq('id', existingItem.id)
        .eq('user_id', currentUser.id)

      if (error) {
        showNotice(error.message, 'error')
      } else {
        showNotice('Product quantity updated in cart!', 'success')
      }
    } else {
      const { error } = await supabase
        .from('cart_items')
        .insert({
          user_id: currentUser.id,
          product_id: product.id,
          quantity,
        })

      if (error) {
        showNotice(error.message, 'error')
      } else {
        showNotice('Product added to your cart!', 'success')
      }
    }

    setActionLoading(false)
  }

  const handleBuyNow = async () => {
    if (!currentUser) {
      navigate('/signin')
      return
    }

    if (isAdmin) {
      showNotice(
        'Signed in as Admin — customer checkout is disabled in admin mode.',
        'info'
      )
      return
    }

    if (!product || Number(product.stock) < quantity) {
      showNotice('Requested quantity is not available.', 'error')
      return
    }

    setBuyLoading(true)
    showNotice('')

    const result = await addOrSetCartItemForDirectBuy({
      userId: currentUser.id,
      product,
      quantity,
      mode: 'details',
    })

    setBuyLoading(false)

    if (result.error) {
      showNotice(result.error, 'error')
      return
    }

    navigate(`/checkout?direct=${encodeURIComponent(product.id)}`)
  }

  const handleWishlist = async () => {
    if (!currentUser) {
      navigate('/signin')
      return
    }

    if (isAdmin) {
      showNotice(
        'Signed in as Admin — customer wishlist is disabled in admin mode.',
        'info'
      )
      return
    }

    setActionLoading(true)
    showNotice('')

    if (isSaved) {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('product_id', product.id)

      if (error) {
        showNotice(error.message, 'error')
      } else {
        setIsSaved(false)
        showNotice('Product removed from wishlist.', 'info')
      }
    } else {
      const { error } = await supabase
        .from('wishlist')
        .insert({
          user_id: currentUser.id,
          product_id: product.id,
        })

      if (error) {
        showNotice(error.message, 'error')
      } else {
        setIsSaved(true)
        showNotice('Product added to wishlist!', 'success')
      }
    }

    setActionLoading(false)
  }

  const increaseQuantity = () => {
    if (quantity < Number(product?.stock || 0)) {
      setQuantity((previous) => previous + 1)
    }
  }

  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity((previous) => previous - 1)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading product...
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#F1F3F6] flex flex-col items-center justify-center gap-4 p-4 text-center">
        <Package size={48} className="text-gray-300" />
        <h2 className="text-xl font-bold text-[#172337]">Product not found</h2>
        {notice?.text && (
          <p className="text-sm text-red-600 max-w-md">{notice.text}</p>
        )}
        <Link to="/" className="text-blue-600 font-semibold hover:underline">
          Back to Shopping
        </Link>
      </div>
    )
  }

  const stock = Number(product.stock || 0)
  const discount = getDiscount(product.mrp, product.offer_price)
  const description =
    product.description ||
    `${product.name} from ${product.brand || 'ZENTRO'}. Check product availability and pricing before placing your order.`

  return (
    <div className="min-h-screen bg-[#F1F3F6]">
      {/* HEADER */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <Link to="/">
            <img src={logo} alt="ZENTRO" className="h-12 w-auto object-contain" />
          </Link>

          <div className="flex items-center gap-4">
            {isAdmin ? (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-sm font-semibold"
              >
                <ShieldCheck size={16} />
                Admin Panel
              </Link>
            ) : (
              <Link
                to={currentUser ? '/checkout' : '/signin'}
                className="hidden sm:inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-blue-600 font-medium"
              >
                <ShoppingCart size={17} />
                Checkout
              </Link>
            )}
            <Link
              to="/"
              className="flex items-center gap-2 text-blue-600 font-semibold text-sm sm:text-base"
            >
              <ArrowLeft size={18} />
              Continue Shopping
            </Link>
          </div>
        </div>
      </header>

      {notice?.text && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <NoticeBanner notice={notice} onClose={() => setNotice(null)} />
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-8">
        <section className="bg-white rounded-2xl shadow-sm p-5 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            <div className="bg-gray-50 rounded-xl min-h-80 flex items-center justify-center p-8">
              <ProductImage
                src={product.image_url}
                alt={product.name}
                className="max-h-80 max-w-full object-contain"
                iconSize={56}
              />
            </div>

            <div>
              <p className="text-sm text-gray-500 font-medium">
                {product.brand || 'ZENTRO'}
              </p>

              <h1 className="text-2xl md:text-3xl font-bold text-[#172337] mt-2">
                {product.name}
              </h1>

              {/* AVERAGE PRODUCT RATING */}
              <div className="flex items-center flex-wrap gap-2 mt-3">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={18}
                      className={
                        star <= Math.round(Number(averageRating))
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }
                    />
                  ))}
                </div>

                <span className="text-sm font-bold text-[#172337]">
                  {averageRating}
                </span>

                <span className="text-sm text-gray-500">
                  ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                </span>
              </div>

              <p className="text-sm text-gray-500 mt-3">
                Category: {product.category || 'Electronics'}
              </p>

              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <span className="text-3xl font-bold text-[#172337]">
                  ₹{formatPrice(product.offer_price)}
                </span>

                {Number(product.mrp) > Number(product.offer_price) && (
                  <span className="text-lg text-gray-400 line-through">
                    ₹{formatPrice(product.mrp)}
                  </span>
                )}

                {discount > 0 && (
                  <span className="bg-green-100 text-green-700 text-sm font-bold px-3 py-1 rounded-full">
                    {discount}% OFF
                  </span>
                )}
              </div>

              {Number(product.mrp) > Number(product.offer_price) && (
                <p className="text-sm text-green-700 font-medium mt-2">
                  You save ₹{formatPrice(
                    Number(product.mrp) - Number(product.offer_price)
                  )}
                </p>
              )}

              <p className="text-xs text-gray-400 mt-2">
                Price displayed in Indian Rupees (INR).
              </p>

              <div className="border-t border-gray-100 my-6" />

              <div className="flex items-center gap-3">
                {stock > 0 ? (
                  <>
                    <CheckCircle size={21} className="text-green-600" />
                    <div>
                      <p className="font-semibold text-green-700">In Stock</p>
                      <p className="text-sm text-gray-500">
                        {stock} unit(s) available
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <X size={21} className="text-red-600" />
                    <div>
                      <p className="font-semibold text-red-600">Out of Stock</p>
                      <p className="text-sm text-gray-500">
                        This product is currently unavailable.
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-7">
                <p className="text-sm font-semibold text-[#172337] mb-3">
                  Select Quantity
                </p>

                <div className="flex items-center gap-4">
                  <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                    <button
                      onClick={decreaseQuantity}
                      disabled={quantity <= 1 || stock < 1}
                      className="p-3 hover:bg-gray-100 disabled:opacity-40"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={17} />
                    </button>

                    <span className="w-12 text-center font-bold text-[#172337]">
                      {quantity}
                    </span>

                    <button
                      onClick={increaseQuantity}
                      disabled={quantity >= stock || stock < 1}
                      className="p-3 hover:bg-gray-100 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus size={17} />
                    </button>
                  </div>

                  <span className="text-xs text-gray-500">
                    {stock > 0
                      ? `Maximum ${stock} unit(s)`
                      : 'Currently unavailable'}
                  </span>
                </div>
              </div>

              <div className="bg-blue-50 rounded-lg p-4 mt-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Total for {quantity} item(s)
                  </span>

                  <span className="text-xl font-bold text-blue-700">
                    ₹{formatPrice(Number(product.offer_price) * quantity)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                <button
                  onClick={handleAddToCart}
                  disabled={actionLoading || buyLoading || stock < 1}
                  className="bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-5 rounded-lg font-bold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart size={19} />
                  {actionLoading ? 'Please wait...' : 'Add to Cart'}
                </button>

                <button
                  onClick={handleWishlist}
                  disabled={actionLoading || buyLoading}
                  className={`py-3.5 px-5 rounded-lg font-bold flex items-center justify-center gap-2 border transition disabled:opacity-50 ${
                    isSaved
                      ? 'bg-pink-50 border-pink-200 text-pink-600'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Heart
                    size={19}
                    className={isSaved ? 'fill-pink-600' : ''}
                  />
                  {isSaved ? 'Saved to Wishlist' : 'Add to Wishlist'}
                </button>
              </div>

              <button
                onClick={handleBuyNow}
                disabled={buyLoading || actionLoading || stock < 1}
                className="w-full mt-3 bg-[#172337] hover:bg-slate-800 text-white py-3.5 px-5 rounded-lg font-bold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Zap size={19} className="text-yellow-400" />
                {buyLoading
                  ? 'Starting Checkout...'
                  : stock < 1
                    ? 'Out of Stock'
                    : `Buy Now · ₹${formatPrice(Number(product.offer_price) * quantity)}`}
              </button>

              <div className="border-t border-gray-100 mt-7 pt-6 space-y-4">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Package size={20} className="text-blue-600" />
                  <span>Stock availability shown above</span>
                </div>

                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <ShoppingBag size={20} className="text-blue-600" />
                  <span>Convenient online shopping with ZENTRO</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRODUCT DESCRIPTION */}
        <section className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 mt-7">
          <h2 className="text-xl font-bold text-[#172337]">
            Product Description
          </h2>

          <div className="border-t border-gray-100 my-5" />

          <p className="text-gray-600 leading-7 whitespace-pre-line">
            {description}
          </p>
        </section>

        {/* PRODUCT INFORMATION */}
        <section className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 mt-7">
          <h2 className="text-xl font-bold text-[#172337]">
            Product Information
          </h2>

          <div className="border-t border-gray-100 my-5" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <p className="text-xs text-gray-400 uppercase">Product Name</p>
              <p className="font-semibold text-[#172337] mt-1">
                {product.name}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-400 uppercase">Brand</p>
              <p className="font-semibold text-[#172337] mt-1">
                {product.brand || 'Not specified'}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-400 uppercase">Category</p>
              <p className="font-semibold text-[#172337] mt-1">
                {product.category || 'Not specified'}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-400 uppercase">Availability</p>
              <p className={`font-semibold mt-1 ${
                stock > 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {stock > 0 ? 'In Stock' : 'Out of Stock'}
              </p>
            </div>
          </div>
        </section>

        {/* CUSTOMER REVIEWS */}
        <section className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 mt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#172337]">
                Customer Reviews
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Ratings and feedback from our customers.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Star size={22} className="fill-yellow-400 text-yellow-400" />
              <span className="text-2xl font-bold text-[#172337]">
                {averageRating}
              </span>
              <span className="text-sm text-gray-500">
                / 5
              </span>
            </div>
          </div>

          <div className="border-t border-gray-100 my-5" />

          {reviewsLoading ? (
            <div className="text-center py-8 text-gray-500">
              Loading customer reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-10">
              <Star size={40} className="mx-auto text-gray-300 mb-3" />
              <h3 className="font-semibold text-gray-700">
                No reviews yet
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Be the first customer to review this product!
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="border-b border-gray-100 pb-5 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#172337]">
                        Customer
                      </p>

                      <div className="flex items-center gap-0.5 mt-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={16}
                            className={
                              star <= Number(review.rating)
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-300'
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <span className="text-xs text-gray-400">
                      {review.created_at
                        ? new Date(review.created_at).toLocaleDateString(
                            'en-IN',
                            {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            }
                          )
                        : ''}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 leading-6 mt-3 whitespace-pre-line">
                    {review.review_text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="text-center mt-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-800"
          >
            <ArrowLeft size={18} />
            Back to Shopping
          </Link>
        </div>
      </main>

      <footer className="bg-[#172337] text-white mt-12 py-7">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="font-semibold">ZENTRO Electronics</p>
          <p className="text-xs text-gray-400 mt-2">
            Your World. Your Technology.
          </p>
          <p className="text-xs text-gray-500 mt-3">
            © {new Date().getFullYear()} ZENTRO Electronics. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}

/* =========================================================
   PROTECTED ROUTE
========================================================= */

function ProtectedRoute({ children }) {
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const checkSessionRole = async (activeSession) => {
      if (!activeSession?.user) {
        if (mounted) {
          setSession(null)
          setIsAdmin(false)
          setLoading(false)
        }
        return
      }

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', activeSession.user.id)
        .maybeSingle()

      if (mounted) {
        setSession(activeSession)
        setIsAdmin(roleData?.role === 'admin')
        setLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (mounted) {
        checkSessionRole(error ? null : data.session)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        checkSessionRole(newSession)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Checking your account...
      </div>
    )
  }

  if (!session) return <Navigate to="/signin" replace />

  if (isAdmin) return <Navigate to="/admin" replace />

  return typeof children === 'function'
    ? children(session.user)
    : children
}

/* =========================================================
   NOT FOUND PAGE
========================================================= */

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F1F3F6] flex flex-col items-center justify-center p-4 text-center">
      <AlertCircle size={48} className="text-blue-600 mb-3" />
      <h1 className="text-2xl font-bold text-[#172337]">Page Not Found</h1>
      <p className="text-sm text-gray-500 mt-2 max-w-md">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-semibold text-sm"
      >
        Back to ZENTRO Home
      </Link>
    </div>
  )
}

/* =========================================================
   CAPACITOR NATIVE BRIDGE
========================================================= */

function CapacitorNativeBridge() {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const backPromise = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack && location.pathname !== '/') {
        navigate(-1)
      } else {
        CapApp.exitApp()
      }
    })

    const urlPromise = CapApp.addListener('appUrlOpen', ({ url }) => {
      try {
        const parsed = new URL(url)
        const targetPath =
          parsed.protocol === 'com.zentro.electronics:'
            ? `/${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`
            : parsed.pathname
        navigate(`${targetPath}${parsed.search}${parsed.hash}`)
      } catch {
        // Ignore malformed URLs
      }
    })

    return () => {
      backPromise.then((handle) => handle.remove())
      urlPromise.then((handle) => handle.remove())
    }
  }, [navigate, location.pathname])

  return null
}

/* =========================================================
   MAIN APP
========================================================= */

function App() {
  return (
    <BrowserRouter>
      <CapacitorNativeBridge />
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route path="/department/:category" element={<DepartmentPage />} />

        <Route path="/product/:id" element={<ProductDetailsPage />} />

        <Route path="/signup" element={<SignUp />} />

        <Route path="/signin" element={<SignIn />} />

        <Route path="/reset-password" element={<ResetPassword />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              {(user) => <CustomerDashboard user={user} />}
            </ProtectedRoute>
          }
        />

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>

        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-orders"
          element={
            <ProtectedRoute>
              <MyOrders />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
