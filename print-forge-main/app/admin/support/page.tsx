'use client'

import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchAdminTickets } from '@/lib/admin-data'
import { formatDate } from '@/lib/utils'
import type { Ticket } from '@/lib/types'

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAdminTickets().then((data) => {
      setTickets(data)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48" />
        <div className="mt-8 space-y-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-md" />)}
        </div>
      </div>
    )
  }

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Customer care</p>
      <h1 className="mt-2 text-3xl font-bold">Support tickets</h1>
      <p className="mt-2 text-muted-foreground">Keep every customer request moving.</p>
      <div className="mt-8 overflow-hidden rounded-md border border-border bg-card">
        {tickets.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No support tickets yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {tickets.map((ticket) => (
              <div key={ticket.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-semibold">
                    #{ticket.id.slice(0, 8).toUpperCase()} · {ticket.type}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {ticket.customer_name} · Order #{ticket.order_id.slice(0, 8).toUpperCase()} · {formatDate(ticket.created_at)}
                  </p>
                  <p className="mt-1 text-sm">{ticket.subject}</p>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                  {ticket.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
