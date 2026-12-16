import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import ProductImage from './ProductImage'
import { formatPrice } from '../constants/store'

function CartDrawer({
  open,
  onClose,
  cartLoading,
  cartProducts,
  cartCount,
  cartTotal,
  hasInvalidCartStock,
  cartActionId,
  onUpdateQuantity,
  onRemoveItem,
}) {
  const navigate = useNavigate()

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <button
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close cart"
      />

      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="text-xl font-bold text-[#172337]">
            Shopping Cart ({cartCount})
          </h2>
          <button onClick={onClose} aria-label="Close cart">
            <X size={23} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {cartLoading ? (
            <p className="text-center text-gray-500 py-10">Loading cart...</p>
          ) : cartProducts.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart size={45} className="mx-auto text-gray-300 mb-3" />
              <p className="font-semibold text-gray-700">Your cart is empty</p>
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
                      onClick={onClose}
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
                        onClick={onClose}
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
                            onClick={() => onUpdateQuantity(item, -1)}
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
                            onClick={() => onUpdateQuantity(item, 1)}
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
                          onClick={() => onRemoveItem(item)}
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
                onClose()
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
  )
}

export default CartDrawer
