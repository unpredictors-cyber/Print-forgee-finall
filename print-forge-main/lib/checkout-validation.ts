import { PAYMENT_METHODS } from '@/components/storefront/payment-methods'

export type CheckoutShippingInput = {
  fullName: string
  email: string
  address1: string
  address2?: string
  city: string
  state: string
  zip: string
  country: string
  phone: string
  shippingMethod: string
  paymentMethod: string
}

export function validateCheckoutDetails(input: CheckoutShippingInput): string | null {
  if (!input.fullName.trim()) return 'Full name is required for shipping.'
  if (!input.email.trim()) return 'Email is required for shipping.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return 'Enter a valid email address.'
  if (!input.address1.trim()) return 'Shipping address is required.'
  if (!input.city.trim()) return 'City is required.'
  if (!input.state.trim()) return 'State is required.'
  if (!input.zip.trim()) return 'ZIP / PIN code is required.'
  if (!/^[0-9]{5,6}$/.test(input.zip.trim())) return 'Enter a valid 5 or 6 digit ZIP or PIN code.'
  if (!input.country.trim()) return 'Country is required.'
  if (!input.phone.trim()) return 'Phone number is required.'
  if (!/^[+]?[\d\s()-]{8,20}$/.test(input.phone.trim())) return 'Enter a valid phone number.'
  if (!input.shippingMethod) return 'Please select a shipping method.'
  if (!input.paymentMethod) return 'Please select a payment method.'
  if (!PAYMENT_METHODS.includes(input.paymentMethod as (typeof PAYMENT_METHODS)[number])) {
    return 'Please select a valid payment method.'
  }
  return null
}
