import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Billing {
  /** Payments are set up on this server. When false, everything is free. */
  enabled: boolean
  /** May start tasks. */
  licensed: boolean
}

export const useBilling = () => useQuery({ queryKey: ['billing'], queryFn: () => api.get<Billing>('/billing') })
