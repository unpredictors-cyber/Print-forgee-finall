'use client'

import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { TicketThread } from '@/components/account/ticket-thread'
import { Label, Select } from '@/components/ui/input'
import { fetchAdminTickets, fetchTicketMessages, updateAdminTicketStatus } from '@/lib/admin-data'
import { ticketStatusLabel, ticketTypeLabel } from '@/lib/ticket-utils'
import { cn, formatDate } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import type { Ticket, TicketMessage, TicketStatus } from '@/lib/types'

function statusBadgeClass(status: TicketStatus) {
  switch (status) {
    case 'open':
      return 'bg-amber-50 text-amber-700'
    case 'in_progress':
      return 'bg-primary/10 text-primary'
    case 'resolved':
      return 'bg-emerald-50 text-emerald-700'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

export default function AdminSupportPage() {
  const { user } = useAuth()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<TicketMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)

  async function loadTickets(selectFirst = false) {
    const data = await fetchAdminTickets()
    setTickets(data)
    setLoading(false)
    if (selectFirst && data.length > 0 && !selectedId) {
      setSelectedId(data[0].id)
    }
  }

  useEffect(() => {
    loadTickets(true)
  }, [])

  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      return
    }
    setLoadingMessages(true)
    fetchTicketMessages(selectedId).then((data) => {
      setMessages(data)
      setLoadingMessages(false)
    })
  }, [selectedId])

  const selectedTicket = tickets.find((ticket) => ticket.id === selectedId) ?? null

  async function handleStatusChange(status: TicketStatus) {
    if (!selectedId) return
    const result = await updateAdminTicketStatus(selectedId, status)
    if (result.ok) {
      setTickets((current) =>
        current.map((ticket) => (ticket.id === selectedId ? { ...ticket, status } : ticket)),
      )
    }
  }

  if (loading) {
    return (
      <div>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-4 h-8 w-56" />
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

      <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="overflow-hidden rounded-md border border-border bg-card">
          {tickets.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No support tickets yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => setSelectedId(ticket.id)}
                  className={cn(
                    'w-full p-4 text-left transition-colors hover:bg-muted/50',
                    selectedId === ticket.id && 'bg-primary/5',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{ticket.subject}</p>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusBadgeClass(ticket.status)}`}>
                      {ticketStatusLabel(ticket.status)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{ticket.customer_name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ticketTypeLabel(ticket.type)}
                    {ticket.order_id ? ` · Order ${ticket.order_id.slice(0, 8)}…` : ''}
                    {' · '}
                    {formatDate(ticket.created_at)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-md border border-border bg-card p-5">
          {!selectedTicket ? (
            <p className="text-sm text-muted-foreground">Select a ticket to view the conversation.</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="text-lg font-semibold">{selectedTicket.subject}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedTicket.customer_name}
                    {selectedTicket.order_id ? ` · Order ${selectedTicket.order_id.slice(0, 8)}…` : ''}
                  </p>
                </div>
                <div className="min-w-40">
                  <Label htmlFor="ticket-status">Status</Label>
                  <Select
                    id="ticket-status"
                    value={selectedTicket.status}
                    onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                  </Select>
                </div>
              </div>

              {loadingMessages ? (
                <p className="text-sm text-muted-foreground">Loading conversation…</p>
              ) : (
                <TicketThread
                  ticketId={selectedTicket.id}
                  messages={messages}
                  currentUserId={user?.id ?? ''}
                  asAdmin
                  onMessageSent={(message) => setMessages((current) => [...current, message])}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
