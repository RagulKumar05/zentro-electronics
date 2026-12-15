
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import {
  ArrowLeft,
  CheckCircle,
  Package,
  Truck,
  Clock,
  XCircle,
} from 'lucide-react'

const money = (value) =>
  Number(value || 0).toLocaleString('en-IN')

const stages = ['pending', 'confirmed', 'shipped', 'delivered']

function MyOrders() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadOrders = async () => {
      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user

      if (!user) {
        navigate('/signin')
        return
      }

      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (orderError) {
        if (mounted) {
          setError(orderError.message)
          setLoading(false)
        }
        return
      }

      const orderIds = (orderData || []).map((order) => order.id)

      let itemData = []

      if (orderIds.length > 0) {
        const { data, error: itemError } = await supabase
          .from('order_items')
          .select('*')
          .in('order_id', orderIds)

        if (itemError) {
          if (mounted) setError(itemError.message)
        } else {
          itemData = data || []
        }
      }

      if (mounted) {
        setOrders((orderData || []).map((order) => ({
          ...order,
          items: itemData.filter((item) => item.order_id === order.id),
        })))
        setLoading(false)
      }
    }

    loadOrders()

    return () => {
      mounted = false
    }
  }, [navigate])

  const getStageIndex = (status) => stages.indexOf(status)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading your orders...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F1F3F6]">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="font-bold text-2xl text-blue-600">
            ZENTRO
          </Link>

          <Link to="/" className="text-sm text-blue-600 flex items-center gap-2">
            <ArrowLeft size={17} />
            Continue Shopping
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#172337]">
          My Orders
        </h1>

        <p className="text-gray-500 mt-2">
          View your purchases and track their delivery status.
        </p>

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mt-5">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white rounded-xl text-center p-10 mt-7">
            <Package size={55} className="mx-auto text-gray-300" />
            <h2 className="font-bold text-xl mt-4">No orders yet</h2>
            <p className="text-gray-500 mt-2">
              Your completed purchases will appear here.
            </p>
            <Link
              to="/"
              className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg mt-5 font-semibold"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-6 mt-7">
            {orders.map((order) => {
              const stageIndex = getStageIndex(order.order_status)
              const cancelled = order.order_status === 'cancelled'

              return (
                <section
                  key={order.id}
                  className="bg-white rounded-xl shadow-sm p-5 sm:p-7"
                >
                  <div className="flex flex-wrap justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-500">Order Number</p>
                      <h2 className="font-bold text-lg text-[#172337]">
                        #{order.id}
                      </h2>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(order.created_at).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-gray-500">Order Total</p>
                      <p className="font-bold text-xl text-blue-700">
                        ₹{money(order.total_amount)}
                      </p>
                      <p className="text-xs text-green-600 mt-1">
                        Payment: {order.payment_status}
                      </p>
                    </div>
                  </div>

                  <div className="border-t my-5" />

                  <div className="space-y-4">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex gap-4 items-center">
                        <div className="w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
                          {item.product_image ? (
                            <img
                              src={item.product_image}
                              alt={item.product_name}
                              className="w-full h-full object-contain p-2"
                            />
                          ) : (
                            <Package className="text-gray-300" />
                          )}
                        </div>

                        <div className="flex-1">
                          <p className="font-semibold text-sm text-[#172337]">
                            {item.product_name}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {item.product_brand}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Quantity: {item.quantity}
                          </p>
                        </div>

                        <p className="font-semibold text-sm">
                          ₹{money(item.subtotal)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="border-t my-5" />

                  <div>
                    <h3 className="font-bold text-[#172337] flex items-center gap-2">
                      <Truck size={19} className="text-blue-600" />
                      Order Tracking
                    </h3>

                    {cancelled ? (
                      <p className="mt-4 text-red-600 flex items-center gap-2">
                        <XCircle size={18} />
                        This order has been cancelled.
                      </p>
                    ) : (
                      <div className="grid grid-cols-4 gap-2 mt-6">
                        {stages.map((stage, index) => {
                          const active = index <= stageIndex

                          return (
                            <div key={stage} className="text-center">
                              <div
                                className={`mx-auto w-9 h-9 rounded-full flex items-center justify-center ${
                                  active
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-400'
                                }`}
                              >
                                {index === 0 && <Clock size={17} />}
                                {index === 1 && <CheckCircle size={17} />}
                                {index === 2 && <Truck size={17} />}
                                {index === 3 && <Package size={17} />}
                              </div>

                              <p className={`text-[10px] sm:text-xs mt-2 capitalize ${
                                active ? 'text-green-700 font-semibold' : 'text-gray-400'
                              }`}>
                                {stage}
                              </p>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4 mt-6 text-sm">
                    <p className="font-semibold text-[#172337]">
                      Delivery Address
                    </p>
                    <p className="text-gray-600 mt-2">
                      {order.shipping_name}, {order.shipping_phone}
                    </p>
                    <p className="text-gray-600">
                      {order.shipping_address}, {order.shipping_city},
                      {' '}{order.shipping_state} - {order.shipping_pincode}
                    </p>
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

export default MyOrders
