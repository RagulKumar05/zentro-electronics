import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import ProductImage from '../components/ProductImage'
import { formatPrice } from '../constants/store'
import {
  ArrowLeft,
  CheckCircle,
  Package,
  Truck,
  Clock,
  XCircle,
  Star,
  Pencil,
  Trash2,
  Send,
  X,
  RefreshCw,
} from 'lucide-react'

const stages = ['pending', 'confirmed', 'shipped', 'delivered']

function MyOrders() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const placedOrderId = searchParams.get('placed')

  const [orders, setOrders] = useState([])
  const [reviews, setReviews] = useState({})
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)

  const [activeReviewKey, setActiveReviewKey] = useState(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [savingReview, setSavingReview] = useState(false)
  const [deletingReviewId, setDeletingReviewId] = useState(null)

  const showNotice = (text, type = 'info') => {
    setNotice(text ? { text, type } : null)
  }

  const fetchOrdersData = useCallback(async () => {
    const { data: authData } = await supabase.auth.getUser()
    const user = authData?.user

    if (!user) {
      navigate('/signin')
      return
    }

    setError('')

    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (orderError) {
      setError(orderError.message)
      setLoading(false)
      setRefreshing(false)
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
        setError(itemError.message)
      } else {
        itemData = data || []
      }
    }

    const productIds = [
      ...new Set(itemData.map((item) => item.product_id).filter(Boolean)),
    ]

    let reviewMap = {}

    if (productIds.length > 0) {
      const { data: reviewData, error: reviewError } = await supabase
        .from('reviews')
        .select('*')
        .eq('user_id', user.id)
        .in('product_id', productIds)

      if (reviewError) {
        setError(reviewError.message)
      } else {
        reviewMap = (reviewData || []).reduce((result, review) => {
          result[review.product_id] = review
          return result
        }, {})
      }
    }

    setReviews(reviewMap)
    setOrders(
      (orderData || []).map((order) => ({
        ...order,
        items: itemData.filter((item) => item.order_id === order.id),
      }))
    )
    setLoading(false)
    setRefreshing(false)
  }, [navigate])

  useEffect(() => {
    let active = true

    const init = async () => {
      if (active) {
        await fetchOrdersData()
      }
    }

    init()

    return () => {
      active = false
    }
  }, [fetchOrdersData])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchOrdersData()
  }

  const getStageIndex = (status) => stages.indexOf(status)

  const openReviewForm = (orderId, productId) => {
    const existingReview = reviews[productId]

    setActiveReviewKey(`${orderId}:${productId}`)
    setReviewRating(existingReview?.rating || 5)
    setReviewText(existingReview?.review_text || '')
    showNotice('')
  }

  const closeReviewForm = () => {
    setActiveReviewKey(null)
    setReviewRating(5)
    setReviewText('')
  }

  const submitReview = async (productId) => {
    const trimmedText = reviewText.trim()

    if (reviewRating < 1 || reviewRating > 5) {
      showNotice('Please select a rating between 1 and 5 stars.', 'error')
      return
    }

    if (trimmedText.length < 3 || trimmedText.length > 1000) {
      showNotice('Review must contain between 3 and 1000 characters.', 'error')
      return
    }

    setSavingReview(true)
    showNotice('')

    const { data: authData } = await supabase.auth.getUser()
    const user = authData?.user

    if (!user) {
      navigate('/signin')
      setSavingReview(false)
      return
    }

    const existingReview = reviews[productId]
    let result

    if (existingReview) {
      result = await supabase
        .from('reviews')
        .update({
          rating: reviewRating,
          review_text: trimmedText,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingReview.id)
        .eq('user_id', user.id)
        .select()
        .single()
    } else {
      result = await supabase
        .from('reviews')
        .insert({
          product_id: productId,
          user_id: user.id,
          rating: reviewRating,
          review_text: trimmedText,
        })
        .select()
        .single()
    }

    if (result.error) {
      showNotice(`Unable to save review: ${result.error.message}`, 'error')
    } else {
      setReviews((previous) => ({
        ...previous,
        [productId]: result.data,
      }))

      showNotice(
        existingReview
          ? 'Your review has been updated!'
          : 'Thank you! Your review has been submitted.',
        'success'
      )

      closeReviewForm()
    }

    setSavingReview(false)
  }

  const deleteReview = async (productId) => {
    const existingReview = reviews[productId]

    if (!existingReview) return

    const confirmed = window.confirm(
      'Are you sure you want to delete this review?'
    )

    if (!confirmed) return

    setDeletingReviewId(productId)
    showNotice('')

    const { error: deleteError } = await supabase
      .from('reviews')
      .delete()
      .eq('id', existingReview.id)

    if (deleteError) {
      showNotice(`Unable to delete review: ${deleteError.message}`, 'error')
    } else {
      setReviews((previous) => {
        const updated = { ...previous }
        delete updated[productId]
        return updated
      })

      showNotice('Your review has been deleted.', 'success')
    }

    setDeletingReviewId(null)
  }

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
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <Link to="/" className="font-bold text-2xl text-blue-600">
            ZENTRO
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="text-sm text-gray-600 hover:text-blue-600 font-medium"
            >
              My Account
            </Link>
            <Link
              to="/"
              className="text-sm text-blue-600 flex items-center gap-2 font-semibold"
            >
              <ArrowLeft size={17} />
              Continue Shopping
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#172337]">
              My Orders
            </h1>
            <p className="text-gray-500 mt-2">
              View your purchases and track their delivery status.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium shadow-sm disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            Refresh Status
          </button>
        </div>

        {placedOrderId && (
          <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-xl mt-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle className="text-green-600 shrink-0" size={20} />
              <p className="text-sm font-medium">
                Order #{placedOrderId} placed successfully! Thank you for shopping with ZENTRO.
              </p>
            </div>
            <button
              onClick={() => setSearchParams({}, { replace: true })}
              aria-label="Dismiss order confirmation"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mt-5 text-sm">
            {error}
          </div>
        )}

        {notice?.text && (
          <div
            className={`border p-4 rounded-lg mt-5 flex items-center justify-between gap-3 ${
              notice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : notice.type === 'success'
                  ? 'bg-green-50 border-green-200 text-green-700'
                  : 'bg-blue-50 border-blue-100 text-blue-700'
            }`}
          >
            <p className="text-sm">{notice.text}</p>
            <button
              onClick={() => showNotice('')}
              aria-label="Close notification"
            >
              <X size={18} />
            </button>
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
              const delivered = order.order_status === 'delivered'
              const paymentColor =
                order.payment_status === 'success'
                  ? 'text-green-600'
                  : order.payment_status === 'failed'
                    ? 'text-red-600'
                    : 'text-amber-600'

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
                        ₹{formatPrice(order.total_amount)}
                      </p>
                      <p className={`text-xs mt-1 capitalize font-medium ${paymentColor}`}>
                        Payment: {order.payment_status}
                      </p>
                    </div>
                  </div>

                  <div className="border-t my-5" />

                  <div className="space-y-5">
                    {order.items.map((item) => {
                      const productReview = item.product_id
                        ? reviews[item.product_id]
                        : null

                      const reviewKey = `${order.id}:${item.product_id}`
                      const reviewFormOpen =
                        Boolean(item.product_id) && activeReviewKey === reviewKey

                      return (
                        <div
                          key={item.id}
                          className="border-b border-gray-100 pb-5 last:border-0"
                        >
                          <div className="flex gap-4 items-center">
                            <div className="w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center shrink-0 p-2">
                              <ProductImage
                                src={item.product_image}
                                alt={item.product_name}
                                className="w-full h-full object-contain"
                                iconSize={24}
                              />
                            </div>

                            <div className="flex-1 min-w-0">
                              {item.product_id ? (
                                <Link
                                  to={`/product/${item.product_id}`}
                                  className="font-semibold text-sm text-[#172337] hover:text-blue-600"
                                >
                                  {item.product_name}
                                </Link>
                              ) : (
                                <p className="font-semibold text-sm text-[#172337]">
                                  {item.product_name}
                                </p>
                              )}
                              <p className="text-xs text-gray-500 mt-1">
                                {item.product_brand}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                Quantity: {item.quantity}
                              </p>
                            </div>

                            <p className="font-semibold text-sm">
                              ₹{formatPrice(item.subtotal)}
                            </p>
                          </div>

                          {delivered && item.product_id && (
                            <div className="mt-4 ml-0 sm:ml-20">
                              {productReview && !reviewFormOpen ? (
                                <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4">
                                  <div className="flex flex-wrap justify-between gap-3">
                                    <div>
                                      <p className="text-sm font-semibold text-[#172337]">
                                        Your Review
                                      </p>

                                      <div className="flex items-center gap-1 mt-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                          <Star
                                            key={star}
                                            size={17}
                                            className={
                                              star <= productReview.rating
                                                ? 'fill-yellow-400 text-yellow-400'
                                                : 'text-gray-300'
                                            }
                                          />
                                        ))}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      <button
                                        onClick={() =>
                                          openReviewForm(
                                            order.id,
                                            item.product_id
                                          )
                                        }
                                        className="text-blue-600 text-sm font-semibold flex items-center gap-1"
                                      >
                                        <Pencil size={15} />
                                        Edit
                                      </button>

                                      <button
                                        onClick={() =>
                                          deleteReview(item.product_id)
                                        }
                                        disabled={
                                          deletingReviewId === item.product_id
                                        }
                                        className="text-red-500 text-sm font-semibold flex items-center gap-1 disabled:opacity-50"
                                      >
                                        <Trash2 size={15} />
                                        {deletingReviewId === item.product_id
                                          ? 'Deleting...'
                                          : 'Delete'}
                                      </button>
                                    </div>
                                  </div>

                                  <p className="text-sm text-gray-700 mt-3 whitespace-pre-line">
                                    {productReview.review_text}
                                  </p>
                                </div>
                              ) : (
                                !reviewFormOpen && (
                                  <button
                                    onClick={() =>
                                      openReviewForm(order.id, item.product_id)
                                    }
                                    className="inline-flex items-center gap-2 bg-yellow-50 hover:bg-yellow-100 text-yellow-700 border border-yellow-200 px-4 py-2 rounded-lg text-sm font-semibold"
                                  >
                                    <Star size={17} />
                                    Rate & Review Product
                                  </button>
                                )
                              )}

                              {reviewFormOpen && (
                                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                  <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-bold text-[#172337]">
                                      {productReview
                                        ? 'Edit Your Review'
                                        : 'Write a Review'}
                                    </h3>

                                    <button
                                      onClick={closeReviewForm}
                                      className="text-gray-500 hover:text-gray-800"
                                      aria-label="Close review form"
                                    >
                                      <X size={19} />
                                    </button>
                                  </div>

                                  <p className="text-sm text-gray-500 mt-3">
                                    Select your rating
                                  </p>

                                  <div className="flex items-center gap-2 mt-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={star}
                                        type="button"
                                        onClick={() => setReviewRating(star)}
                                        aria-label={`Rate ${star} out of 5`}
                                      >
                                        <Star
                                          size={27}
                                          className={
                                            star <= reviewRating
                                              ? 'fill-yellow-400 text-yellow-400'
                                              : 'text-gray-300'
                                          }
                                        />
                                      </button>
                                    ))}
                                    <span className="text-sm text-gray-600 ml-1">
                                      {reviewRating}/5
                                    </span>
                                  </div>

                                  <label className="block text-sm font-semibold text-[#172337] mt-4 mb-2">
                                    Your experience
                                  </label>

                                  <textarea
                                    value={reviewText}
                                    onChange={(event) =>
                                      setReviewText(event.target.value)
                                    }
                                    placeholder="Share your experience with this product..."
                                    rows={4}
                                    maxLength={1000}
                                    className="w-full border border-gray-300 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                                  />

                                  <p className="text-xs text-gray-400 text-right mt-1">
                                    {reviewText.length}/1000 characters
                                  </p>

                                  <button
                                    onClick={() =>
                                      submitReview(item.product_id)
                                    }
                                    disabled={savingReview}
                                    className="mt-3 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                                  >
                                    <Send size={16} />
                                    {savingReview
                                      ? 'Submitting...'
                                      : productReview
                                        ? 'Update Review'
                                        : 'Submit Review'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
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

                              <p
                                className={`text-[10px] sm:text-xs mt-2 capitalize ${
                                  active
                                    ? 'text-green-700 font-semibold'
                                    : 'text-gray-400'
                                }`}
                              >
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
                      {order.shipping_address}, {order.shipping_city},{' '}
                      {order.shipping_state} - {order.shipping_pincode}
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
