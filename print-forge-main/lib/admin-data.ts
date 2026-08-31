import { createClient } from '@/lib/supabase/client'
import type { ColorOption, Material, Order, Product, Profile, Review, Ticket, TicketMessage } from '@/lib/types'
import { slugify } from '@/lib/utils'
import { fetchUserOrders } from '@/lib/orders'
import { orderTotalAmount } from '@/lib/order-utils'
import { normalizeTicketStatus, normalizeTicketType, orderOwnerId } from '@/lib/ticket-utils'

export type AdminProductInput = {
  name: string
  description: string
  price: number
  compare_at_price?: number | null
  category: string
  images: string[]
  available_colors: ColorOption[]
  available_materials: Material[]
  lead_time_days: [number, number]
  is_published: boolean
}

type ProductRow = Record<string, unknown>

function mapProductRow(product: ProductRow): Product {
  return {
    id: String(product.id),
    name: String(product.name ?? ''),
    description: String(product.description ?? ''),
    size_reference: String(product.size_reference ?? ''),
    price: Number(product.price),
    compare_at_price: product.compare_at_price != null ? Number(product.compare_at_price) : null,
    images: (product.images as string[]) ?? [],
    available_colors: (product.available_colors as ColorOption[]) ?? [],
    available_materials: (product.available_materials as Material[]) ?? [],
    category_tags:
      (product.category_tags as string[]) ??
      (product.category ? [String(product.category)] : []),
    lead_time_days: (product.lead_time_days ?? [3, 5]) as [number, number],
    is_published: Boolean(product.is_active ?? product.is_published ?? false),
  }
}

function toProductDbPayload(input: AdminProductInput) {
  const slug = slugify(input.name) || 'product'
  return {
    slug,
    name: input.name.trim(),
    description: input.description.trim(),
    size_reference: '',
    price: input.price,
    compare_at_price: input.compare_at_price ?? null,
    images: input.images,
    available_colors: input.available_colors,
    available_materials: input.available_materials,
    category_tags: input.category.trim() ? [input.category.trim()] : [],
    category: input.category.trim() || null,
    lead_time_days: input.lead_time_days,
    is_active: input.is_published,
    is_published: input.is_published,
  }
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

export async function fetchAdminOrders(): Promise<Order[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('orders')
    .select(
      `id, user_id, status, metadata, created_at,
       order_items (product_id, product_name, color, material, quantity, products (images, price))`,
    )
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    console.error('[admin] fetchAdminOrders:', error.message)
    return []
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    customer_id: orderOwnerId(row),
    status: (row.status?.toUpperCase() === 'PROCESSING' ? 'PENDING' : row.status) as Order['status'],
    total_amount: Number(row.total_amount),
    created_at: row.created_at,
    items: (row.order_items ?? []).map((item) => {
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
    }),
  }))
}

export async function fetchAdminProducts(): Promise<Product[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[admin] fetchAdminProducts:', error.message)
    return []
  }

  return (data ?? []).map((product) => mapProductRow(product))
}

export async function createAdminProduct(
  input: AdminProductInput,
): Promise<{ ok: boolean; error?: string; product?: Product }> {
  const supabase = createClient()
  const id = `prod-${slugify(input.name) || crypto.randomUUID()}`
  const { data, error } = await supabase
    .from('products')
    .insert({ id, ...toProductDbPayload(input) })
    .select('*')
    .single()

  if (error) {
    console.error('[admin] createAdminProduct:', error.message)
    return { ok: false, error: error.message }
  }

  return { ok: true, product: mapProductRow(data) }
}

export async function updateAdminProduct(
  id: string,
  input: AdminProductInput,
): Promise<{ ok: boolean; error?: string; product?: Product }> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('products')
    .update(toProductDbPayload(input))
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    console.error('[admin] updateAdminProduct:', error.message)
    return { ok: false, error: error.message }
  }

  return { ok: true, product: mapProductRow(data) }
}

export async function deleteAdminProduct(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient()
  const { error } = await supabase.from('products').delete().eq('id', id)

  if (error) {
    console.error('[admin] deleteAdminProduct:', error.message)
    return { ok: false, error: error.message }
  }

  return { ok: true }
}

