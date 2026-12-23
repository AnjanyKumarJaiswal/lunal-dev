import { createElement } from 'react'
import {
  IconBot,
  IconClick,
  IconClose,
  IconConsole,
  IconFileEdit,
  IconFileSearch,
  IconFileText,
  IconGlobe,
  IconSearch,
  IconTaskList,
  IconWrench,
  type IconComponent,
} from '@/icons'
import { cx } from '@/components/ui/cx'
import Spinner from '@/components/ui/Spinner'
import Markdown from '@/components/tasks/Markdown'
import type { AgentStep } from '@/hooks/useTasks'

const TOOL_LABELS: Record<string, string> = {
  Bash: 'Run',
  BashOutput: 'Check output',
  KillShell: 'Stop',
  Read: 'Read',
  Edit: 'Edit',
  MultiEdit: 'Edit',
  Write: 'Write',
  NotebookEdit: 'Edit notebook',
  Grep: 'Search',
  Glob: 'Find files',
  WebFetch: 'Fetch',
  WebSearch: 'Search the web',
  TodoWrite: 'Update plan',
  Task: 'Subagent',
}

/** `mcp__desktop__left_click` → `left click`. */
const toolLabel = (name: string) => {
  const mcp = /^mcp__.+?__(.+)$/.exec(name)
  if (mcp) return mcp[1]!.replace(/_/g, ' ')
  return TOOL_LABELS[name] ?? name
}

const TOOL_ICONS: Record<string, IconComponent> = {
  Bash: IconConsole,
  BashOutput: IconConsole,
  KillShell: IconConsole,
  Read: IconFileText,
  Edit: IconFileEdit,
  MultiEdit: IconFileEdit,
  Write: IconFileEdit,
  NotebookEdit: IconFileEdit,
  Grep: IconSearch,
  Glob: IconFileSearch,
  WebFetch: IconGlobe,
  WebSearch: IconGlobe,
  TodoWrite: IconTaskList,
  Task: IconBot,
}

function ToolIcon({ name }: { name: string }) {
  const desktop = name.startsWith('mcp__desktop__') || name.startsWith('mcp__computer')
  return createElement(desktop ? IconClick : (TOOL_ICONS[name] ?? IconWrench), { className: 'size-3.5' })
}

/** A check that draws itself. */
function DrawnCheck({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={cx('draw size-3.5', className)} aria-label="Done">
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ToolStep({ step, live }: { step: Extract<AgentStep, { type: 'tool' }>; live: boolean }) {
  const running = step.status === 'running' && live
  return (
    <li className="flex h-9 min-w-0 items-center gap-2.5 px-2 transition-colors hover:bg-surface-hover">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-tray text-fg-muted shadow-[inset_0_0_0_var(--hairline)_var(--border)]">
        <ToolIcon name={step.name} />
      </span>
      <span className="shrink-0 font-mono text-[12.5px] font-medium text-foreground">{toolLabel(step.name)}</span>
      <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-fg-subtle" title={step.summary || undefined}>
        {step.summary}
      </span>
      <span className="flex size-4 shrink-0 items-center justify-center">
        {step.status === 'error' ? (
          <IconClose className="size-3.5 text-danger" title="Failed" />
        ) : running ? (
          <Spinner className="size-3.5 text-info" label="Running" />
        ) : (
          <DrawnCheck className="text-success" />
        )}
      </span>
    </li>
  )
}

type Group = { type: 'tools'; steps: Extract<AgentStep, { type: 'tool' }>[] } | { type: 'text'; text: string; index: number }

/** Runs of tool calls share one card; the agent's notes sit between them. */
const groupSteps = (steps: AgentStep[]) =>
  steps.reduce<Group[]>((groups, step, index) => {
    const last = groups.at(-1)
    if (step.type === 'tool') {
      if (last?.type === 'tools') last.steps.push(step)
      else groups.push({ type: 'tools', steps: [step] })
    } else {
      groups.push({ type: 'text', text: step.text, index })
    }
    return groups
  }, [])

/** What the agent did: its notes along the way and each tool call. */
export default function AgentSteps({ steps, live = false }: { steps: AgentStep[]; live?: boolean }) {
  return (
    <ol className="flex flex-col gap-3">
      {groupSteps(steps).map((group) =>
        group.type === 'tools' ? (
          <li key={group.steps[0]!.id}>
            <ol className="divide-y divide-border overflow-hidden rounded-xl bg-surface shadow-card">
              {group.steps.map((step) => (
                <ToolStep key={step.id} step={step} live={live} />
              ))}
            </ol>
          </li>
        ) : (
          // Live, the text may be the reply itself; afterwards the reply shows on its own.
          <li
            key={`text-${group.index}`}
            className={
              live ? undefined : 'text-fg-muted [&_.markdown]:text-[13.5px] [&_.markdown]:leading-[22px] [&_.markdown]:text-fg-muted'
            }
          >
            <Markdown>{group.text}</Markdown>
          </li>
        ),
      )}
    </ol>
  )
}
