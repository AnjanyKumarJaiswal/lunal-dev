import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { IconArchive, IconClose, IconSearch } from '@/icons'
import { cx } from '@/components/ui/cx'
import StatusIcon from '@/components/layout/StatusIcon'
import { searchWords, TASKS_KEY, useThreadSearch, type TaskSummary, type ThreadSearchResult } from '@/hooks/useTasks'
import { wordRanges } from '@/lib/searchHighlight'
import { useShortcutHint } from '@/lib/shortcuts/store'
import { shortAge } from '@/lib/time'

/*
 * The sidebar's thread search, as t3code has it: a box above the threads. While
 * something's typed, the threads give way to what matches: by title at once
 * (from the threads already loaded), then from the server, which also looks
 * in what was said and shows the message it found. Arrow keys move through
 * them, Enter opens one, Escape clears. Focused and empty, it offers the last
 * few searches.
 */

/** Where a search result says to open its thread: the chat and message it was found in, and the words to mark. */
export interface FindState {
  find: { chatId: string; messageId: string; words: string[] }
}

const RECENT_KEY = 'lunal:recent-thread-searches'
const RECENT_MAX = 6
/** How long typing pauses before the server is asked. */
const DEBOUNCE_MS = 200

const readRecent = (): string[] => {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as unknown
    return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string').slice(0, RECENT_MAX) : []
  } catch {
    return []
  }
}
const writeRecent = (list: string[]) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list))
  } catch {
    // Private mode: no history, then.
  }
}

