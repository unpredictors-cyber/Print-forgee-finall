'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Select, Textarea } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { fetchUserOrders } from '@/lib/orders'
import type { Order, TicketType } from '@/lib/types'
import { useAuth } from '@/lib/auth-context'

const TICKET_TYPES: { value: TicketType; label: string }[] = [
  { value: 'question', label: 'General question' },
  { value: 'return_request', label: 'Return request' },
  { value: 'complaint', label: 'Complaint' },
]

export function NewTicketModal({
  open,
  onClose,
  onSubmitted,
}: {
  open: boolean
  onClose: () => void
  onSubmitted?: () => void
}) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [orders, setOrders] = useState<Order[]>([])
  const [subject, setSubject] = useState('')
  const [type, setType] = useState<TicketType>('question')
  const [message, setMessage] = useState('')
  const [orderId, setOrderId] = useState('')
  const [errors, setErrors] = useState<{ subject?: string; message?: string }>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open || !user) return
    fetchUserOrders(user.id).then(setOrders)
    setSubject('')
    setType('question')
    setMessage('')
    setOrderId('')
    setErrors({})
  }, [open, user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nextErrors: { subject?: string; message?: string } = {}
    if (!subject.trim()) nextErrors.subject = 'Subject is required.'
    if (!message.trim()) nextErrors.message = 'Message is required.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    const response = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: subject.trim(),
        type,
        message: message.trim(),
        order_id: orderId || null,
      }),
    })
    setSubmitting(false)

    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      toast('Could not submit ticket', { description: data.error ?? 'Please try again.', variant: 'destructive' })
      return
    }

    onClose()
    onSubmitted?.()
    toast('Ticket submitted', { description: 'Our support team will reply in this thread shortly.' })
  }

  return (
    <Modal open={open} onClose={onClose} title="Open a support ticket">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div>
          <Label htmlFor="ticket-subject">Subject *</Label>
          <Input
            id="ticket-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-invalid={!!errors.subject}
            placeholder="Brief summary of your issue"
          />
          {errors.subject && <p className="mt-1 text-xs text-destructive">{errors.subject}</p>}
        </div>

        <div>
          <Label htmlFor="ticket-type">Type</Label>
          <Select id="ticket-type" value={type} onChange={(e) => setType(e.target.value as TicketType)}>
            {TICKET_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="ticket-order">Related order (optional)</Label>
          <Select id="ticket-order" value={orderId} onChange={(e) => setOrderId(e.target.value)}>
            <option value="">No specific order</option>
            {orders.map((order) => (
              <option key={order.id} value={order.id}>
                #{order.id.slice(0, 8).toUpperCase()} · {order.status} · ${order.total_amount.toFixed(2)}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="ticket-message">Message *</Label>
          <Textarea
            id="ticket-message"
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={!!errors.message}
            placeholder="Describe your issue in detail…"
          />
          {errors.message && <p className="mt-1 text-xs text-destructive">{errors.message}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit ticket'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
