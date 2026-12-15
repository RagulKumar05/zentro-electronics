
import { useCallback, useEffect, useMemo, useState } from 'react'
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
import {
  CATEGORIES,
  DEPARTMENTS,
  formatPrice,
  getDiscount,
} from './constants/store'
import { supabase } from './supabaseClient'

import {
  Search,
  Heart,
  ShoppingCart,
  UserRound,
  Menu,
  Mail,
  Phone,
  MapPin,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  X,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Package,
  Star,
  AlertCircle,
  Smartphone,
  Download,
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

  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [wishlistIds, setWishlistIds] = useState([])
  const [currentUser, setCurrentUser] = useState(null)
  const [wishlistLoadingId, setWishlistLoadingId] = useState(null)
  const [notice, setNotice] = useState(null)

  const [cartItems, setCartItems] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [cartLoading, setCartLoading] = useState(false)
  const [cartActionId, setCartActionId] = useState(null)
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

  const showNotice = useCallback((text, type = 'info') => {
    setNotice(text ? { text, type } : null)
  }, [])

  const fetchCart = useCallback(async (userId) => {
    if (!userId) {
      setCartItems([])
      return
    }

    setCartLoading(true)

    const { data: cartData, error: cartError } = await supabase
      .from('cart_items')
      .select('id, product_id, quantity')
      .eq('user_id', userId)

    if (cartError) {
      showNotice(`Unable to load cart: ${cartError.message}`, 'error')
      setCartLoading(false)
      return
    }

    const safeCart = cartData || []
    const productIds = [...new Set(safeCart.map((item) => item.product_id).filter(Boolean))]

    if (productIds.length === 0) {
      setCartItems([])
      setCartLoading(false)
      return
    }

    const { data: productData, error: productError } = await supabase
      .from('products')
      .select('id, name, brand, image_url, offer_price, mrp, stock')
      .in('id', productIds)

    if (productError) {
      showNotice(`Unable to load cart items: ${productError.message}`, 'error')
    } else {
      const enriched = safeCart
        .map((item) => ({
          ...item,
          product: (productData || []).find((p) => p.id === item.product_id) || null,
        }))
        .filter((item) => item.product)
      setCartItems(enriched)
    }

    setCartLoading(false)
  }, [showNotice])

  useEffect(() => {
    let mounted = true
    let initialUserId = null
    let initialResolved = false

    const loadUserExtras = async (userId) => {
      const { data: wishlistData } = await supabase
        .from('wishlist')
        .select('product_id')
        .eq('user_id', userId)

      if (mounted) {
        setWishlistIds((wishlistData || []).map((item) => item.product_id))
      }

      await fetchCart(userId)
    }

    const loadHomepageData = async () => {
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('*')
        .gt('stock', 0)
        .order('created_at', { ascending: false })

      if (mounted) {
        if (!productError) {
          setProducts(productData || [])
        } else {
          showNotice(`Unable to load products: ${productError.message}`, 'error')
        }
        setLoadingProducts(false)
      }

      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user || null
      initialUserId = user?.id || null
      initialResolved = true

      if (!mounted) return
      setCurrentUser(user)

      if (user) {
        await loadUserExtras(user.id)
      }
    }

    loadHomepageData()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      const user = session?.user || null
      setCurrentUser(user)

      if (event === 'INITIAL_SESSION' && (!initialResolved || (user?.id || null) === initialUserId)) {
        return
      }

      if (!user) {
        setWishlistIds([])
        setCartItems([])
        setCartOpen(false)
      } else {
        loadUserExtras(user.id)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [fetchCart, showNotice])

  const handleWishlist = async (productId) => {
    if (!currentUser) {
      navigate('/signin')
      return
    }

    setWishlistLoadingId(productId)
    showNotice('')

    const alreadySaved = wishlistIds.includes(productId)

    if (alreadySaved) {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('product_id', productId)

      if (error) {
        showNotice(error.message, 'error')
      } else {
        setWishlistIds((previous) =>
          previous.filter((id) => id !== productId)
        )
        showNotice('Product removed from your wishlist.', 'info')
      }
    } else {
      const { error } = await supabase
        .from('wishlist')
        .insert({
          user_id: currentUser.id,
          product_id: productId,
        })

      if (error) {
        showNotice(error.message, 'error')
      } else {
        setWishlistIds((previous) => [...previous, productId])
        showNotice('Product added to your wishlist!', 'success')
      }
    }

    setWishlistLoadingId(null)
  }

  const handleAddToCart = async (product) => {
    if (!currentUser) {
      navigate('/signin')
      return
    }

    if (Number(product.stock) < 1) {
      showNotice('This product is currently out of stock.', 'error')
      return
    }

    setCartActionId(product.id)
    showNotice('')

    const existingItem = cartItems.find(
      (item) => item.product_id === product.id
    )

    if (existingItem) {
      if (existingItem.quantity >= Number(product.stock)) {
        showNotice('You have reached the available stock limit.', 'error')
        setCartActionId(null)
        return
      }

      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: existingItem.quantity + 1 })
        .eq('id', existingItem.id)
        .eq('user_id', currentUser.id)

      if (error) {
        showNotice(`Unable to update cart: ${error.message}`, 'error')
      } else {
        setCartItems((previous) =>
          previous.map((item) =>
            item.id === existingItem.id
              ? { ...item, quantity: item.quantity + 1, product }
              : item
          )
        )
        showNotice('Cart quantity updated!', 'success')
      }
    } else {
      const { data, error } = await supabase
        .from('cart_items')
        .insert({
          user_id: currentUser.id,
          product_id: product.id,
          quantity: 1,
        })
        .select('id, product_id, quantity')
        .single()

      if (error) {
        showNotice(`Unable to add product: ${error.message}`, 'error')
      } else {
        setCartItems((previous) => [...previous, { ...data, product }])
        showNotice('Product added to your cart!', 'success')
      }
    }

    setCartActionId(null)
  }

  const updateCartQuantity = async (item, change) => {
    if (!currentUser) return

    const product =
      item.product || products.find((p) => p.id === item.product_id)

    if (!product) {
      showNotice('This product is no longer available.', 'error')
      return
    }

    const newQuantity = item.quantity + change

    if (newQuantity > Number(product.stock)) {
      showNotice('You cannot add more than the available stock.', 'error')
      return
    }

    if (newQuantity <= 0) {
      await removeCartItem(item)
      return
    }

    setCartActionId(item.id)
    showNotice('')

    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: newQuantity })
      .eq('id', item.id)
      .eq('user_id', currentUser.id)

    if (error) {
      showNotice(`Unable to update quantity: ${error.message}`, 'error')
    } else {
      setCartItems((previous) =>
        previous.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: newQuantity }
            : cartItem
        )
      )
    }

    setCartActionId(null)
  }

  const removeCartItem = async (item) => {
    if (!currentUser) return

    setCartActionId(item.id)
    showNotice('')

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', item.id)
      .eq('user_id', currentUser.id)

    if (error) {
      showNotice(`Unable to remove item: ${error.message}`, 'error')
    } else {
      setCartItems((previous) =>
        previous.filter((cartItem) => cartItem.id !== item.id)
      )
      showNotice('Product removed from your cart.', 'info')
    }

    setCartActionId(null)
  }

  const cartProducts = useMemo(() => {
    return cartItems
      .map((item) => {
        const product =
          item.product || products.find((p) => p.id === item.product_id)

        return product ? { ...item, product } : null
      })
      .filter(Boolean)
  }, [cartItems, products])

  const hasInvalidCartStock = cartProducts.some(
    (item) =>
      Number(item.product.stock) <= 0 ||
      item.quantity > Number(item.product.stock)
  )

  const cartCount = cartProducts.reduce(
    (total, item) => total + Number(item.quantity),
    0
  )

  const cartTotal = cartProducts.reduce(
    (total, item) =>
      total + Number(item.product.offer_price) * item.quantity,
    0
  )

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
      {/* HEADER */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="ZENTRO" className="h-12 w-auto object-contain" />
          </Link>

          <div className="hidden md:flex flex-1 max-w-xl relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={19} />
            <input
              type="text"
              placeholder="Search for products, brands and more"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full bg-gray-100 rounded-lg pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            {currentUser && (
              <Link
                to="/my-orders"
                className="hidden lg:flex items-center gap-1.5 text-gray-700 hover:text-blue-600 font-medium text-sm"
              >
                <Package size={19} />
                <span>Orders</span>
              </Link>
            )}

            <Link
              to={currentUser ? '/dashboard' : '/signin'}
              className="flex items-center gap-2 text-gray-700 hover:text-blue-600 font-medium"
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
                setCartOpen(true)
              }}
              className="relative flex items-center gap-2 text-gray-700 hover:text-blue-600 font-medium"
            >
              <ShoppingCart size={22} />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-3 bg-red-500 text-white text-xs rounded-full min-w-5 h-5 flex items-center justify-center px-1">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden text-gray-700 p-1 rounded-lg hover:bg-gray-100"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full bg-gray-100 rounded-lg pl-10 pr-4 py-2.5 outline-none"
            />
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-4">
            <div className="flex flex-wrap gap-2">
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
                  setCartOpen(true)
                }}
                className="flex items-center gap-2 rounded-lg bg-gray-100 text-gray-700 px-3 py-2 text-sm font-semibold"
              >
                <ShoppingCart size={16} />
                Cart ({cartCount})
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase text-gray-400 mb-2">
                Departments
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setSearchTerm('')
                    setMobileMenuOpen(false)
                    document.getElementById('products')?.scrollIntoView({
                      behavior: 'smooth',
                    })
                  }}
                  className="text-left text-xs leading-snug px-3 py-2 rounded-lg bg-gray-50 hover:bg-blue-50 hover:text-blue-600 font-medium"
                >
                  All Products
                </button>
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    onClick={() => {
                      setSearchTerm(category)
                      setMobileMenuOpen(false)
                      document.getElementById('products')?.scrollIntoView({
                        behavior: 'smooth',
                      })
                    }}
                    className={`text-left text-xs leading-snug px-3 py-2 rounded-lg ${
                      searchTerm === category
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
                onClick={() => {
                  setSearchTerm(category)
                  document.getElementById('products')?.scrollIntoView({
                    behavior: 'smooth',
                  })
                }}
                className={`text-sm whitespace-nowrap ${
                  searchTerm === category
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

      {/* NOTICE */}
      {notice?.text && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <NoticeBanner notice={notice} onClose={() => setNotice(null)} />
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
              onClick={() => {
                setSearchTerm(department.name)
                document.getElementById('products')?.scrollIntoView({
                  behavior: 'smooth',
                })
              }}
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
            {filteredProducts.map((product) => {
              const discount = getDiscount(
                product.mrp,
                product.offer_price
              )

              const isSaved = wishlistIds.includes(product.id)

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition relative"
                >
                  <button
                    onClick={() => handleWishlist(product.id)}
                    disabled={wishlistLoadingId === product.id}
                    className="absolute top-3 right-3 z-10 bg-white rounded-full p-2 shadow hover:bg-pink-50"
                    aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    <Heart
                      size={19}
                      className={isSaved ? 'fill-pink-500 text-pink-500' : 'text-gray-500'}
                    />
                  </button>

                  {discount > 0 && (
                    <span className="absolute top-3 left-3 z-10 bg-green-600 text-white text-xs px-2 py-1 rounded">
                      {discount}% OFF
                    </span>
                  )}

                  <Link to={`/product/${product.id}`}>
                    <div className="h-40 md:h-48 bg-gray-50 p-4 flex items-center justify-center">
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div className="px-4 pt-3">
                      <p className="text-xs text-gray-400">
                        {product.brand || 'ZENTRO'}
                      </p>
                      <h3 className="font-semibold text-sm text-[#172337] mt-1 line-clamp-2 min-h-10">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="font-bold text-[#172337]">
                          ₹{formatPrice(product.offer_price)}
                        </span>
                        {Number(product.mrp) > Number(product.offer_price) && (
                          <span className="text-xs text-gray-400 line-through">
                            ₹{formatPrice(product.mrp)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  <div className="p-4 pt-3">
                    <button
                      onClick={() => handleAddToCart(product)}
                      disabled={cartActionId === product.id}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <ShoppingCart size={17} />
                      {cartActionId === product.id ? 'Adding...' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="fixed inset-0 z-50">
          <button
            className="absolute inset-0 bg-black/40"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
          />

          <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-xl font-bold text-[#172337]">
                Shopping Cart ({cartCount})
              </h2>
              <button onClick={() => setCartOpen(false)} aria-label="Close cart">
                <X size={23} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {cartLoading ? (
                <p className="text-center text-gray-500 py-10">
                  Loading cart...
                </p>
              ) : cartProducts.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingCart size={45} className="mx-auto text-gray-300 mb-3" />
                  <p className="font-semibold text-gray-700">
                    Your cart is empty
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Add products to start shopping.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {cartProducts.map((item) => {
                    const availableStock = Number(item.product.stock || 0)
                    const outOfStock = availableStock <= 0
                    const exceedsStock = !outOfStock && item.quantity > availableStock

                    return (
                      <div
                        key={item.id}
                        className="flex gap-4 border-b border-gray-100 pb-5"
                      >
                        <Link
                          to={`/product/${item.product_id}`}
                          onClick={() => setCartOpen(false)}
                          className="w-20 h-20 bg-gray-50 rounded-lg flex items-center justify-center p-2 shrink-0"
                        >
                          <ProductImage
                            src={item.product.image_url}
                            alt={item.product.name}
                            className="max-h-full max-w-full object-contain"
                            iconSize={24}
                          />
                        </Link>

                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/product/${item.product_id}`}
                            onClick={() => setCartOpen(false)}
                            className="font-semibold text-sm text-[#172337] line-clamp-2 hover:text-blue-600"
                          >
                            {item.product.name}
                          </Link>
                          <p className="font-bold text-blue-700 mt-1">
                            ₹{formatPrice(item.product.offer_price)}
                          </p>

                          {outOfStock && (
                            <p className="text-xs text-red-600 font-medium mt-1">
                              Out of stock — remove item to continue
                            </p>
                          )}
                          {exceedsStock && (
                            <p className="text-xs text-amber-600 font-medium mt-1">
                              Only {availableStock} unit(s) available
                            </p>
                          )}

                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center border rounded-lg">
                              <button
                                onClick={() => updateCartQuantity(item, -1)}
                                disabled={cartActionId === item.id}
                                className="p-2 hover:bg-gray-100 disabled:opacity-40"
                                aria-label="Decrease quantity"
                              >
                                <Minus size={15} />
                              </button>

                              <span className="px-3 text-sm font-semibold">
                                {item.quantity}
                              </span>

                              <button
                                onClick={() => updateCartQuantity(item, 1)}
                                disabled={
                                  cartActionId === item.id ||
                                  outOfStock ||
                                  item.quantity >= availableStock
                                }
                                className="p-2 hover:bg-gray-100 disabled:opacity-40"
                                aria-label="Increase quantity"
                              >
                                <Plus size={15} />
                              </button>
                            </div>

                            <button
                              onClick={() => removeCartItem(item)}
                              disabled={cartActionId === item.id}
                              className="text-red-500 hover:text-red-700"
                              aria-label="Remove product"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {cartProducts.length > 0 && (
              <div className="border-t p-5">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-xl font-bold text-[#172337]">
                    ₹{formatPrice(cartTotal)}
                  </span>
                </div>

                {hasInvalidCartStock ? (
                  <p className="text-xs text-red-600 mb-4">
                    Please remove out-of-stock items or reduce quantities to available stock before checkout.
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 mb-4">
                    Delivery charges, if applicable, will be shown during checkout.
                  </p>
                )}

                <button
                  disabled={hasInvalidCartStock}
                  onClick={() => {
                    setCartOpen(false)
                    navigate('/checkout')
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white py-3.5 rounded-lg font-bold flex items-center justify-center gap-2"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOBILE APP QR DOWNLOAD SECTION */}
      {!Capacitor.isNativePlatform() && (
        <section id="mobile-qr" className="max-w-7xl mx-auto px-4 mt-14">
          <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border border-gray-100">
            <div className="max-w-xl text-center md:text-left">
              <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full mb-3">
                <Smartphone size={14} />
                ZENTRO MOBILE & ANDROID APP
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

      {/* FOOTER */}
      <footer className="bg-[#172337] text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <img src={logo} alt="ZENTRO" className="h-12 w-auto object-contain mb-4" />
            <p className="text-sm text-gray-300">
              Your World. Your Technology.
            </p>
            <p className="text-xs text-gray-400 mt-3">
              Discover quality electronics and accessories at ZENTRO.
            </p>
          </div>

          <div>
            <h3 className="font-bold mb-4">Quick Links</h3>
            <div className="space-y-2 text-sm text-gray-300 flex flex-col">
              <Link to="/" className="hover:text-blue-400">Home</Link>
              <Link to="/dashboard" className="hover:text-blue-400">My Account</Link>
              <Link to="/my-orders" className="hover:text-blue-400">My Orders</Link>
              <Link to="/signin" className="hover:text-blue-400">Login</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-4">Departments</h3>
            <div className="space-y-2 text-sm text-gray-300 flex flex-col items-start">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  onClick={() => {
                    setSearchTerm(category)
                    document.getElementById('products')?.scrollIntoView({
                      behavior: 'smooth',
                    })
                  }}
                  className="hover:text-blue-400 text-left"
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-4">Contact Us</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <p className="flex items-center gap-2">
                <Mail size={16} /> support@zentro.com
              </p>
              <p className="flex items-center gap-2">
                <Phone size={16} /> Contact support
              </p>
              <p className="flex items-center gap-2">
                <MapPin size={16} /> India
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-700 py-5 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} ZENTRO Electronics. All rights reserved.
        </div>
      </footer>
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
  const [actionLoading, setActionLoading] = useState(false)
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
        const { data: wishlistData } = await supabase
          .from('wishlist')
          .select('product_id')
          .eq('user_id', user.id)
          .eq('product_id', id)
          .maybeSingle()

        if (mounted) setIsSaved(Boolean(wishlistData))
      } else {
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

  const handleWishlist = async () => {
    if (!currentUser) {
      navigate('/signin')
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
            <Link
              to={currentUser ? '/checkout' : '/signin'}
              className="hidden sm:inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-blue-600 font-medium"
            >
              <ShoppingCart size={17} />
              Checkout
            </Link>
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
                  disabled={actionLoading || stock < 1}
                  className="bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-5 rounded-lg font-bold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart size={19} />
                  {actionLoading ? 'Please wait...' : 'Add to Cart'}
                </button>

                <button
                  onClick={handleWishlist}
                  disabled={actionLoading}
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
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (mounted) {
        setSession(error ? null : data.session)
        setLoading(false)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession)
        setLoading(false)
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
