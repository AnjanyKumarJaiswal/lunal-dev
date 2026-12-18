import { useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { IconAdd, IconArchive, IconClose, IconBot, IconCheck, IconChevronRight, IconChevronUpDown, IconCompose, IconCrown, IconCube, IconDelete, IconLayers, IconDesktop, IconMail, IconMoon, IconMore, IconPanelLeftClose, IconPin, IconRename, IconSettings, IconSignOut, IconSun, IconSupport, IconUnarchive, IconUnpin } from '@/icons'
import Button, { IconButton } from '@/components/ui/Button'
import { cx } from '@/components/ui/cx'
import Dialog from '@/components/ui/Dialog'
import FeedbackMenu from '@/components/layout/FeedbackMenu'
import PlanDialog from '@/components/billing/PlanDialog'
import { formatPrice, useBilling } from '@/hooks/useBilling'
import Menu, { MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/Menu'
import { SubRow } from '@/components/tasks/NestedMenu'
import { FaXTwitter } from 'react-icons/fa6'
import { useTheme } from 'next-themes'
import { FaGithub } from 'react-icons/fa'
import { COLOR_THEMES, setColorTheme, useColorTheme } from '@/lib/colorTheme'
import StatusIcon from '@/components/layout/StatusIcon'
import AgentLogo from '@/components/agents/AgentLogo'
import SandboxLogo, { hasSandboxLogo } from '@/components/providers/SandboxLogo'
import { useEnvironments } from '@/hooks/useEnvironments'
import { useAgentCatalog, useCredentials, useProviderCatalog } from '@/hooks/useProviders'
import { SearchThreadsButton } from '@/components/layout/CommandPalette'
import { useAuth } from '@/hooks/useAuth'
import { useGetMe } from '@/hooks/useMe'
import { useDeleteTask, useTasks, useUpdateTask, type TaskSummary } from '@/hooks/useTasks'
import { apiErrorMessage } from '@/lib/apiError'
import { useCommands } from '@/lib/shortcuts/dispatcher'
import { discardNewTaskDraft, useNewTaskDraft, type NewTaskDraft } from '@/lib/newTaskDraft'
import { useShortcutHint } from '@/lib/shortcuts/store'
import { shortAge } from '@/lib/time'
import { toast } from '@/lib/toast'
import BetaTag from '@/components/shared/BetaTag'

/** Sidebar rows: a wash on hover, a raised white row when active. */
const rowClass = (active: boolean) =>
  cx(
    'flex h-8 items-center gap-2.5 rounded-[6px] px-2.5 text-[13.5px] font-medium transition-[background-color,box-shadow,color] duration-150 [&>svg]:size-4 [&>svg]:shrink-0',
    active
      ? 'bg-surface text-foreground shadow-card dark:bg-primary [&>svg]:text-foreground'
      : 'text-fg-muted hover:bg-wash hover:text-foreground [&>svg]:text-fg-subtle',
  )
const navClass = ({ isActive }: { isActive: boolean }) => rowClass(isActive)

export default function Sidebar({ onCollapse, onNavigate }: { onCollapse?: () => void; onNavigate?: () => void }) {
  // Threads load a page at a time; pinned and running ones always come back.
  const [shown, setShown] = useState(THREADS_PAGE)
  const tasks = useTasks(false, shown + 1)
  // The new task page's unsent message, listed first in Threads until it's sent or discarded.
  const draft = useNewTaskDraft()
  const pinned = (tasks.data ?? []).filter((t) => t.pinned)
  // Running threads sit in the list like any other (their spinner marks them), always shown, newest first.
  const running = (tasks.data ?? []).filter((t) => !t.pinned && t.status === 'RUNNING')
  const others = (tasks.data ?? []).filter((t) => !t.pinned && t.status !== 'RUNNING')
  const rest = [...running, ...others.slice(0, shown)].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0))
  const hasMore = others.length > shown

  // ⌘⇧[ / ⌘⇧]: the task above or below the open one, as listed here.
  const navigate = useNavigate()
  const location = useLocation()
  const step = (by: 1 | -1) => {
    const order = [...pinned, ...rest]
    if (!order.length) return
    const at = order.findIndex((task) => location.pathname === `/tasks/${task.id}`)
    const next = at === -1 ? (by === 1 ? order[0] : order.at(-1)) : order[(at + by + order.length) % order.length]
    if (next) void navigate(`/tasks/${next.id}`)
  }
  useCommands({ 'task.previous': () => step(-1), 'task.next': () => step(1) })
  const sidebarHint = useShortcutHint('sidebar.toggle')

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2 pr-2 pl-3.5 md:mt-2">
        <Link
          to="/tasks/new"
          onClick={onNavigate}
          className="flex h-8 items-center gap-2 rounded-lg px-0.5 text-[15px] font-semibold tracking-[-0.015em]"
        >
          <img src="/logo-48.webp" srcSet="/logo-48.webp 2x, /logo-72.webp 3x" alt="" width={24} height={24} className="size-6 shrink-0 rounded-sm" />
          Lunal
          <BetaTag />
        </Link>
        <span className="flex-1" />
        {onCollapse && (
          <IconButton label="Hide sidebar" shortcut={sidebarHint} onClick={onCollapse}>
            <IconPanelLeftClose />
          </IconButton>
        )}
      </div>

      <nav className="flex flex-col gap-0.5 px-2 pt-2" onClick={onNavigate}>
        <NavLink to="/tasks/new" className={navClass}>
          <IconCompose /> New task
        </NavLink>
        <NavLink to="/environments" className={navClass}>
          <IconLayers /> Environments
        </NavLink>
        <NavLink to="/agents" className={navClass}>
          <IconBot /> Agents
        </NavLink>
        <NavLink to="/sandboxes" className={navClass}>
          <IconCube /> Sandboxes
        </NavLink>
      </nav>

      <div
        className="mt-5 min-h-0 flex-1 overflow-y-auto px-2 pb-4 [mask-image:linear-gradient(to_bottom,transparent,#000_12px,#000_calc(100%-20px),transparent)]"
        onClick={onNavigate}
      >
        {tasks.isLoading ? (
          <div className="flex flex-col gap-2 px-2.5 pt-7" aria-hidden>
            {[70, 55, 80, 45].map((width) => (
              <span key={width} className="h-3 animate-pulse rounded bg-muted" style={{ width: `${width}%` }} />
            ))}
          </div>
        ) : tasks.isError ? (
          <p className="px-2.5 text-[12.5px] text-fg-subtle">Couldn't load threads.</p>
        ) : (
          <>
            {pinned.length > 0 && <TaskGroup label="Pinned" tasks={pinned} />}
            <TaskGroup
              label="Threads"
              action={
                <span className="-my-1 -mr-1.5 ml-auto flex items-center gap-0.5">
                  <SearchThreadsButton />
                  <NewTaskButton />
                </span>
              }
              lead={draft && <DraftRow draft={draft} />}
              tasks={rest}
              empty="No threads yet. Start one above."
            />
            {hasMore && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  setShown((n) => n + THREADS_PAGE)
                }}
                disabled={tasks.isPlaceholderData}
                className="-mt-3 mb-4 flex h-8 w-full items-center rounded-[6px] px-2.5 text-[13px] text-fg-subtle transition-colors hover:bg-wash hover:text-foreground disabled:opacity-60"
              >
                {tasks.isPlaceholderData ? 'Loading…' : 'Show more'}
              </button>
            )}
            <ArchivedGroup />
          </>
        )}
      </div>

      <PlanButton />
      <UserRow />
    </div>
  )
}

