import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { LuArrowDown } from 'react-icons/lu'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import {
  IconArchive,
  IconEdit,
  IconClose,
  IconArrowUpRight,
  IconChat,
  IconChevronRight,
  IconCode,
  IconDesktop,
  IconError,
  IconGlobe,
  IconPanelRightClose,
  IconPanelRightOpen,
  IconPullRequest,
  IconTerminal,
} from '@/icons'
import Button, { IconButton } from '@/components/ui/Button'
import { EmptyState, Notice } from '@/components/ui/Card'
import CopyButton from '@/components/ui/CopyButton'
import { buttonClass } from '@/components/ui/classes'
import { cx } from '@/components/ui/cx'
import Menu, { MenuItem } from '@/components/ui/Menu'
import Segmented from '@/components/ui/Segmented'
import { Loading } from '@/components/ui/Spinner'
import AgentSteps from '@/components/tasks/AgentSteps'
import AccessChip from '@/components/tasks/AccessChip'
import RequestCard from '@/components/tasks/run/RequestCard'
import RunView from '@/components/tasks/run/RunView'
import type { RunState } from '@lunal/shared'
import BrowserView from '@/components/tasks/BrowserView'
import ChatTabs from '@/components/tasks/ChatTabs'
import { OpenInBrowserContext } from '@/components/tasks/openInBrowser'
import Composer from '@/components/tasks/Composer'
import { SentAttachments, useAttachments, type AttachmentInfo, type AttachmentPayload } from '@/components/tasks/Attachments'
import QueuedMessages from '@/components/tasks/QueuedMessages'
import EditorArea from '@/components/tasks/EditorArea'
import { Favicon, FileTabs, HeaderTab, TabStrip } from '@/components/tasks/WorkTabs'
import type { EditorTabs } from '@/hooks/useEditorTabs'
import { EntryIcon } from '@/components/tasks/fileBits'
import QuickInputHost from '@/components/tasks/QuickInput'
import { useEditorTabs, type OpenOptions } from '@/hooks/useEditorTabs'
import { getActiveEditor } from '@/lib/editorState'
import { quickInput } from '@/lib/quickInput'
import { parseTarget } from '@/lib/gitStatus'
import AgentMenu from '@/components/tasks/AgentMenu'
import Markdown from '@/components/tasks/Markdown'
import SidebarResizer from '@/components/tasks/SidebarResizer'
import TaskSidebar, { type SidebarTab } from '@/components/tasks/TaskSidebar'
import {
  useCloseChat,
  useCreateChat,
  useRefreshTask,
  useReplyToAgent,
  useSendMessage,
  useRemoveQueuedMessage,
  useStopRun,
  useTask,
  taskFilesKey,
  fileIndexQuery,
  type Task,
  type TaskChat,
  type TaskMessage,
  isPendingChat,
} from '@/hooks/useTasks'
import { useHarnesses } from '@/hooks/useHarnesses'
import { effortChoices } from '@/hooks/useProviders'
import { useAccessMode } from '@/lib/accessMode'
import { apiErrorMessage, apiErrorCode } from '@/lib/apiError'
import { useLiveRun } from '@/lib/liveRun'
import { duration } from '@/lib/time'
import { readSidebarWidth } from '@/lib/sidebarWidth'
import { toast } from '@/lib/toast'
import { confirm } from '@/components/ui/ConfirmDialog'

export default function TaskPage() {
  const { taskId } = useParams()
  const task = useTask(taskId)

  if (task.isLoading) {
    return <Loading className="h-full" />
  }
  if (task.isError || !task.data) {
    const missing = apiErrorCode(task.error) === 'not_found'
    return (
      <EmptyState
        className="h-full justify-center"
        icon={<IconError />}
        title={missing ? 'Task not found' : "Couldn't load this task"}
        description={missing ? "It doesn't exist or was deleted." : 'Refresh the page to try again.'}
      >
        <Link to="/tasks/new" className={buttonClass({ variant: 'primary', size: 'sm' })}>
          Start a new task
        </Link>
      </EmptyState>
    )
  }
  // Keyed so switching tasks resets the draft and scroll position.
  return <TaskView key={task.data.id} task={task.data} />
}

// Loads once someone opens the desktop.
const DesktopView = lazy(() => import('@/components/tasks/DesktopView'))

/** What fills the page: the conversation, the code editor, a browser on the sandbox, or its desktop. */
type View = 'chat' | 'editor' | 'browser' | 'desktop'
type BrowserTab = { id: string; label: string; icon: string | null }
const SIDEBAR_KEY = 'task-sidebar'
// The sidebar reopens on the next visit, on Files or Changes; a terminal is
// never reopened automatically.
const readSidebar = (): { open: boolean; tab: SidebarTab } => {
  try {
    const saved = localStorage.getItem(SIDEBAR_KEY)
    return { open: !!saved, tab: saved === 'changes' || saved === 'search' ? saved : 'files' }
  } catch {
    return { open: false, tab: 'files' }
  }
}

