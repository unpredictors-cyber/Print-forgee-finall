import { createClient } from '@/lib/supabase/client'
import type { Order, Product, Profile, Review, Ticket, TicketMessage } from '@/lib/types'
import { fetchUserOrders } from '@/lib/orders'

export async function fetchAdminOrders(): Promise<Order[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('orders')
    .select(
      `id, customer_id, status, total_amount, created_at,
       order_items (product_id, product_name, image, color, material, quantity, unit_price)`,
    )
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    console.error('[admin] fetchAdminOrders:', error.message)
    return []
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    customer_id: row.customer_id,
    status: (row.status?.toUpperCase() === 'PROCESSING' ? 'PENDING' : row.status) as Order['status'],
    total_amount: Number(row.total_amount),
    created_at: row.created_at,
    items: (row.order_items ?? []).map((item: {
      product_id: string | null
      product_name: string
      image: string
      color: string
      material: string
      quantity: number
      unit_price: number
    }) => ({
      product_id: item.product_id ?? '',
      product_name: item.product_name,
      image: item.image,
      color: item.color,
      material: item.material,
      quantity: item.quantity,
      unit_price: Number(item.unit_price),
    })),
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

  return (data ?? []).map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description ?? '',
    size_reference: product.size_reference ?? '',
    price: Number(product.price),
    images: product.images ?? [],
    available_colors: product.available_colors ?? [],
    available_materials: product.available_materials ?? [],
    category_tags: product.category_tags ?? (product.category ? [product.category] : []),
    lead_time_days: (product.lead_time_days ?? [3, 5]) as [number, number],
    is_published: product.is_active ?? product.is_published ?? false,
  }))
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
    .select('id, customer_id, order_id, assigned_to, type, status, subject, created_at, profiles!tickets_customer_id_fkey(full_name)')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[admin] fetchAdminTickets:', error.message)
    return []
  }

  return (data ?? []).map((ticket) => ({
    id: ticket.id,
    customer_id: ticket.customer_id,
    customer_name: (ticket.profiles as { full_name?: string } | null)?.full_name ?? 'Customer',
    order_id: ticket.order_id ?? '',
    assigned_to: ticket.assigned_to,
    type: ticket.type,
    status: ticket.status === 'OPEN' ? 'OPEN' : ticket.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'RESOLVED',
    subject: ticket.subject ?? 'Support request',
    created_at: ticket.created_at,
  }))
}

export async function fetchUserTickets(userId: string): Promise<Ticket[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('tickets')
    .select('id, customer_id, order_id, assigned_to, type, status, subject, created_at')
    .eq('customer_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[tickets] fetchUserTickets:', error.message)
    return []
  }

  return (data ?? []).map((ticket) => ({
    id: ticket.id,
    customer_id: ticket.customer_id,
    customer_name: '',
    order_id: ticket.order_id ?? '',
    assigned_to: ticket.assigned_to,
    type: ticket.type,
    status: ticket.status === 'OPEN' ? 'OPEN' : ticket.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'RESOLVED',
    subject: ticket.subject ?? 'Support request',
    created_at: ticket.created_at,
  }))
}

export async function fetchTicketMessages(ticketId: string): Promise<TicketMessage[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('ticket_messages')
    .select('id, ticket_id, sender_id, content, created_at, profiles!ticket_messages_sender_id_fkey(full_name, role)')
    .eq('ticket_id', ticketId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[tickets] fetchTicketMessages:', error.message)
    return []
  }

  return (data ?? []).map((message) => {
    const profile = message.profiles as { full_name?: string; role?: string } | null
    const isStaff = profile?.role === 'ADMIN' || profile?.role === 'MASTER_ADMIN'
    return {
      id: message.id,
      ticket_id: message.ticket_id,
      sender_id: message.sender_id,
      sender_name: profile?.full_name ?? 'User',
      sender_role: isStaff ? 'support' : 'customer',
      content: message.content,
      created_at: message.created_at,
    }
  })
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
