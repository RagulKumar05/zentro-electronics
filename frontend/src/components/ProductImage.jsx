import { useState } from 'react'
import { Package } from 'lucide-react'

function ProductImage({
  src,
  alt,
  className = 'max-h-full max-w-full object-contain',
  iconSize = 32,
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className="flex items-center justify-center w-full h-full text-gray-300">
        <Package size={iconSize} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt || 'Product'}
      className={className}
      onError={() => setFailed(true)}
    />
  )
}

export default ProductImage
