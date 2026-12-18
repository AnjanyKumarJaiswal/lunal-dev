import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { IconArchive, IconSearch } from '@/icons'
import { IconButton } from '@/components/ui/Button'
import Kbd from '@/components/ui/Kbd'
import { cx } from '@/components/ui/cx'
import StatusIcon from '@/components/layout/StatusIcon'
import { searchWords, TASKS_KEY, useThreadSearch, type TaskSummary, type ThreadSearchResult } from '@/hooks/useTasks'
import { wordRanges } from '@/lib/searchHighlight'
import { useShortcutHint } from '@/lib/shortcuts/store'
import { shortAge } from '@/lib/time'

/*
 * Thread search, as t3code has it, in a box at the middle of the screen (like
 * the command palette): opened by the search button on the Threads heading,
 * or ⌘⇧K. Titles match at once (from the threads already loaded), then the
 * server's results come, which also look in what was said and show the
 * message they found. Arrow keys move, Enter opens, Escape closes. Empty, it
 * offers the last few searches and the latest threads.
 */

/** Where a search result says to open its thread: the chat and message it was found in, and the words to mark. */
export interface FindState {
  find: { chatId: string; messageId: string; words: string[] }
}

const OPEN_EVENT = 'lunal:search-threads'
/** Opens the thread search box. */
export const openThreadSearch = () => window.dispatchEvent(new Event(OPEN_EVENT))

const RECENT_KEY = 'lunal:recent-thread-searches'
const RECENT_MAX = 5
/** Latest threads offered before anything's typed. */
const LATEST_MAX = 5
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

/** `text` with the words searched for in semibold. */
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

/** The search button on the Threads heading. */
export function SearchThreadsButton() {
  const hint = useShortcutHint('threads.search')
  return (
    <IconButton
      label="Search threads"
      shortcut={hint}
      size="xs"
      onClick={(event) => {
        // Not a click on the list (which closes the phone drawer): the drawer closes as the box opens.
        event.stopPropagation()
        openThreadSearch()
      }}
      className="-my-1 -mr-1.5 ml-auto size-6! rounded-[6px]! text-fg-subtle hover:text-foreground"
    >
      <IconSearch className="size-3.5" />
    </IconButton>
  )
}

/** Mounted once, in the app shell: the box, while it's open. */
export default function ThreadSearchHost({ onOpen }: { onOpen?: () => void }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const show = () => {
      setOpen(true)
      onOpen?.()
    }
    window.addEventListener(OPEN_EVENT, show)
    return () => window.removeEventListener(OPEN_EVENT, show)
  }, [onOpen])
  return open
    ? createPortal(
        <>
          <div aria-hidden className="fixed inset-0 z-[59] bg-[var(--scrim)]" />
          <SearchBox onClose={() => setOpen(false)} />
        </>,
        document.body,
      )
    : null
}

type Row = { kind: 'recent'; term: string } | { kind: 'thread'; result: ThreadSearchResult }

