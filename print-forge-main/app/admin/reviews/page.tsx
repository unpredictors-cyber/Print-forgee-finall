'use client'

import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { fetchAdminProducts, fetchAdminReviews } from '@/lib/admin-data'
import { formatDate } from '@/lib/utils'
import type { Review } from '@/lib/types'

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [productNames, setProductNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([fetchAdminReviews(), fetchAdminProducts()]).then(([reviewData, products]) => {
      setReviews(reviewData)
      setProductNames(Object.fromEntries(products.map((p) => [p.id, p.name])))
      setLoading(false)
    })
  }, [])

  async function removeReview(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from('reviews').delete().eq('id', id)
    if (!error) setReviews((prev) => prev.filter((r) => r.id !== id))
  }

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48" />
        <div className="mt-8 space-y-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-md" />)}
        </div>
      </div>
    )
  }

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Moderation</p>
      <h1 className="mt-2 text-3xl font-bold">Reviews</h1>
      <p className="mt-2 text-muted-foreground">Customer feedback from the storefront.</p>
      <div className="mt-8 space-y-4">
        {reviews.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No reviews yet.</p>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="rounded-md border border-border bg-card p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {review.user_name} · {productNames[review.product_id] ?? 'Unknown product'}
                  </p>
                  <p className="text-sm text-amber-600">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(review.created_at)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeReview(review.id)}
                  className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  Remove
                </button>
              </div>
              <p className="mt-3 text-muted-foreground">{review.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
