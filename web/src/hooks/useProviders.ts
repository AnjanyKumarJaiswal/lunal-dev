import type { AgentCommand, AgentLimits, AgentModel } from '@lunal/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

export interface CredentialField {
  key: string
  label: string
  secret: boolean
  required: boolean
  placeholder?: string
  help?: string
  options?: { value: string; label: string }[]
  /** Something long pasted whole, like a login file: a text box. */
  long?: boolean
}

/** Anything a user connects a key for: a sandbox provider or an agent. */
export interface ConnectorInfo {
  id: string
  name: string
  description: string
  website: string
  keysUrl: string
  fields: CredentialField[]
  primaryField: string
  /** Agents only: sign in with an existing subscription instead of an API key. */
  subscription?: SubscriptionLogin
  /** Not yet run against a real account. */
  beta?: boolean
}

export interface SubscriptionLogin {
  label: string
  /** Installed first; none: `command` runs once through npx and the like. */
  npmPackage?: string
  command: string
  field: CredentialField
}

export type CredentialKind = 'SANDBOX' | 'AGENT'

export interface AgentInfo extends ConnectorInfo {
  modelPlaceholder: string
  /** The first is the default. */
  models: { id: string; label: string; efforts?: string[]; defaultEffort?: string; custom?: boolean }[]
  /** Built-in slash commands, until the agent lists its own. */
  commands?: AgentCommand[]
  /** Lowest first; empty when the agent has none. */
  efforts: string[]
  defaultEffort?: string
}

export type MachineSize = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'

/** A machine as a provider runs it. */
export interface Machine {
  cpus: number
  memoryGB: number
}

export interface SizeOption extends Machine {
  id: MachineSize
  /** Why it can't be picked; absent when it can. */
  unavailable?: string
}

export interface ProviderSizes {
  /** Every size, with its price; empty when the size is fixed. */
  sizes: SizeOption[]
  /** The one machine every sandbox gets, when the size is fixed. */
  fixedSize?: Machine
}

export interface ProviderInfo extends ConnectorInfo, ProviderSizes {
  templateLabel: string
  defaultTemplate: string
  capabilities: { portsAtCreate: boolean; pauseWhenIdle: boolean; snapshots: boolean }
}

export interface Credential {
  id: string
  kind: CredentialKind
  provider: string
  label: string
  hint: string
  status: 'VALID' | 'INVALID'
  lastVerifiedAt: string | null
  lastError: string | null
  /** Agent keys: the account's usage limits as last reported. */
  limits?: AgentLimits | null
  /** Agent keys: the models this account can use, from its provider at first, then as the agent lists them once it has run (with any added by hand). */
  models?: AgentModel[] | null
  /** Agent keys: the slash commands the agent listed, once it has run. */
  commands?: AgentCommand[] | null
  createdAt: string
}

export type SandboxStatus = 'STARTING' | 'RUNNING' | 'STOPPED' | 'TERMINATED' | 'ERROR'

export interface Sandbox {
  id: string
  provider: string
  credentialId: string
  externalId: string | null
  status: SandboxStatus
  template: string | null
  lastError: string | null
  /** Each cloned repo, in order. */
  repos: {
    fullName: string
    baseBranch: string
    branch: string
    path: string
    pullRequestUrl: string | null
  }[]
  /** Where the agent works: the repo, or the folder holding several. Null until cloned. */
  workPath: string | null
  createdAt: string
  terminatedAt: string | null
}

const PROVIDERS_KEY = ['providers'] as const
const AGENTS_KEY = ['agents'] as const
const CREDENTIALS_KEY = ['provider-credentials'] as const
const SANDBOXES_KEY = ['sandboxes', 'active'] as const

// Provider calls (verify, create) can take well over the default 12s.
const SLOW = { timeout: 120_000 }

export const useProviderCatalog = () =>
  useQuery({
    queryKey: PROVIDERS_KEY,
    queryFn: async () => (await api.get('/providers')).data.data as ProviderInfo[],
    staleTime: Infinity,
  })

/** An agent as a key sees it: with the models listed for that account (by its provider or the agent itself), where there are. */
export const withKeyModels = (agent: AgentInfo | undefined, key: Credential | undefined): AgentInfo | undefined => {
  if (!agent || !key?.models?.length) return agent
  // Only models added by hand: after the agent's built-in ones, not instead of them.
  const models = hasListedModels(key) ? key.models : [...agent.models, ...key.models.filter((m) => !agent.models.some((own) => own.id === m.id))]
  return { ...agent, models }
}

/** Whether a key has a model list of its own yet (from its provider or the agent), not just the agent's built-in few. */
export const hasListedModels = (key: Credential | undefined) => !!key?.models?.some((model) => !model.custom)

/**
 * The efforts a model takes and the one it starts at: the model's own, as its
 * agent listed them, else the agent's. '' for a model id means the first model.
 */
export const effortChoices = (agent: AgentInfo | undefined, modelId: string) => {
  const model = agent?.models.find((m) => m.id === modelId) ?? agent?.models[0]
  const efforts = model?.efforts ?? agent?.efforts ?? []
  const wanted = model?.defaultEffort ?? agent?.defaultEffort
  const defaultEffort = wanted && efforts.includes(wanted) ? wanted : efforts.includes('medium') ? 'medium' : (efforts[0] ?? '')
  return { efforts, defaultEffort }
}

