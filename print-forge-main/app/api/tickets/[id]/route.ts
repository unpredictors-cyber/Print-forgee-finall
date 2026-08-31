import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { normalizeTicketStatus } from '@/lib/ticket-utils'

async function isAdmin(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  const role = (profile?.role ?? '').toUpperCase()
  return role === 'ADMIN' || role === 'MASTER_ADMIN'
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })
  }

  if (!(await isAdmin(supabase, user.id))) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  }

  let body: { status?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const status = body.status ? normalizeTicketStatus(body.status) : null
  if (!status || !['open', 'in_progress', 'resolved'].includes(status)) {
    return NextResponse.json({ error: 'Valid status is required.' }, { status: 400 })
  }

  const { error } = await supabase.from('tickets').update({ status }).eq('id', id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
