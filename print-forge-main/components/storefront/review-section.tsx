'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { RatingStars } from '@/components/ui/rating-stars'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/components/ui/toast'
import type { Review } from '@/lib/types'
import { averageRating, formatDate } from '@/lib/utils'

export function ReviewSection({ productId, reviews: initialReviews }: { productId: string; reviews: Review[] }) {
  const { user, isLoading } = useAuth()
  const { toast } = useToast()
  const [reviews, setReviews] = useState(initialReviews)
  const [isOpen, setIsOpen] = useState(false)
  const [showAuthPrompt, setShowAuthPrompt] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const avg = averageRating(reviews.map((review) => review.rating))

  useEffect(() => {
    setReviews(initialReviews)
  }, [initialReviews])

  useEffect(() => {
    if (!isOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) setIsOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const openReviewForm = () => {
    if (isLoading) return
    if (!user) {
      setShowAuthPrompt(true)
      setIsOpen(false)
      return
    }
    setIsOpen(true)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitting(true)

    const response = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: productId, rating, comment }),
    })

    setSubmitting(false)
    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      toast('Could not submit review', { description: data.error ?? 'Please try again.', variant: 'destructive' })
      return
    }

    const data = await response.json()
    setReviews((prev) => [
      {
        id: data.id,
        product_id: productId,
        user_id: user?.id ?? '',
        user_name: user?.full_name ?? 'Customer',
        rating,
        comment,
        created_at: new Date().toISOString(),
      },
      ...prev,
    ])
    setComment('')
    setRating(5)
    setIsOpen(false)
    toast('Review submitted', { description: 'Thank you for your feedback.' })
  }

  return (
    <section aria-label="Customer reviews" className="mt-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">Customer reviews</h2>
          {reviews.length > 0 && (
            <span className="flex items-center gap-2">
              <RatingStars rating={avg} size="md" />
              <span className="text-sm text-muted-foreground">
                {avg.toFixed(1)} out of 5 · {reviews.length} review{reviews.length === 1 ? '' : 's'}
              </span>
            </span>
          )}
        </div>
        <div ref={panelRef} className="relative">
          <button type="button" onClick={openReviewForm} className="rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition hover:bg-secondary/80">
            Write a review
          </button>
          {isOpen && (
            <form className="absolute right-0 z-10 mt-2 grid w-72 gap-3 rounded-md border border-border bg-card p-4 shadow-lg" onSubmit={handleSubmit}>
              <p className="text-xs text-muted-foreground">
                Posting as <span className="font-medium text-foreground">{user?.full_name}</span>
              </p>
              <label className="grid gap-1 text-sm font-medium">
                Rating
                <select value={rating} onChange={(e) => setRating(Number(e.target.value))} required className="h-9 rounded border border-input bg-background px-2">
                  {[5, 4, 3, 2, 1].map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Review
                <textarea required rows={3} value={comment} onChange={(e) => setComment(e.target.value)} className="rounded border border-input bg-background p-2" />
              </label>
              <button type="submit" disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground">
                {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Submit review
              </button>
            </form>
          )}
        </div>
      </div>
      {showAuthPrompt && (
        <div role="dialog" aria-modal="true" aria-labelledby="review-auth-title" className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAuthPrompt(false) }}>
          <div className="w-full max-w-sm rounded-lg border border-border bg-card p-6 shadow-xl">
            <h3 id="review-auth-title" className="text-lg font-semibold">Sign in to write a review</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Create an account or sign in to share your experience with this product.</p>
            <div className="mt-5 flex gap-3">
              <Link href="/login" className="rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground">Sign in</Link>
              <button type="button" onClick={() => setShowAuthPrompt(false)} className="rounded-md border border-border px-4 py-2 text-sm font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}
      {reviews.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center">
          <p className="text-sm font-medium">No reviews yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Be the first to review this product.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-md border border-border bg-card p-5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {review.user_name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{review.user_name}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(review.created_at)}</p>
                  </div>
                </div>
                <RatingStars rating={review.rating} />
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{review.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default ReviewSection