/** The unsent new task: its first line, "Draft", and (on hover) a button to throw it away. Opens the new task page with it. */
function DraftRow({ draft }: { draft: NewTaskDraft }) {
  const location = useLocation()
  const active = location.pathname === '/tasks/new'
  const line = draft.text.trim().split('\n')[0]!
  return (
    <li className="group relative">
      <Link
        to="/tasks/new"
        title={draft.text.trim().slice(0, 300)}
        className={cx(
          'flex h-8 items-center gap-2 rounded-[6px] px-2.5 pr-9 text-[13.5px] transition-colors duration-150',
          active ? 'bg-wash-strong text-foreground' : 'text-fg-muted group-hover:bg-wash group-hover:text-foreground',
        )}
      >
        <IconCompose className="size-3.5 shrink-0 text-fg-subtle" />
        <span className="min-w-0 flex-1 truncate">{line}</span>
      </Link>
      <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[12px] text-fg-faint transition-opacity duration-150 group-focus-within:opacity-0 group-hover:opacity-0 [@media(hover:none)]:opacity-0">
        Draft
      </span>
      <IconButton
        label="Discard draft"
        size="xs"
        onClick={(event) => {
          // Not a click on the list (which closes the phone drawer).
          event.stopPropagation()
          discardNewTaskDraft()
        }}
        className="absolute top-1/2 right-1 size-6! -translate-y-1/2 rounded-[6px]! opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <IconClose className="size-3.5" />
      </IconButton>
    </li>
  )
}

