'use client'

import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchAdminProfiles } from '@/lib/admin-data'
import type { Profile, Role } from '@/lib/types'

function roleBadgeClass(role: Role) {
  switch (role) {
    case 'MASTER_ADMIN':
      return 'bg-primary/10 text-primary'
    case 'ADMIN':
      return 'bg-emerald-50 text-emerald-700'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

function formatRole(role: Role) {
  return role.replace('_', ' ')
}

export default function AdminTeamPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAdminProfiles().then((data) => {
      setProfiles(data)
      setLoading(false)
    })
  }, [])

  const teamMembers = profiles.filter((p) => p.role === 'ADMIN' || p.role === 'MASTER_ADMIN')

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
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Access control</p>
          <h1 className="mt-2 text-3xl font-bold">Team & scopes</h1>
          <p className="mt-2 text-muted-foreground">
            Manage operational access for your team. Roles are set in the Supabase profiles table.
          </p>
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-md border border-border bg-card">
        {teamMembers.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No admin team members yet. Set a user&apos;s role to <code className="text-xs">ADMIN</code> or{' '}
            <code className="text-xs">MASTER_ADMIN</code> in Supabase to grant access.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {teamMembers.map((profile) => (
              <div key={profile.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-semibold">{profile.full_name || profile.email}</p>
                  <p className="text-sm text-muted-foreground">{profile.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${roleBadgeClass(profile.role)}`}>
                    {formatRole(profile.role)}
                  </span>
                  {profile.scopes.length > 0 ? (
                    profile.scopes.map((scope) => (
                      <span key={scope} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        {scope}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">All scopes</span>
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
