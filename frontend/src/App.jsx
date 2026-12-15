import { useEffect, useMemo, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
  useParams,
} from 'react-router-dom'

import logo from './assets/images/zentro_logo.png'
import SignUp from './pages/SignUp'
import SignIn from './pages/SignIn'
import CustomerDashboard from './pages/CustomerDashboard'
import Checkout from './pages/Checkout'
import MyOrders from './pages/MyOrders'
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
} from 'lucide-react'

const categories = [
  'Computer Accessories',
  'Audio & Entertainment',
  'Mobile Accessories',
  'Storage & Memory',
  'Smart Devices',
  'Networking',
  'Monitors & Displays',
  'Gaming Accessories',
]

const departments = [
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

const formatPrice = (price) =>
  Number(price || 0).toLocaleString('en-IN')

const getDiscount = (mrp, offerPrice) => {
  const original = Number(mrp)
  const selling = Number(offerPrice)

  if (!original || original <= selling) return 0

  return Math.round(((original - selling) / original) * 100)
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
  const [notice, setNotice] = useState('')

  const [cartItems, setCartItems] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [cartLoading, setCartLoading] = useState(false)
  const [cartActionId, setCartActionId] = useState(null)

  const fetchCart = async (userId) => {
    if (!userId) {
      setCartItems([])
      return
    }

    setCartLoading(true)

    const { data, error } = await supabase
      .from('cart_items')
      .select('id, product_id, quantity')
      .eq('user_id', userId)

    if (error) {
      setNotice(`Unable to load cart: ${error.message}`)
    } else {
      setCartItems(data || [])
    }

    setCartLoading(false)
  }

  useEffect(() => {
    const loadHomepageData = async () => {
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('*')
        .gt('stock', 0)
        .order('created_at', { ascending: false })

      if (!productError) {
        setProducts(productData || [])
      } else {
        setNotice(`Unable to load products: ${productError.message}`)
      }

      setLoadingProducts(false)

      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user || null

      setCurrentUser(user)

      if (user) {
        const { data: wishlistData } = await supabase
          .from('wishlist')
          .select('product_id')
          .eq('user_id', user.id)

        setWishlistIds((wishlistData || []).map((item) => item.product_id))

        await fetchCart(user.id)
      }
    }

    loadHomepageData()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null

      setCurrentUser(user)

      if (!user) {
        setWishlistIds([])
        setCartItems([])
        setCartOpen(false)
      } else {
        supabase
          .from('wishlist')
          .select('product_id')
          .eq('user_id', user.id)
          .then(({ data }) => {
            setWishlistIds((data || []).map((item) => item.product_id))
          })

        fetchCart(user.id)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleWishlist = async (productId) => {
    if (!currentUser) {
      navigate('/signin')
      return
    }

    setWishlistLoadingId(productId)
    setNotice('')

    const alreadySaved = wishlistIds.includes(productId)

    if (alreadySaved) {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('product_id', productId)

      if (error) {
        setNotice(error.message)
      } else {
        setWishlistIds((previous) =>
          previous.filter((id) => id !== productId)
        )
        setNotice('Product removed from your wishlist.')
      }
    } else {
      const { error } = await supabase
        .from('wishlist')
        .insert({
          user_id: currentUser.id,
          product_id: productId,
        })

      if (error) {
        setNotice(error.message)
      } else {
        setWishlistIds((previous) => [...previous, productId])
        setNotice('Product added to your wishlist!')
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
      setNotice('This product is currently out of stock.')
      return
    }

    setCartActionId(product.id)
    setNotice('')

    const existingItem = cartItems.find(
      (item) => item.product_id === product.id
    )

    if (existingItem) {
      if (existingItem.quantity >= Number(product.stock)) {
        setNotice('You have reached the available stock limit.')
        setCartActionId(null)
        return
      }

      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: existingItem.quantity + 1 })
        .eq('id', existingItem.id)
        .eq('user_id', currentUser.id)

      if (error) {
        setNotice(`Unable to update cart: ${error.message}`)
      } else {
        setCartItems((previous) =>
          previous.map((item) =>
            item.id === existingItem.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        )
        setNotice('Cart quantity updated!')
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
        setNotice(`Unable to add product: ${error.message}`)
      } else {
        setCartItems((previous) => [...previous, data])
        setNotice('Product added to your cart!')
      }
    }

    setCartActionId(null)
  }

  const updateCartQuantity = async (item, change) => {
    if (!currentUser) return

    const product = products.find(
      (product) => product.id === item.product_id
    )

    if (!product) {
      setNotice('This product is no longer available.')
      return
    }

    const newQuantity = item.quantity + change

    if (newQuantity > Number(product.stock)) {
      setNotice('You cannot add more than the available stock.')
      return
    }

    if (newQuantity <= 0) {
      await removeCartItem(item)
      return
    }

    setCartActionId(item.id)
    setNotice('')

    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: newQuantity })
      .eq('id', item.id)
      .eq('user_id', currentUser.id)

    if (error) {
      setNotice(`Unable to update quantity: ${error.message}`)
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
    setNotice('')

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', item.id)
      .eq('user_id', currentUser.id)

    if (error) {
      setNotice(`Unable to remove item: ${error.message}`)
    } else {
      setCartItems((previous) =>
        previous.filter((cartItem) => cartItem.id !== item.id)
      )
      setNotice('Product removed from your cart.')
    }

    setCartActionId(null)
  }

  const cartProducts = useMemo(() => {
    return cartItems
      .map((item) => {
        const product = products.find(
          (product) => product.id === item.product_id
        )

        return product ? { ...item, product } : null
      })
      .filter(Boolean)
  }, [cartItems, products])

  const cartCount = cartItems.reduce(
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

          <div className="flex items-center gap-3">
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
              onClick={() => setCartOpen(true)}
              className="md:hidden text-gray-700"
              aria-label="Open menu"
            >
              <Menu size={24} />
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

        <nav className="hidden md:block border-t border-gray-100">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-7 overflow-x-auto py-3">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSearchTerm(category)}
                className="text-sm text-gray-600 hover:text-blue-600 whitespace-nowrap"
              >
                {category}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {/* NOTICE */}
      {notice && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <div className="bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-4 py-3 flex justify-between items-center gap-3">
            <p className="text-sm">{notice}</p>
            <button onClick={() => setNotice('')} aria-label="Close notice">
              <X size={18} />
            </button>
          </div>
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
          {departments.map((department) => (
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
                    aria-label="Add to wishlist"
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
                      <img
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
                  {cartProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-4 border-b border-gray-100 pb-5"
                    >
                      <div className="w-20 h-20 bg-gray-50 rounded-lg flex items-center justify-center p-2 shrink-0">
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm text-[#172337] line-clamp-2">
                          {item.product.name}
                        </h3>
                        <p className="font-bold text-blue-700 mt-1">
                          ₹{formatPrice(item.product.offer_price)}
                        </p>

                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center border rounded-lg">
                            <button
                              onClick={() => updateCartQuantity(item, -1)}
                              disabled={cartActionId === item.id}
                              className="p-2 hover:bg-gray-100"
                              aria-label="Decrease quantity"
                            >
                              <Minus size={15} />
                            </button>

                            <span className="px-3 text-sm font-semibold">
                              {item.quantity}
                            </span>

                            <button
                              onClick={() => updateCartQuantity(item, 1)}
                              disabled={cartActionId === item.id}
                              className="p-2 hover:bg-gray-100"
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
                  ))}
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

                <p className="text-xs text-gray-500 mb-4">
                  Delivery charges, if applicable, will be shown during checkout.
                </p>

                <button
                  onClick={() => {
                    setCartOpen(false)
                    navigate('/checkout')
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-lg font-bold flex items-center justify-center gap-2"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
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
            <div className="space-y-2 text-sm text-gray-300">
              {categories.map((category) => (
                <p key={category}>{category}</p>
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
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true)

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        setNotice(error.message)
      } else {
        setProduct(data)
      }

      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user || null

      setCurrentUser(user)

      if (user) {
        const { data: wishlistData } = await supabase
          .from('wishlist')
          .select('product_id')
          .eq('user_id', user.id)
          .eq('product_id', id)
          .maybeSingle()

        setIsSaved(Boolean(wishlistData))
      }

      setLoading(false)
    }

    loadProduct()
  }, [id])

  const handleAddToCart = async () => {
    if (!currentUser) {
      navigate('/signin')
      return
    }

    if (!product || Number(product.stock) < quantity) {
      setNotice('Requested quantity is not available.')
      return
    }

    setActionLoading(true)
    setNotice('')

    const { data: existingItem, error: findError } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', currentUser.id)
      .eq('product_id', product.id)
      .maybeSingle()

    if (findError) {
      setNotice(findError.message)
      setActionLoading(false)
      return
    }

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity

      if (newQuantity > Number(product.stock)) {
        setNotice('You have reached the available stock limit.')
        setActionLoading(false)
        return
      }

      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: newQuantity })
        .eq('id', existingItem.id)
        .eq('user_id', currentUser.id)

      if (error) {
        setNotice(error.message)
      } else {
        setNotice('Product quantity updated in cart!')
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
        setNotice(error.message)
      } else {
        setNotice('Product added to your cart!')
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
    setNotice('')

    if (isSaved) {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('product_id', product.id)

      if (error) {
        setNotice(error.message)
      } else {
        setIsSaved(false)
        setNotice('Product removed from wishlist.')
      }
    } else {
      const { error } = await supabase
        .from('wishlist')
        .insert({
          user_id: currentUser.id,
          product_id: product.id,
        })

      if (error) {
        setNotice(error.message)
      } else {
        setIsSaved(true)
        setNotice('Product added to wishlist!')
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
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Package size={48} className="text-gray-300" />
        <h2 className="text-xl font-bold">Product not found</h2>
        <Link to="/" className="text-blue-600 font-semibold">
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
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/">
            <img src={logo} alt="ZENTRO" className="h-12 w-auto object-contain" />
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 text-blue-600 font-semibold"
          >
            <ArrowLeft size={18} />
            Continue Shopping
          </Link>
        </div>
      </header>

      {notice && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <div className="bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-4 py-3 flex justify-between items-center">
            <p className="text-sm">{notice}</p>
            <button onClick={() => setNotice('')} aria-label="Close notice">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* PRODUCT DETAILS */}
        <section className="bg-white rounded-2xl shadow-sm p-5 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            {/* IMAGE */}
            <div className="bg-gray-50 rounded-xl min-h-80 flex items-center justify-center p-8">
              <img
                src={product.image_url}
                alt={product.name}
                className="max-h-80 max-w-full object-contain"
              />
            </div>

            {/* PRODUCT INFORMATION */}
            <div>
              <p className="text-sm text-gray-500 font-medium">
                {product.brand || 'ZENTRO'}
              </p>

              <h1 className="text-2xl md:text-3xl font-bold text-[#172337] mt-2">
                {product.name}
              </h1>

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

              {/* STOCK AVAILABILITY */}
              <div className="flex items-center gap-3">
                {stock > 0 ? (
                  <>
                    <CheckCircle size={21} className="text-green-600" />
                    <div>
                      <p className="font-semibold text-green-700">
                        In Stock
                      </p>
                      <p className="text-sm text-gray-500">
                        {stock} unit(s) available
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <X size={21} className="text-red-600" />
                    <div>
                      <p className="font-semibold text-red-600">
                        Out of Stock
                      </p>
                      <p className="text-sm text-gray-500">
                        This product is currently unavailable.
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* QUANTITY */}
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

              {/* TOTAL */}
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

              {/* ACTION BUTTONS */}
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

              {/* SHOPPING INFORMATION */}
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

        {/* DESCRIPTION */}
        <section className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 mt-7">
          <h2 className="text-xl font-bold text-[#172337]">
            Product Description
          </h2>

          <div className="border-t border-gray-100 my-5" />

          <p className="text-gray-600 leading-7 whitespace-pre-line">
            {description}
          </p>
        </section>

        {/* PRODUCT SUMMARY */}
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

      {/* PRODUCT PAGE FOOTER */}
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
   MAIN APP
========================================================= */

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route path="/product/:id" element={<ProductDetailsPage />} />

        <Route path="/signup" element={<SignUp />} />

        <Route path="/signin" element={<SignIn />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              {(user) => <CustomerDashboard user={user} />}
            </ProtectedRoute>
          }
        />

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
      </Routes>
    </BrowserRouter>
  )
}

export default App