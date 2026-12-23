import { hasListedModels, useAgentCatalog, useCredentials, withKeyModels, type AgentInfo } from '@/hooks/useProviders'
import type { AgentLimits } from '@lunal/shared'

export interface Harness {
  /** The agent key's id. */
  id: string
  /** "Claude Code", plus the key's label when there are several. */
  label: string
  /** The agent's id, for its logo. */
  agent: string
  /** An agent without a key: listed, but can't be picked. */
  disabled?: boolean
  /** The key's account limits, as last reported. */
  limits?: AgentLimits | null
}

/**
 * What can run a chat: each connected agent key, then every other agent Lunal
 * runs, greyed out until it has a key.
 */
export const useHarnesses = () => {
  const credentials = useCredentials()
  const agents = useAgentCatalog()
  const keys = (credentials.data ?? []).filter((c) => c.kind === 'AGENT' && c.status === 'VALID')
  const nameOf = (agentId: string) => agents.data?.find((a) => a.id === agentId)?.name ?? agentId

  /** The agent's name, and the key's label only to tell apart two keys for the same agent. */
  const labelOf = (key: (typeof keys)[number]) => {
    const name = nameOf(key.provider)
    const shared = keys.filter((k) => k.provider === key.provider).length > 1
    return shared && key.label.trim().toLowerCase() !== name.toLowerCase() ? `${name} · ${key.label}` : name
  }

  const harnesses: Harness[] = [
    ...keys.map((k) => ({ id: k.id, agent: k.provider, label: labelOf(k), limits: k.limits })),
    ...(agents.data ?? [])
      .filter((a) => !keys.some((k) => k.provider === a.id))
      .map((a) => ({ id: `none:${a.id}`, agent: a.id, label: a.name, disabled: true })),
  ]

  /** The agent behind a key: its id, name and catalog entry. */
  const agentOf = (credentialId: string | null | undefined): { id: string | undefined; name: string; info: AgentInfo | undefined } => {
    const key = credentials.data?.find((c) => c.id === credentialId)
    const id = key?.provider
    return {
      id,
      name: id ? nameOf(id) : 'Agent',
      info: withKeyModels(
        agents.data?.find((a) => a.id === id),
        key,
      ),
    }
  }

  /** The slash commands the agent behind a key last listed. */
  const commandsOf = (credentialId: string | null | undefined) => {
    const key = credentials.data?.find((c) => c.id === credentialId)
    return key?.commands?.length ? key.commands : agents.data?.find((a) => a.id === key?.provider)?.commands
  }

  /** Whether the agent behind a key has its models listed yet (else "More after its first task"). */
  const modelsListed = (credentialId: string | null | undefined) => {
    const key = credentials.data?.find((c) => c.id === credentialId)
    return hasListedModels(
      key,
      agents.data?.find((a) => a.id === key?.provider),
    )
  }

  /** Whether Lunal is finding the models of the account behind a key (its agent started in a short-lived sandbox). */
  const modelsDiscovering = (credentialId: string | null | undefined) =>
    !!credentials.data?.find((c) => c.id === credentialId)?.modelsDiscovering

  return { keys, harnesses, agentOf, commandsOf, modelsListed, modelsDiscovering }
}
