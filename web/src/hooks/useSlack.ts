import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  SlackChannelRuleView,
  SlackIdentityLinkView,
  SlackInstallationView,
  SlackOutputMode,
} from '@lunal/shared'
import api from '@/lib/api'

export const SLACK_STATUS_KEY = ['slack-status'] as const

export interface SlackWorkspaceSummary {
  installation: SlackInstallationView
  link: SlackIdentityLinkView | null
  channelRules: SlackChannelRuleView[]
  scopeWarnings: string[]
}

export interface SlackOverview {
  configured: boolean
  enabled: boolean
  installAvailable: boolean
  installations: SlackWorkspaceSummary[]
}

export interface SlackAdminView {
  userId: string
  slackUserId: string | null
  slackDisplayName: string | null
  slackUsername: string | null
  grantedByUserId: string | null
  createdAt: string
}

export interface SlackAvailableChannel {
  id: string
  name: string | null
  isPrivate: boolean
}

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

export interface SlackWorkspacePolicyPatch {
  dmEnabled?: boolean
  threadContextEnabled?: boolean
  fileImportEnabled?: boolean
  defaultOutputMode?: SlackOutputMode
  restrictToAllowedUsers?: boolean
  allowedSlackUserIds?: string[]
  defaultAgentCredentialId?: string | null
  defaultModel?: string | null
  defaultEffort?: string | null
}

export interface SlackChannelRuleInput {
  enabled?: boolean
  allowSteering?: boolean
  threadContextEnabled?: boolean | null
  fileImportEnabled?: boolean | null
  outputMode?: SlackOutputMode | null
  defaultEnvironmentId?: string | null
  defaultAgentCredentialId?: string | null
  defaultModel?: string | null
  defaultEffort?: string | null
}

export const useSlackOverview = () =>
  useQuery({
    queryKey: SLACK_STATUS_KEY,
    queryFn: async () => (await api.get('/slack')).data.data as SlackOverview,
    staleTime: 30_000,
  })

export const useStartSlackInstall = () =>
  useMutation({
    mutationFn: async (input: { installationId?: string; optionalScopes?: string[] } = {}) =>
      (await api.post('/slack/install/start', input)).data.data as { authorizeUrl: string; expiresAt: string },
  })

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

export const useUpdateSlackLinkDefaults = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { installationId: string; defaultEnvironmentId: string | null }) =>
      (
        await api.patch(`/slack/installations/${input.installationId}/link/defaults`, {
          defaultEnvironmentId: input.defaultEnvironmentId,
        })
      ).data.data as SlackIdentityLinkView,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}

export const useUpdateSlackPolicy = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { installationId: string; patch: SlackWorkspacePolicyPatch }) =>
      (await api.patch(`/slack/installations/${input.installationId}/policy`, input.patch)).data
        .data as SlackWorkspaceSummary,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}

export const useSlackAvailableChannels = (installationId: string, enabled: boolean) =>
  useQuery({
    queryKey: ['slack-channels', installationId],
    queryFn: async () =>
      (await api.get(`/slack/installations/${installationId}/channels/available`)).data
        .data as SlackAvailableChannel[],
    enabled,
    staleTime: 60_000,
    retry: false,
  })

export const useUpsertSlackChannel = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      installationId: string
      channelId: string
      rule: SlackChannelRuleInput
    }) =>
      (
        await api.put(
          `/slack/installations/${input.installationId}/channels/${input.channelId}`,
          input.rule,
        )
      ).data.data as SlackChannelRuleView,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}

export const useDeleteSlackChannel = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { installationId: string; channelId: string }) => {
      await api.delete(`/slack/installations/${input.installationId}/channels/${input.channelId}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}

export const useSlackAdmins = (installationId: string, enabled: boolean) =>
  useQuery({
    queryKey: ['slack-admins', installationId],
    queryFn: async () =>
      (await api.get(`/slack/installations/${installationId}/admins`)).data.data as SlackAdminView[],
    enabled,
  })

export const useGrantSlackAdmin = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { installationId: string; userId: string }) =>
      (await api.post(`/slack/installations/${input.installationId}/admins`, { userId: input.userId })).data
        .data as SlackAdminView,
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['slack-admins', vars.installationId] })
    },
  })
}

export const useRemoveSlackAdmin = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { installationId: string; userId: string }) => {
      await api.delete(`/slack/installations/${input.installationId}/admins/${input.userId}`)
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['slack-admins', vars.installationId] })
    },
  })
}

export interface DisconnectSlackResult {
  disconnected: true
  providerRevoked: boolean
  warning: string | null
  installation: SlackInstallationView
}

export const useDisconnectSlackInstallation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (installationId: string) =>
      (await api.post(`/slack/installations/${installationId}/disconnect`)).data.data as DisconnectSlackResult,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLACK_STATUS_KEY })
    },
  })
}
