import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { addOrSetCartItemForDirectBuy } from '../utils/cartActions'

export function useStorefront() {
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [wishlistIds, setWishlistIds] = useState([])
  const [currentUser, setCurrentUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [wishlistLoadingId, setWishlistLoadingId] = useState(null)
  const [notice, setNotice] = useState(null)

  const [cartItems, setCartItems] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [cartLoading, setCartLoading] = useState(false)
  const [cartActionId, setCartActionId] = useState(null)
  const [buyActionId, setBuyActionId] = useState(null)
  const [reviewStatsByProduct, setReviewStatsByProduct] = useState({})

  const showNotice = useCallback((text, type = 'info') => {
    setNotice(text ? { text, type } : null)
  }, [])

  const fetchCart = useCallback(
    async (userId) => {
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
      const productIds = [
        ...new Set(safeCart.map((item) => item.product_id).filter(Boolean)),
      ]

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
            product:
              (productData || []).find((p) => p.id === item.product_id) || null,
          }))
          .filter((item) => item.product)
        setCartItems(enriched)
      }

      setCartLoading(false)
    },
    [showNotice]
  )

  useEffect(() => {
    let mounted = true
    let initialUserId = null
    let initialResolved = false

    const loadUserExtras = async (userId) => {
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle()

      const adminUser = roleData?.role === 'admin'

      if (mounted) {
        setIsAdmin(adminUser)
      }

      if (adminUser) {
        if (mounted) {
          setWishlistIds([])
          setCartItems([])
          setCartOpen(false)
        }
        return
      }

      const { data: wishlistData } = await supabase
        .from('wishlist')
        .select('product_id')
        .eq('user_id', userId)

      if (mounted) {
        setWishlistIds((wishlistData || []).map((item) => item.product_id))
      }

      await fetchCart(userId)
    }

    const loadData = async () => {
      const sessionPromise = supabase.auth.getSession().then(async ({ data }) => {
        const sessionUser = data?.session?.user || null
        initialUserId = sessionUser?.id || null
        initialResolved = true

        if (!mounted) return

        setCurrentUser(sessionUser)
        if (sessionUser) {
          await loadUserExtras(sessionUser.id)
        }
      })

      const [{ data: productData, error: productError }, { data: reviewData }] =
        await Promise.all([
          supabase
            .from('products')
            .select('*')
            .gt('stock', 0)
            .order('created_at', { ascending: false }),
          supabase.from('reviews').select('product_id, rating'),
          sessionPromise,
        ])

      if (mounted) {
        if (!productError) {
          setProducts(productData || [])
        } else {
          showNotice(`Unable to load products: ${productError.message}`, 'error')
        }

        if (Array.isArray(reviewData)) {
          const grouped = {}
          for (const row of reviewData) {
            if (!row?.product_id) continue
            const entry = grouped[row.product_id] || { sum: 0, count: 0 }
            entry.sum += Number(row.rating || 0)
            entry.count += 1
            grouped[row.product_id] = entry
          }
          const statsMap = {}
          for (const [pid, stats] of Object.entries(grouped)) {
            statsMap[pid] = {
              avg: stats.count > 0 ? stats.sum / stats.count : 0,
              count: stats.count,
            }
          }
          setReviewStatsByProduct(statsMap)
        }

        setLoadingProducts(false)
      }
    }

    loadData()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      const user = session?.user || null

      if (
        event === 'INITIAL_SESSION' &&
        (!initialResolved || (user?.id || null) === initialUserId)
      ) {
        return
      }

      if (!user) {
        setCurrentUser(null)
        setIsAdmin(false)
        setWishlistIds([])
        setCartItems([])
        setCartOpen(false)
      } else {
        loadUserExtras(user.id).then(() => {
          if (mounted) setCurrentUser(user)
        })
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

    if (isAdmin) {
      showNotice(
        'Signed in as Admin — customer wishlist is disabled in admin mode.',
        'info'
      )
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
        setWishlistIds((previous) => previous.filter((id) => id !== productId))
        showNotice('Product removed from your wishlist.', 'info')
      }
    } else {
      const { error } = await supabase.from('wishlist').insert({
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

    if (isAdmin) {
      showNotice(
        'Signed in as Admin — customer cart is disabled in admin mode.',
        'info'
      )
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

  const handleBuyNow = async (product) => {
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

    setBuyActionId(product.id)
    showNotice('')

    const result = await addOrSetCartItemForDirectBuy({
      userId: currentUser.id,
      product,
      quantity: 1,
      mode: 'card',
    })

    setBuyActionId(null)

    if (result.error) {
      showNotice(result.error, 'error')
      return
    }

    if (result.inserted && result.item) {
      setCartItems((previous) => [...previous, result.item])
    }

    navigate(`/checkout?direct=${encodeURIComponent(product.id)}`)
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

  return {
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
  }
}
