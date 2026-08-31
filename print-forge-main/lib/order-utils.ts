type OrderItemRow = {
  quantity: number
  products?: { price: number } | { price: number }[] | null
}

type OrderTotalRow = {
  total_amount?: number | null
  metadata?: Record<string, unknown> | null
  order_items?: OrderItemRow[]
}

function productPrice(
  products: OrderItemRow['products'],
): number {
  const product = Array.isArray(products) ? products[0] : products
  return Number(product?.price ?? 0)
}

export function orderTotalAmount(row: OrderTotalRow): number {
  if (row.total_amount != null && !Number.isNaN(Number(row.total_amount))) {
    return Number(row.total_amount)
  }

  const meta = (row.metadata ?? {}) as Record<string, unknown>
  if (typeof meta.total === 'number') return meta.total
  if (typeof meta.total === 'string' && meta.total.trim()) return Number(meta.total)

  if (typeof meta.subtotal === 'number' || typeof meta.subtotal === 'string') {
    const subtotal = Number(meta.subtotal)
    const gst = Number(meta.gst ?? 0)
    const shippingFee = Number(meta.shipping_fee ?? 0)
    if (!Number.isNaN(subtotal)) {
      return Math.round((subtotal + gst + shippingFee) * 100) / 100
    }
  }

  const sum = (row.order_items ?? []).reduce(
    (total, item) => total + productPrice(item.products) * item.quantity,
    0,
  )
  return Math.round(sum * 100) / 100
}