function SearchBox({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const boxRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  // Back where you were when it closes without opening anything.
  const [returnTo] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))

  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [recent, setRecent] = useState(readRecent)
  const [active, setActive] = useState(0)
  /** Moved by the keys: the row scrolls into view. */
  const [byKeys, setByKeys] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  const close = (restoreFocus = true) => {
    onClose()
    if (restoreFocus) returnTo?.focus({ preventScroll: true })
  }
  useEffect(() => {
    const onDown = (event: MouseEvent) => !boxRef.current?.contains(event.target as Node) && close()
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  })

  const words = searchWords(query)
  const searching = words.length > 0
  const server = useThreadSearch(debounced)
  const serverCurrent = server.data !== undefined && debounced.trim() === query.trim() && query.trim().length >= 2
  const loaded = loadedThreads(queryClient.getQueriesData<TaskSummary[]>({ queryKey: TASKS_KEY }))

  // Typed: by title at once, from what's loaded; then the server's, which also finds them by their messages.
  // Empty: the last searches, then the latest threads.
  const rows: Row[] = searching
    ? (serverCurrent
        ? server.data!
        : loaded.filter((task) => words.every((word) => task.title.toLowerCase().includes(word))).map((task) => ({ task, match: null }))
      ).map((result) => ({ kind: 'thread', result }))
    : [
        ...recent.map((term): Row => ({ kind: 'recent', term })),
        ...loaded
          .filter((task) => !task.archived)
          .slice(0, LATEST_MAX)
          .map((task): Row => ({ kind: 'thread', result: { task, match: null } })),
      ]
  const lit = Math.min(active, rows.length - 1)

  const remember = (value: string) => {
    const term = value.trim()
    if (!term) return
    const next = [term, ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, RECENT_MAX)
    setRecent(next)
    writeRecent(next)
  }
  const change = (value: string) => {
    setQuery(value)
    setActive(0)
    setByKeys(false)
  }
  const choose = (row: Row | undefined) => {
    if (!row) return
    if (row.kind === 'recent') return change(row.term)
    remember(query)
    const { task, match } = row.result
    const state: FindState | undefined = match ? { find: { chatId: match.chatId, messageId: match.messageId, words } } : undefined
    close(false)
    void navigate(`/tasks/${task.id}`, { state })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(rows[lit])
    } else if (rows.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      setActive((lit + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length)
      setByKeys(true)
    }
  }

  const status = !searching
    ? rows.length
      ? null
      : 'Type to search thread titles and messages'
    : query.trim().length < 2
      ? rows.length
        ? null
        : 'Keep typing to search messages'
      : !serverCurrent
        ? 'Searching messages…'
        : server.isError
          ? 'Couldn’t search messages'
          : rows.length
            ? null
            : 'No threads found'
  const optionId = (index: number) => `${listId}-${index}`
  const sectionOf = (row: Row) => (row.kind === 'recent' ? 'Recent searches' : searching ? 'Threads' : 'Latest threads')

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-modal="true"
      aria-label="Search threads"
      className="fixed top-[18vh] left-1/2 z-[60] w-[min(600px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-[14px] bg-surface text-[13.5px] shadow-popover"
    >
      <div className="relative border-b border-border">
        <IconSearch className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-fg-subtle" />
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-label="Search threads"
          aria-expanded={rows.length > 0}
          aria-controls={listId}
          aria-activedescendant={rows.length ? optionId(lit) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          maxLength={200}
          value={query}
          placeholder="Search threads by title or message"
          onChange={(event) => change(event.target.value)}
          onKeyDown={onKeyDown}
          className="h-12 w-full bg-transparent pr-4 pl-10 text-[14.5px] text-foreground outline-none placeholder:text-fg-subtle focus-visible:outline-none"
        />
      </div>

      <ul id={listId} role="listbox" aria-label="Thread search results" className="max-h-[min(24rem,55vh)] scroll-py-1.5 overflow-auto p-[5px]">
        {rows.map((row, index) => {
          const section = sectionOf(row)
          const selected = index === lit
          return (
            <Fragment key={row.kind === 'recent' ? `recent:${row.term}` : row.result.task.id}>
              {(index === 0 || sectionOf(rows[index - 1]!) !== section) && (
                <li role="presentation" className={cx('flex items-center px-2.5 pb-1 text-[12px] font-medium text-fg-subtle', index > 0 ? 'pt-3' : 'pt-1.5')}>
                  {section}
                  {row.kind === 'recent' && (
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setRecent([])
                        writeRecent([])
                        setActive(0)
                      }}
                      className="ml-auto font-normal hover:text-foreground"
                    >
                      Clear
                    </button>
                  )}
                </li>
              )}
              <li
                id={optionId(index)}
                role="option"
                aria-selected={selected}
                ref={selected && byKeys ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                onMouseMove={() => {
                  if (index === lit) return
                  setActive(index)
                  setByKeys(false)
                }}
                onMouseDown={(event) => {
                  event.preventDefault()
                  choose(row)
                }}
                className={cx(
                  'flex cursor-pointer flex-col justify-center gap-0.5 rounded-[6px] px-2.5 font-medium text-text',
                  row.kind === 'thread' && row.result.match ? 'py-1.5' : 'h-8',
                  selected && 'bg-wash',
                )}
              >
                {row.kind === 'recent' ? (
                  <span className="flex min-w-0 items-center gap-2.5">
                    <IconSearch className="size-3.5 shrink-0 text-fg-subtle" />
                    <span className="min-w-0 truncate">{row.term}</span>
                  </span>
                ) : (
                  <ThreadRow result={row.result} words={words} />
                )}
              </li>
            </Fragment>
          )
        })}
        {status && (
          <li role="status" className="px-2.5 py-2 text-[13px] text-fg-subtle">
            {status}
          </li>
        )}
      </ul>

      <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-[12px] text-fg-subtle">
        <span className="flex items-center gap-1.5">
          <Kbd shortcut="arrowup" />
          <Kbd shortcut="arrowdown" />
          to move
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd shortcut="enter" />
          to open
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd shortcut="escape" />
          to close
        </span>
      </div>
    </div>
  )
}

function ThreadRow({ result, words }: { result: ThreadSearchResult; words: string[] }) {
  const { task, match } = result
  const faint = 'font-normal text-fg-subtle'
  return (
    <>
      <span className="flex min-w-0 items-center gap-2.5">
        {task.status === 'RUNNING' && <StatusIcon status={task.status} />}
        <span className="min-w-0 truncate">
          <Highlighted text={task.title} words={words} />
        </span>
        <span className={cx('min-w-0 flex-1 truncate text-[12.5px]', faint)}>{task.repoFullName}</span>
        <span className={cx('shrink-0 text-[12px] tabular-nums', faint)}>
          {task.archived ? <IconArchive className="size-3.5" aria-label="Archived" /> : shortAge(task.updatedAt)}
        </span>
      </span>
      {match && (
        <span className={cx('truncate text-[12.5px]', faint)}>
          <span className={match.source === 'user' ? 'text-info' : 'text-success'}>{match.source === 'user' ? 'You:' : 'Agent:'}</span>{' '}
          <Highlighted text={match.snippet} words={words} />
        </span>
      )}
    </>
  )
}
