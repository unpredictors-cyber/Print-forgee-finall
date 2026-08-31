import type { Metadata } from 'next'
import { Mail, MapPin, Phone } from 'lucide-react'
import { ContactForm } from '@/components/contact/contact-form'

export const metadata: Metadata = {
  title: 'Contact Us | PrintForge',
  description: 'Get in touch with the PrintForge team for orders, support, or general enquiries.',
}

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16 lg:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Contact</p>
      <h1 className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">Get in touch</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Questions about an order, a product, or a custom print? Send us a message and we&apos;ll respond as soon as we can.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="rounded-md border border-border bg-card p-6 sm:p-8">
          <ContactForm />
        </div>

        <aside className="space-y-6">
          <div className="rounded-md border border-border bg-muted/40 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">Reach us</h2>
            <ul className="mt-4 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span>
                  <span className="font-medium text-foreground">Email</span>
                  <br />
                  <a href="mailto:hello@printforge.com" className="text-muted-foreground hover:text-primary">
                    hello@printforge.com
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span>
                  <span className="font-medium text-foreground">Phone</span>
                  <br />
                  <span className="text-muted-foreground">Mon–Fri, 9am–5pm</span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span>
                  <span className="font-medium text-foreground">Studio</span>
                  <br />
                  <span className="text-muted-foreground">Made-to-order 3D printing, shipped worldwide.</span>
                </span>
              </li>
            </ul>
          </div>
          <p className="text-sm text-muted-foreground">
            Already have an account? You can also open a support ticket from{' '}
            <a href="/account" className="font-medium text-primary hover:underline">
              your account page
            </a>
            .
          </p>
        </aside>
      </div>
    </main>
  )
}
