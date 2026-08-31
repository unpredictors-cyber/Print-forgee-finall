const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type ContactFormFields = {
  name: string
  email: string
  subject: string
  message: string
}

export function validateContactForm(fields: ContactFormFields): string | null {
  const name = fields.name.trim()
  const email = fields.email.trim().toLowerCase()
  const subject = fields.subject.trim()
  const message = fields.message.trim()

  if (!name) return 'Please enter your name.'
  if (name.length > 120) return 'Name must be 120 characters or fewer.'
  if (!email) return 'Please enter your email address.'
  if (!EMAIL_RE.test(email)) return 'Please enter a valid email address.'
  if (!subject) return 'Please enter a subject.'
  if (subject.length > 200) return 'Subject must be 200 characters or fewer.'
  if (!message) return 'Please enter your message.'
  if (message.length < 10) return 'Message must be at least 10 characters.'
  if (message.length > 5000) return 'Message must be 5000 characters or fewer.'

  return null
}
