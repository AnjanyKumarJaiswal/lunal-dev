import { useEffect, useId, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { AgentCommand } from '@lunal/shared'
import { cx } from '@/components/ui/cx'
import { EntryIcon } from '@/components/tasks/fileBits'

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

/** The list above the prompt box: commands for /, files for @. A tray holds the heading and key hints around the card of rows. */
export default function ComposerSuggest({
  items,
  active,
  kind,
  more,
  onMore,
  onPick,
  onHover,
}: {
  items: Suggestion[]
  active: number
  kind: '/' | '@'
  /** More match than are shown. */
  more: boolean
  /** Show the next page: the list has scrolled near its end. */
  onMore: () => void
  onPick: (item: Suggestion) => void
  onHover: (index: number) => void
}) {
  const highlight = useId()
  const listRef = useRef<HTMLDivElement>(null)
  // Fades at the edges that can still scroll.
  const [edges, setMore] = useState({ above: false, below: false })
  const measure = () => {
    const list = listRef.current
    if (!list) return
    const above = list.scrollTop > 1
    const below = list.scrollTop + list.clientHeight < list.scrollHeight - 1
    setMore((current) => (current.above === above && current.below === below ? current : { above, below }))
    // Near the end: the next rows, so a long list is never built all at once.
    if (more && list.scrollTop + list.clientHeight > list.scrollHeight - 120) onMore()
  }
  // Keep the highlighted row in view as the arrows move it.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
    measure()
  }, [active, items.length])

  return (
    <motion.div
      initial={{ opacity: 0, y: 4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: 'bottom left' }}
      className="absolute right-0 bottom-full left-0 z-20 mb-2 rounded-[14px] bg-tray p-1 shadow-popover"
    >
      {kind === '@' && (
        <div className="flex items-center justify-between px-2.5 pt-1 pb-1.5 text-[12px] font-medium text-fg-subtle">
          <span>Files</span>
          <span className="tabular-nums text-fg-faint">{more ? `${items.length}+` : items.length}</span>
        </div>
      )}
      <div className="relative overflow-hidden rounded-[11px] bg-surface shadow-card">
        <motion.div
          ref={listRef}
          layoutScroll
          role="listbox"
          onScroll={measure}
          className="max-h-[296px] overflow-y-auto overscroll-contain p-[5px] [scrollbar-gutter:stable]"
        >
          {items.map((item, index) => {
            const on = index === active
            return (
              <button
                key={item.key}
                type="button"
                role="option"
                aria-selected={on}
                data-index={index}
                title={item.kind === '@' ? item.key.slice(1) : undefined}
                // Keeps the caret in the prompt.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onPick(item)}
                onMouseMove={() => !on && onHover(index)}
                className={cx(
                  'relative flex w-full min-w-0 items-center gap-[9px] rounded-[8px] px-2.5 text-left',
                  item.kind === '/' && item.detail ? 'h-[46px]' : 'h-[34px]',
                )}
              >
                {on && (
                  <motion.span
                    layoutId={highlight}
                    className="absolute inset-0 rounded-[8px] bg-wash"
                    transition={{ type: 'spring', stiffness: 700, damping: 45, mass: 0.6 }}
                  />
                )}
                {item.kind === '@' && (
                  <span className="relative flex shrink-0 text-fg-subtle">
                    <EntryIcon name={item.label} />
                  </span>
                )}
                {item.kind === '/' ? (
                  <span className="relative flex min-w-0 flex-1 flex-col">
                    <span className="flex min-w-0 items-baseline gap-2 text-[13.5px] leading-5">
                      <span className={cx('shrink-0 font-medium', on ? 'text-foreground' : 'text-text')}>{item.label}</span>
                      {item.hint && (
                        <span className="min-w-0 overflow-clip font-mono text-[12px] text-ellipsis whitespace-nowrap text-fg-faint">
                          {item.hint}
                        </span>
                      )}
                    </span>
                    {item.detail && (
                      <span className="overflow-clip text-[12.5px] leading-4 text-ellipsis whitespace-nowrap text-fg-subtle">
                        {item.detail}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="relative flex min-w-0 flex-1 items-baseline gap-2 text-[13.5px] leading-5">
                    <span className={cx('shrink-0 font-medium', on ? 'text-foreground' : 'text-text')}>{item.label}</span>
                    {item.detail && (
                      <span className="min-w-0 overflow-clip text-[12.5px] text-ellipsis whitespace-nowrap text-fg-faint" dir="rtl">
                        <bdi>{item.detail}</bdi>
                      </span>
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </motion.div>
        <div
          aria-hidden
          className={cx(
            'pointer-events-none absolute top-0 right-3 left-0 h-7 bg-linear-to-b from-surface to-transparent transition-opacity duration-150',
            edges.above ? 'opacity-100' : 'opacity-0',
          )}
        />
        <div
          aria-hidden
          className={cx(
            'pointer-events-none absolute right-3 bottom-0 left-0 h-7 bg-linear-to-t from-surface to-transparent transition-opacity duration-150',
            edges.below ? 'opacity-100' : 'opacity-0',
          )}
        />
      </div>
      <div className="flex items-center gap-3 px-2.5 pt-1.5 pb-1 text-[11.5px] text-fg-faint">
        <Keys keys={['↑', '↓']} label="move" />
        <Keys keys={['↵']} label="insert" />
        <Keys keys={['esc']} label="close" />
      </div>
    </motion.div>
  )
}

function Keys({ keys, label }: { keys: string[]; label: string }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((key) => (
        <kbd
          key={key}
          className="flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] bg-surface px-1 font-sans text-[11px] tracking-[0.02em] text-fg-subtle shadow-card"
        >
          {key}
        </kbd>
      ))}
      <span>{label}</span>
    </span>
  )
}
