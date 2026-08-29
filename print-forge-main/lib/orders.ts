import { createClient } from '@/lib/supabase/client'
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

function mapOrderRow(
  row: {
    id: string
    customer_id: string | null
    status: string
    total_amount: number
    created_at: string
    order_items?: Array<{
      product_id: string | null
      product_name: string
      image: string
      color: string
      material: string
      quantity: number
      unit_price: number
    }>
  },
): Order {
  const items: OrderItem[] = (row.order_items ?? []).map((item) => ({
    product_id: item.product_id ?? '',
    product_name: item.product_name,
    image: item.image,
    color: item.color,
    material: item.material,
    quantity: item.quantity,
    unit_price: Number(item.unit_price),
  }))

  return {
    id: row.id,
    customer_id: row.customer_id,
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
      `id, customer_id, status, total_amount, created_at,
       order_items (product_id, product_name, image, color, material, quantity, unit_price)`,
    )
    .eq('customer_id', userId)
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
    .select('id, status, customer_id')
    .eq('id', orderId)
    .eq('customer_id', userId)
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
    .eq('customer_id', userId)

  if (error) return { ok: false, message: error.message }
  return { ok: true, message: 'Order cancelled.' }
}
