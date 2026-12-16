import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Star, Zap } from 'lucide-react'
import ProductImage from './ProductImage'
import { formatPrice, getDiscount } from '../constants/store'

function ProductCard({
  product,
  isSaved,
  wishlistLoading,
  cartLoading,
  buyLoading,
  ratingStats,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) {
  const discount = getDiscount(product.mrp, product.offer_price)
  const outOfStock = Number(product.stock || 0) < 1

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition relative flex flex-col">
      <button
        onClick={() => onToggleWishlist(product.id)}
        disabled={wishlistLoading}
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

      <Link to={`/product/${product.id}`} className="flex-1">
        <div className="h-40 md:h-48 bg-gray-50 p-4 flex items-center justify-center">
          <ProductImage
            src={product.image_url}
            alt={product.name}
            className="max-h-full max-w-full object-contain"
          />
        </div>

        <div className="px-4 pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-gray-400 truncate">
              {product.brand || 'ZENTRO'}
            </p>
            {ratingStats?.count > 0 && (
              <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0">
                {ratingStats.avg.toFixed(1)}
                <Star size={11} className="fill-green-600 text-green-600" />
              </span>
            )}
          </div>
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

      <div className="p-4 pt-3 space-y-2">
        <button
          onClick={() => onAddToCart(product)}
          disabled={cartLoading || buyLoading || outOfStock}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          <ShoppingCart size={16} />
          {outOfStock ? 'Out of Stock' : cartLoading ? 'Adding...' : 'Add to Cart'}
        </button>

        {onBuyNow && (
          <button
            onClick={() => onBuyNow(product)}
            disabled={buyLoading || cartLoading || outOfStock}
            className="w-full bg-[#172337] hover:bg-slate-800 text-white py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Zap size={15} className="shrink-0 text-yellow-400" />
            <span className="truncate">
              {buyLoading
                ? 'Starting Checkout...'
                : `Buy Now · ₹${formatPrice(product.offer_price)}`}
            </span>
          </button>
        )}
      </div>
    </div>
  )
}

export default ProductCard
