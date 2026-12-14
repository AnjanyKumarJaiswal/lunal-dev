import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { Terminal, type ITheme } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { useTheme } from 'next-themes'
import { useEffect, useRef, useState } from 'react'
import { IconAdd, IconClose } from '@/icons'
import Button from '@/components/ui/Button'
import { useOpenInBrowser } from '@/components/tasks/openInBrowser'
import Spinner from '@/components/ui/Spinner'
import { getAuthToken } from '@/lib/authToken'
import { isLocalUrl } from '@/lib/localAddress'
import { LocalEcho } from '@/lib/localEcho'
import { shortcutFor } from '@/lib/terminalKeys'

type Status = { state: 'connecting' } | { state: 'ready' } | { state: 'closed'; message: string }

/** The server allows five terminals per user. */
const MAX_TABS = 5

type Tab = {
  id: number
  /** Shown as "Terminal N": the lowest number not in use. */
  number: number
  /** Bumped to restart the shell. */
  attempt: number
  status: Status
  /** What the shell says it's doing (the folder, the running command, an app's own title), like a real terminal's tab. */
  title?: string
}

const THEMES: Record<'light' | 'dark', ITheme> = {
  dark: {
    background: '#111113',
    foreground: '#e4e4e7',
    cursor: '#ededed',
    cursorAccent: '#111113',
    selectionBackground: '#3a3a40',
  },
  light: {
    background: '#ffffff',
    foreground: '#171717',
    cursor: '#171717',
    cursorAccent: '#ffffff',
    selectionBackground: '#e6e6e8',
    // Default ANSI white/bright-white vanish on a white background.
    white: '#71717a',
    brightWhite: '#52525b',
    yellow: '#a16207',
    brightYellow: '#ca8a04',
  },
}

/** ws(s)://…/api/tasks/:id/terminal, from the same base the REST client uses. */
const terminalUrl = (taskId: string) => {
  const base = import.meta.env.VITE_API_URL || '/api'
  const absolute = base.startsWith('http') ? base : `${location.origin}${base}`
  return `${absolute.replace(/^http/, 'ws').replace(/\/$/, '')}/tasks/${taskId}/terminal`
}

/**
 * Terminal tabs for the task's sandbox. Each tab is its own shell; tabs you
 * aren't looking at (and the whole panel, when hidden) stay mounted so their
 * shells keep running.
 */
