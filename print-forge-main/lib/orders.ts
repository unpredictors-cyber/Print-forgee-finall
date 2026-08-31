import { createClient } from '@/lib/supabase/client'
import { orderTotalAmount } from '@/lib/order-utils'
import { orderOwnerId } from '@/lib/ticket-utils'
import type { Order, OrderItem, OrderStatus } from '@/lib/types'

const VALID_STATUSES: OrderStatus[] = [
  'PENDING',
  'IN_PRODUCTION',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
]

function normalizeStatus(status: string): OrderStatus {
  const upper = status.toUpperCase()
  if (upper === 'PROCESSING') return 'PENDING'
  if (VALID_STATUSES.includes(upper as OrderStatus)) return upper as OrderStatus
  return 'PENDING'
}

function productJoinData(
  products: { images: string[]; price: number } | { images: string[]; price: number }[] | null | undefined,
) {
  const product = Array.isArray(products) ? products[0] : products
  return {
    image: product?.images?.[0] ?? '',
    unit_price: Number(product?.price ?? 0),
  }
}

function mapOrderRow(
  row: {
    id: string
    user_id?: string | null
    customer_id?: string | null
    status: string
    total_amount: number
    created_at: string
    order_items?: Array<{
      product_id: string | null
      product_name: string
      color: string
      material: string
      quantity: number
      products?: { images: string[]; price: number } | { images: string[]; price: number }[] | null
    }>
  },
): Order {
  const items: OrderItem[] = (row.order_items ?? []).map((item) => {
    const joined = productJoinData(item.products)
    return {
      product_id: item.product_id ?? '',
      product_name: item.product_name,
      image: joined.image,
      color: item.color,
      material: item.material,
      quantity: item.quantity,
      unit_price: joined.unit_price,
    }
  })

  return {
    id: row.id,
    customer_id: orderOwnerId(row),
    status: normalizeStatus(row.status),
    total_amount: Number(row.total_amount),
    items,
    created_at: row.created_at,
  }
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('orders')
    .select(
      `id, user_id, status, total_amount, created_at,
       order_items (product_id, product_name, color, material, quantity, products (images, price))`,
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[orders] fetchUserOrders:', error.message)
    return []
  }

  return (data ?? []).map((row) => mapOrderRow(row))
}

export async function cancelOrder(orderId: string, userId: string): Promise<{ ok: boolean; message: string }> {
  const supabase = createClient()
  const { data: order, error: fetchError } = await supabase
    .from('orders')
    .select('id, status, user_id, customer_id')
    .eq('id', orderId)
    .or(`user_id.eq.${userId},customer_id.eq.${userId}`)
    .maybeSingle()

  if (fetchError || !order) {
    return { ok: false, message: 'Order not found.' }
  }

  const status = normalizeStatus(order.status)
  if (status !== 'PENDING' && status !== 'IN_PRODUCTION') {
    return { ok: false, message: 'This order can no longer be cancelled.' }
  }

  const { error } = await supabase
    .from('orders')
    .update({ status: 'CANCELLED' })
    .eq('id', orderId)
    .or(`user_id.eq.${userId},customer_id.eq.${userId}`)

  if (error) return { ok: false, message: error.message }
  return { ok: true, message: 'Order cancelled.' }
}
