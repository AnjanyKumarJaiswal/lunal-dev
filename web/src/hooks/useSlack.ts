import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SlackInstallationView } from '@lunal/shared'
import api from '@/lib/api'

export const SLACK_STATUS_KEY = ['slack-status'] as const

export interface SlackCallbackResult {
  installation: SlackInstallationView
  created: boolean
  warnings: string[]
}

export const useCompleteSlackInstall = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { code: string; state: string }) =>
      (await api.post('/slack/callback', input)).data.data as SlackCallbackResult,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}
