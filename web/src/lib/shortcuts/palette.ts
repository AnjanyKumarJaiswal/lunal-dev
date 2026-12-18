import type { QueryClient } from '@tanstack/react-query'
import type { NavigateFunction } from 'react-router-dom'
import { SETTINGS_PAGES } from '@/components/settings/SettingsSidebar'
import { environmentsQuery, type Environment } from '@/hooks/useEnvironments'
import { TASKS_KEY, type TaskSummary } from '@/hooks/useTasks'
import { quickInput, type QuickItem } from '@/lib/quickInput'
import { COMMANDS, isCommandId } from '@/lib/shortcuts/commands'
import { availableCommands, runCommand } from '@/lib/shortcuts/dispatcher'
import { formatShortcut } from '@/lib/shortcuts/keys'
import { keysFor } from '@/lib/shortcuts/store'

/** The app's own pages, as the sidebar has them; then the settings pages. */
const PAGES = [
  { label: 'Environments', to: '/environments' },
  { label: 'Agents', to: '/agents' },
  { label: 'Sandboxes', to: '/sandboxes' },
]
const pageItems = (): QuickItem[] => [
  ...PAGES.map((page) => ({ label: page.label, section: 'Pages', value: `go:${page.to}` })),
  ...SETTINGS_PAGES.filter((page) => !PAGES.some((own) => own.label === page.label)).map((page) => ({
    label: page.label,
    description: 'Settings',
    section: 'Pages',
    value: `go:${page.to}`,
  })),
]

/** The environments, loaded if they aren't yet (but the palette doesn't wait long for them). */
const environments = async (queryClient: QueryClient): Promise<Environment[]> => {
  const cached = queryClient.getQueryData<Environment[]>(environmentsQuery.queryKey)
  if (cached) return cached
  const loaded = queryClient.ensureQueryData(environmentsQuery).catch(() => [])
  return Promise.race([loaded, new Promise<Environment[]>((resolve) => setTimeout(() => resolve([]), 400))])
}

/** The tasks the sidebar has loaded, newest first, without archived ones. */
const tasks = (queryClient: QueryClient): TaskSummary[] => {
  const seen = new Map<string, TaskSummary>()
  for (const [, list] of queryClient.getQueriesData<TaskSummary[]>({ queryKey: TASKS_KEY })) {
    for (const task of Array.isArray(list) ? list : []) if (!task.archived && !seen.has(task.id)) seen.set(task.id, task)
  }
  return [...seen.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** Commands offered before anything is typed, the ones here first. */
const SUGGESTED = ['task.new', 'file.quickOpen', 'chat.new', 'shortcuts.open']

/** The command palette: what can be done here, each with its keys; then pages, environments and tasks to go to. */
export const openCommandPalette = async ({ navigate, queryClient }: { navigate: NavigateFunction; queryClient: QueryClient }) => {
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const commands: QuickItem[] = availableCommands()
    .filter((id) => !(COMMANDS[id] as { hidden?: boolean }).hidden)
    .map((id) => {
      const key = keysFor(id)[0]
      return { label: COMMANDS[id].label, section: 'Commands', value: id, hint: key ? formatShortcut(key) : undefined }
    })
  const items: QuickItem[] = [
    ...commands,
    ...pageItems(),
    { label: 'New environment', section: 'Environments', value: 'go:/environments/new' },
    ...(await environments(queryClient)).map((environment) => ({
      label: environment.name,
      section: 'Environments',
      value: `go:/environments/${environment.id}`,
    })),
    ...tasks(queryClient).map((task) => ({ label: task.title, description: task.repoFullName, section: 'Tasks', value: `go:/tasks/${task.id}` })),
  ]
  // Before anything is typed: the few commands most used, then the latest tasks.
  const suggested = [
    ...SUGGESTED.flatMap((id) => commands.find((item) => item.value === id) ?? []),
    ...items.filter((item) => item.value.startsWith('go:/tasks/')).slice(0, 3),
  ].map((item) => ({ ...item, section: 'Suggested' }))
  const picked = await quickInput({ placeholder: 'Search commands, pages, environments and tasks', items, suggested, limit: 50, centered: true })
  if (picked?.startsWith('go:')) return void navigate(picked.slice(3))
  // Back where you were, so the command acts there (and Escape returns you).
  focused?.focus({ preventScroll: true })
  if (picked && isCommandId(picked)) runCommand(picked)
}
