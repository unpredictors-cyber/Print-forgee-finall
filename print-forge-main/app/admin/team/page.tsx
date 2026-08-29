'use client'

import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchAdminProfiles } from '@/lib/admin-data'
import type { Profile } from '@/lib/types'

export default function AdminTeamPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAdminProfiles().then((data) => {
      setProfiles(data)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48" />
        <div className="mt-8 space-y-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-md" />)}
        </div>
      </div>
    )
  }

  const team = profiles.filter((p) => p.role === 'ADMIN' || p.role === 'MASTER_ADMIN')

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Access control</p>
          <h1 className="mt-2 text-3xl font-bold">Team & scopes</h1>
          <p className="mt-2 text-muted-foreground">Staff accounts and permissions from Supabase.</p>
        </div>
      </div>
      <div className="mt-8 overflow-hidden rounded-md border border-border bg-card">
        {team.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No admin team members yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {team.map((profile) => (
              <div key={profile.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-semibold">{profile.full_name || profile.email}</p>
                  <p className="text-sm text-muted-foreground">{profile.email} · {profile.role}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {profile.scopes.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Full access</span>
                  ) : (
                    profile.scopes.map((scope) => (
                      <span key={scope} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        {scope}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
