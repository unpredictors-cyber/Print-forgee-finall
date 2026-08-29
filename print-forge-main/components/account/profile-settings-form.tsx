'use client'

import { useEffect, useState } from 'react'
import { User, Phone, MapPin, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase/client'

export function ProfileSettingsForm() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
  })

  useEffect(() => {
    if (!user) return
    setForm({
      fullName: user.full_name ?? '',
      email: user.email,
      phone: user.phone ?? '',
      address: user.address ?? '',
    })
    setLoading(false)
  }, [user])

  function update(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setSaving(true)

    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: form.fullName.trim(),
        phone: form.phone.trim() || null,
        address: form.address.trim() ? { line1: form.address.trim() } : null,
      })
      .eq('id', user.id)

    setSaving(false)
    if (error) {
      toast('Could not save profile', { description: error.message, variant: 'destructive' })
      return
    }
    toast('Profile saved', { description: 'Your account details have been updated.' })
  }

  if (loading) {
    return (
      <div className="flex max-w-xl flex-col gap-5" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="fullName">Full name</Label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="fullName"
            className="pl-9"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            placeholder="Jane Cooper"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input id="email" type="email" className="pl-9 bg-muted" value={form.email} readOnly aria-readonly />
        </div>
        <p className="text-xs text-muted-foreground">Contact support to change your email address.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="phone">Phone</Label>
        <div className="relative">
          <Phone className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="phone"
            type="tel"
            className="pl-9"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="+91 98765 43210"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="address">Shipping address</Label>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
          <textarea
            id="address"
            value={form.address}
            onChange={(e) => update('address', e.target.value)}
            placeholder="123 Main St, Mumbai, Maharashtra 400001"
            rows={3}
            className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}
