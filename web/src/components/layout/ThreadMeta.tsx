import type { CSSProperties } from 'react'
import { FaGithub } from 'react-icons/fa'
import { IconCube, IconLayers } from '@/icons'
import AgentLogo from '@/components/agents/AgentLogo'
import SandboxLogo, { hasSandboxLogo } from '@/components/providers/SandboxLogo'
import { cx } from '@/components/ui/cx'
import { useEnvironments } from '@/hooks/useEnvironments'
import { useAgentCatalog, useCredentials, useProviderCatalog } from '@/hooks/useProviders'
import type { TaskSummary } from '@/hooks/useTasks'

/*
 * What a thread runs on and with, shown the same way in the sidebar and in
 * search: its environment (or repo) on the left, its sandbox provider's logo
 * and its agents' logos at the right.
 */

/** What a thread runs on and with, by name: for its row's logos and tooltip. */
export function useThreadMeta(task: TaskSummary) {
  const credentials = useCredentials()
  const agents = useAgentCatalog()
  const providers = useProviderCatalog()
  const environments = useEnvironments()
  const agentKey = credentials.data?.find((c) => c.id === task.agentCredentialId)
  const sandboxKey = credentials.data?.find((c) => c.id === task.sandboxCredentialId)
  const agent = agents.data?.find((a) => a.id === agentKey?.provider)
  const provider = providers.data?.find((p) => p.id === sandboxKey?.provider)
  const environment = environments.data?.find((e) => e.id === task.environmentId)
  const models = agentKey?.models?.length ? agentKey.models : agent?.models
  const model = task.model ? (models?.find((m) => m.id === task.model)?.label ?? task.model) : undefined
  const agentName = agent?.name ?? agentKey?.provider
  // Every agent its chats use, each agent once (two keys of one agent show one logo).
  const agentIds = [
    ...new Set(
      (task.agentCredentialIds ?? [task.agentCredentialId]).flatMap((id) => credentials.data?.find((c) => c.id === id)?.provider ?? []),
    ),
  ]
  const agentList = agentIds.map((id) => ({ id, name: agents.data?.find((a) => a.id === id)?.name ?? id }))
  const sandboxName = provider?.name ?? sandboxKey?.provider
  const tooltip = [
    task.title,
    environment ? `Environment: ${environment.name}` : task.repoFullName && `Repo: ${task.repoFullName}`,
    agentList.length > 1 ? `Agents: ${agentList.map((a) => a.name).join(', ')}` : agentName && `Agent: ${[agentName, model].filter(Boolean).join(' · ')}`,
    sandboxName && `Sandbox: ${sandboxName}`,
  ]
    .filter(Boolean)
    .join('\n')
  return {
    agentId: agentKey?.provider,
    agentName,
    agents: agentList,
    sandboxId: sandboxKey?.provider,
    sandboxName,
    // Above the title: its environment, else its repo.
    place: environment?.name ?? (task.repoFullName || undefined),
    placeIsEnvironment: !!environment,
    tooltip,
  }
}

export type ThreadMeta = ReturnType<typeof useThreadMeta>

/** The line under a thread's title. `ringColor` is what the agent tiles sit on (they overlap with a ring of it). */
export function ThreadMetaLine({ meta, className, ringColor = 'var(--sidebar)' }: { meta: ThreadMeta; className?: string; ringColor?: string }) {
  if (!meta.place && !meta.sandboxName && !meta.agents.length) return null
  return (
    <span style={{ '--ring-bg': ringColor } as CSSProperties} className={cx('flex h-4 min-w-0 items-center gap-2', className)}>
      {meta.place && (
        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[12.5px] leading-none font-normal text-fg-subtle">
          {meta.placeIsEnvironment ? <IconLayers className="size-3.5 shrink-0" /> : <FaGithub className="size-3.5 shrink-0" />}
          <span className="truncate pb-px">{meta.place}</span>
        </span>
      )}
      <span className="ml-auto flex shrink-0 items-center gap-2.5">
        {meta.sandboxName && (
          <span className="flex" title={meta.sandboxName}>
            {meta.sandboxId && hasSandboxLogo(meta.sandboxId) ? (
              <SandboxLogo provider={meta.sandboxId} className="size-3.5" />
            ) : (
              <IconCube className="size-3.5 text-fg-faint" />
            )}
          </span>
        )}
        {/* Its agents: overlapping round tiles when there are several. */}
        {meta.agents.length > 0 && (
          <span className="flex items-center" title={meta.agents.map((a) => a.name).join(', ')}>
            {meta.agents.length === 1 ? (
              <AgentLogo agent={meta.agents[0]!.id} name={meta.agents[0]!.name} className="size-3.5" />
            ) : (
              meta.agents.map((agent, index) => (
                <span
                  key={agent.id}
                  style={{ zIndex: meta.agents.length - index }}
                  className={cx(
                    'relative grid size-[18px] shrink-0 place-items-center rounded-full bg-surface shadow-[0_0_0_1.5px_var(--ring-bg)]',
                    index > 0 && '-ml-1.5',
                  )}
                >
                  <AgentLogo agent={agent.id} name={agent.name} className="size-3" />
                </span>
              ))
            )}
          </span>
        )}
      </span>
    </span>
  )
}
