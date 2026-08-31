'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Profile, Role } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import type { AuthError, SupabaseClient } from '@supabase/supabase-js'
import {
  AUTH_MESSAGES,
  checkAccountExists,
  validateLoginFields,
  validateSignUpFields,
} from '@/lib/auth-validation'

type AuthResult = { ok: boolean; message: string }

function mapAuthError(error: AuthError): string {
  const msg = error.message.toLowerCase()

  if (msg.includes('invalid login credentials') || msg.includes('invalid email or password')) {
    return AUTH_MESSAGES.invalidCredentials
  }
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your email before signing in. Check your inbox for the confirmation link.'
  }
  if (msg.includes('too many requests')) {
    return 'Too many sign-in attempts. Please wait a moment and try again.'
  }

  return error.message
}

type AuthContextValue = {
  user: Profile | null
  isLoading: boolean
  signIn: (email: string, password: string, remember?: boolean) => Promise<AuthResult>
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

let supabase: SupabaseClient | null = null
function getClient() {
  if (!supabase) supabase = createClient()
  return supabase
}

function normalizeRole(role: string | null | undefined): Role {
  const r = (role ?? 'customer').toUpperCase()
  if (r === 'ADMIN' || r === 'MASTER_ADMIN') return r
  return 'CUSTOMER'
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const client = getClient()
  const { data } = await client
    .from('profiles')
    .select('id, email, full_name, role, scopes, phone, address, created_at')
    .eq('id', userId)
    .maybeSingle()
  if (!data) return null
  return {
    id: data.id,
    email: data.email ?? '',
    full_name: data.full_name ?? '',
    role: normalizeRole(data.role),
    scopes: (data.scopes as Profile['scopes']) ?? [],
    phone: data.phone ?? null,
    address: data.address ? JSON.stringify(data.address) : null,
    created_at: data.created_at ?? '',
  }
}

async function ensureProfile(userId: string, email: string, fullName = ''): Promise<Profile | null> {
  const existing = await fetchProfile(userId)
  if (existing) return existing

  const client = getClient()
  const { error } = await client.from('profiles').insert({
    id: userId,
    email: email.trim().toLowerCase(),
    full_name: fullName.trim() || 'Customer',
    role: 'CUSTOMER',
    scopes: [],
  })

  if (error && error.code !== '23505') {
    console.error('Failed to create profile:', error.message)
    return null
  }

  return fetchProfile(userId)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const client = getClient()

    async function init() {
      const { data: { session } } = await client.auth.getSession()
      if (session?.user) {
        const profile = await ensureProfile(
          session.user.id,
          session.user.email ?? '',
          String(session.user.user_metadata?.full_name ?? ''),
        )
        if (profile) setUser(profile)
      }
      setIsLoading(false)
    }
    init()

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      (async () => {
        if (session?.user) {
          const profile = await ensureProfile(
            session.user.id,
            session.user.email ?? '',
            String(session.user.user_metadata?.full_name ?? ''),
          )
          setUser(profile)
        } else {
          setUser(null)
        }
      })()
    })

    return () => subscription.unsubscribe()
  }, [])

  async function signIn(email: string, password: string, _remember = false): Promise<AuthResult> {
    const validationError = validateLoginFields(email, password)
    if (validationError) return { ok: false, message: validationError }

    const normalizedEmail = email.trim().toLowerCase()
    const client = getClient()
    const { data, error } = await client.auth.signInWithPassword({ email: normalizedEmail, password })
    if (error) return { ok: false, message: mapAuthError(error) }
    if (!data.user) return { ok: false, message: 'Sign-in failed. Please try again.' }

    const fullName = String(data.user.user_metadata?.full_name ?? '')
    const profile = await ensureProfile(data.user.id, normalizedEmail, fullName)
    if (!profile) {
      return {
        ok: false,
        message:
          'Signed in, but your profile could not be loaded. Run supabase/fix_auth_now.sql in Supabase, then try again.',
      }
    }

    setUser(profile)
    return { ok: true, message: 'Signed in successfully.' }
  }

  async function signUp(name: string, email: string, password: string): Promise<AuthResult> {
    const validationError = validateSignUpFields(name, email, password)
    if (validationError) return { ok: false, message: validationError }

    const normalizedEmail = email.trim().toLowerCase()
    const accountExists = await checkAccountExists(normalizedEmail)
    if (accountExists) {
      return { ok: false, message: AUTH_MESSAGES.emailAlreadyExists }
    }

    const client = getClient()
    const { data, error } = await client.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: { full_name: name.trim() },
      },
    })

    if (error) {
      if (error.message.toLowerCase().includes('already')) {
        return { ok: false, message: AUTH_MESSAGES.emailAlreadyExists }
      }
      return { ok: false, message: error.message }
    }

    if (!data.user) return { ok: false, message: 'We could not create your account. Please try again.' }

    if (data.user.identities?.length === 0) {
      return { ok: false, message: AUTH_MESSAGES.emailAlreadyExists }
    }

    if (!data.session) {
      const { error: signInError } = await client.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      })
      if (signInError) {
        return {
          ok: false,
          message: 'Account created, but sign-in is not available yet. Please confirm your email, then login.',
        }
      }
    }

    const profile = await ensureProfile(data.user.id, normalizedEmail, name)
    if (!profile) {
      return {
        ok: false,
        message:
          'Your login was created, but the profile table is not set up yet. Open Supabase → SQL Editor, run supabase/fix_auth_now.sql, then sign in at /login.',
      }
    }

    setUser(profile)
    return { ok: true, message: 'Account created successfully.' }
  }

  async function signOut(): Promise<void> {
    const client = getClient()
    await client.auth.signOut()
    setUser(null)
  }

  const value = useMemo(() => ({ user, isLoading, signIn, signUp, signOut }), [user, isLoading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
