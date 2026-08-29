import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in to submit a review.' }, { status: 401 })
  }

  let body: { product_id?: string; rating?: number; comment?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { product_id, rating, comment } = body
  if (!product_id || !rating || !comment?.trim()) {
    return NextResponse.json({ error: 'Product, rating, and comment are required.' }, { status: 400 })
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating must be between 1 and 5.' }, { status: 400 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle()

  const { data: review, error } = await supabase
    .from('reviews')
    .insert({
      product_id,
      user_id: user.id,
      user_name: profile?.full_name?.trim() || 'Customer',
      rating,
      comment: comment.trim(),
    })
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ id: review.id })
}
