import { isValidEmail } from '@/lib/validation'

export const AUTH_MESSAGES = {
  accountNotFound: 'Please create an account.',
  emailAlreadyExists: "This user's mail already exists. Please login.",
  invalidCredentials: 'Incorrect email or password. Please try again.',
  fullNameRequired: 'Full name is required.',
  emailRequired: 'Email is required.',
  passwordRequired: 'Password is required.',
  invalidEmail: 'Enter a valid email address.',
} as const

export function validateSignUpFields(name: string, email: string, password: string): string | null {
  if (!name.trim()) return AUTH_MESSAGES.fullNameRequired
  if (!email.trim()) return AUTH_MESSAGES.emailRequired
  if (!isValidEmail(email)) return AUTH_MESSAGES.invalidEmail
  if (!password) return AUTH_MESSAGES.passwordRequired
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (!/\d/.test(password)) return 'Password must include at least one number.'
  return null
}

export function validateLoginFields(email: string, password: string): string | null {
  if (!email.trim()) return AUTH_MESSAGES.emailRequired
  if (!isValidEmail(email)) return AUTH_MESSAGES.invalidEmail
  if (!password) return AUTH_MESSAGES.passwordRequired
  return null
}

export async function checkAccountExists(email: string): Promise<boolean> {
  const res = await fetch('/api/auth/check-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  })
  if (!res.ok) return false
  const data = (await res.json()) as { exists?: boolean }
  return Boolean(data.exists)
}