/** Every thread loaded for the sidebar (archived ones too), newest first. */
const loadedThreads = (lists: [unknown, TaskSummary[] | undefined][]) => {
  const seen = new Map<string, TaskSummary>()
  for (const [, list] of lists) for (const task of Array.isArray(list) ? list : []) if (!seen.has(task.id)) seen.set(task.id, task)
  return [...seen.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** `text` with the words searched for in the foreground, semibold. */
export function Highlighted({ text, words }: { text: string; words: string[] }) {
  const parts: ReactNode[] = []
  let at = 0
  for (const [start, end] of wordRanges(text, words)) {
    if (start > at) parts.push(text.slice(at, start))
    parts.push(
      <mark key={start} className="bg-transparent font-semibold text-foreground">
        {text.slice(start, end)}
      </mark>,
    )
    at = end
  }
  if (at < text.length) parts.push(text.slice(at))
  return <>{parts}</>
}

export default function ThreadSearch({
  onNavigate,
  className,
  children,
}: {
  /** After a result opens (closes the phone drawer). */
  onNavigate?: () => void
  /** The scrolling list's classes. */
  className?: string
  /** The threads, shown while nothing's searched. */
  children: ReactNode
}) {
  const navigate = useNavigate()
  const { taskId } = useParams()
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const hint = useShortcutHint('threads.search')

  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [focused, setFocused] = useState(false)
  const [recent, setRecent] = useState(readRecent)
  /** The row lit by the keys or the pointer; -1 for none. */
  const [highlight, setHighlight] = useState(-1)
  /** Lit by the keys: it scrolls into view. */
  const [byKeys, setByKeys] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  const words = searchWords(query)
  const searching = words.length > 0
  const showRecent = focused && !searching && recent.length > 0
  const server = useThreadSearch(debounced)
  const serverCurrent = server.data !== undefined && !server.isPlaceholderData && debounced.trim() === query.trim() && query.trim().length >= 2

  // By title at once, from what's loaded; then the server's, which also finds them by their messages.
  const local: ThreadSearchResult[] = searching
    ? loadedThreads(queryClient.getQueriesData<TaskSummary[]>({ queryKey: TASKS_KEY }))
        .filter((task) => {
          const title = task.title.toLowerCase()
          return words.every((word) => title.includes(word))
        })
        .map((task) => ({ task, match: null }))
    : []
  const results = serverCurrent ? server.data! : local
  const items = showRecent ? recent.length : results.length
  const lit = highlight < items ? highlight : -1

  const remember = (value: string) => {
    const term = value.trim()
    if (!term) return
    const next = [term, ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, RECENT_MAX)
    setRecent(next)
    writeRecent(next)
  }
  const change = (value: string) => {
    setQuery(value)
    setHighlight(-1)
    setByKeys(false)
  }
  const clear = () => {
    remember(query)
    change('')
  }
  const open = (result: ThreadSearchResult) => {
    remember(query)
    const state: FindState | undefined = result.match ? { find: { chatId: result.match.chatId, messageId: result.match.messageId, words } } : undefined
    void navigate(`/tasks/${result.task.id}`, { state })
    onNavigate?.()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (searching) clear()
      else event.currentTarget.blur()
      return
    }
    if (!items) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const from = lit < 0 && step < 0 ? 0 : lit
      setHighlight((from + step + items) % items)
      setByKeys(true)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (showRecent) {
        if (lit >= 0) change(recent[lit]!)
        return
      }
      const result = results[Math.max(0, lit)]
      if (result) open(result)
    }
  }

  const optionId = (index: number) => `${listId}-${index}`
  const status = !searching
    ? null
    : query.trim().length < 2
      ? results.length
        ? null
        : 'Keep typing to search messages'
      : !serverCurrent
        ? 'Searching messages…'
        : server.isError
          ? 'Couldn’t search messages'
          : results.length
            ? null
            : 'No threads found'

  return (
    <>
      <div className="px-2 pt-4">
        <label
          className={cx(
            'flex h-8 items-center gap-2 rounded-[6px] px-2.5 text-[13.5px] transition-[background-color,box-shadow] duration-150',
            focused ? 'bg-surface shadow-control-focus' : 'bg-wash hover:bg-wash-strong',
          )}
        >
          <IconSearch className="size-4 shrink-0 text-fg-subtle" />
          <input
            ref={inputRef}
            data-thread-search
            type="text"
            role="combobox"
            aria-label="Search threads"
            aria-expanded={searching || showRecent}
            aria-controls={listId}
            aria-activedescendant={lit >= 0 ? optionId(lit) : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search threads"
            value={query}
            maxLength={200}
            onChange={(event) => change(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false)
              if (!searching) setHighlight(-1)
            }}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-fg-subtle focus-visible:outline-none"
          />
          {searching ? (
            <button
              type="button"
              aria-label="Clear search"
              title="Clear search"
              // Keeps focus in the box.
              onMouseDown={(event) => event.preventDefault()}
              onClick={clear}
              className="-mr-1 grid size-5 shrink-0 place-items-center rounded-[4px] text-fg-subtle hover:bg-wash-strong hover:text-foreground"
            >
              <IconClose className="size-3.5" />
            </button>
          ) : (
            hint && !focused && <kbd className="shrink-0 font-sans text-[11.5px] text-fg-faint">{hint}</kbd>
          )}
        </label>
      </div>

      <div className={className} onClick={searching || showRecent ? undefined : onNavigate}>
        {showRecent ? (
          <section className="mb-4">
            <h2 className="flex items-center px-2.5 pt-2 pb-1.5 text-[12.5px] font-semibold text-fg-muted">Recent searches</h2>
            <ul id={listId} role="listbox" aria-label="Recent searches" className="flex flex-col gap-0.5">
              {recent.map((term, index) => (
                <li
                  key={term}
                  id={optionId(index)}
                  role="option"
                  aria-selected={lit === index}
                  ref={lit === index && byKeys ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                  // Keeps focus in the box, so the list stays.
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => lit !== index && (setHighlight(index), setByKeys(false))}
                  onClick={() => change(term)}
                  className={cx(
                    'flex h-8 cursor-pointer items-center gap-2 rounded-[6px] px-2.5 text-[13.5px] transition-colors duration-150',
                    lit === index ? 'bg-wash text-foreground' : 'text-fg-muted',
                  )}
                >
                  <IconSearch className="size-3.5 shrink-0 text-fg-faint" />
                  <span className="min-w-0 flex-1 truncate">{term}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setRecent([])
                writeRecent([])
                setHighlight(-1)
              }}
              className="mt-1 flex h-7 w-full items-center rounded-[6px] px-2.5 text-[12.5px] text-fg-subtle transition-colors hover:bg-wash hover:text-foreground"
            >
              Clear search history
            </button>
          </section>
        ) : searching ? (
          <section className="mb-4">
            <h2 className="flex items-center px-2.5 pt-2 pb-1.5 text-[12.5px] font-semibold text-fg-muted">Results</h2>
            {results.length > 0 && (
              <ul id={listId} role="listbox" aria-label="Thread search results" className="flex flex-col gap-0.5">
                {results.map((result, index) => (
                  <ResultRow
                    key={result.task.id}
                    id={optionId(index)}
                    result={result}
                    words={words}
                    lit={lit === index}
                    scrollTo={lit === index && byKeys}
                    active={taskId === result.task.id}
                    onPoint={() => lit !== index && (setHighlight(index), setByKeys(false))}
                    onOpen={() => open(result)}
                  />
                ))}
              </ul>
            )}
            {status && (
              <p role="status" className="px-2.5 py-1.5 text-[12.5px] text-fg-faint">
                {status}
              </p>
            )}
          </section>
        ) : (
          children
        )}
      </div>
    </>
  )
}

function ResultRow({
  id,
  result,
  words,
  lit,
  scrollTo,
  active,
  onPoint,
  onOpen,
}: {
  id: string
  result: ThreadSearchResult
  words: string[]
  lit: boolean
  scrollTo: boolean
  active: boolean
  onPoint: () => void
  onOpen: () => void
}) {
  const { task, match } = result
  return (
    <li
      id={id}
      role="option"
      aria-selected={lit}
      ref={scrollTo ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
      onMouseDown={(event) => event.preventDefault()}
      onMouseMove={onPoint}
      onClick={onOpen}
      title={`${task.title}\n${task.repoFullName}`}
      className={cx(
        'flex cursor-pointer flex-col justify-center gap-0.5 rounded-[6px] px-2.5 text-[13.5px] transition-colors duration-150',
        match ? 'py-1.5' : 'h-8',
        active ? 'bg-wash-strong text-foreground' : lit ? 'bg-wash text-foreground' : 'text-fg-muted',
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        {task.status === 'RUNNING' && <StatusIcon status={task.status} />}
        <span className="min-w-0 flex-1 truncate">
          <Highlighted text={task.title} words={words} />
        </span>
        <span className="shrink-0 text-[12px] text-fg-faint tabular-nums">
          {task.archived ? <IconArchive className="size-3.5" aria-label="Archived" /> : shortAge(task.updatedAt)}
        </span>
      </span>
      {match && (
        <span className="truncate text-[12px] text-fg-subtle">
          <span className={match.source === 'user' ? 'text-info' : 'text-success'}>{match.source === 'user' ? 'You:' : 'Agent:'}</span>{' '}
          <Highlighted text={match.snippet} words={words} />
        </span>
      )}
    </li>
  )
}
