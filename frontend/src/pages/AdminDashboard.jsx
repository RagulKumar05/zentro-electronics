import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import ProductImage from '../components/ProductImage'
import { CATEGORIES } from '../constants/store'
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  RefreshCw,
  LogOut,
  IndianRupee,
  Boxes,
  TrendingUp,
  Clock,
  ShieldCheck,
  AlertCircle,
  Store,
} from 'lucide-react'

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
]

const emptyProduct = {
  name: '',
  brand: '',
  category: CATEGORIES[0],
  description: '',
  image_url: '',
  mrp: '',
  offer_price: '',
  stock: '',
}

const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

export default function AdminDashboard() {
  const navigate = useNavigate()

  const [user, setUser] = useState(null)
  const [authorized, setAuthorized] = useState(false)
  const [checking, setChecking] = useState(true)

  const [activeTab, setActiveTab] = useState('overview')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [orderItems, setOrderItems] = useState([])

  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyProduct)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  const showMessage = (text, type = 'info') => {
    setMessage(text ? { text, type } : null)
  }

  const loadData = useCallback(async () => {
    setLoading(true)

    try {
      const [
        { data: productData, error: productError },
        { data: orderData, error: orderError },
      ] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false }),
      ])

      if (productError) throw productError
      if (orderError) throw orderError

      const safeOrders = orderData || []
      setProducts(productData || [])
      setOrders(safeOrders)

      if (safeOrders.length > 0) {
        const orderIds = safeOrders.map((order) => order.id)

        const { data: items, error: itemsError } = await supabase
          .from('order_items')
          .select('*')
          .in('order_id', orderIds)

        if (itemsError) throw itemsError
        setOrderItems(items || [])
      } else {
        setOrderItems([])
      }
    } catch (error) {
      console.error('Admin data loading error:', error)
      showMessage(error.message || 'Unable to load dashboard data.', 'error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const verifyAndLoad = async () => {
      try {
        const {
          data: { user: currentUser },
          error,
        } = await supabase.auth.getUser()

        if (error || !currentUser) {
          if (active) navigate('/signin', { replace: true })
          return
        }

        if (!active) return
        setUser(currentUser)

        const { data: roleData, error: roleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', currentUser.id)
          .maybeSingle()

        if (roleError) throw roleError

        if (roleData?.role !== 'admin') {
          if (active) navigate('/dashboard', { replace: true })
          return
        }

        if (!active) return
        setAuthorized(true)
        setChecking(false)
        await loadData()
      } catch (error) {
        console.error('Admin verification error:', error)
        if (active) {
          showMessage(error.message || 'Unable to verify admin access.', 'error')
          setChecking(false)
        }
      }
    }

    verifyAndLoad()

    return () => {
      active = false
    }
  }, [navigate, loadData])

  function openAddForm() {
    setEditingId(null)
    setForm(emptyProduct)
    setFormError('')
    setShowForm(true)
  }

  function openEditForm(product) {
    setEditingId(product.id)
    setForm({
      name: product.name || '',
      brand: product.brand || '',
      category: product.category || CATEGORIES[0],
      description: product.description || '',
      image_url: product.image_url || '',
      mrp: product.mrp ?? '',
      offer_price: product.offer_price ?? '',
      stock: product.stock ?? '',
    })
    setFormError('')
    setShowForm(true)
  }

  async function saveProduct(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    showMessage('')

    const mrp = Number(form.mrp)
    const offerPrice = Number(form.offer_price)
    const stock = Number(form.stock)
    const imageUrl = form.image_url.trim()

    if (
      !form.name.trim() ||
      !form.brand.trim() ||
      !form.category.trim() ||
      !Number.isFinite(mrp) ||
      !Number.isFinite(offerPrice) ||
      !Number.isInteger(stock) ||
      mrp <= 0 ||
      offerPrice < 0 ||
      offerPrice > mrp ||
      stock < 0
    ) {
      setFormError(
        'Please enter valid product details. MRP must be > 0, offer price cannot exceed MRP, and stock must be a whole number ≥ 0.'
      )
      setSaving(false)
      return
    }

    if (imageUrl && !/^https?:\/\/.+/i.test(imageUrl)) {
      setFormError('Product image URL must start with http:// or https://')
      setSaving(false)
      return
    }

    const productData = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      image_url: imageUrl,
      mrp,
      offer_price: offerPrice,
      stock,
    }

    try {
      let result

      if (editingId) {
        result = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingId)
      } else {
        result = await supabase.from('products').insert(productData)
      }

      if (result.error) throw result.error

      const wasEditing = Boolean(editingId)
      setShowForm(false)
      setForm(emptyProduct)
      setEditingId(null)
      setFormError('')
      showMessage(
        wasEditing
          ? 'Product updated successfully.'
          : 'Product added successfully.',
        'success'
      )
      await loadData()
    } catch (error) {
      setFormError(error.message || 'Unable to save product.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteProduct(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this product?'
    )

    if (!confirmed) return

    try {
      const { error } = await supabase.from('products').delete().eq('id', id)

      if (error) throw error

      showMessage('Product deleted successfully.', 'success')
      await loadData()
    } catch (error) {
      showMessage(error.message || 'Unable to delete product.', 'error')
    }
  }

  async function updateOrderStatus(orderId, status) {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ order_status: status })
        .eq('id', orderId)

      if (error) throw error

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId ? { ...order, order_status: status } : order
        )
      )

      showMessage(`Order #${orderId} status updated to ${status}.`, 'success')
    } catch (error) {
      showMessage(error.message || 'Unable to update order status.', 'error')
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      showMessage(error.message, 'error')
      return
    }

    navigate('/signin', { replace: true })
  }

  const totalRevenue = orders
    .filter(
      (order) =>
        order.payment_status === 'success' && order.order_status !== 'cancelled'
    )
    .reduce((total, order) => total + Number(order.total_amount || 0), 0)

  const pendingOrders = orders.filter(
    (order) => order.order_status === 'pending'
  ).length

  const lowStock = products.filter(
    (product) => Number(product.stock) <= 5
  ).length

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.brand} ${product.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const filteredOrders = orders.filter((order) =>
    `${order.id} ${order.shipping_name} ${order.shipping_phone}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <RefreshCw className="animate-spin mr-3" />
        Verifying administrator access...
      </div>
    )
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-6">
        <div className="text-center">
          <AlertCircle className="mx-auto mb-3 text-red-400" size={40} />
          <h2 className="text-xl font-bold">Admin access unavailable</h2>
          <p className="text-slate-400 mt-2">{message?.text}</p>
          <Link to="/" className="text-blue-400 mt-4 inline-block hover:underline">
            Return to homepage
          </Link>
        </div>
      </div>
    )
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
  ]

  const categoryOptions =
    form.category && !CATEGORIES.includes(form.category)
      ? [form.category, ...CATEGORIES]
      : CATEGORIES

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 bg-slate-950 text-white md:flex md:flex-col">
        <div className="border-b border-slate-800 px-6 py-6">
          <h1 className="text-2xl font-black tracking-wide">
            ZENTRO<span className="text-blue-400">.</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">ADMIN CONTROL PANEL</p>
        </div>

        <nav className="flex-1 space-y-2 p-4">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setActiveTab(id)
                setSearch('')
                showMessage('')
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                activeTab === id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}

          <Link
            to="/"
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-slate-800 transition"
          >
            <Store size={19} />
            View Storefront
          </Link>
        </nav>

        <div className="border-t border-slate-800 p-4">
          <p className="truncate text-sm font-semibold text-white">
            {user?.user_metadata?.full_name || 'Admin'}
          </p>
          <p className="mb-3 truncate text-xs text-slate-400">{user?.email}</p>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-h-screen md:ml-64">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">Admin Dashboard</h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Manage your ZENTRO Electronics store
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </header>

        <div className="border-b border-slate-200 bg-white px-3 py-2 md:hidden">
          <div className="flex gap-2 overflow-x-auto">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id)
                  setSearch('')
                  showMessage('')
                }}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                  activeTab === id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700"
            >
              <Store size={16} />
              Store
            </Link>
            <button
              onClick={logout}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>

        <section className="p-4 sm:p-8">
          {message?.text && (
            <div
              className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                message.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : message.type === 'success'
                    ? 'border-green-200 bg-green-50 text-green-700'
                    : 'border-blue-200 bg-blue-50 text-blue-800'
              }`}
            >
              <span>{message.text}</span>
              <button
                onClick={() => showMessage('')}
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <>
              <div className="mb-6">
                <h3 className="text-lg font-bold">Store Overview</h3>
                <p className="text-sm text-slate-500">
                  Here&apos;s what&apos;s happening in your store.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Total Products',
                    value: products.length,
                    icon: Package,
                    color: 'text-blue-600',
                    bg: 'bg-blue-100',
                  },
                  {
                    label: 'Total Orders',
                    value: orders.length,
                    icon: ShoppingBag,
                    color: 'text-purple-600',
                    bg: 'bg-purple-100',
                  },
                  {
                    label: 'Net Paid Revenue',
                    value: money(totalRevenue),
                    icon: IndianRupee,
                    color: 'text-green-600',
                    bg: 'bg-green-100',
                  },
                  {
                    label: 'Pending Orders',
                    value: pendingOrders,
                    icon: Clock,
                    color: 'text-orange-600',
                    bg: 'bg-orange-100',
                  },
                ].map((item) => {
                  const Icon = item.icon

                  return (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div
                        className={`mb-4 inline-flex rounded-xl p-3 ${item.bg} ${item.color}`}
                      >
                        <Icon size={22} />
                      </div>
                      <p className="text-sm text-slate-500">{item.label}</p>
                      <h3 className="mt-1 text-2xl font-bold">{item.value}</h3>
                    </div>
                  )
                })}
              </div>

              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Boxes className="text-blue-600" />
                    <h3 className="font-bold">Inventory Summary</h3>
                  </div>
                  <div className="flex justify-between border-b py-3 text-sm">
                    <span className="text-slate-500">Available products</span>
                    <strong>{products.length}</strong>
                  </div>
                  <div className="flex justify-between py-3 text-sm">
                    <span className="text-slate-500">
                      Low stock (5 or less)
                    </span>
                    <strong className="text-orange-600">{lowStock}</strong>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <TrendingUp className="text-green-600" />
                    <h3 className="font-bold">Recent Orders</h3>
                  </div>
                  {orders.slice(0, 5).length === 0 ? (
                    <p className="py-4 text-sm text-slate-500">
                      No orders yet.
                    </p>
                  ) : (
                    orders.slice(0, 5).map((order) => (
                      <div
                        key={order.id}
                        className="flex justify-between gap-3 border-b py-3 text-sm last:border-0"
                      >
                        <div>
                          <strong>Order #{order.id}</strong>
                          <p className="text-xs text-slate-500">
                            {order.shipping_name}
                          </p>
                        </div>
                        <strong>{money(order.total_amount)}</strong>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'products' && (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">Product Management</h3>
                  <p className="text-sm text-slate-500">
                    Add, edit and manage your store products.
                  </p>
                </div>
                <button
                  onClick={openAddForm}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Plus size={18} />
                  Add Product
                </button>
              </div>

              <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4">
                <Search size={18} className="text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products..."
                  className="w-full bg-transparent py-3 text-sm outline-none"
                />
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="p-4">Product</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">MRP</th>
                      <th className="p-4">Offer Price</th>
                      <th className="p-4">Stock</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((product) => (
                      <tr key={product.id}>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-lg border bg-slate-50 flex items-center justify-center p-1 shrink-0">
                              <ProductImage
                                src={product.image_url}
                                alt={product.name}
                                className="h-full w-full object-contain"
                                iconSize={20}
                              />
                            </div>
                            <div>
                              <p className="font-semibold">{product.name}</p>
                              <p className="text-xs text-slate-500">
                                {product.brand}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">{product.category}</td>
                        <td className="p-4">{money(product.mrp)}</td>
                        <td className="p-4 font-semibold">
                          {money(product.offer_price)}
                        </td>
                        <td className="p-4">
                          <span
                            className={
                              Number(product.stock) <= 5
                                ? 'font-semibold text-orange-600'
                                : ''
                            }
                          >
                            {product.stock}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEditForm(product)}
                              className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"
                              title="Edit product"
                              aria-label={`Edit ${product.name}`}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={() => deleteProduct(product.id)}
                              className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                              title="Delete product"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td
                          colSpan="6"
                          className="p-8 text-center text-slate-500"
                        >
                          No products found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'orders' && (
            <>
              <div className="mb-6">
                <h3 className="text-lg font-bold">Order Management</h3>
                <p className="text-sm text-slate-500">
                  View customer orders and update delivery status.
                </p>
              </div>

              <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4">
                <Search size={18} className="text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search order ID, customer or phone..."
                  className="w-full bg-transparent py-3 text-sm outline-none"
                />
              </div>

              <div className="space-y-5">
                {filteredOrders.map((order) => {
                  const items = orderItems.filter(
                    (item) => item.order_id === order.id
                  )

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
                        <div>
                          <h4 className="font-bold">Order #{order.id}</h4>
                          <p className="mt-1 text-xs text-slate-500">
                            {new Date(order.created_at).toLocaleString('en-IN')}
                          </p>
                          <p className="mt-1 text-sm font-medium">
                            {order.shipping_name}
                          </p>
                          <p className="text-sm text-slate-500">
                            {order.shipping_phone}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-bold">
                            {money(order.total_amount)}
                          </p>
                          <p className="text-xs text-slate-500">
                            Payment: {order.payment_status}
                          </p>
                        </div>
                      </div>

                      <div className="py-4">
                        <h5 className="mb-2 text-sm font-semibold">
                          Order Items
                        </h5>
                        {items.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            No item details found.
                          </p>
                        ) : (
                          items.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm last:border-0"
                            >
                              <span>
                                {item.product_name} × {item.quantity}
                              </span>
                              <strong>{money(item.subtotal)}</strong>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm">
                        <strong>Delivery Address</strong>
                        <p className="mt-1 text-slate-600">
                          {order.shipping_address}, {order.shipping_city},{' '}
                          {order.shipping_state} - {order.shipping_pincode}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-semibold">
                          Order Status
                        </span>
                        <select
                          value={order.order_status}
                          onChange={(event) =>
                            updateOrderStatus(order.id, event.target.value)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )
                })}

                {filteredOrders.length === 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
                    No orders found.
                  </div>
                )}
              </div>
            </>
          )}

          {loading && (
            <p className="mt-5 flex items-center gap-2 text-sm text-slate-500">
              <RefreshCw size={16} className="animate-spin" />
              Loading store data...
            </p>
          )}

          <footer className="mt-10 flex items-center justify-center gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500">
            <ShieldCheck size={15} />
            ZENTRO Admin Panel
          </footer>
        </section>
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h3>
                <p className="text-sm text-slate-500">
                  Enter the product information below.
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 hover:bg-slate-100"
                aria-label="Close product form"
              >
                <X />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={saveProduct} className="grid gap-4 sm:grid-cols-2">
              {[
                ['name', 'Product Name'],
                ['brand', 'Brand'],
              ].map(([field, label]) => (
                <label key={field} className="text-sm font-medium">
                  {label}
                  <input
                    required
                    value={form[field]}
                    onChange={(event) => {
                      setForm({ ...form, [field]: event.target.value })
                      setFormError('')
                    }}
                    placeholder={`Enter ${label.toLowerCase()}`}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                  />
                </label>
              ))}

              <label className="text-sm font-medium">
                Category
                <select
                  required
                  value={form.category}
                  onChange={(event) => {
                    setForm({ ...form, category: event.target.value })
                    setFormError('')
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                >
                  {categoryOptions.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-medium">
                Product Image URL
                <input
                  value={form.image_url}
                  onChange={(event) => {
                    setForm({ ...form, image_url: event.target.value })
                    setFormError('')
                  }}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                />
              </label>

              <label className="text-sm font-medium sm:col-span-2">
                Description
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(event) => {
                    setForm({ ...form, description: event.target.value })
                    setFormError('')
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                />
              </label>

              {[
                ['mrp', 'MRP'],
                ['offer_price', 'Offer Price'],
                ['stock', 'Stock Quantity'],
              ].map(([field, label]) => (
                <label key={field} className="text-sm font-medium">
                  {label}
                  <input
                    required
                    type="number"
                    min="0"
                    step={field === 'stock' ? '1' : '0.01'}
                    value={form[field]}
                    onChange={(event) => {
                      setForm({ ...form, [field]: event.target.value })
                      setFormError('')
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                  />
                </label>
              ))}

              <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Product'
                      : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
