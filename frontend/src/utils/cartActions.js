import { supabase } from '../supabaseClient'

/**
 * Ensures the target product is present in cart_items for immediate checkout
 * via the existing place_demo_order RPC.
 */
export async function addOrSetCartItemForDirectBuy({
  userId,
  product,
  quantity = 1,
  mode = 'card',
}) {
  const stock = Number(product?.stock || 0)

  if (!product || stock < 1) {
    return { error: 'This product is currently out of stock.' }
  }

  if (quantity < 1 || quantity > stock) {
    return { error: `Only ${stock} unit(s) available in stock.` }
  }

  const { data: existingItem, error: findError } = await supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('user_id', userId)
    .eq('product_id', product.id)
    .maybeSingle()

  if (findError) {
    return { error: findError.message }
  }

  if (existingItem) {
    // From a product card, proceed with the existing cart row as-is;
    // from Product Details, honor the customer's explicitly chosen quantity.
    if (mode === 'details' && existingItem.quantity !== quantity) {
      const { error: updateError } = await supabase
        .from('cart_items')
        .update({ quantity })
        .eq('id', existingItem.id)
        .eq('user_id', userId)

      if (updateError) {
        return { error: updateError.message }
      }

      return { item: { ...existingItem, quantity, product }, updated: true }
    }

    return { item: { ...existingItem, product }, updated: false }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('cart_items')
    .insert({
      user_id: userId,
      product_id: product.id,
      quantity,
    })
    .select('id, product_id, quantity')
    .single()

  if (insertError) {
    return { error: insertError.message }
  }

  return { item: { ...inserted, product }, inserted: true }
}
