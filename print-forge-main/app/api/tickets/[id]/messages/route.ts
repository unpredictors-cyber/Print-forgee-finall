import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function isAdmin(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  const role = (profile?.role ?? '').toUpperCase()
  return role === 'ADMIN' || role === 'MASTER_ADMIN'
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: ticketId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })
  }

  let body: { content?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const content = body.content?.trim()
  if (!content) {
    return NextResponse.json({ error: 'Message content is required.' }, { status: 400 })
  }

  const admin = await isAdmin(supabase, user.id)

  const { data: ticket } = await supabase
    .from('tickets')
    .select('id, user_id')
    .eq('id', ticketId)
    .maybeSingle()

  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 })
  }

  if (!admin && ticket.user_id !== user.id) {
    return NextResponse.json({ error: 'You do not have access to this ticket.' }, { status: 403 })
  }

  const { data: message, error } = await supabase
    .from('ticket_messages')
    .insert({
      ticket_id: ticketId,
      sender_id: user.id,
      sender_role: admin ? 'admin' : 'customer',
      content,
    })
    .select('id, ticket_id, sender_id, sender_role, content, created_at')
    .single()

  if (error || !message) {
    return NextResponse.json({ error: error?.message ?? 'Could not send message.' }, { status: 500 })
  }

  return NextResponse.json({ message })
}
