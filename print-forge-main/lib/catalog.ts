import { createClient } from '@/lib/supabase/server'
import type { Product, Review } from '@/lib/types'

function mapProductRow(product: Record<string, unknown>): Product {
  return {
    id: String(product.id),
    name: String(product.name ?? ''),
    description: String(product.description ?? ''),
    size_reference: String(product.size_reference ?? ''),
    price: Number(product.price),
    images: (product.images as string[]) ?? [],
    available_colors: (product.available_colors as Product['available_colors']) ?? [],
    available_materials: (product.available_materials as Product['available_materials']) ?? [],
    category_tags:
      (product.category_tags as string[]) ??
      (product.category ? [String(product.category)] : []),
    lead_time_days: (product.lead_time_days ?? [3, 5]) as [number, number],
    is_published: Boolean(product.is_active ?? product.is_published ?? false),
  }
}

export async function getPublicProducts(): Promise<Product[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .or('is_active.eq.true,is_published.eq.true')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[catalog] Failed to load public products:', error.message)
    return []
  }

  return (data ?? []).map((product) => mapProductRow(product))
}

export async function getPublicReviews(): Promise<Review[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('reviews')
    .select('id, product_id, user_id, user_name, rating, comment, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[v0] Failed to load public reviews:', error.message)
    return []
  }

  return (data ?? []).map((review) => ({
    ...review,
    user_id: review.user_id ?? 'anonymous',
    rating: Number(review.rating),
  }))
}

export async function getPublicCatalog() {
  const [products, reviews] = await Promise.all([getPublicProducts(), getPublicReviews()])
  return { products, reviews }
}
