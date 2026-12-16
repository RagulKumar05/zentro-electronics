import { useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import logo from '../assets/images/zentro_logo.png'
import ProductImage from './ProductImage'
import {
  CATEGORIES,
  formatPrice,
  getLiveSeasonalTheme,
  matchesProductSearch,
} from '../constants/store'

function SearchBarWithSuggestions({
  searchTerm,
  onSearchChange,
  searchPlaceholder,
  products,
  compact = false,
  onNavigateProduct,
  onSubmitSearch,
}) {
  const [focused, setFocused] = useState(false)
  const blurTimerRef = useRef(null)

  const trimmed = searchTerm.trim()

  const suggestions = useMemo(() => {
    if (!trimmed || !Array.isArray(products) || products.length === 0) {
      return []
    }
    return products
      .filter((product) => matchesProductSearch(product, trimmed))
      .slice(0, 8)
  }, [products, trimmed])

  const showDropdown = focused && trimmed.length > 0

  const handleFocus = () => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current)
    setFocused(true)
  }

  const handleBlur = () => {
    blurTimerRef.current = setTimeout(() => setFocused(false), 150)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setFocused(false)
      return
    }
    if (event.key === 'Enter' && trimmed) {
      event.preventDefault()
      setFocused(false)
      onSubmitSearch?.(trimmed, suggestions)
    }
  }

  return (
    <div className="relative w-full">
      <Search
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
        size={compact ? 18 : 19}
      />
      <input
        type="text"
        placeholder={searchPlaceholder}
        value={searchTerm}
        onChange={(event) => {
          onSearchChange(event.target.value)
          setFocused(true)
        }}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={`w-full bg-white/95 text-[#172337] placeholder:text-gray-500 rounded-lg pl-10 pr-9 shadow-sm outline-none focus:ring-2 focus:ring-yellow-300 ${
          compact ? 'py-2.5 text-sm' : 'py-3'
        }`}
      />
      {searchTerm && (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onSearchChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1"
        >
          <X size={16} />
        </button>
      )}

      {showDropdown && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-2 bg-white text-[#172337] rounded-xl shadow-2xl border border-gray-200 max-h-80 overflow-y-auto z-50"
        >
          {suggestions.length === 0 ? (
            <div className="px-4 py-4 text-sm text-gray-500 text-center">
              No matching products found for &ldquo;{trimmed}&rdquo;
            </div>
          ) : (
            <>
              <div className="px-3.5 py-2 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500 bg-gray-50/70">
                <span>Matching Products ({suggestions.length})</span>
                <span className="hidden sm:inline text-blue-600 font-medium">
                  Click any item to view
                </span>
              </div>
              {suggestions.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setFocused(false)
                    onNavigateProduct(product.id)
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-blue-50/70 transition border-b border-gray-100 last:border-0"
                >
                  <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center p-1 shrink-0">
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      className="max-w-full max-h-full object-contain"
                      iconSize={18}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#172337] truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {product.brand || 'ZENTRO'} · {product.category}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-blue-700 shrink-0">
                    ₹{formatPrice(product.offer_price)}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function StoreHeader({
  searchTerm,
  onSearchChange,
  searchPlaceholder = 'Search for products, brands and more',
  activeCategory = '',
  products = [],
  currentUser,
  isAdmin = false,
  cartCount,
  onOpenCart,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [bgFailed, setBgFailed] = useState(false)
  const season = getLiveSeasonalTheme()

  const goToDepartment = (category) => {
    setMobileMenuOpen(false)
    navigate(`/department/${encodeURIComponent(category)}`)
  }

  const handleNavigateProduct = (productId) => {
    setMobileMenuOpen(false)
    navigate(`/product/${productId}`)
  }

  const handleSubmitSearch = (query) => {
    if (location.pathname !== '/') {
      navigate(`/?q=${encodeURIComponent(query)}`)
    } else {
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <header className="bg-white shadow-sm sticky top-0 z-40">
      <div className="relative bg-[#172337] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden pointer-events-none"
        >
          {!bgFailed && (
            <img
              src={season.imageUrl}
              alt=""
              onError={() => setBgFailed(true)}
              className="w-full h-full object-cover object-center select-none"
            />
          )}
          <div
            className={`absolute inset-0 bg-gradient-to-r ${season.overlayClass}`}
          />
        </div>

        <div className="relative z-10">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/"
                className="flex items-center gap-2 bg-white/95 px-2.5 py-1 rounded-xl shadow-sm"
              >
                <img
                  src={logo}
                  alt="ZENTRO"
                  className="h-10 sm:h-11 w-auto object-contain"
                />
              </Link>

              <span className="hidden xl:inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs border border-white/25 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                <Sparkles size={13} className="text-yellow-300" />
                {season.badge}
              </span>
            </div>

            <div className="hidden md:flex flex-1 max-w-xl">
              <SearchBarWithSuggestions
                searchTerm={searchTerm}
                onSearchChange={onSearchChange}
                searchPlaceholder={searchPlaceholder}
                products={products}
                onNavigateProduct={handleNavigateProduct}
                onSubmitSearch={handleSubmitSearch}
              />
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              {isAdmin ? (
                <Link
                  to="/admin"
                  className="flex items-center gap-2 bg-white hover:bg-blue-50 text-[#172337] px-3.5 py-2 rounded-lg text-sm font-semibold shadow-sm transition"
                >
                  <ShieldCheck size={18} />
                  <span>Admin Panel</span>
                </Link>
              ) : (
                <>
                  {currentUser && (
                    <Link
                      to="/my-orders"
                      className="hidden lg:flex items-center gap-1.5 text-white hover:text-yellow-300 font-medium text-sm drop-shadow-xs"
                    >
                      <Package size={19} />
                      <span>Orders</span>
                    </Link>
                  )}

                  <Link
                    to={currentUser ? '/dashboard' : '/signin'}
                    className="flex items-center gap-2 text-white hover:text-yellow-300 font-medium drop-shadow-xs"
                  >
                    <UserRound size={21} />
                    <span className="hidden sm:inline">
                      {currentUser ? 'Account' : 'Login'}
                    </span>
                  </Link>

                  <button
                    onClick={() => {
                      if (!currentUser) {
                        navigate('/signin')
                        return
                      }
                      onOpenCart()
                    }}
                    className="relative flex items-center gap-2 text-white hover:text-yellow-300 font-medium drop-shadow-xs"
                  >
                    <ShoppingCart size={22} />
                    <span className="hidden sm:inline">Cart</span>
                    {cartCount > 0 && (
                      <span className="absolute -top-2 -right-3 bg-red-500 text-white text-xs rounded-full min-w-5 h-5 flex items-center justify-center px-1">
                        {cartCount}
                      </span>
                    )}
                  </button>
                </>
              )}

              <button
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="md:hidden text-white p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          <div className="md:hidden px-4 pb-3">
            <SearchBarWithSuggestions
              searchTerm={searchTerm}
              onSearchChange={onSearchChange}
              searchPlaceholder={searchPlaceholder}
              products={products}
              compact
              onNavigateProduct={handleNavigateProduct}
              onSubmitSearch={handleSubmitSearch}
            />
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {isAdmin ? (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-slate-900 text-white px-3 py-2 text-sm font-semibold"
              >
                <ShieldCheck size={16} />
                Admin Panel
              </Link>
            ) : (
              <>
                <Link
                  to={currentUser ? '/dashboard' : '/signin'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-lg bg-blue-50 text-blue-700 px-3 py-2 text-sm font-semibold"
                >
                  <UserRound size={16} />
                  {currentUser ? 'My Account' : 'Sign In'}
                </Link>

                {currentUser && (
                  <Link
                    to="/my-orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg bg-gray-100 text-gray-700 px-3 py-2 text-sm font-semibold"
                  >
                    <Package size={16} />
                    My Orders
                  </Link>
                )}

                <button
                  onClick={() => {
                    setMobileMenuOpen(false)
                    if (!currentUser) {
                      navigate('/signin')
                      return
                    }
                    onOpenCart()
                  }}
                  className="flex items-center gap-2 rounded-lg bg-gray-100 text-gray-700 px-3 py-2 text-sm font-semibold"
                >
                  <ShoppingCart size={16} />
                  Cart ({cartCount})
                </button>
              </>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-gray-400 mb-2">
              Departments
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false)
                  navigate('/')
                }}
                className={`text-left text-xs leading-snug px-3 py-2 rounded-lg font-medium ${
                  !activeCategory
                    ? 'bg-blue-50 text-blue-600 font-semibold'
                    : 'bg-gray-50 text-gray-700 hover:bg-blue-50 hover:text-blue-600'
                }`}
              >
                All Products
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  onClick={() => goToDepartment(category)}
                  className={`text-left text-xs leading-snug px-3 py-2 rounded-lg ${
                    activeCategory === category
                      ? 'bg-blue-50 text-blue-600 font-semibold'
                      : 'bg-gray-50 text-gray-700 hover:bg-blue-50 hover:text-blue-600'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="hidden md:block border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap lg:flex-nowrap items-center gap-x-5 gap-y-2 lg:gap-7 py-3">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              onClick={() => goToDepartment(category)}
              className={`text-sm whitespace-nowrap ${
                activeCategory === category
                  ? 'text-blue-600 font-semibold'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </nav>
    </header>
  )
}

export default StoreHeader
