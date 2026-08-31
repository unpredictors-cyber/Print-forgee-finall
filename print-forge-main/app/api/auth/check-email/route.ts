import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isValidEmail } from '@/lib/validation'

export async function POST(request: Request) {
  let body: { email?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const email = body.email?.trim().toLowerCase() ?? ''
  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ error: 'Valid email is required' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('email_exists', { check_email: email })

  if (error) {
    console.error('[check-email] email_exists RPC failed:', error.message)
    return NextResponse.json(
      { error: 'Email lookup is unavailable. Run supabase/migrations/007_ensure_email_exists.sql in Supabase.' },
      { status: 503 },
    )
  }

  return NextResponse.json({ exists: Boolean(data) })
}
