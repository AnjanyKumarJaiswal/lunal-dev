import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { SlackIdentityLinkView, SlackInstallationView } from '@lunal/shared'
import api from '@/lib/api'

export const SLACK_STATUS_KEY = ['slack-status'] as const

export interface SlackCallbackResult {
  installation: SlackInstallationView
  created: boolean
  warnings: string[]
}

export interface SlackLinkPreview {
  installationId: string
  slackTeamId: string
  teamName: string | null
  slackUserId: string
  slackUsername: string | null
  slackDisplayName: string | null
  expiresAt: string
  alreadyLinkedToSelf: boolean
  alreadyLinkedToAnotherAccount: boolean
  viewerAlreadyLinkedInWorkspace: boolean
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

export const useSlackLinkPreview = (token: string | null) =>
  useQuery({
    queryKey: ['slack-link-preview', token],
    queryFn: async () =>
      (await api.get('/slack/link/preview', { params: { token } })).data.data as SlackLinkPreview,
    enabled: Boolean(token),
    retry: false,
    staleTime: 0,
  })

export const useConfirmSlackLink = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (token: string) =>
      (await api.post('/slack/link/confirm', { token })).data.data as SlackIdentityLinkView,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}

export const useUnlinkSlackIdentity = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (installationId: string) =>
      (await api.delete(`/slack/installations/${installationId}/link`)).data.data as SlackIdentityLinkView,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}
