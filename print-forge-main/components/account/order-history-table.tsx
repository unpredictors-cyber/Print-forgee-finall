'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { Package, PenLine, RotateCcw, CircleDollarSign, MessageSquareWarning, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { WriteReviewModal } from '@/components/account/write-review-modal'
import { SupportTicketModal } from '@/components/account/support-ticket-modal'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatPrice } from '@/lib/utils'
import { useToast } from '@/components/ui/toast'
import { useAuth } from '@/lib/auth-context'
import { cancelOrder, fetchUserOrders } from '@/lib/orders'
import type { Order, OrderStatus, TicketType } from '@/lib/types'

const statusVariant: Record<OrderStatus, 'default' | 'success' | 'warning' | 'neutral' | 'destructive'> = {
  PENDING: 'default',
  IN_PRODUCTION: 'warning',
  SHIPPED: 'neutral',
  DELIVERED: 'success',
  CANCELLED: 'destructive',
}

const statusLabel: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  IN_PRODUCTION: 'In production',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

export function OrderHistoryTable() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewTarget, setReviewTarget] = useState<{ orderId: string; productId: string; productName: string } | null>(null)
  const [ticketTarget, setTicketTarget] = useState<{ orderId: string; type: TicketType } | null>(null)
  const { toast } = useToast()

  const loadOrders = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const data = await fetchUserOrders(user.id)
    setOrders(data)
    setLoading(false)
  }, [user])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  async function handleCancel(orderId: string) {
    if (!user) return
    const result = await cancelOrder(orderId, user.id)
    if (result.ok) {
      toast('Order cancelled', { description: 'Your order was cancelled before production started.', variant: 'success' })
      loadOrders()
    } else {
      toast('Could not cancel order', { description: result.message, variant: 'destructive' })
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading orders">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-md border border-border p-5">
            <Skeleton className="h-4 w-40" />
            <div className="mt-4 flex items-center gap-4">
              <Skeleton className="size-14 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border py-16 text-center">
        <Package className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">No orders yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          When you place an order, it will appear here with status updates and item details.
        </p>
        <Button nativeButton={false} render={<a href="/shop" />}>Browse the shop</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {orders.map((order) => {
        const canCancel = order.status === 'PENDING' || order.status === 'IN_PRODUCTION'
        return (
          <article
            key={order.id}
            className="rounded-md border border-border bg-card transition-shadow hover:shadow-sm"
          >
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-mono text-sm font-medium text-foreground">
                  #{order.id.slice(0, 8).toUpperCase()}
                </span>
                <time dateTime={order.created_at} className="text-sm text-muted-foreground">
                  {formatDate(order.created_at)}
                </time>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={statusVariant[order.status]}>{statusLabel[order.status]}</Badge>
                <span className="text-sm font-semibold text-foreground">{formatPrice(order.total_amount)}</span>
              </div>
            </header>

            <ul className="divide-y divide-border">
              {order.items.map((item) => (
                <li key={`${order.id}-${item.product_id}-${item.color}`} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
                    <Image
                      src={item.image || '/placeholder.svg'}
                      alt={item.product_name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{item.product_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.color} · {item.material} · Qty {item.quantity}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {order.status === 'DELIVERED' && item.product_id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setReviewTarget({
                            orderId: order.id,
                            productId: item.product_id,
                            productName: item.product_name,
                          })
                        }
                      >
                        <PenLine className="size-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Write a review</span>
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <footer className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 sm:px-5">
              {canCancel && (
                <Button variant="ghost" size="sm" onClick={() => handleCancel(order.id)}>
                  <XCircle className="size-3.5" /> Cancel order
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => setTicketTarget({ orderId: order.id, type: 'return_request' })}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Return
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setTicketTarget({ orderId: order.id, type: 'question' })}>
                <CircleDollarSign className="size-3.5" aria-hidden="true" />
                Refund
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setTicketTarget({ orderId: order.id, type: 'complaint' })}>
                <MessageSquareWarning className="size-3.5" aria-hidden="true" />
                Complain
              </Button>
            </footer>
          </article>
        )
      })}

      <WriteReviewModal
        open={reviewTarget !== null}
        onClose={() => setReviewTarget(null)}
        productId={reviewTarget?.productId ?? ''}
        productName={reviewTarget?.productName ?? ''}
      />
      {ticketTarget && (
        <SupportTicketModal
          open
          onClose={() => setTicketTarget(null)}
          ticketType={ticketTarget.type}
          orderId={ticketTarget.orderId}
          onSubmitted={loadOrders}
        />
      )}
    </div>
  )
}
