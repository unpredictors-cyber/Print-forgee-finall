import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const MAX_QTY_PER_LINE = 10
const MAX_QTY_PER_ORDER = 25

interface OrderItemInput {
  product_id: string
  color: string
  material_id: string
  quantity: number
}

interface ShippingInput {
  full_name: string
  email: string
  address1: string
  address2?: string
  city: string
  state: string
  zip: string
  country: string
  phone: string
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in to place an order.' }, { status: 401 })
  }

  let body: {
    items?: OrderItemInput[]
    shipping?: ShippingInput
    shipping_method?: string
    shipping_fee?: number
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const items = body.items
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
  }

  const shipping = body.shipping
  if (!shipping?.full_name || !shipping.email || !shipping.address1) {
    return NextResponse.json({ error: 'Shipping address is required.' }, { status: 400 })
  }

  const productIds = [...new Set(items.map((i) => i.product_id))]
  const { data: products, error: catalogError } = await supabase
    .from('products')
    .select('id, name, price, images, available_colors, available_materials, is_active, is_published')
    .in('id', productIds)

  if (catalogError) {
    return NextResponse.json({ error: 'Could not load product catalog.' }, { status: 500 })
  }

  let totalQuantity = 0
  let subtotal = 0
  const lineItems: Array<{
    product_id: string
    product_name: string
    image: string
    color: string
    material: string
    quantity: number
    unit_price: number
  }> = []

  for (const item of items) {
    const product = products?.find((p) => p.id === item.product_id)
    const isPublished = product?.is_active ?? product?.is_published
    if (!product || !isPublished) {
      return NextResponse.json({ error: `Product unavailable: ${item.product_id}` }, { status: 400 })
    }

    const colors = (product.available_colors ?? []) as Array<{ name: string }>
    const materials = (product.available_materials ?? []) as Array<{
      id: string
      name: string
      priceMultiplier?: number
    }>

    const color = colors.find((c) => c.name === item.color)
    const material = materials.find((m) => m.id === item.material_id)
    if (!color || !material) {
      return NextResponse.json({ error: `Invalid variant for ${product.name}` }, { status: 400 })
    }

    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QTY_PER_LINE) {
      return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 })
    }

    totalQuantity += item.quantity
    const unitPrice = Number(product.price) * (material.priceMultiplier ?? 1)
    subtotal += unitPrice * item.quantity

    lineItems.push({
      product_id: product.id,
      product_name: product.name,
      image: (product.images ?? [])[0] ?? '',
      color: color.name,
      material: material.name,
      quantity: item.quantity,
      unit_price: Math.round(unitPrice * 100) / 100,
    })
  }

  if (totalQuantity > MAX_QTY_PER_ORDER) {
    return NextResponse.json({ error: `Orders are limited to ${MAX_QTY_PER_ORDER} items.` }, { status: 400 })
  }

  const shippingFee = Number(body.shipping_fee ?? 0)
  const gst = subtotal * 0.18
  const totalAmount = Math.round((subtotal + gst + shippingFee) * 100) / 100

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      customer_id: user.id,
      status: 'PENDING',
      total_amount: totalAmount,
      metadata: {
        shipping,
        shipping_method: body.shipping_method ?? 'standard',
        shipping_fee: shippingFee,
        gst,
        subtotal,
      },
    })
    .select('id')
    .single()

  if (orderError || !order) {
    return NextResponse.json({ error: orderError?.message ?? 'Could not create order.' }, { status: 500 })
  }

  const { error: itemsError } = await supabase.from('order_items').insert(
    lineItems.map((line) => ({ ...line, order_id: order.id })),
  )

  if (itemsError) {
    await supabase.from('orders').delete().eq('id', order.id)
    return NextResponse.json({ error: 'Could not save order items.' }, { status: 500 })
  }

  return NextResponse.json({ orderId: order.id, total: totalAmount })
}