export async function setAdminProductPublished(
  id: string,
  published: boolean,
): Promise<{ ok: boolean; error?: string; product?: Product }> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('products')
    .update({ is_active: published, is_published: published })
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    console.error('[admin] setAdminProductPublished:', error.message)
    return { ok: false, error: error.message }
  }

  return { ok: true, product: mapProductRow(data) }
}

export async function fetchAdminReviews(): Promise<Review[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('reviews')
    .select('id, product_id, user_id, user_name, rating, comment, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[admin] fetchAdminReviews:', error.message)
    return []
  }

  return (data ?? []).map((review) => ({
    ...review,
    user_id: review.user_id ?? '',
    rating: Number(review.rating),
    user_name: review.user_name ?? 'Customer',
  }))
}

export async function fetchAdminProfiles(): Promise<Profile[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, scopes, phone, address, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[admin] fetchAdminProfiles:', error.message)
    return []
  }

  return (data ?? []).map((profile) => ({
    id: profile.id,
    email: profile.email ?? '',
    full_name: profile.full_name ?? '',
    role: (profile.role ?? 'CUSTOMER') as Profile['role'],
    scopes: (profile.scopes as Profile['scopes']) ?? [],
    phone: profile.phone ?? null,
    address: profile.address ? JSON.stringify(profile.address) : null,
    created_at: profile.created_at ?? '',
  }))
}

export async function fetchAdminTickets(): Promise<Ticket[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('tickets')
    .select('id, user_id, order_id, type, status, subject, created_at, profiles!tickets_user_id_fkey(full_name)')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[admin] fetchAdminTickets:', error.message)
    return []
  }

  return (data ?? []).map((ticket) => ({
    id: ticket.id,
    customer_id: ticket.user_id,
    customer_name: (ticket.profiles as { full_name?: string } | null)?.full_name ?? 'Customer',
    order_id: ticket.order_id,
    type: normalizeTicketType(ticket.type),
    status: normalizeTicketStatus(ticket.status),
    subject: ticket.subject ?? 'Support request',
    created_at: ticket.created_at,
  }))
}

export async function fetchUserTickets(userId: string): Promise<Ticket[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('tickets')
    .select('id, user_id, order_id, type, status, subject, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[tickets] fetchUserTickets:', error.message)
    return []
  }

  return (data ?? []).map((ticket) => ({
    id: ticket.id,
    customer_id: ticket.user_id,
    customer_name: '',
    order_id: ticket.order_id,
    type: normalizeTicketType(ticket.type),
    status: normalizeTicketStatus(ticket.status),
    subject: ticket.subject ?? 'Support request',
    created_at: ticket.created_at,
  }))
}

export async function fetchTicketMessages(ticketId: string): Promise<TicketMessage[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('ticket_messages')
    .select('id, ticket_id, sender_id, sender_role, content, created_at, profiles!ticket_messages_sender_id_fkey(full_name)')
    .eq('ticket_id', ticketId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[tickets] fetchTicketMessages:', error.message)
    return []
  }

  return (data ?? []).map((message) => {
    const profile = message.profiles as { full_name?: string } | null
    return {
      id: message.id,
      ticket_id: message.ticket_id,
      sender_id: message.sender_id,
      sender_name: profile?.full_name ?? (message.sender_role === 'admin' ? 'Support Team' : 'Customer'),
      sender_role: message.sender_role === 'admin' ? 'admin' : 'customer',
      content: message.content,
      created_at: message.created_at,
    }
  })
}

export async function updateAdminTicketStatus(
  ticketId: string,
  status: Ticket['status'],
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient()
  const { error } = await supabase.from('tickets').update({ status }).eq('id', ticketId)
  if (error) {
    console.error('[admin] updateAdminTicketStatus:', error.message)
    return { ok: false, error: error.message }
  }
  return { ok: true }
}

export async function getAdminStats() {
  const [orders, products, profiles] = await Promise.all([
    fetchAdminOrders(),
    fetchAdminProducts(),
    fetchAdminProfiles(),
  ])

  const revenue = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + o.total_amount, 0)

  return {
    revenue,
    orderCount: orders.length,
    productCount: products.filter((p) => p.is_published).length,
    customerCount: profiles.filter((p) => p.role === 'CUSTOMER').length,
    orders,
    products,
    profiles,
  }
}

export { fetchUserOrders }