/** The + on the Threads heading: the new task page. (Its click goes on to the list's, which shuts the phone drawer.) */
function NewTaskButton() {
  const navigate = useNavigate()
  const hint = useShortcutHint('task.new')
  return (
    <IconButton label="New task" shortcut={hint} size="xs" onClick={() => void navigate('/tasks/new')} className="size-6! rounded-[6px]! text-fg-subtle hover:text-foreground">
      <IconAdd className="size-3.5" />
    </IconButton>
  )
}

/** Threads shown at first, and added by each Show more. */
const THREADS_PAGE = 20

function TaskGroup({ label, action, lead, tasks, empty }: { label: string; action?: ReactNode; lead?: ReactNode; tasks: TaskSummary[]; empty?: string }) {
  return (
    <section className="mb-4">
      <h2 className="flex items-center px-2.5 pt-2 pb-1.5 text-[12.5px] font-semibold text-fg-muted">
        {label}
        {action}
      </h2>
      {tasks.length === 0 && !lead ? (
        empty && <p className="px-2.5 py-1 text-[12.5px] text-fg-faint">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {lead}
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** What a thread runs on and with, by name: for its row's logos and tooltip. */
function useThreadMeta(task: TaskSummary) {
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

function TaskRow({ task }: { task: TaskSummary }) {
  const { taskId } = useParams()
  const navigate = useNavigate()
  const active = taskId === task.id
  const update = useUpdateTask(task.id)
  const remove = useDeleteTask()
  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const meta = useThreadMeta(task)
  const running = task.status === 'RUNNING'

  const change = async (input: { title?: string; archived?: boolean; pinned?: boolean }, done?: string) => {
    try {
      await update.mutateAsync(input)
      if (done) toast.success(done)
    } catch (error) {
      toast.error("Couldn't update the task", { description: apiErrorMessage(error) })
    }
  }

  const rename = (value: string) => {
    setRenaming(false)
    const title = value.trim()
    if (title && title !== task.title) void change({ title })
  }

  // Optimistic: the row goes at once, and comes back if the server refuses.
  const onDelete = async () => {
    setConfirmDelete(false)
    if (active) navigate('/tasks/new', { replace: true })
    try {
      await remove.mutateAsync(task.id)
      toast.success('Task deleted')
    } catch (error) {
      toast.error("Couldn't delete the task", { description: apiErrorMessage(error) })
    }
  }

  const itemClass = cx(
    'flex items-center gap-2 rounded-[6px] px-2.5 text-[13.5px] transition-colors duration-150',
    // Active shows in the color only: a bolder title would be wider and shift.
    active || menuOpen ? 'bg-wash-strong text-foreground' : 'text-fg-muted group-hover:bg-wash group-hover:text-foreground',
  )

  return (
    <li className="group relative">
      {renaming ? (
        <div className={cx(itemClass, 'h-8')}>
          <input
            autoFocus
            defaultValue={task.title}
            aria-label="Task name"
            maxLength={200}
            onFocus={(event) => event.target.select()}
            onBlur={(event) => rename(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') rename(event.currentTarget.value)
              if (event.key === 'Escape') setRenaming(false)
            }}
            className="-mx-1.5 h-6 min-w-0 flex-1 rounded-[6px] bg-surface px-1.5 text-[13.5px] text-foreground shadow-control-focus outline-none focus-visible:outline-none"
          />
        </div>
      ) : (
        <Link to={`/tasks/${task.id}`} title={meta.tooltip} className={cx(itemClass, 'min-h-8 flex-col items-stretch gap-0 py-1.5')}>
          {/* The title (room on the right for the age); a spinner before it while it runs. */}
          <span className="flex min-w-0 items-center gap-2 pr-8 leading-[18px]">
            {running && <StatusIcon status={task.status} />}
            <span className="truncate">{task.title}</span>
          </span>
          {/* Below: where it runs on the left; its sandbox and agents at the far right. */}
          {(meta.place || meta.sandboxName || meta.agents.length > 0) && (
            <span className="-mt-0.5 flex h-4 min-w-0 items-center gap-2">
              {meta.place && (
                <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[13.5px] leading-none font-medium text-fg-faint transition-colors duration-150 group-hover:text-fg-subtle">
                  {meta.placeIsEnvironment ? <IconLayers className="size-4 shrink-0" /> : <FaGithub className="size-4 shrink-0" />}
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
                            'relative grid size-[18px] shrink-0 place-items-center rounded-full bg-surface shadow-[0_0_0_1.5px_var(--sidebar)]',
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
          )}
        </Link>
      )}

      {!renaming && (
        <>
          {/* The age makes way for the options button on hover. */}
          <span
            className={cx(
              // On the title's line.
              'pointer-events-none absolute top-1.5 right-2.5 flex h-[18px] items-center text-[12px] text-fg-faint tabular-nums transition-opacity duration-150',
              'group-focus-within:opacity-0 group-hover:opacity-0 [@media(hover:none)]:opacity-0',
              menuOpen && 'opacity-0',
            )}
          >
            {task.pinned ? <IconPin className="size-3.5" /> : shortAge(task.updatedAt)}
          </span>
          <Menu
            className="absolute top-1 right-1 flex"
            align="start"
            width="w-48"
            onOpenChange={setMenuOpen}
            trigger={(props) => (
              <IconButton
                label="Task options"
                size="xs"
                {...props}
                className={cx(
                  'size-6! rounded-[6px]! opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
                  menuOpen && 'opacity-100',
                )}
              >
                <IconMore className="size-4" />
              </IconButton>
            )}
          >
            <MenuItem icon={<IconRename />} onSelect={() => setRenaming(true)}>
              Rename
            </MenuItem>
            <MenuItem icon={task.pinned ? <IconUnpin /> : <IconPin />} onSelect={() => void change({ pinned: !task.pinned })}>
              {task.pinned ? 'Unpin' : 'Pin'}
            </MenuItem>
            <MenuItem
              icon={task.archived ? <IconUnarchive /> : <IconArchive />}
              onSelect={() => void change({ archived: !task.archived }, task.archived ? 'Task restored' : 'Task archived')}
            >
              {task.archived ? 'Unarchive' : 'Archive'}
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon={<IconDelete />} onSelect={() => setConfirmDelete(true)} disabled={running} danger>
              Delete
            </MenuItem>
          </Menu>
        </>
      )}

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        width="sm"
        title="Delete this task?"
        description={
          <>
            <span className="font-medium text-foreground">{task.title}</span> and its sandbox are deleted. Changes that weren't pushed are
            lost.
          </>
        }
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" icon={<IconDelete />} onClick={onDelete}>
              Delete
            </Button>
          </>
        }
      />
    </li>
  )
}

function ArchivedGroup() {
  const [open, setOpen] = useState(false)
  const archived = useTasks(true)
  const count = archived.data?.length ?? 0
  if (count === 0) return null
  return (
    <section>
      <button
        type="button"
        onClick={(event) => {
          // Keep the mobile drawer open while expanding.
          event.stopPropagation()
          setOpen((value) => !value)
        }}
        aria-expanded={open}
        className="flex h-7 w-full items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium text-fg-subtle transition-colors hover:bg-wash hover:text-foreground"
      >
        <IconArchive className="size-3.5" /> Archived
        <span className="text-fg-faint tabular-nums">{count}</span>
        <span className="flex-1" />
        <IconChevronRight className={cx('size-3.5 transition-transform duration-200 ease-soft', open && 'rotate-90')} />
      </button>
      {open && (
        <ul className="mt-0.5 flex flex-col gap-0.5">
          {archived.data!.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** Without the Self-host plan: a button above the account row that opens the plan. */
function PlanButton() {
  const billing = useBilling()
  const [open, setOpen] = useState(false)
  const data = billing.data
  if (!data?.enabled || data.licensed) return null
  const price = formatPrice(data.price)
  const was = data.price && data.originalPrice > data.price.amount ? formatPrice({ amount: data.originalPrice, currency: data.price.currency }) : null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mx-2 mb-1.5 flex h-8 items-center justify-between gap-2 rounded-[6px] bg-brand px-2.5 text-[12.5px] font-medium text-on-brand transition-[filter] hover:brightness-105"
      >
        <span className="flex items-center gap-1.5">
          <IconCrown className="size-3.5" />
          Get Self-host
        </span>
        {price && (
          <span className="tabular-nums">
            {was && <span className="mr-1.5 line-through opacity-55">{was}</span>}
            {price}
          </span>
        )}
      </button>
      <PlanDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}

const SUPPORT_EMAIL = 'therinkit@gmail.com'
const SUPPORT_X = 'https://x.com/damngruz'

const MODES = [
  { id: 'light', label: 'Light', icon: <IconSun /> },
  { id: 'dark', label: 'Dark', icon: <IconMoon /> },
  { id: 'system', label: 'System', icon: <IconDesktop /> },
]

/** A theme's dot: its background and accent, split on the diagonal. */
const ThemeSwatch = ({ theme }: { theme: (typeof COLOR_THEMES)[number] }) => (
  <span
    className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_var(--border-strong)]"
    style={{ background: `linear-gradient(135deg, ${theme.dark.background} 50%, ${theme.dark.accent} 50%)` }}
  />
)

export function UserRow() {
  const { data: user } = useGetMe()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const { theme: mode, setTheme: setMode } = useTheme()
  const colorTheme = useColorTheme()
  const [sub, setSub] = useState<string | null>(null)
  const [appearanceSub, setAppearanceSub] = useState<'mode' | 'theme' | null>(null)
  if (!user) return null
  const currentMode = MODES.find((m) => m.id === (mode ?? 'system')) ?? MODES[2]!
  const currentTheme = COLOR_THEMES.find((t) => t.id === colorTheme) ?? COLOR_THEMES[0]!
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email

  return (
    <div className="flex items-center gap-1 p-2">
      <Menu
        side="top"
        align="start"
        width="w-60"
        className="min-w-0 flex-1"
        onOpenChange={(open) => {
          if (open) return
          setSub(null)
          setAppearanceSub(null)
        }}
        trigger={(props) => (
          <button
            type="button"
            {...props}
            className="flex h-10 w-full items-center gap-2.5 rounded-[6px] px-1.5 text-left transition-colors hover:bg-wash aria-expanded:bg-wash"
          >
            {user.imageUrl ? (
              <img src={user.imageUrl} alt="" className="size-7 shrink-0 rounded-[6px] shadow-control" />
            ) : (
              <span className="flex size-7 shrink-0 items-center justify-center rounded-[6px] bg-muted text-[12px] font-medium">
                {name[0]?.toUpperCase()}
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{name}</span>
            <IconChevronUpDown className="size-3.5 shrink-0 text-fg-subtle" />
          </button>
        )}
      >
        <MenuLabel>
          <span className="block truncate">{user.email}</span>
        </MenuLabel>
        <MenuItem icon={<IconSettings />} onSelect={() => navigate('/settings')}>
          Settings
        </MenuItem>
        <div onMouseLeave={() => setSub(null)}>
          <SubRow
            label="Appearance"
            icon={<IconSun />}
            scrolls={false}
            open={sub === 'appearance'}
            onOpen={() => setSub('appearance')}
            onClose={() => {
              setSub(null)
              setAppearanceSub(null)
            }}
          >
            <div onMouseLeave={() => setAppearanceSub(null)}>
              <SubRow
                label="Mode"
                icon={currentMode.icon}
                value={currentMode.label}
                width="w-40"
                open={appearanceSub === 'mode'}
                onOpen={() => setAppearanceSub('mode')}
                onClose={() => setAppearanceSub(null)}
              >
                {MODES.map((m) => (
                  <MenuItem
                    key={m.id}
                    icon={m.icon}
                    keepOpen
                    onSelect={() => setMode(m.id)}
                    hint={currentMode.id === m.id && <IconCheck className="size-3.5 text-foreground" />}
                  >
                    {m.label}
                  </MenuItem>
                ))}
              </SubRow>
              <SubRow
                label="Theme"
                icon={<ThemeSwatch theme={currentTheme} />}
                value={currentTheme.name}
                open={appearanceSub === 'theme'}
                onOpen={() => setAppearanceSub('theme')}
                onClose={() => setAppearanceSub(null)}
              >
                {COLOR_THEMES.map((t) => (
                  <MenuItem
                    key={t.id}
                    keepOpen
                    icon={<ThemeSwatch theme={t} />}
                    onSelect={() => setColorTheme(t.id)}
                    hint={colorTheme === t.id && <IconCheck className="size-3.5 text-foreground" />}
                  >
                    {t.name}
                  </MenuItem>
                ))}
              </SubRow>
            </div>
          </SubRow>
          <SubRow
            label="Support"
            icon={<IconSupport />}
            open={sub === 'support'}
            onOpen={() => setSub('support')}
            onClose={() => setSub(null)}
          >
            <MenuItem icon={<IconMail />} onSelect={() => (window.location.href = `mailto:${SUPPORT_EMAIL}`)}>
              {SUPPORT_EMAIL}
            </MenuItem>
            <MenuItem icon={<FaXTwitter className="size-3.5" />} onSelect={() => window.open(SUPPORT_X, '_blank', 'noopener')}>
              @damngruz
            </MenuItem>
          </SubRow>
        </div>
        <MenuSeparator />
        <MenuItem icon={<IconSignOut />} onSelect={logout} danger>
          Sign out
        </MenuItem>
      </Menu>
      <FeedbackMenu />
    </div>
  )
}
