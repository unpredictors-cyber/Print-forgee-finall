'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChevronDown, LifeBuoy } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { TicketThread } from '@/components/account/ticket-thread'
import { fetchTicketMessages, fetchUserTickets } from '@/lib/admin-data'
import { cn, formatDate } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import type { Ticket, TicketMessage, TicketStatus } from '@/lib/types'

const statusVariant: Record<TicketStatus, 'warning' | 'success' | 'neutral'> = {
  OPEN: 'warning',
  IN_PROGRESS: 'neutral',
  RESOLVED: 'success',
}

export function TicketsTab() {
  const { user } = useAuth()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [messagesByTicket, setMessagesByTicket] = useState<Record<string, TicketMessage[]>>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadTickets = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const data = await fetchUserTickets(user.id)
    setTickets(data)
    setLoading(false)
  }, [user])

  useEffect(() => {
    loadTickets()
  }, [loadTickets])

  async function toggleTicket(ticketId: string) {
    if (openId === ticketId) {
      setOpenId(null)
      return
    }
    setOpenId(ticketId)
    if (!messagesByTicket[ticketId]) {
      const messages = await fetchTicketMessages(ticketId)
      setMessagesByTicket((prev) => ({ ...prev, [ticketId]: messages }))
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-md" />
        <Skeleton className="h-20 w-full rounded-md" />
      </div>
    )
  }

  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border py-16 text-center">
        <LifeBuoy className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          No support tickets yet. Open one from any order in your Order History.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {tickets.map((ticket) => {
        const isOpen = openId === ticket.id
        const messages = messagesByTicket[ticket.id] ?? []
        return (
          <div key={ticket.id} className="overflow-hidden rounded-md border border-border bg-card">
            <button
              type="button"
              onClick={() => toggleTicket(ticket.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/60 sm:px-5"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{ticket.type}</Badge>
                  <Badge variant={statusVariant[ticket.status]}>{ticket.status.replace('_', ' ')}</Badge>
                </div>
                <p className="truncate text-sm font-medium text-foreground">{ticket.subject}</p>
                <p className="text-xs text-muted-foreground">
                  Order <span className="font-mono">#{ticket.order_id.slice(0, 8).toUpperCase()}</span> · {formatDate(ticket.created_at)}
                </p>
              </div>
              <ChevronDown
                className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="border-t border-border px-4 py-4 sm:px-5">
                {messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Loading conversation…</p>
                ) : (
                  <TicketThread messages={messages} currentUserId={user?.id ?? ''} />
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
