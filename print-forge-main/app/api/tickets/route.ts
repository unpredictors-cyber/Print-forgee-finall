import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in to open a support ticket.' }, { status: 401 })
  }

  let body: { order_id?: string; type?: string; message?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { order_id, type, message } = body
  if (!order_id || !type || !message?.trim()) {
    return NextResponse.json({ error: 'Order, type, and message are required.' }, { status: 400 })
  }

  if (!['RETURN', 'REFUND', 'COMPLAINT'].includes(type)) {
    return NextResponse.json({ error: 'Invalid ticket type.' }, { status: 400 })
  }

  const { data: order } = await supabase
    .from('orders')
    .select('id')
    .eq('id', order_id)
    .eq('customer_id', user.id)
    .maybeSingle()

  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  }

  const subjectMap: Record<string, string> = {
    RETURN: 'Return request',
    REFUND: 'Refund request',
    COMPLAINT: 'Complaint',
  }

  const { data: ticket, error: ticketError } = await supabase
    .from('tickets')
    .insert({
      customer_id: user.id,
      order_id,
      type,
      status: 'OPEN',
      subject: subjectMap[type] ?? 'Support request',
    })
    .select('id')
    .single()

  if (ticketError || !ticket) {
    return NextResponse.json({ error: ticketError?.message ?? 'Could not create ticket.' }, { status: 500 })
  }

  const { error: messageError } = await supabase.from('ticket_messages').insert({
    ticket_id: ticket.id,
    sender_id: user.id,
    content: message.trim(),
  })

  if (messageError) {
    return NextResponse.json({ error: messageError.message }, { status: 500 })
  }

  return NextResponse.json({ ticketId: ticket.id })
}
