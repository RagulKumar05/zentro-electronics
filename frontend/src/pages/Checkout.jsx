
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import {
  ArrowLeft,
  CreditCard,
  MapPin,
  Package,
  ShoppingBag,
  XCircle,
} from 'lucide-react'

const money = (value) =>
  Number(value || 0).toLocaleString('en-IN')

function Checkout() {
  const navigate = useNavigate()

  const [user, setUser] = useState(null)
  const [items, setItems] = useState([])
  const [addresses, setAddresses] = useState([])
  const [selectedAddress, setSelectedAddress] = useState('')
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [paymentResult, setPaymentResult] = useState('')
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    address_line: '',
    city: '',
    state: '',
    pincode: '',
  })

  useEffect(() => {
    let mounted = true

    const loadCheckout = async () => {
      const { data: authData } = await supabase.auth.getUser()
      const currentUser = authData?.user

      if (!currentUser) {
        navigate('/signin')
        return
      }

      if (!mounted) return
      setUser(currentUser)

      const { data: cartData, error: cartError } = await supabase
        .from('cart_items')
        .select('id, product_id, quantity')
        .eq('user_id', currentUser.id)

      if (cartError) {
        setError(cartError.message)
        setLoading(false)
        return
      }

      const productIds = (cartData || []).map((item) => item.product_id)

      if (productIds.length === 0) {
        setItems([])
      } else {
        const { data: productData, error: productError } = await supabase
          .from('products')
          .select('id, name, brand, image_url, offer_price, mrp, stock')
          .in('id', productIds)

        if (productError) {
          setError(productError.message)
        } else {
          const combined = (cartData || []).map((item) => ({
            ...item,
            product: (productData || []).find(
              (product) => product.id === item.product_id
            ),
          })).filter((item) => item.product)

          setItems(combined)
        }
      }

      const { data: addressData, error: addressError } = await supabase
        .from('addresses')
        .select('id, full_name, phone, address_line, city, state, pincode, is_default')
        .eq('user_id', currentUser.id)
        .order('is_default', { ascending: false })

      if (!addressError && mounted) {
        setAddresses(addressData || [])

        const defaultAddress = (addressData || []).find(
          (address) => address.is_default
        ) || addressData?.[0]

        if (defaultAddress) {
          setSelectedAddress(String(defaultAddress.id))
          setForm({
            full_name: defaultAddress.full_name || '',
            phone: defaultAddress.phone || '',
            address_line: defaultAddress.address_line || '',
            city: defaultAddress.city || '',
            state: defaultAddress.state || '',
            pincode: defaultAddress.pincode || '',
          })
        } else {
          setForm((previous) => ({
            ...previous,
            full_name: currentUser.user_metadata?.full_name || '',
            phone: currentUser.user_metadata?.phone || '',
          }))
        }
      }

      if (mounted) setLoading(false)
    }

    loadCheckout()

    return () => {
      mounted = false
    }
  }, [navigate])

  const subtotal = items.reduce(
    (total, item) =>
      total + Number(item.product?.offer_price || 0) * item.quantity,
    0
  )

  const updateForm = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const chooseAddress = (addressId) => {
    setSelectedAddress(addressId)

    const address = addresses.find(
      (item) => String(item.id) === addressId
    )

    if (address) {
      setForm({
        full_name: address.full_name || '',
        phone: address.phone || '',
        address_line: address.address_line || '',
        city: address.city || '',
        state: address.state || '',
        pincode: address.pincode || '',
      })
    }
  }

  const placeOrder = async (paymentSuccess) => {
    setError('')
    setPaymentResult('')

    if (!user) {
      navigate('/signin')
      return
    }

    if (items.length === 0) {
      setError('Your cart is empty.')
      return
    }

    if (
      !form.full_name.trim() ||
      !form.phone.trim() ||
      !form.address_line.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.pincode.trim()
    ) {
      setError('Please complete all delivery details.')
      return
    }

    setProcessing(true)

    const { data, error: orderError } = await supabase.rpc(
      'place_demo_order',
      {
        p_shipping_name: form.full_name,
        p_shipping_phone: form.phone,
        p_shipping_address: form.address_line,
        p_shipping_city: form.city,
        p_shipping_state: form.state,
        p_shipping_pincode: form.pincode,
        p_payment_success: paymentSuccess,
      }
    )

    setProcessing(false)

    if (orderError) {
      setError(orderError.message)
      return
    }

    if (data?.status === 'failed') {
      setPaymentResult('failed')
      return
    }

    if (data?.status === 'success') {
      setPaymentResult('success')
      navigate(`/my-orders?placed=${data.order_id}`)
    } else {
      setError(data?.message || 'Unable to place your order.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading checkout...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F1F3F6]">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="font-bold text-2xl text-blue-600">
            ZENTRO
          </Link>
          <Link to="/" className="text-sm text-blue-600 flex gap-2 items-center">
            <ArrowLeft size={17} /> Continue shopping
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#172337]">
          Checkout
        </h1>
        <p className="text-gray-500 mt-2">
          Confirm your delivery details and complete demo payment.
        </p>

        {error && (
          <div className="mt-5 bg-red-50 text-red-700 p-4 rounded-lg">
            {error}
          </div>
        )}

        {paymentResult === 'failed' && (
          <div className="mt-5 bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex gap-3">
            <XCircle />
            <div>
              <p className="font-semibold">Demo payment failed</p>
              <p className="text-sm">
                No order was placed and your cart has not been cleared.
                You can try again.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 mt-7">
          <section className="lg:col-span-2 space-y-6">

            <div className="bg-white rounded-xl p-5 sm:p-7 shadow-sm">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <MapPin className="text-blue-600" />
                Delivery Address
              </h2>

              {addresses.length > 0 && (
                <div className="mt-5">
                  <label className="block text-sm font-medium mb-2">
                    Select a saved address
                  </label>

                  <select
                    value={selectedAddress}
                    onChange={(event) => chooseAddress(event.target.value)}
                    className="w-full border rounded-lg p-3 outline-none focus:border-blue-600"
                  >
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {address.full_name} - {address.city}
                        {address.is_default ? ' (Default)' : ''}
                      </option>
                    ))}
                  </select>

                  <p className="text-xs text-gray-500 mt-2">
                    You can edit the delivery details below for this order.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                {[
                  ['full_name', 'Full Name'],
                  ['phone', 'Phone Number'],
                  ['address_line', 'Address'],
                  ['city', 'City'],
                  ['state', 'State'],
                  ['pincode', 'PIN Code'],
                ].map(([name, label]) => (
                  <div
                    key={name}
                    className={name === 'address_line' ? 'sm:col-span-2' : ''}
                  >
                    <label className="block text-sm font-medium mb-2">
                      {label}
                    </label>
                    <input
                      name={name}
                      value={form[name]}
                      onChange={updateForm}
                      required
                      className="w-full border rounded-lg p-3 outline-none focus:border-blue-600"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 sm:p-7 shadow-sm">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ShoppingBag className="text-blue-600" />
                Order Items
              </h2>

              {items.length === 0 ? (
                <div className="text-center py-10">
                  <ShoppingBag className="mx-auto text-gray-300" size={45} />
                  <p className="text-gray-500 mt-3">Your cart is empty.</p>
                  <Link to="/" className="text-blue-600 font-semibold mt-3 inline-block">
                    Browse products
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-4 border-b pb-4">
                      <div className="w-20 h-20 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
                        {item.product.image_url ? (
                          <img
                            src={item.product.image_url}
                            alt={item.product.name}
                            className="w-full h-full object-contain p-2"
                          />
                        ) : (
                          <Package className="text-gray-300" />
                        )}
                      </div>

                      <div className="flex-1">
                        <p className="font-semibold text-[#172337]">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {item.product.brand}
                        </p>
                        <p className="text-sm mt-2">
                          ₹{money(item.product.offer_price)} × {item.quantity}
                        </p>
                      </div>

                      <p className="font-bold">
                        ₹{money(Number(item.product.offer_price) * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl p-5 sm:p-7 shadow-sm">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <CreditCard className="text-blue-600" />
                Demo Payment
              </h2>

              <p className="text-sm text-gray-500 mt-3">
                This is a test payment simulation. No real payment will be
                collected.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                <button
                  disabled={processing || items.length === 0}
                  onClick={() => placeOrder(true)}
                  className="bg-green-600 text-white rounded-lg p-4 font-bold hover:bg-green-700 disabled:opacity-50"
                >
                  {processing ? 'Processing...' : 'Simulate Payment Success'}
                </button>

                <button
                  disabled={processing || items.length === 0}
                  onClick={() => placeOrder(false)}
                  className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-4 font-bold hover:bg-red-100 disabled:opacity-50"
                >
                  Simulate Payment Failure
                </button>
              </div>
            </div>
          </section>

          <aside className="bg-white rounded-xl p-5 sm:p-7 shadow-sm h-fit">
            <h2 className="font-bold text-lg">Order Summary</h2>

            <div className="flex justify-between mt-6 text-sm text-gray-600">
              <span>Items ({items.reduce((sum, item) => sum + item.quantity, 0)})</span>
              <span>₹{money(subtotal)}</span>
            </div>

            <div className="flex justify-between mt-3 text-sm text-gray-600">
              <span>Delivery</span>
              <span className="text-green-600">Free</span>
            </div>

            <div className="border-t my-5" />

            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-blue-700">₹{money(subtotal)}</span>
            </div>

            <p className="text-xs text-gray-400 mt-4">
              Final product prices and available stock are checked by the
              database when you place the demo order.
            </p>
          </aside>
        </div>
      </main>
    </div>
  )
}

export default Checkout
