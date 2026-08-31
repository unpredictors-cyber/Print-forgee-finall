import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { validateContactForm } from '@/lib/contact-validation'

export async function POST(request: Request) {
  let body: { name?: string; email?: string; subject?: string; message?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const fields = {
    name: body.name ?? '',
    email: body.email ?? '',
    subject: body.subject ?? '',
    message: body.message ?? '',
  }

  const validationError = validateContactForm(fields)
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 })
  }

  const supabase = await createClient()
  const { error } = await supabase.from('contact_messages').insert({
    name: fields.name.trim(),
    email: fields.email.trim().toLowerCase(),
    subject: fields.subject.trim(),
    message: fields.message.trim(),
  })

  if (error) {
    console.error('[contact] insert failed:', error.message)
    return NextResponse.json({ error: 'Could not send your message. Please try again later.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