function TaskView({ task }: { task: Task }) {
  const { sidebarCollapsed } = useOutletContext<{ sidebarCollapsed: boolean }>()
  const queryClient = useQueryClient()
  const [view, setView] = useState<View>('chat')
  /** The editor stays mounted once opened, so switching to chat never drops unsaved edits. */
  const [editorOpened, setEditorOpened] = useState(false)
  /**
   * The browser's tabs, each its own page; like the editor they stay
   * mounted, so a page is still there when you come back.
   */
  const [browserTabs, setBrowserTabs] = useState<BrowserTab[]>([])
  const [activeBrowser, setActiveBrowser] = useState<string | null>(null)
  const browserRef = useRef({ tabs: browserTabs, active: activeBrowser })
  useEffect(() => {
    browserRef.current = { tabs: browserTabs, active: activeBrowser }
  }, [browserTabs, activeBrowser])
  const newBrowserTab = useCallback(() => {
    const id = crypto.randomUUID()
    setBrowserTabs((list) => [...list, { id, label: 'New Tab', icon: null }])
    setActiveBrowser(id)
    return id
  }, [])
  const closeBrowserTab = (id: string) => {
    const index = browserTabs.findIndex((tab) => tab.id === id)
    const rest = browserTabs.filter((tab) => tab.id !== id)
    setBrowserTabs(rest)
    if (activeBrowser === id) setActiveBrowser((rest[index] ?? rest[index - 1])?.id ?? null)
    if (!rest.length && view === 'browser') setView('chat')
  }
  /** And the desktop, so its connection survives switching views. */
  const [desktopOpened, setDesktopOpened] = useState(false)
  /** A local link clicked in the chat, for a browser tab to open. */
  const [browserRequest, setBrowserRequest] = useState<{ address: string; nonce: number; tab: string } | null>(null)
  const showView = (next: View) => {
    setView(next)
    if (next === 'editor') setEditorOpened(true)
    if (next === 'browser' && !browserTabs.length) newBrowserTab()
    if (next === 'desktop') setDesktopOpened(true)
  }

  const openInBrowser = useCallback(
    (address: string) => {
      const { tabs: list, active } = browserRef.current
      const tab = active && list.some((item) => item.id === active) ? active : newBrowserTab()
      setBrowserRequest((last) => ({ address, nonce: (last?.nonce ?? 0) + 1, tab }))
      setView('browser')
    },
    [newBrowserTab],
  )

  const tabs = useEditorTabs()
  const open = (target: string, options?: OpenOptions) => {
    tabs.open(target, options)
    showView('editor')
  }

  const [sidebar, setSidebarState] = useState(readSidebar)
  const [sidebarWidth, setSidebarWidth] = useState(readSidebarWidth)
  /** Mounts the terminal panel once opened. The shells keep running on the server, even after the page is left. */
  const [terminalStarted, setTerminalStarted] = useState(false)
  const [resizing, setResizing] = useState(false)
  /** The sidebar's contents stay while it slides shut, then go (unless a terminal keeps them). */
  const [sidebarContent, setSidebarContent] = useState(sidebar.open)
  if (sidebar.open && !sidebarContent) setSidebarContent(true)
  const setSidebar = (next: { open: boolean; tab: SidebarTab }) => {
    setSidebarState(next)
    if (next.open && next.tab === 'terminal') setTerminalStarted(true)
    try {
      localStorage.setItem(SIDEBAR_KEY, next.open ? (next.tab === 'terminal' ? 'files' : next.tab) : '')
    } catch {
      // Storage blocked: the choice just doesn't persist.
    }
  }

  // ⌘⇧F: the Search view, its box focused.
  const [searchNonce, setSearchNonce] = useState(0)
  const searchFiles = () => {
    setSidebar({ open: true, tab: 'search' })
    setSearchNonce((nonce) => nonce + 1)
  }

  // ⌘P: Go to File, matching names.
  const quickOpen = async () => {
    let index: { paths: string[]; truncated: boolean }
    try {
      index = await queryClient.fetchQuery(fileIndexQuery(task.id))
    } catch (error) {
      toast.error("Couldn't list the files", { description: apiErrorMessage(error) })
      return
    }
    const picked = await quickInput({
      placeholder: 'Search files by name',
      fuzzy: true,
      items: index.paths.map((path) => {
        const slash = path.lastIndexOf('/')
        const name = path.slice(slash + 1)
        return { label: name, description: slash > 0 ? path.slice(0, slash) : undefined, value: path, icon: <EntryIcon name={name} /> }
      }),
    })
    if (picked) open(picked)
  }

  // Editor shortcuts, wherever focus is on the page.
  const shortcuts = useRef({ quickOpen, searchFiles })
  useEffect(() => {
    shortcuts.current = { quickOpen, searchFiles }
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // ⌘ on a Mac (Ctrl there moves the cursor in the editor), Ctrl elsewhere.
      const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? event.metaKey : event.ctrlKey
      if (!mod || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 'p' && !event.shiftKey) {
        event.preventDefault()
        void shortcuts.current.quickOpen()
      } else if (key === 'f' && event.shiftKey) {
        event.preventDefault()
        shortcuts.current.searchFiles()
      } else if (key === 'p' && event.shiftKey) {
        const editor = getActiveEditor()
        if (!editor || editor.hasTextFocus()) return
        event.preventDefault()
        editor.focus()
        editor.trigger('keyboard', 'editor.action.quickCommand', null)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  // The agent changes files while it runs: reload them when a run ends. Its account's usage limits change too.
  const [lastStatus, setLastStatus] = useState(task.status)
  if (lastStatus !== task.status) {
    setLastStatus(task.status)
    if (lastStatus === 'RUNNING') {
      void queryClient.invalidateQueries({ queryKey: taskFilesKey(task.id) })
      void queryClient.invalidateQueries({ queryKey: ['provider-credentials'] })
    }
  }
  const send = useSendMessage(task.id)
  const attachments = useAttachments()
  const stop = useStopRun(task.id)
  const stopRun = () =>
    chat &&
    stop.mutate(chat.id, {
      onError: (error) => toast.error("Couldn't stop the agent", { description: apiErrorMessage(error) }),
    })
  const createChat = useCreateChat(task.id)
  const closeChat = useCloseChat(task.id)
  const [chatId, setChatId] = useState(task.chats[0]?.id)
  const chat = task.chats.find((c) => c.id === chatId) ?? task.chats[0]
  const messages = task.messages.filter((m) => m.chatId === chat?.id)
  /** Prompts sent while the agent worked, waiting their turn: shown above the composer, not in the conversation. */
  const queued = messages.filter((m) => m.status === 'QUEUED')
  const removeQueued = useRemoveQueuedMessage(task.id)
  /** Each chat keeps its own unsent draft. */
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const prompt = (chat && drafts[chat.id]) ?? ''
  const setPrompt = (text: string) => chat && setDrafts((all) => ({ ...all, [chat.id]: text }))
  /** Each chat's picks before they're sent: its harness (while it has no messages), model and effort. */
  const [picks, setPicks] = useState<Record<string, { harness?: string; model?: string; effort?: string }>>({})
  const { harnesses, agentOf, commandsOf } = useHarnesses()
  // For "@" in the prompt: every file in the task's repo (cached for a while).
  const loadFiles = useCallback(async () => (await queryClient.fetchQuery(fileIndexQuery(task.id))).paths, [queryClient, task.id])
  const harnessOf = (c: TaskChat) => picks[c.id]?.harness ?? c.agentCredentialId ?? task.agentCredentialId
  const pick = chat ? (picks[chat.id] ?? {}) : {}
  const harness = chat ? harnessOf(chat) : task.agentCredentialId
  const ownHarness = harness === task.agentCredentialId
  const model = pick.model ?? chat?.model ?? (ownHarness ? task.model : null) ?? ''
  const effort = pick.effort ?? chat?.effort ?? (ownHarness ? task.effort : null) ?? ''
  const setPick = (patch: { harness?: string; model?: string; effort?: string }) =>
    chat && setPicks((all) => ({ ...all, [chat.id]: { ...all[chat.id], ...patch } }))
  const agentInfo = agentOf(harness).info
  const scrollRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  /** Follow the conversation as it grows, unless the user scrolled up to read. */
  const nearBottom = useRef(true)
  // Scrolled down: the top edge fades, so the chat slides under the header.
  const [scrolled, setScrolled] = useState(false)
  // Scrolled up away from the latest: a button above the box jumps back down.
  const [farFromBottom, setFarFromBottom] = useState(false)
  const running = chat?.status === 'RUNNING'
  const [access, setAccess] = useAccessMode()
  const refreshTask = useRefreshTask(task.id)
  const replyToAgent = useReplyToAgent(task.id)
  const lastReply = messages.findLast((m) => m.role === 'AGENT')
  // Live once the agent has started (before that the sandbox is getting ready, and the task polls).
  const live = useLiveRun(task.id, chat?.id, running && lastReply?.status === 'RUNNING' && !!lastReply.run, refreshTask)
  const activeRun = live?.run ?? (lastReply?.status === 'RUNNING' ? lastReply.run : null)
  const waiting = activeRun?.status === 'running' ? activeRun.waiting : []

  const selectChat = (id: string) => {
    setChatId(id)
    nearBottom.current = true
    showView('chat')
  }
  // Optimistic: the tab opens at once under a pending id, then becomes the real chat.
  const onNewChat = async () => {
    const pendingId = `pending-${Date.now()}`
    const previous = chat?.id
    selectChat(pendingId)
    try {
      const updated = await createChat.mutateAsync(pendingId)
      const added = updated.chats.at(-1)
      if (added) setChatId((current) => (current === pendingId ? added.id : current))
    } catch (error) {
      setChatId((current) => (current === pendingId ? previous : current))
      toast.error("Couldn't open a new chat", { description: apiErrorMessage(error) })
    }
  }
  const onCloseChat = async (id: string) => {
    const index = task.chats.findIndex((c) => c.id === id)
    const hasMessages = task.messages.some((m) => m.chatId === id)
    if (hasMessages && !(await confirm({ title: 'Close this chat?', description: 'Its messages are deleted.', confirmLabel: 'Close chat' }))) return
    // Closing the open tab moves to its neighbor; the tab goes at once and comes back if the server refuses.
    const previous = chat?.id
    if (id === previous) setChatId((task.chats[index + 1] ?? task.chats[index - 1])?.id)
    try {
      await closeChat.mutateAsync(id)
    } catch (error) {
      setChatId(previous)
      toast.error("Couldn't close the chat", { description: apiErrorMessage(error) })
    }
  }

  // Follow the conversation as it grows (however it grows), unless the user scrolled up to read.
  useEffect(() => {
    const list = listRef.current
    const el = scrollRef.current
    if (!list || !el) return
    const observer = new ResizeObserver(() => {
      if (nearBottom.current) el.scrollTop = el.scrollHeight
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [chat?.id])

  const submit = async () => {
    const text = prompt.trim()
    const target = chat?.id
    const files = await attachments.take()
    setPrompt('')
    try {
      await sendPrompt(text, { attachments: files.payload.length ? files.payload : undefined, attachmentInfo: files.info })
    } catch (error) {
      if (target) setDrafts((all) => ({ ...all, [target]: text }))
      files.restore()
      toast.error("Couldn't send", { description: apiErrorMessage(error) })
    }
  }

  /** An edited message, sent as a new one with the pictures it kept. Throws if it couldn't be sent. */
  const sendEdited = async (text: string, kept: AttachmentInfo[]) => {
    try {
      await sendPrompt(text, { reuseAttachments: kept.length ? kept.map((file) => file.id) : undefined, attachmentInfo: kept })
    } catch (error) {
      toast.error("Couldn't send", { description: apiErrorMessage(error) })
      throw error
    }
  }

  const sendPrompt = async (
    text: string,
    files: { attachments?: AttachmentPayload[]; reuseAttachments?: string[]; attachmentInfo?: AttachmentInfo[] },
  ) => {
    nearBottom.current = true
    // An effort the model doesn't take (picked for another model) becomes the model's own default.
    const { efforts, defaultEffort } = effortChoices(agentInfo, model)
    const sentEffort = !effort || efforts.includes(effort) ? effort : defaultEffort
    await send.mutateAsync({ prompt: text, model, effort: sentEffort, chatId: chat?.id, access, agentCredentialId: pick.harness, ...files })
  }

  return (
    <OpenInBrowserContext.Provider value={openInBrowser}>
    <div className="flex h-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col">
        <TaskHeader
          task={task}
          chatId={chat?.id}
          onSelectChat={selectChat}
          onNewChat={onNewChat}
          onCloseChat={onCloseChat}
          chatAgent={(c) => agentOf(harnessOf(c))}
          creatingChat={createChat.isPending}
          indent={sidebarCollapsed}
          view={view}
          onViewChange={showView}
          sidebarOpen={sidebar.open}
          onToggleSidebar={() => setSidebar({ ...sidebar, open: !sidebar.open })}
          tabs={tabs}
          browserTabs={browserTabs}
          activeBrowser={activeBrowser}
          onSelectBrowser={setActiveBrowser}
          onCloseBrowser={closeBrowserTab}
          onNewBrowser={newBrowserTab}
        />
        <div className="flex min-h-0 flex-1">
          {editorOpened && (
            <div className={`min-h-0 min-w-0 flex-1 ${view === 'editor' ? '' : 'hidden'}`}>
              <EditorArea task={task} tabs={tabs} onOpenFile={open} onQuickOpen={quickOpen} onSearch={searchFiles} />
            </div>
          )}
          {browserTabs.map((tab) => (
            <div key={tab.id} className={`min-h-0 min-w-0 flex-1 ${view === 'browser' && tab.id === activeBrowser ? '' : 'hidden'}`}>
              <BrowserView
                task={task}
                open={browserRequest?.tab === tab.id ? browserRequest : null}
                onTabInfo={(info) =>
                  setBrowserTabs((list) =>
                    list.map((item) => (item.id === tab.id && (item.label !== info.label || item.icon !== info.icon) ? { ...item, ...info } : item)),
                  )
                }
              />
            </div>
          ))}
          {desktopOpened && (
            <div className={`min-h-0 min-w-0 flex-1 ${view === 'desktop' ? '' : 'hidden'}`}>
              <Suspense fallback={<Loading className="h-full" />}>
                <DesktopView task={task} visible={view === 'desktop'} />
              </Suspense>
            </div>
          )}
          <div className={`relative min-w-0 flex-1 flex-col ${view === 'chat' ? 'flex' : 'hidden'}`}>
            <div
              aria-hidden
              className={cx(
                'pointer-events-none absolute top-0 right-3 left-0 z-10 h-10 bg-linear-to-b from-background to-transparent transition-opacity duration-200',
                scrolled ? 'opacity-100' : 'opacity-0',
              )}
            />
            <div
              ref={scrollRef}
              onScroll={(event) => {
                const el = event.currentTarget
                const fromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
                nearBottom.current = fromBottom < 120
                setFarFromBottom(fromBottom > 300)
                setScrolled(el.scrollTop > 4)
              }}
              className="min-h-0 flex-1 overflow-y-auto"
            >
              <ol ref={listRef} className="chat-log mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 pt-8 pb-10">
                {messages.length === 0 && !running && (
                  <li className="pt-[18vh] text-center text-[13.5px] text-fg-subtle">
                    A new chat with the agent, in the same sandbox. Ask it anything.
                  </li>
                )}
                {messages.filter((message) => message.status !== 'QUEUED').map((message) =>
                  message.role === 'USER' ? (
                    <UserMessage key={message.id} taskId={task.id} message={message} onSend={sendEdited} />
                  ) : (
                    <AgentMessage key={message.id} message={message} live={live?.messageId === message.id ? live.run : null} />
                  ),
                )}
              </ol>
            </div>

            <div className="relative mx-auto w-full max-w-3xl px-4 pb-4">
              <AnimatePresence>
                {farFromBottom && (
                  <motion.button
                    type="button"
                    aria-label="Scroll to the latest"
                    title="Scroll to the latest"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => {
                      nearBottom.current = true
                      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
                    }}
                    className="absolute -top-11 left-1/2 z-10 -ml-4 grid size-8 place-items-center rounded-full border border-border bg-surface text-fg-muted shadow-card transition-colors hover:text-foreground"
                  >
                    <LuArrowDown className="size-4" />
                  </motion.button>
                )}
              </AnimatePresence>
              {task.archived ? (
                <Notice icon={<IconArchive />} className="justify-center">
                  This task is archived. Unarchive it from the menu to continue.
                </Notice>
              ) : (
                <>
                  {task.hasSnapshot && !running && (
                    <p className="mb-2 px-4 text-center text-[12.5px] leading-[18px] text-balance text-fg-subtle">
                      This task's sandbox was cleaned up after going unused. Your work is saved, and your next message
                      restores it.
                    </p>
                  )}
                  {chat && waiting[0] && (
                    <RequestCard
                      key={waiting[0].id}
                      request={waiting[0]}
                      more={waiting.length - 1}
                      onReply={(reply) =>
                        replyToAgent.mutateAsync({ chatId: chat.id, requestId: waiting[0]!.id, reply }).catch((error: unknown) => {
                          toast.error("Couldn't answer the agent", { description: apiErrorMessage(error) })
                          throw error
                        })
                      }
                    />
                  )}
                  <QueuedMessages
                    messages={queued}
                    onRemove={(id) =>
                      removeQueued.mutate(id, { onError: (error) => toast.error("Couldn't remove it", { description: apiErrorMessage(error) }) })
                    }
                  />
                  <Composer
                    value={prompt}
                    onChange={setPrompt}
                    onSubmit={submit}
                    pending={send.isPending}
                    onStop={running ? stopRun : undefined}
                    stopping={stop.isPending}
                    // A tab still being made can't take messages yet. While the agent works, what's sent waits its turn.
                    disabled={isPendingChat(chat?.id)}
                    placeholder={running ? 'The agent is working. Queue a message…' : 'Ask for a follow-up…'}
                    commands={commandsOf(harness)}
                    loadFiles={loadFiles}
                    attachments={attachments}
                    footer={
                      <>
                        {/* A chat picks its harness before its first message; then it's fixed. */}
                        <AgentMenu
                          agent={agentInfo}
                          harnesses={chat && !isPendingChat(chat.id) && messages.length === 0 && !running ? harnesses : undefined}
                          harness={harness}
                          onHarnessChange={(id) => setPick({ harness: id, model: '', effort: '' })}
                          model={model}
                          onModelChange={(value) => setPick({ model: value })}
                          effort={effort}
                          onEffortChange={(value) => setPick({ effort: value })}
                        />
                        <AccessChip value={access} onChange={setAccess} />
                      </>
                    }
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* Full-height column on wide screens (it widens open), a sheet sliding in below that.
          Kept mounted while shut, so running shells survive. */}
      <aside
        className={cx(
          'fixed inset-0 z-40 border-border bg-background duration-300 ease-soft motion-reduce:transition-none lg:relative lg:inset-auto lg:z-auto lg:shrink-0 lg:translate-x-0',
          !resizing && 'transition-[translate,width,visibility]',
          sidebar.open ? 'border-l lg:w-(--sidebar-width)' : 'invisible translate-x-full lg:w-0',
        )}
        style={{ '--sidebar-width': `${sidebarWidth}px` } as React.CSSProperties}
        data-sidebar-width
        inert={!sidebar.open}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && !sidebar.open) setSidebarContent(false)
        }}
      >
        {(sidebarContent || terminalStarted) && (
          // Its own width, so sliding clips it instead of squeezing it.
          <div className="relative h-full lg:w-(--sidebar-width)">
            <SidebarResizer width={sidebarWidth} onResize={setSidebarWidth} onDragChange={setResizing} />
            <TaskSidebar
              task={task}
              visible={sidebar.open}
              tab={sidebar.tab}
              onTabChange={(tab) => setSidebar({ open: true, tab })}
              selectedFile={tabs.active}
              searchNonce={searchNonce}
              onFilesRemoved={(paths, renamedTo) => {
                // Tabs on what's gone close; a renamed open file reopens under its new name.
                const gone = (target: string) => {
                  const { path } = parseTarget(target)
                  return paths.some((removed) => path === removed || path.startsWith(`${removed}/`))
                }
                const closing = tabs.tabs.map((tab) => tab.target).filter(gone)
                const wasOpen = closing.some((target) => target === paths[0])
                if (closing.length)
                  void tabs.close(closing).then((closed) => {
                    if (closed && renamedTo && wasOpen) open(renamedTo, { pin: true })
                  })
              }}
              onOpenFile={(path, options) => {
                open(path, options)
                // On small screens the sidebar covers the editor: get out of the way.
                if (!window.matchMedia('(min-width: 1024px)').matches) setSidebar({ ...sidebar, open: false })
              }}
              terminalStarted={terminalStarted}
              onTerminalKill={() => {
                setTerminalStarted(false)
                setSidebar({ open: sidebar.open, tab: 'files' })
              }}
              onClose={() => setSidebar({ ...sidebar, open: false })}
            />
          </div>
        )}
      </aside>
    </div>
      <QuickInputHost />
    </OpenInBrowserContext.Provider>
  )
}

function TaskHeader({
  task,
  chatId,
  onSelectChat,
  onNewChat,
  onCloseChat,
  chatAgent,
  creatingChat,
  indent,
  view,
  onViewChange,
  sidebarOpen,
  onToggleSidebar,
  tabs,
  browserTabs,
  activeBrowser,
  onSelectBrowser,
  onCloseBrowser,
  onNewBrowser,
}: {
  task: Task
  chatId: string | undefined
  onSelectChat: (chatId: string) => void
  onNewChat: () => void
  onCloseChat: (chatId: string) => void
  chatAgent: (chat: TaskChat) => { id: string | undefined; name: string }
  creatingChat: boolean
  indent: boolean
  view: View
  onViewChange: (view: View) => void
  sidebarOpen: boolean
  onToggleSidebar: () => void
  tabs: EditorTabs
  browserTabs: BrowserTab[]
  activeBrowser: string | null
  onSelectBrowser: (id: string) => void
  onCloseBrowser: (id: string) => void
  onNewBrowser: () => void
}) {
  const pullRequests = (task.sandbox?.repos ?? []).flatMap((repo) =>
    repo.pullRequestUrl ? [{ repo: repo.fullName, url: repo.pullRequestUrl }] : [],
  )

  return (
    <header className={cx('flex h-12 shrink-0 items-center gap-3 pr-2 pl-4', indent && 'md:pl-12')}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <h1
          className="max-w-[40%] min-w-0 shrink-0 truncate text-sm font-medium tracking-[-0.01em]"
          title={`${task.title}\n${task.repoFullName}`}
        >
          {task.title}
        </h1>
        {view === 'chat' && (
          <ChatTabs
            chats={task.chats}
            activeId={chatId}
            agentOf={chatAgent}
            onSelect={onSelectChat}
            onNew={onNewChat}
            onClose={onCloseChat}
            creating={creatingChat}
            disabled={task.archived}
          />
        )}
        {view === 'editor' && (
          <TabStrip label="Open files">
            <FileTabs tabs={tabs} showing onSelect={tabs.setActive} />
          </TabStrip>
        )}
        {view === 'browser' && (
          <TabStrip label="Browser tabs" addLabel="New tab" onAdd={onNewBrowser}>
            {browserTabs.map((tab) => (
              <HeaderTab
                key={tab.id}
                active={tab.id === activeBrowser}
                label={tab.label}
                title={tab.label}
                icon={<Favicon src={tab.icon} />}
                onSelect={() => onSelectBrowser(tab.id)}
                onClose={() => onCloseBrowser(tab.id)}
              />
            ))}
          </TabStrip>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2">
        <Segmented<View>
          label="View"
          role="tablist"
          size="sm"
          variant="plain"
          className="[&_svg]:size-4!"
          value={view}
          onChange={onViewChange}
          options={[
            { value: 'chat', label: 'Chat', icon: <IconChat />, iconOnly: true },
            { value: 'editor', label: 'Editor', icon: <IconCode />, iconOnly: true },
            { value: 'browser', label: 'Browser', icon: <IconGlobe />, iconOnly: true },
            { value: 'desktop', label: 'Desktop', icon: <IconDesktop />, iconOnly: true },
          ]}
        />

        {pullRequests.length === 1 && (
          <a
            href={pullRequests[0]!.url}
            target="_blank"
            rel="noreferrer"
            className={buttonClass({ variant: 'ghost', size: 'sm', className: 'text-success! hover:bg-success-soft!' })}
          >
            <IconPullRequest />
            <span className="hidden sm:inline">View PR</span>
            <IconArrowUpRight className="size-3.5!" />
          </a>
        )}
        {pullRequests.length > 1 && (
          // One per repo the agent changed.
          <Menu
            width="w-72"
            trigger={(props) => (
              <button
                type="button"
                {...props}
                className={buttonClass({ variant: 'ghost', size: 'sm', className: 'text-success! hover:bg-success-soft!' })}
              >
                <IconPullRequest />
                <span className="hidden sm:inline">View PRs</span>
                <span className="tabular-nums">{pullRequests.length}</span>
              </button>
            )}
          >
            {pullRequests.map((pr) => (
              <MenuItem
                key={pr.url}
                icon={<IconPullRequest />}
                hint={<IconArrowUpRight className="size-3.5" />}
                onSelect={() => window.open(pr.url, '_blank', 'noreferrer')}
              >
                <span className="truncate">{pr.repo}</span>
              </MenuItem>
            ))}
          </Menu>
        )}

        <IconButton
          label={sidebarOpen ? 'Close sidebar (terminals keep running)' : 'Files, changes and terminals'}
          onClick={onToggleSidebar}
          aria-expanded={sidebarOpen}
          pressed={sidebarOpen}
        >
          {sidebarOpen ? <IconPanelRightClose /> : <IconPanelRightOpen />}
        </IconButton>
      </div>
    </header>
  )
}

/** A pasted log or stack trace this long folds, so it doesn't take over the chat. */
const LONG_MESSAGE_LINES = 12
const LONG_MESSAGE_CHARS = 1200

/** "2:14 PM" today, "Dec 16, 2:14 PM" before. */
const sentAt = (iso: string) => {
  const at = new Date(iso)
  const time = at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return at.toDateString() === new Date().toDateString()
    ? time
    : `${at.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${time}`
}

function UserMessage({
  taskId,
  message,
  onSend,
}: {
  taskId: string
  message: TaskMessage
  onSend: (text: string, kept: AttachmentInfo[]) => Promise<void>
}) {
  const long = message.content.split('\n').length > LONG_MESSAGE_LINES || message.content.length > LONG_MESSAGE_CHARS
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const folded = long && !open
  // Only a message the server has: a pending copy's files aren't stored yet.
  const editable = !message.id.startsWith('pending-')

  if (editing) {
    return (
      <li className="flex justify-end">
        <MessageEditor
          taskId={taskId}
          message={message}
          onCancel={() => setEditing(false)}
          onSend={async (text, kept) => {
            await onSend(text, kept)
            setEditing(false)
          }}
        />
      </li>
    )
  }

  return (
    <li className="group flex justify-end">
      <div className="flex max-w-[85%] min-w-0 flex-col items-end gap-1">
        <SentAttachments taskId={taskId} files={message.attachments} />
        <p
          className={cx(
            // Long words and paths wrap inside the bubble instead of running out of it.
            'relative max-w-full overflow-hidden rounded-[14px] rounded-br-md bg-brand/10 px-4 py-2.5 text-[14.5px] leading-6 whitespace-pre-wrap [overflow-wrap:anywhere] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--brand)_30%,transparent)]',
            folded && 'max-h-[18rem] [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]',
          )}
        >
          {message.content}
        </p>
        {long && (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="rounded-md px-1.5 py-0.5 text-[12.5px] text-fg-muted transition-colors hover:bg-wash hover:text-foreground"
          >
            {open ? 'Show less' : 'Show more'}
          </button>
        )}
        {/* On hover: when it was sent, then copy it, or edit it and send it again. */}
        <div className="-mr-1.5 flex h-[30px] items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
          <time dateTime={message.createdAt} title={new Date(message.createdAt).toLocaleString()} className="mr-1 text-[12px] text-fg-faint tabular-nums">
            {sentAt(message.createdAt)}
          </time>
          <CopyButton text={message.content} label="Copy message" />
          {editable && (
            <IconButton label="Edit" size="xs" onClick={() => setEditing(true)}>
              {/* Wrapped like Copy's icon, so the two match in size. */}
              <span className="flex [&>svg]:size-3.5">
                <IconEdit />
              </span>
            </IconButton>
          )}
        </div>
      </div>
    </li>
  )
}

/**
 * A sent message, editable in place: its text and the pictures to keep.
 * Sending posts it as a new message (what came after stays: the agent and the
 * sandbox can't go back). Enter sends, Shift+Enter is a new line, Esc cancels.
 */
function MessageEditor({
  taskId,
  message,
  onCancel,
  onSend,
}: {
  taskId: string
  message: TaskMessage
  onCancel: () => void
  onSend: (text: string, kept: AttachmentInfo[]) => Promise<void>
}) {
  const [text, setText] = useState(message.content)
  const [kept, setKept] = useState(message.attachments ?? [])
  const [sending, setSending] = useState(false)
  const boxRef = useRef<HTMLTextAreaElement>(null)
  const changed = text.trim() !== message.content.trim() || kept.length !== (message.attachments?.length ?? 0)
  const canSend = text.trim() !== '' && changed && !sending

  // Opens with the caret at the end.
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    box.focus()
    box.setSelectionRange(box.value.length, box.value.length)
  }, [])

  const send = async () => {
    if (!canSend) return
    setSending(true)
    try {
      await onSend(text.trim(), kept)
    } catch {
      setSending(false)
    }
  }

  return (
    <div className="flex w-full max-w-[85%] min-w-0 flex-col gap-2.5 rounded-[14px] bg-surface p-3 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--brand)_40%,transparent)]">
      {kept.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {kept.map((file) => (
            <div key={file.id} className="group/file relative">
              <SentAttachments taskId={taskId} files={[file]} small />
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                title="Remove"
                onClick={() => setKept((all) => all.filter((f) => f.id !== file.id))}
                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-surface text-fg-muted shadow-card transition-colors hover:text-foreground"
              >
                <IconClose className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <textarea
        ref={boxRef}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
          } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            void send()
          }
        }}
        aria-label="Edit message"
        disabled={sending}
        className="max-h-80 min-h-12 w-full resize-none bg-transparent px-1 text-[14.5px] leading-6 outline-none [field-sizing:content] disabled:opacity-60"
      />
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate px-1 text-[12px] text-fg-faint">Sends as a new message</span>
        <Button variant="ghost" size="xs" onClick={onCancel} disabled={sending}>
          Cancel
        </Button>
        <Button variant="primary" size="xs" onClick={() => void send()} disabled={!canSend} loading={sending}>
          Send
        </Button>
      </div>
    </div>
  )
}

/** A saved run whose message ended without it hearing (core lost it): settled the way the message was. */
const settled = (run: RunState, message: TaskMessage): RunState =>
  message.status === 'RUNNING' || run.status !== 'running'
    ? run
    : { ...run, status: message.status === 'FAILED' ? 'failed' : 'done', endedAt: run.startedAt + (message.durationMs ?? 0), waiting: [] }

function AgentMessage({ message, live }: { message: TaskMessage; live: RunState | null }) {
  const [showOutput, setShowOutput] = useState(false)
  const [showSteps, setShowSteps] = useState(false)

  const run = live ?? message.run
  if (run) {
    return (
      <li aria-live={run.status === 'running' ? 'polite' : undefined}>
        <RunView run={settled(run, message)} error={message.error} />
      </li>
    )
  }
  if (message.status === 'RUNNING') return <RunningMessage message={message} />
  const failed = message.status === 'FAILED'
  const steps = message.steps ?? []

  return (
    <li className="group">
      <div className="mb-3 flex items-center gap-2 text-[12.5px] text-fg-subtle">
        {steps.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowSteps((value) => !value)}
            aria-expanded={showSteps}
            className="-ml-1.5 flex h-6 items-center gap-1 rounded-md pr-2 pl-1 font-medium transition-colors hover:bg-wash hover:text-foreground"
          >
            <IconChevronRight className={cx('size-3.5 transition-transform duration-200 ease-soft', showSteps && 'rotate-90')} />
            <span className={failed ? 'text-danger' : undefined}>{failed ? 'Failed' : 'Worked'}</span>
            {message.durationMs !== null && <span className="tabular-nums">for {duration(message.durationMs)}</span>}
            <span className="text-fg-faint">·</span>
            <span className="tabular-nums">
              {steps.length} {steps.length === 1 ? 'step' : 'steps'}
            </span>
          </button>
        ) : (
          <span className="font-medium">
            <span className={failed ? 'text-danger' : undefined}>{failed ? 'Failed' : 'Worked'}</span>
            {message.durationMs !== null && <span className="tabular-nums"> for {duration(message.durationMs)}</span>}
          </span>
        )}
        <span className="h-px flex-1 bg-border" />
      </div>

      {showSteps && steps.length > 0 && (
        <div className="mb-4 animate-fade-up">
          <AgentSteps steps={steps} />
        </div>
      )}
      {message.content && <Markdown>{message.content}</Markdown>}
      {message.error && (
        <Notice tone="danger" icon={<IconError />} className="mt-3">
          {message.error}
        </Notice>
      )}

      <div className="mt-2 -ml-1.5 flex h-[30px] items-center gap-0.5 opacity-60 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
        {message.content && <CopyButton text={message.content} label="Copy reply" />}
        {message.output && (
          <Button
            variant="ghost"
            size="xs"
            icon={<IconTerminal />}
            onClick={() => setShowOutput((value) => !value)}
            aria-expanded={showOutput}
            title="Raw agent output"
          >
            {showOutput ? 'Hide output' : 'Output'}
          </Button>
        )}
      </div>
      {showOutput && message.output && (
        <div className="mt-2 animate-fade-up rounded-2xl bg-tray p-1">
          <div className="flex h-8 items-center justify-between pr-0.5 pl-3 text-[12.5px] font-medium text-fg-muted">
            Raw output
            <CopyButton text={message.output} label="Copy output" />
          </div>
          <pre className="max-h-96 overflow-auto rounded-xl bg-surface p-3 font-mono text-[12px] leading-relaxed shadow-card">
            {message.output}
          </pre>
        </div>
      )}
    </li>
  )
}

function RunningMessage({ message }: { message: TaskMessage }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <li aria-live="polite">
      <div className="mb-3 flex items-center gap-2 text-[12.5px] text-fg-subtle">
        <span className="tabular-nums">{duration(now - new Date(message.createdAt).getTime())}</span>
        {message.phase && (
          <span className="shimmer font-medium" data-active data-text={message.phase}>
            {message.phase}
          </span>
        )}
        <span className="h-px flex-1 bg-border" />
      </div>
      {message.steps && message.steps.length > 0 ? (
        <AgentSteps steps={message.steps} live />
      ) : (
        <div className="flex flex-col gap-2.5 pt-1" aria-hidden>
          <span className="relative h-3 w-3/4 overflow-hidden rounded-md bg-tray">
            <span className="absolute inset-0 animate-sheen bg-linear-to-r from-transparent via-white/60 to-transparent dark:via-white/5" />
          </span>
          <span className="relative h-3 w-1/2 overflow-hidden rounded-md bg-tray">
            <span className="absolute inset-0 animate-sheen bg-linear-to-r from-transparent via-white/60 to-transparent dark:via-white/5" />
          </span>
        </div>
      )}
    </li>
  )
}
