import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isValidTicketType, normalizeTicketType } from '@/lib/ticket-utils'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in to open a support ticket.' }, { status: 401 })
  }

  let body: { order_id?: string | null; type?: string; subject?: string; message?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { order_id, type, subject, message } = body
  const normalizedType = type ? normalizeTicketType(type) : null

  if (!normalizedType || !isValidTicketType(normalizedType)) {
    return NextResponse.json({ error: 'Valid ticket type is required.' }, { status: 400 })
  }
  if (!subject?.trim()) {
    return NextResponse.json({ error: 'Subject is required.' }, { status: 400 })
  }
  if (!message?.trim()) {
    return NextResponse.json({ error: 'Message is required.' }, { status: 400 })
  }

  if (order_id) {
    const { data: order } = await supabase
      .from('orders')
      .select('id')
      .eq('id', order_id)
      .or(`user_id.eq.${user.id},customer_id.eq.${user.id}`)
      .maybeSingle()

    if (!order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    }
  }

  const { data: ticket, error: ticketError } = await supabase
    .from('tickets')
    .insert({
      user_id: user.id,
      order_id: order_id || null,
      type: normalizedType,
      status: 'open',
      subject: subject.trim(),
    })
    .select('id')
    .single()

  if (ticketError || !ticket) {
    return NextResponse.json({ error: ticketError?.message ?? 'Could not create ticket.' }, { status: 500 })
  }

  const { error: messageError } = await supabase.from('ticket_messages').insert({
    ticket_id: ticket.id,
    sender_id: user.id,
    sender_role: 'customer',
    content: message.trim(),
  })

  if (messageError) {
    return NextResponse.json({ error: messageError.message }, { status: 500 })
  }

  return NextResponse.json({ ticketId: ticket.id })
}
