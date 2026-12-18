import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconArrowUpRight, IconPullRequest } from '@/icons'
import AgentLogo from '@/components/agents/AgentLogo'
import SandboxLogo from '@/components/providers/SandboxLogo'
import Badge, { type Tone } from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import Dialog from '@/components/ui/Dialog'
import Skeleton from '@/components/ui/Skeleton'
import { useEnvironment } from '@/hooks/useEnvironments'
import { machineLabel, useAgentCatalog, useCredentials, useProviderCatalog, type SandboxStatus } from '@/hooks/useProviders'
import { useTask, type Task, type TaskStatus } from '@/hooks/useTasks'
import { shortAge } from '@/lib/time'

/*
 * Everything about a thread in one place: where it runs (environment,
 * sandbox and its machine), the agents its chats use (account, model,
 * effort), its repos and branches, and when it started. Opened from the
 * thread's ⋯ menu in the sidebar and the info button in its header.
 */

const TASK_STATUS: Record<TaskStatus, { label: string; tone: Tone }> = {
  IDLE: { label: 'Idle', tone: 'neutral' },
  RUNNING: { label: 'Running', tone: 'info' },
  FAILED: { label: 'Failed', tone: 'danger' },
}
const SANDBOX_STATUS: Record<SandboxStatus, { label: string; tone: Tone }> = {
  STARTING: { label: 'Starting', tone: 'info' },
  RUNNING: { label: 'Running', tone: 'success' },
  STOPPED: { label: 'Paused', tone: 'neutral' },
  TERMINATED: { label: 'Deleted', tone: 'neutral' },
  ERROR: { label: 'Error', tone: 'danger' },
}

const when = (iso: string) => `${new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} · ${shortAge(iso)} ago`

export default function ThreadDetails({ taskId, open, onClose }: { taskId: string; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Thread details" width="md">
      {open && <Details taskId={taskId} />}
    </Dialog>
  )
}

function Details({ taskId }: { taskId: string }) {
  const task = useTask(taskId)
  if (!task.data)
    return (
      <Skeleton widths={[60, 90, 75, 85, 50, 80]} className="gap-4 py-2" />
    )
  return <DetailsBody task={task.data} />
}

