'use client'

import { useEffect, useState } from 'react'
import { Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn, formatDate } from '@/lib/utils'
import type { TicketMessage } from '@/lib/types'

interface TicketThreadProps {
  ticketId: string
  messages: TicketMessage[]
  currentUserId: string
  asAdmin?: boolean
  onMessageSent?: (message: TicketMessage) => void
}

export function TicketThread({
  ticketId,
  messages: initialMessages,
  currentUserId,
  asAdmin = false,
  onMessageSent,
}: TicketThreadProps) {
  const { toast } = useToast()
  const [messages, setMessages] = useState(initialMessages)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setMessages(initialMessages)
  }, [initialMessages])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const content = draft.trim()
    if (!content || sending) return

    setSending(true)
    const response = await fetch(`/api/tickets/${ticketId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    })
    setSending(false)

    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      toast('Could not send reply', { description: data.error ?? 'Please try again.', variant: 'destructive' })
      return
    }

    const data = (await response.json()) as { message: TicketMessage }
    const newMessage: TicketMessage = {
      ...data.message,
      sender_name: asAdmin ? 'Support Team' : 'You',
    }
    setMessages((current) => [...current, newMessage])
    setDraft('')
    onMessageSent?.(newMessage)
    toast('Reply sent', { variant: 'success' })
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-3" aria-label="Ticket conversation">
        {messages.map((msg) => {
          const isMine = asAdmin ? msg.sender_role === 'admin' : msg.sender_id === currentUserId
          return (
            <li key={msg.id} className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[85%] rounded-md border px-3.5 py-2.5 text-sm sm:max-w-[70%]',
                  isMine
                    ? 'border-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-secondary text-foreground',
                )}
              >
                <div className="mb-1 flex items-baseline justify-between gap-4">
                  <span className="text-xs font-semibold text-foreground">
                    {isMine ? (asAdmin ? 'You (Support)' : 'You') : msg.sender_name}
                    {msg.sender_role === 'admin' && !isMine && (
                      <span className="ml-1.5 rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
                        Support
                      </span>
                    )}
                  </span>
                  <time dateTime={msg.created_at} className="shrink-0 text-xs text-muted-foreground">
                    {formatDate(msg.created_at)}
                  </time>
                </div>
                <p className="leading-relaxed text-pretty">{msg.content}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <form onSubmit={handleSend} className="flex items-end gap-2 border-t border-border pt-4">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
              e.preventDefault()
              void handleSend(e)
            }
          }}
          rows={2}
          placeholder="Write a reply…"
          aria-label="Reply to ticket"
          className="w-full flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" size="icon" aria-label="Send reply" disabled={!draft.trim() || sending}>
          <Send className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  )
}
