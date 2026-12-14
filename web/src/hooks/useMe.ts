import { useAuth as useClerkAuth } from '@clerk/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

export interface MeUser {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  imageUrl: string | null
  role: 'USER' | 'ADMIN'
  createdAt: string
  /** Null until onboarding is done: the app shows it before anything else. */
  onboardedAt: string | null
  /** Onboarding's first answer: where they heard of Lunal. */
  heardFrom: string | null
}

/** Query key for the current-user profile (shared so mutations can patch it). */
export const GET_ME_QUERY_KEY = ['get-me'] as const

const responseStatus = (error: unknown): number | undefined =>
  typeof error === 'object' && error !== null && 'response' in error
    ? (error as { response?: { status?: number } }).response?.status
    : undefined

// 401/403 are definitive answers from the backend; anything else is transient.
const isAuthRejection = (error: unknown) => {
  const status = responseStatus(error)
  return status === 401 || status === 403
}

export const useGetMe = () => {
  const { isLoaded, isSignedIn } = useClerkAuth()
  const query = useQuery({
    queryKey: [...GET_ME_QUERY_KEY, isSignedIn],
    queryFn: async () => {
      try {
        const { data } = await api.get('/auth/me')
        return (data.data as MeUser) || null
      } catch (error) {
        if (isAuthRejection(error)) return null
        throw error
      }
    },
    enabled: isLoaded && !!isSignedIn,
    staleTime: 5 * 60 * 1000,
    retry: (failureCount, error) => !isAuthRejection(error) && failureCount < 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 5000),
    refetchOnMount: false,
    refetchOnReconnect: false,
  })

  const { refetch } = query

  if (!isLoaded) return { data: null, isLoading: true, isError: false, refetch }
  if (!isSignedIn) return { data: null, isLoading: false, isError: false, refetch }

  return {
    data: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch,
  }
}

/** Saves onboarding's answers; `complete` finishes it (the server checks everything's connected). */
export const useSaveOnboarding = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { heardFrom?: string; complete?: true }) =>
      (await api.patch('/auth/me/onboarding', input)).data.data as MeUser,
    onSuccess: (me) => queryClient.setQueriesData({ queryKey: GET_ME_QUERY_KEY }, me),
  })
}