function DetailsBody({ task }: { task: Task }) {
  const credentials = useCredentials()
  const providers = useProviderCatalog()
  const agents = useAgentCatalog()
  const environment = useEnvironment(task.environmentId ?? undefined)

  const credential = (id: string | null | undefined) => credentials.data?.find((c) => c.id === id)
  const sandboxKey = credential(task.sandboxCredentialId)
  const providerId = task.sandbox?.provider ?? sandboxKey?.provider
  const provider = providers.data?.find((p) => p.id === providerId)
  const size = provider?.sizes.find((s) => s.id === task.size) ?? provider?.fixedSize
  const status = TASK_STATUS[task.status]
  const sandbox = task.sandbox
  const sandboxStatus = sandbox ? SANDBOX_STATUS[sandbox.status] : null
  const repos = sandbox?.repos.length
    ? sandbox.repos
    : task.repoFullName
      ? [{ fullName: task.repoFullName, baseBranch: task.baseBranch ?? '', branch: '', path: '', pullRequestUrl: null }]
      : []

  return (
    <div className="flex flex-col gap-5">
      <Section title="Thread">
        <Row label="Title">
          <span className="min-w-0 truncate font-medium text-foreground">{task.title}</span>
        </Row>
        <Row label="Status">
          <Badge tone={status.tone} dot live={task.status === 'RUNNING'}>
            {status.label}
          </Badge>
          {task.archived && <Badge>Archived</Badge>}
          {task.pinned && <Badge>Pinned</Badge>}
        </Row>
        <Row label="Started">{when(task.createdAt)}</Row>
        <Row label="Last activity">{when(task.updatedAt)}</Row>
        <Row label="ID">
          <Mono>{task.id}</Mono>
          <CopyButton text={task.id} label="Copy thread ID" />
        </Row>
      </Section>

      <Section title="Environment">
        <Row label="Environment">
          {task.environmentId ? (
            environment.data ? (
              <Link to={`/environments/${task.environmentId}`} className="truncate font-medium text-foreground hover:underline">
                {environment.data.name}
              </Link>
            ) : environment.isError ? (
              <span className="text-fg-subtle">Deleted</span>
            ) : (
              <Skeleton widths={[100]} className="w-32" />
            )
          ) : (
            <span className="text-fg-subtle">None, just a repo</span>
          )}
        </Row>
        {repos.map((repo) => (
          <Row key={repo.fullName} label={repos.length > 1 ? 'Repo' : 'Repository'}>
            <span className="flex min-w-0 flex-col">
              <a href={`https://github.com/${repo.fullName}`} target="_blank" rel="noreferrer" className="truncate font-medium text-foreground hover:underline">
                {repo.fullName}
              </a>
              {(repo.baseBranch || repo.branch) && (
                <span className="truncate text-[12.5px] text-fg-subtle">
                  {repo.branch ? (
                    <>
                      <Mono>{repo.branch}</Mono> from <Mono>{repo.baseBranch}</Mono>
                    </>
                  ) : (
                    <>
                      from <Mono>{repo.baseBranch}</Mono>
                    </>
                  )}
                </span>
              )}
            </span>
            {repo.pullRequestUrl && (
              <a href={repo.pullRequestUrl} target="_blank" rel="noreferrer" className="ml-auto flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-success hover:underline">
                <IconPullRequest className="size-3.5" />
                PR
                <IconArrowUpRight className="size-3" />
              </a>
            )}
          </Row>
        ))}
      </Section>

      <Section title="Sandbox">
        <Row label="Provider">
          {providerId && <SandboxLogo provider={providerId} className="size-4" />}
          <span className="font-medium text-foreground">{provider?.name ?? providerId ?? '—'}</span>
          {sandboxKey && <span className="truncate text-fg-subtle">{sandboxKey.label}</span>}
        </Row>
        <Row label="Machine">{size ? machineLabel(size) : <span className="text-fg-subtle">Provider default</span>}</Row>
        <Row label="State">
          {sandboxStatus ? (
            <Badge tone={sandboxStatus.tone} dot live={sandbox!.status === 'STARTING'}>
              {sandboxStatus.label}
            </Badge>
          ) : (
            <span className="text-fg-subtle">{task.hasSnapshot ? 'Deleted for being unused' : 'Not started yet'}</span>
          )}
          {task.hasSnapshot && <span className="truncate text-[12.5px] text-fg-subtle">Workspace saved; the next message brings it back</span>}
        </Row>
        {sandbox?.status === 'ERROR' && sandbox.lastError && (
          <Row label="Error">
            <span className="text-[12.5px] [overflow-wrap:anywhere] text-danger">{sandbox.lastError}</span>
          </Row>
        )}
        {sandbox?.template && (
          <Row label={provider?.templateLabel ?? 'Template'}>
            <Mono>{sandbox.template}</Mono>
          </Row>
        )}
        {sandbox?.workPath && (
          <Row label="Folder">
            <Mono>{sandbox.workPath}</Mono>
          </Row>
        )}
        {sandbox?.externalId && (
          <Row label="Sandbox ID">
            <Mono>{sandbox.externalId}</Mono>
            <CopyButton text={sandbox.externalId} label="Copy sandbox ID" />
          </Row>
        )}
        {sandbox && <Row label="Created">{when(sandbox.createdAt)}</Row>}
      </Section>

      <Section title={task.chats.length > 1 ? `Agents · ${task.chats.length} chats` : 'Agent'}>
        {task.chats.map((chat) => {
          const key = credential(chat.agentCredentialId ?? task.agentCredentialId)
          const agent = agents.data?.find((a) => a.id === key?.provider)
          const models = key?.models?.length ? key.models : agent?.models
          const modelId = chat.model ?? task.model
          const model = models?.find((m) => m.id === modelId)?.label ?? modelId ?? 'Default model'
          const effort = chat.effort ?? task.effort
          const name = agent?.name ?? key?.provider ?? 'Agent'
          return (
            <div key={chat.id} className="flex items-start gap-3 py-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-[7px] bg-surface shadow-control">
                <AgentLogo agent={key?.provider} name={name} className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-medium text-foreground">{chat.title ?? name}</span>
                  {chat.status === 'RUNNING' && (
                    <Badge tone="info" dot live>
                      Running
                    </Badge>
                  )}
                  {chat.status === 'FAILED' && <Badge tone="danger">Failed</Badge>}
                </div>
                <p className="truncate text-[12.5px] text-fg-subtle">
                  {[name, key?.label, model, effort && `${effort} effort`].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className="shrink-0 pt-0.5 text-[12px] text-fg-subtle tabular-nums">{shortAge(chat.createdAt)}</span>
            </div>
          )
        })}
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 text-[12px] font-medium text-fg-subtle">{title}</h3>
      <div className="divide-y divide-border">{children}</div>
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center gap-3 py-1.5 text-[13px]">
      <span className="w-28 shrink-0 text-fg-muted">{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-2 text-fg-muted">{children}</div>
    </div>
  )
}

function Mono({ children }: { children: ReactNode }) {
  return <code className="truncate font-mono text-[12px] text-foreground">{children}</code>
}