export default function TerminalPanel({
  taskId,
  visible,
  onHide,
  onKill,
}: {
  taskId: string
  visible: boolean
  /** Shows a hide button when given. */
  onHide?: () => void
  /** Every tab was closed: drop the panel. */
  onKill: () => void
}) {
  const { resolvedTheme } = useTheme()
  const theme = resolvedTheme === 'light' ? 'light' : 'dark'
  const nextId = useRef(2)
  const [tabs, setTabs] = useState<Tab[]>([{ id: 1, number: 1, attempt: 0, status: { state: 'connecting' } }])
  const [activeId, setActiveId] = useState(1)
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0]!

  const update = (id: number, change: Partial<Tab>) =>
    setTabs((current) => current.map((tab) => (tab.id === id ? { ...tab, ...change } : tab)))

  const addTab = () => {
    if (tabs.length >= MAX_TABS) return
    const used = new Set(tabs.map((tab) => tab.number))
    let number = 1
    while (used.has(number)) number++
    const id = nextId.current++
    setTabs([...tabs, { id, number, attempt: 0, status: { state: 'connecting' } }])
    setActiveId(id)
  }

  const closeTab = (id: number) => {
    const index = tabs.findIndex((tab) => tab.id === id)
    const rest = tabs.filter((tab) => tab.id !== id)
    if (!rest.length) return onKill()
    setTabs(rest)
    // Closing the tab you're on moves to its neighbour, like a browser.
    if (id === activeId) setActiveId(rest[Math.min(index, rest.length - 1)]!.id)
  }

  const restart = (tab: Tab) => update(tab.id, { attempt: tab.attempt + 1, status: { state: 'connecting' }, title: undefined })

  return (
    <div className="flex h-full flex-col" style={{ background: THEMES[theme].background }}>
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border bg-background pr-2 pl-2">
        <div role="tablist" aria-label="Terminals" className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
          {tabs.map((tab) => {
            const selected = tab.id === active.id
            return (
              <div
                key={tab.id}
                className={`group flex h-7 shrink-0 items-center rounded-lg text-[12.5px] transition-[background-color,box-shadow,color] duration-150 ${
                  selected ? 'bg-surface text-foreground shadow-card dark:bg-primary' : 'text-fg-muted hover:bg-wash hover:text-foreground'
                }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(tab.id)}
                  className="flex h-full items-center gap-1.5 rounded-lg pr-1 pl-2.5 font-medium"
                >
                  <span className="max-w-48 truncate" title={tab.title}>
                    {tab.title || `Terminal ${tab.number}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => closeTab(tab.id)}
                  title="Kill terminal"
                  aria-label={`Kill terminal ${tab.number}`}
                  className={`mr-1 flex size-5 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-danger-soft hover:text-danger ${
                    selected ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                  }`}
                >
                  <IconClose className="size-3" />
                </button>
              </div>
            )
          })}
        </div>
        <button
          type="button"
          onClick={addTab}
          disabled={tabs.length >= MAX_TABS}
          title={tabs.length >= MAX_TABS ? `Up to ${MAX_TABS} terminals` : 'New terminal'}
          aria-label="New terminal"
          className="btn btn-ghost btn-xs btn-icon shrink-0"
        >
          <IconAdd className="size-3.5" />
        </button>
        <span className="flex-1" />
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            title="Hide (keeps the shells running)"
            aria-label="Hide terminal"
            className="btn btn-ghost btn-xs btn-icon shrink-0"
          >
            <IconClose className="size-4" />
          </button>
        )}
      </div>

      {tabs.map((tab) => (
        <div key={tab.id} className={`relative min-h-0 flex-1 ${tab.id === active.id ? '' : 'hidden'}`}>
          <TerminalSession
            taskId={taskId}
            attempt={tab.attempt}
            active={visible && tab.id === active.id}
            status={tab.status}
            onStatus={(status) => update(tab.id, { status })}
            onTitle={(title) => update(tab.id, { title })}
            onRestart={() => restart(tab)}
          />
        </div>
      ))}
    </div>
  )
}

