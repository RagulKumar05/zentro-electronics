import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UserRound,
  Package,
  LogOut,
  Menu,
  X,
  Pencil,
  Save,
  XCircle,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react'
import { supabase } from '../supabaseClient'
import { formatPrice } from '../constants/store'

function CustomerDashboard({ user }) {
  const navigate = useNavigate()

  const [activeSection, setActiveSection] = useState('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // Profile states
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '')
  const [phone, setPhone] = useState(user?.user_metadata?.phone || '')
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')

  // Order details states
  const [orders, setOrders] = useState([])
  const [isLoadingOrders, setIsLoadingOrders] = useState(true)
  const [ordersError, setOrdersError] = useState('')

  const displayName = fullName || user?.email?.split('@')[0] || 'Customer'

  useEffect(() => {
    let active = true

    const loadOrdersWithDetails = async () => {
      if (!user?.id) return

      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (!active) return

      if (orderError) {
        setOrdersError(orderError.message)
        setIsLoadingOrders(false)
        return
      }

      const safeOrders = orderData || []
      const orderIds = safeOrders.map((order) => order.id)
      let itemsList = []

      if (orderIds.length > 0) {
        const { data: itemsData, error: itemsError } = await supabase
          .from('order_items')
          .select('*')
          .in('order_id', orderIds)

        if (!itemsError && Array.isArray(itemsData)) {
          itemsList = itemsData
        }
      }

      if (!active) return

      setOrders(
        safeOrders.map((order) => ({
          ...order,
          items: itemsList.filter((item) => item.order_id === order.id),
        }))
      )
      setIsLoadingOrders(false)
    }

    loadOrdersWithDetails()

    return () => {
      active = false
    }
  }, [user?.id])

  const handleLogout = async () => {
    setIsLoggingOut(true)

    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
      setMessageType('error')
      setIsLoggingOut(false)
      return
    }

    navigate('/signin', { replace: true })
  }

  const handleSaveProfile = async (event) => {
    event.preventDefault()

    if (!fullName.trim()) {
      setMessage('Please enter your full name.')
      setMessageType('error')
      return
    }

    if (phone.trim() && !/^[0-9]{10}$/.test(phone.trim())) {
      setMessage('Please enter a valid 10-digit phone number.')
      setMessageType('error')
      return
    }

    setIsSaving(true)
    setMessage('')

    const { error } = await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        full_name: fullName.trim(),
        phone: phone.trim(),
      },
    })

    setIsSaving(false)

    if (error) {
      setMessage(error.message)
      setMessageType('error')
      return
    }

    setMessage('Your profile has been updated successfully!')
    setMessageType('success')
    setIsEditing(false)
  }

  const handleCancelEdit = () => {
    setFullName(user?.user_metadata?.full_name || '')
    setPhone(user?.user_metadata?.phone || '')
    setIsEditing(false)
    setMessage('')
  }

  const switchSection = (section) => {
    setActiveSection(section)
    setMenuOpen(false)
  }

  const navItems = [
    { id: 'all', label: 'Profile & Orders', icon: UserRound },
    { id: 'profile', label: 'Profile', icon: UserRound },
    { id: 'orders', label: 'Order Details', icon: Package },
  ]

  const getStatusBadgeClass = (status) => {
    if (status === 'delivered') return 'bg-green-50 text-green-700'
    if (status === 'cancelled') return 'bg-red-50 text-red-700'
    if (status === 'shipped') return 'bg-indigo-50 text-indigo-700'
    return 'bg-blue-50 text-blue-700'
  }

  const showProfile = activeSection === 'all' || activeSection === 'profile'
  const showOrders = activeSection === 'all' || activeSection === 'orders'

  return (
    <div className="min-h-screen bg-[#F1F3F6] flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate('/')}
            className="text-2xl font-bold text-blue-600"
          >
            ZENTRO
          </button>

          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm text-blue-600 font-semibold hover:underline"
            >
              <ArrowLeft size={16} />
              Continue Shopping
            </Link>

            <span className="hidden md:block text-sm text-gray-600">
              Welcome, {displayName}
            </span>

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden text-gray-600 p-1 rounded-lg hover:bg-gray-100"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-4 py-8 flex-1">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sidebar */}
          <aside
            className={`bg-white rounded-xl shadow-sm p-5 h-fit md:block ${
              menuOpen ? 'block' : 'hidden'
            }`}
          >
            <div className="border-b pb-5 mb-4">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
                <UserRound size={28} className="text-blue-600" />
              </div>

              <h2 className="font-bold text-[#172337] mt-3">{displayName}</h2>

              <p className="text-xs text-gray-500 mt-1 break-all">
                {user?.email}
              </p>
            </div>

            <nav className="space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon

                return (
                  <button
                    key={item.id}
                    onClick={() => switchSection(item.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition ${
                      activeSection === item.id
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon size={18} />
                    {item.label}
                  </button>
                )
              })}

              <button
                onClick={() => navigate('/')}
                className="w-full flex md:hidden items-center gap-3 p-3 rounded-lg text-sm font-medium text-blue-600 hover:bg-blue-50"
              >
                <ArrowLeft size={18} />
                Continue Shopping
              </button>

              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut size={18} />
                {isLoggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </nav>
          </aside>

          {/* Main Content: Profile and Order Details */}
          <main className="md:col-span-3 space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h1 className="text-2xl font-bold text-[#172337]">
                My Account
              </h1>
              <p className="text-gray-500 text-sm mt-1">
                View your profile information and order details.
              </p>
            </div>

            {/* Profile Section */}
            {showProfile && (
              <section className="bg-white rounded-xl shadow-sm p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-[#172337]">
                      Profile Details
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Manage your personal account details.
                    </p>
                  </div>

                  {!isEditing && (
                    <button
                      onClick={() => {
                        setIsEditing(true)
                        setMessage('')
                      }}
                      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                    >
                      <Pencil size={16} /> Edit Profile
                    </button>
                  )}
                </div>

                {message && (
                  <div
                    className={`p-3 rounded-lg text-sm mb-5 ${
                      messageType === 'success'
                        ? 'bg-green-50 text-green-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {message}
                  </div>
                )}

                {isEditing ? (
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-blue-600"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className="w-full border border-gray-200 bg-gray-100 rounded-lg px-4 py-3 text-gray-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Enter 10-digit phone number"
                        maxLength={10}
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-blue-600"
                      />
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium disabled:opacity-50"
                      >
                        <Save size={18} />
                        {isSaving ? 'Saving...' : 'Save Changes'}
                      </button>

                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        disabled={isSaving}
                        className="flex items-center gap-2 border border-gray-300 text-gray-600 px-6 py-2.5 rounded-lg hover:bg-gray-50"
                      >
                        <XCircle size={18} /> Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/60">
                      <p className="text-xs text-gray-500 flex items-center gap-1.5">
                        <UserRound size={14} className="text-blue-600" />
                        Full Name
                      </p>
                      <p className="font-semibold text-[#172337] mt-1.5">
                        {displayName}
                      </p>
                    </div>

                    <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/60">
                      <p className="text-xs text-gray-500 flex items-center gap-1.5">
                        <Mail size={14} className="text-blue-600" />
                        Email Address
                      </p>
                      <p className="font-semibold text-[#172337] mt-1.5 break-all">
                        {user?.email}
                      </p>
                    </div>

                    <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/60">
                      <p className="text-xs text-gray-500 flex items-center gap-1.5">
                        <Phone size={14} className="text-blue-600" />
                        Phone Number
                      </p>
                      <p className="font-semibold text-[#172337] mt-1.5">
                        {phone || 'Not provided'}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Order Details Section */}
            {showOrders && (
              <section className="bg-white rounded-xl shadow-sm p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-[#172337]">
                      Order Details
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      {isLoadingOrders
                        ? 'Loading orders...'
                        : `${orders.length} order(s) placed`}
                    </p>
                  </div>

                  <Link
                    to="/my-orders"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                  >
                    Track &amp; Review Orders
                  </Link>
                </div>

                {ordersError && (
                  <div className="mb-5 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
                    {ordersError}
                  </div>
                )}

                {isLoadingOrders ? (
                  <p className="text-center text-gray-500 py-8">
                    Loading your order details...
                  </p>
                ) : orders.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-gray-300 rounded-xl">
                    <Package size={42} className="mx-auto text-gray-400" />
                    <h3 className="font-semibold text-gray-700 mt-4">
                      No orders yet
                    </h3>
                    <p className="text-sm text-gray-500 mt-2">
                      Your order details will appear here once you purchase a product.
                    </p>
                    <button
                      onClick={() => navigate('/')}
                      className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="border border-gray-200 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-3">
                          <div>
                            <p className="font-bold text-[#172337]">
                              Order #{order.id}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(order.created_at).toLocaleString('en-IN')}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-xs capitalize px-2.5 py-1 rounded-full font-semibold ${getStatusBadgeClass(
                                order.order_status
                              )}`}
                            >
                              {order.order_status}
                            </span>
                            <span className="text-xs capitalize px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 font-medium">
                              Payment: {order.payment_status}
                            </span>
                            <span className="font-bold text-blue-700 ml-1">
                              ₹{formatPrice(order.total_amount)}
                            </span>
                          </div>
                        </div>

                        {order.items?.length > 0 && (
                          <div className="space-y-2.5">
                            {order.items.map((item) => {
                              const qty = Math.max(1, Number(item.quantity || 1))
                              const lineSubtotal = Number(
                                item.subtotal ??
                                  Number(item.unit_price ?? item.price ?? 0) * qty
                              )
                              const unitPrice = Number(
                                item.unit_price ?? item.price ?? lineSubtotal / qty
                              )

                              return (
                                <div
                                  key={item.id}
                                  className="flex flex-wrap items-center justify-between gap-3 text-sm bg-gray-50 rounded-lg px-3.5 py-2.5"
                                >
                                  <div className="min-w-0">
                                    {item.product_id ? (
                                      <Link
                                        to={`/product/${item.product_id}`}
                                        className="font-semibold text-[#172337] hover:text-blue-600"
                                      >
                                        {item.product_name}
                                      </Link>
                                    ) : (
                                      <p className="font-semibold text-[#172337]">
                                        {item.product_name}
                                      </p>
                                    )}
                                    <p className="text-xs text-gray-500">
                                      {item.product_brand ? `${item.product_brand} · ` : ''}
                                      Qty: {qty} × ₹{formatPrice(unitPrice)}
                                    </p>
                                  </div>
                                  <span className="font-semibold text-[#172337]">
                                    ₹{formatPrice(lineSubtotal)}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        )}

                        {order.shipping_address && (
                          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 pt-1">
                            <p className="flex items-start gap-1.5">
                              <MapPin size={14} className="shrink-0 mt-0.5 text-gray-400" />
                              <span>
                                {order.shipping_name} ({order.shipping_phone}) —{' '}
                                {order.shipping_address}, {order.shipping_city},{' '}
                                {order.shipping_state} {order.shipping_pincode}
                              </span>
                            </p>

                            <Link
                              to="/my-orders"
                              className="text-blue-600 font-semibold hover:underline shrink-0"
                            >
                              View Tracking &rarr;
                            </Link>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </main>
        </div>
      </div>

      <footer className="text-center text-sm text-gray-500 py-6">
        © {new Date().getFullYear()} ZENTRO Electronics. All rights reserved.
      </footer>
    </div>
  )
}

export default CustomerDashboard