export const useAgentCatalog = () =>
  useQuery({
    queryKey: AGENTS_KEY,
    queryFn: async () => (await api.get('/agents')).data.data as AgentInfo[],
    staleTime: Infinity,
  })

/** All of the user's credentials, both kinds. */
export const useCredentials = () =>
  useQuery({
    queryKey: CREDENTIALS_KEY,
    queryFn: async () => (await api.get('/credentials')).data.data as Credential[],
    // Agent keys' usage keeps itself current: the server reads it again when it's a few minutes
    // old, and this picks the new numbers up, while the page is open and when you come back to it.
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })

/** The sizes a sandbox key can start: those beyond its account's limits are locked. */
export const useCredentialSizes = (credentialId: string) =>
  useQuery({
    queryKey: [...CREDENTIALS_KEY, credentialId, 'sizes'],
    queryFn: async () => (await api.get(`/credentials/${credentialId}/sizes`)).data.data as ProviderSizes,
    enabled: !!credentialId,
    staleTime: 10 * 60_000,
  })

export const useActiveSandboxes = () =>
  useQuery({
    queryKey: SANDBOXES_KEY,
    queryFn: async () => (await api.get('/sandboxes', { params: { active: 'true' } })).data.data as Sandbox[],
    // Keep "starting" rows moving without hammering the API otherwise.
    refetchInterval: (query) => (query.state.data?.some((s) => s.status === 'STARTING') ? 3000 : false),
  })

const useInvalidate = () => {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: CREDENTIALS_KEY })
    void queryClient.invalidateQueries({ queryKey: SANDBOXES_KEY })
  }
}

export const useConnectProvider = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (input: {
      kind: CredentialKind
      provider: string
      label?: string
      fields: Record<string, string>
    }) => (await api.post('/credentials', input, SLOW)).data.data as Credential,
    onSuccess: invalidate,
  })
}

export const useUpdateCredential = () => {
  const queryClient = useQueryClient()
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ id, ...input }: { id: string; label?: string; fields?: Record<string, string> }) =>
      (await api.patch(`/credentials/${id}`, input, SLOW)).data.data as Credential,
    // A new name shows at once; new keys wait for the server to check them.
    onMutate: async ({ id, label }) => {
      if (label === undefined) return undefined
      await queryClient.cancelQueries({ queryKey: CREDENTIALS_KEY })
      const previous = queryClient.getQueryData<Credential[]>(CREDENTIALS_KEY)
      queryClient.setQueryData<Credential[]>(CREDENTIALS_KEY, (list) => list?.map((c) => (c.id === id ? { ...c, label } : c)))
      return previous
    },
    onError: (_error, _input, previous) => previous && queryClient.setQueryData(CREDENTIALS_KEY, previous),
    onSuccess: invalidate,
  })
}

/** Adds a model by hand to an agent key ("Other model…"), so it can be picked. */
export const useAddCustomModel = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, model }: { id: string; model: string }) =>
      (await api.post(`/credentials/${id}/models`, { id: model })).data.data as Credential,
    onSuccess: (updated) =>
      queryClient.setQueryData<Credential[]>(CREDENTIALS_KEY, (list) => list?.map((c) => (c.id === updated.id ? updated : c))),
  })
}

export const useVerifyCredential = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: string) =>
      (await api.post(`/credentials/${id}/verify`, undefined, SLOW)).data.data as Credential,
    onSuccess: invalidate,
  })
}

export const useDeleteCredential = () => {
  const queryClient = useQueryClient()
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ id, destroySandboxes }: { id: string; destroySandboxes: boolean }) => {
      await api.delete(`/credentials/${id}`, { params: { destroySandboxes }, ...SLOW })
    },
    // Gone at once; back if the server refuses.
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: CREDENTIALS_KEY })
      const previous = queryClient.getQueryData<Credential[]>(CREDENTIALS_KEY)
      queryClient.setQueryData<Credential[]>(CREDENTIALS_KEY, (list) => list?.filter((c) => c.id !== id))
      return previous
    },
    onError: (_error, _input, previous) => queryClient.setQueryData(CREDENTIALS_KEY, previous),
    onSuccess: invalidate,
  })
}

export const useDestroySandbox = () => {
  const queryClient = useQueryClient()
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/sandboxes/${id}`, SLOW)).data.data as Sandbox,
    // Leaves the active list at once; back if the server refuses.
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: SANDBOXES_KEY })
      const previous = queryClient.getQueryData<Sandbox[]>(SANDBOXES_KEY)
      queryClient.setQueryData<Sandbox[]>(SANDBOXES_KEY, (list) => list?.filter((s) => s.id !== id))
      return previous
    },
    onError: (_error, _id, previous) => queryClient.setQueryData(SANDBOXES_KEY, previous),
    onSettled: invalidate,
  })
}

/** A machine as the size menus show it: "2 CPU / 8 GB". */
export const machineLabel = (machine: Pick<Machine, 'cpus' | 'memoryGB'>) => `${machine.cpus} CPU / ${machine.memoryGB} GB`