/** One shell in the task's sandbox: xterm.js ⇄ WebSocket ⇄ provider PTY. */
function TerminalSession({
  taskId,
  attempt,
  active,
  status,
  onStatus,
  onTitle,
  onRestart,
}: {
  taskId: string
  /** Changing it starts a fresh shell. */
  attempt: number
  /** On screen: fit and take focus. */
  active: boolean
  status: Status
  onStatus: (status: Status) => void
  /** The shell set its title (OSC 0/2). */
  onTitle: (title: string) => void
  onRestart: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<Terminal | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const { resolvedTheme } = useTheme()
  const theme = resolvedTheme === 'light' ? 'light' : 'dark'
  // Read from socket callbacks, which outlive any one render.
  const onStatusRef = useRef(onStatus)
  onStatusRef.current = onStatus
  const onTitleRef = useRef(onTitle)
  onTitleRef.current = onTitle
  const statusRef = useRef(status)
  statusRef.current = status
  const activeRef = useRef(active)
  activeRef.current = active
  const openInBrowser = useOpenInBrowser()
  const openInBrowserRef = useRef(openInBrowser)
  openInBrowserRef.current = openInBrowser

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const term = new Terminal({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      fontSize: 13,
      lineHeight: 1.25,
      scrollback: 5000,
      theme: THEMES[theme],
      allowProposedApi: false,
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    // Links are clickable. A local one (a dev server's http://localhost:4321) is a server in the
    // sandbox, so it opens in the in-app browser; anything else opens in a new tab.
    term.loadAddon(
      new WebLinksAddon((event, uri) => {
        event.preventDefault()
        const open = openInBrowserRef.current
        if (open && isLocalUrl(uri)) open(uri)
        else window.open(uri, '_blank', 'noopener,noreferrer')
      }),
    )
    term.open(container)
    term.attachCustomKeyEventHandler((event) => {
      const data = shortcutFor(event)
      if (data === null) return true
      event.preventDefault() // Cmd+← is also the browser's Back
      term.input(data) // through onData, like any other keystroke
      return false
    })
    fit.fit()
    termRef.current = term
    fitRef.current = fit
    const echo = new LocalEcho(term)
    const title = term.onTitleChange((value) => onTitleRef.current(value.trim()))

    const socket = new WebSocket(terminalUrl(taskId))
    socket.binaryType = 'arraybuffer'
    let closedByUs = false

    const sendJson = (message: object) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
    }

    socket.onopen = async () => {
      const token = await getAuthToken()
      sendJson({ type: 'auth', token: token ?? '', cols: term.cols, rows: term.rows })
    }
    socket.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        echo.output(new Uint8Array(event.data))
        return
      }
      try {
        const message = JSON.parse(event.data as string) as { type: string; message?: string; code?: number | null }
        if (message.type === 'ready') {
          echo.enabled = true
          onStatusRef.current({ state: 'ready' })
          // A tab opened in the background mustn't take the keyboard.
          if (activeRef.current) term.focus()
        } else if (message.type === 'exit') {
          echo.enabled = false
          onStatusRef.current({ state: 'closed', message: 'The shell exited.' })
        } else if (message.type === 'error') {
          echo.enabled = false
          onStatusRef.current({ state: 'closed', message: message.message ?? 'The terminal closed.' })
        }
      } catch {
        // Ignore anything we don't understand.
      }
    }
    socket.onclose = () => {
      echo.enabled = false
      echo.reset()
      if (closedByUs || statusRef.current.state === 'closed') return
      onStatusRef.current({ state: 'closed', message: 'Disconnected from the sandbox.' })
    }

    const input = term.onData((data) => {
      echo.input(data)
      sendJson({ type: 'input', data })
    })

    // Keep the PTY's size in step with the panel.
    let resizeTimer: ReturnType<typeof setTimeout> | undefined
    const observer = new ResizeObserver(() => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        if (!container.offsetParent) return // hidden
        // Take predictions off screen first: a reflow would leave them in the wrong cells.
        echo.reset(() => {
          fit.fit()
          sendJson({ type: 'resize', cols: term.cols, rows: term.rows })
        })
      }, 80)
    })
    observer.observe(container)

    return () => {
      closedByUs = true
      clearTimeout(resizeTimer)
      observer.disconnect()
      input.dispose()
      title.dispose()
      echo.dispose()
      socket.close()
      term.dispose()
      termRef.current = null
      fitRef.current = null
    }
    // Theme changes are applied below without reconnecting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, attempt])

  useEffect(() => {
    if (termRef.current) termRef.current.options.theme = THEMES[theme]
  }, [theme])

  // Shown again: refit (the size may have changed while hidden) and focus.
  useEffect(() => {
    if (!active) return
    const frame = requestAnimationFrame(() => {
      fitRef.current?.fit()
      termRef.current?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [active])

  return (
    <>
      <div ref={containerRef} className="absolute inset-0 py-2 pl-3" />
      {status.state !== 'ready' && (
        <div className="absolute inset-x-3 bottom-3 flex animate-fade-up items-center justify-center gap-3 rounded-xl bg-surface px-4 py-2.5 text-[13px] text-fg-muted shadow-popover">
          {status.state === 'connecting' ? (
            <>
              <Spinner className="text-fg-subtle" />
              <span className="shimmer" data-active data-text="Connecting to the sandbox…">
                Connecting to the sandbox…
              </span>
            </>
          ) : (
            <>
              <span className="min-w-0">{status.message}</span>
              <Button size="xs" onClick={onRestart}>
                Reconnect
              </Button>
            </>
          )}
        </div>
      )}
    </>
  )
}
