import { useMutation, useQuery } from '@tanstack/react-query'
import api from '@/lib/api'

export interface Billing {
  /** Payments are set up on this server. When false, everything is free. */
  enabled: boolean
  plan: 'selfhost'
  /** May start tasks. */
  licensed: boolean
  licensedAt: string | null
  /** They have it free as a student, until then. Null when not. */
  studentUntil: string | null
  /** In the currency's smallest unit (cents), or null if it couldn't be read. */
  price: { amount: number; currency: string } | null
  /** The crossed-out price, in cents; 0 for none. */
  originalPrice: number
}

export const BILLING_KEY = ['billing'] as const

/** While `waiting` (back from checkout, before Polar's webhook lands), it checks every 2s. */
export const useBilling = (waiting = false) =>
  useQuery({
    queryKey: BILLING_KEY,
    queryFn: async () => (await api.get('/billing')).data.data as Billing,
    refetchInterval: (query) => (waiting && !query.state.data?.licensed ? 2000 : false),
  })

/** Opens Polar's checkout for the Self-host plan, in this tab. */
export const useCheckout = () =>
  useMutation({
    mutationFn: async () => (await api.post('/billing/checkout')).data.data.url as string,
    onSuccess: (url) => window.location.assign(url),
  })

/** Opens Polar's customer portal (receipts), in a new tab. */
export const usePortal = () =>
  useMutation({
    mutationFn: async () => (await api.post('/billing/portal')).data.data.url as string,
    onSuccess: (url) => window.open(url, '_blank', 'noopener'),
  })

export const formatPrice = (price: Billing['price']) =>
  price ? new Intl.NumberFormat(undefined, { style: 'currency', currency: price.currency.toUpperCase() }).format(price.amount / 100) : null
