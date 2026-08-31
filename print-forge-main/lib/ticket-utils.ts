import type { TicketStatus, TicketType } from '@/lib/types'

const TICKET_TYPE_VALUES: TicketType[] = ['complaint', 'question', 'return_request']
const TICKET_STATUS_VALUES: TicketStatus[] = ['open', 'in_progress', 'resolved']

const LEGACY_TYPE_MAP: Record<string, TicketType> = {
  RETURN: 'return_request',
  REFUND: 'question',
  COMPLAINT: 'complaint',
  return: 'return_request',
  refund: 'question',
}

export function normalizeTicketType(value: string): TicketType {
  const lower = value.toLowerCase()
  if (TICKET_TYPE_VALUES.includes(lower as TicketType)) return lower as TicketType
  return LEGACY_TYPE_MAP[value] ?? LEGACY_TYPE_MAP[value.toUpperCase()] ?? 'question'
}

export function normalizeTicketStatus(value: string): TicketStatus {
  const lower = value.toLowerCase()
  if (TICKET_STATUS_VALUES.includes(lower as TicketStatus)) return lower as TicketStatus
  if (lower === 'open') return 'open'
  if (lower === 'in_progress' || lower === 'in progress') return 'in_progress'
  if (lower === 'resolved') return 'resolved'
  return 'open'
}

export function isValidTicketType(value: string) {
  return TICKET_TYPE_VALUES.includes(normalizeTicketType(value))
}

export function ticketTypeLabel(type: TicketType) {
  switch (type) {
    case 'complaint':
      return 'Complaint'
    case 'question':
      return 'Question'
    case 'return_request':
      return 'Return request'
    default:
      return type
  }
}

export function ticketStatusLabel(status: TicketStatus) {
  return status.replace('_', ' ')
}

export function orderOwnerId(row: { user_id?: string | null; customer_id?: string | null }) {
  return row.user_id ?? row.customer_id ?? null
}
