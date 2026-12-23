import type { AgentCommand } from '@lunal/shared'

// Web's "/" and "@" suggestions (web/src/components/tasks/ComposerSuggest.tsx).

/** What's being typed at the caret: a slash command at the start, or an @file anywhere. */
export interface Trigger {
  kind: '/' | '@'
  /** The text typed after the / or @. */
  query: string
  /** Where the / or @ sits in the prompt. */
  start: number
}

export interface Suggestion {
  key: string
  /** What replaces the trigger: "/review " or "@src/app.ts ". */
  insert: string
  label: string
  hint?: string
  detail?: string
  kind: '/' | '@'
}

/** The trigger the caret is in, if any. */
export const triggerAt = (text: string, caret: number): Trigger | null => {
  const before = text.slice(0, caret)
  const slash = /^\/(\S*)$/.exec(before)
  if (slash) return { kind: '/', query: slash[1]!, start: 0 }
  const at = /(^|\s)@(\S*)$/.exec(before)
  if (at) return { kind: '@', query: at[2]!, start: before.length - at[2]!.length - 1 }
  return null
}

/** Rows shown at first, and added each time the list scrolls near its end. */
export const PAGE = 30

/** One pass over everything, stopping once there's enough: those whose name starts with the query first, then those that contain it. Never sorts the whole list, so it stays quick with 100,000 entries. */
function firstMatches<T>(all: readonly T[], name: (item: T) => string, text: (item: T) => string, query: string, limit: number) {
  const q = query.toLowerCase()
  const starts: T[] = []
  const contains: T[] = []
  for (const item of all) {
    if (name(item).toLowerCase().startsWith(q)) starts.push(item)
    else if (contains.length <= limit && text(item).toLowerCase().includes(q)) contains.push(item)
    if (starts.length > limit) break
  }
  return { starts, contains }
}

export interface Suggestions {
  items: Suggestion[]
  /** More match than are shown: scrolling down shows them. */
  more: boolean
}

const page = (starts: Suggestion[], contains: Suggestion[], limit: number): Suggestions => {
  const all = [...starts, ...contains]
  return { items: all.slice(0, limit), more: all.length > limit }
}

/** The agent's commands worth offering, in name order: not its internal ones ("__…") or ones it says are gone. */
export const offeredCommands = (commands: AgentCommand[]) =>
  commands
    .filter((command) => !command.name.startsWith('_') && !command.description?.startsWith('(removed)'))
    .sort((a, b) => a.name.localeCompare(b.name))

const commandRow = (command: AgentCommand): Suggestion => ({
  key: `/${command.name}`,
  insert: `/${command.name} `,
  label: `/${command.name}`,
  hint: command.hint,
  detail: command.description,
  kind: '/',
})

const fileRow = (path: string): Suggestion => {
  const slash = path.lastIndexOf('/')
  return {
    key: `@${path}`,
    insert: `@${path} `,
    label: path.slice(slash + 1),
    detail: slash > 0 ? `${path.slice(0, slash)}/` : undefined,
    kind: '@',
  }
}

const fileName = (path: string) => path.slice(path.lastIndexOf('/') + 1)

/** The first `limit` matches for what's typed: commands for /, files for @ (shorter paths first among equals). */
export const suggestionsFor = (trigger: Trigger | null, commands: AgentCommand[], files: string[] | null, limit = PAGE): Suggestions => {
  if (!trigger) return { items: [], more: false }
  if (trigger.kind === '/') {
    const { starts, contains } = firstMatches(
      commands,
      (command) => command.name,
      (command) => command.name,
      trigger.query,
      limit,
    )
    return page(starts.map(commandRow), contains.map(commandRow), limit)
  }
  if (!files) return { items: [], more: false }
  const { starts, contains } = firstMatches(files, fileName, (path) => path, trigger.query, limit)
  const byLength = (a: string, b: string) => a.length - b.length
  return page(starts.sort(byLength).map(fileRow), contains.sort(byLength).map(fileRow), limit)
}
