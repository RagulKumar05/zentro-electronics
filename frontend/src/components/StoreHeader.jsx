import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import { CATEGORIES, getLiveSeasonalTheme } from '../constants/store'

function StoreHeader({
  searchTerm,
  onSearchChange,
  searchPlaceholder = 'Search for products, brands and more',
  activeCategory = '',
  currentUser,
  isAdmin = false,
  cartCount,
  onOpenCart,
}) {
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [bgFailed, setBgFailed] = useState(false)
  const season = getLiveSeasonalTheme()

  const goToDepartment = (category) => {
    setMobileMenuOpen(false)
    navigate(`/department/${encodeURIComponent(category)}`)
  }

  return (
    <header className="bg-white shadow-sm sticky top-0 z-40">
      <div className="relative overflow-hidden bg-[#172337] text-white">
        {!bgFailed && (
          <img
            src={season.imageUrl}
            alt=""
            aria-hidden="true"
            onError={() => setBgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />
        )}
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-r ${season.overlayClass} pointer-events-none`}
        />

        <div className="relative z-10">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/"
                className="flex items-center gap-2 bg-white/95 px-2.5 py-1 rounded-xl shadow-sm"
              >
                <img src={logo} alt="ZENTRO" className="h-10 sm:h-11 w-auto object-contain" />
              </Link>

              <span className="hidden xl:inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs border border-white/25 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                <Sparkles size={13} className="text-yellow-300" />
                {season.badge}
              </span>
            </div>

            <div className="hidden md:flex flex-1 max-w-xl relative">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
                size={19}
              />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(event) => onSearchChange(event.target.value)}
                className="w-full bg-white/95 text-[#172337] placeholder:text-gray-500 rounded-lg pl-10 pr-4 py-3 shadow-sm outline-none focus:ring-2 focus:ring-yellow-300"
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

          <div className="md:hidden px-4 pb-3 space-y-2">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                size={18}
              />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(event) => onSearchChange(event.target.value)}
                className="w-full bg-white/95 text-[#172337] placeholder:text-gray-500 rounded-lg pl-10 pr-4 py-2.5 shadow-sm outline-none focus:ring-2 focus:ring-yellow-300"
              />
            </div>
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
