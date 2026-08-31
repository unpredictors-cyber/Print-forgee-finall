'use client'

import { FormEvent, useState } from 'react'
import { CheckCircle2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { validateContactForm } from '@/lib/contact-validation'

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)

    const fields = {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      subject: String(formData.get('subject') ?? ''),
      message: String(formData.get('message') ?? ''),
    }

    const validationError = validateContactForm(fields)
    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })

      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        setError(data.error ?? 'Could not send your message. Please try again.')
        return
      }

      setSubmitted(true)
      form.reset()
    } catch {
      setError('Could not send your message. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-md border border-success/30 bg-success/10 p-6" role="status">
        <CheckCircle2 className="size-8 text-success" />
        <div>
          <h2 className="text-xl font-semibold">Message sent</h2>
          <p className="mt-2 leading-7 text-muted-foreground">
            Thanks for reaching out. We&apos;ll get back to you as soon as we can.
          </p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">
          Name *
          <input
            name="name"
            required
            autoComplete="name"
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring"
            placeholder="Your name"
          />
        </label>
        <label className="space-y-2 text-sm font-medium">
          Email *
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring"
            placeholder="you@example.com"
          />
        </label>
      </div>
      <label className="block space-y-2 text-sm font-medium">
        Subject *
        <input
          name="subject"
          required
          className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring"
          placeholder="How can we help?"
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Message *
        <textarea
          name="message"
          required
          rows={6}
          className="mt-2 w-full rounded-md border border-input bg-background px-3 py-3 font-normal outline-none focus:ring-2 focus:ring-ring"
          placeholder="Tell us what you need help with."
        />
      </label>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={submitting}>
        <Send className="size-4" />
        {submitting ? 'Sending…' : 'Send message'}
      </Button>
    </form>
  )
}
