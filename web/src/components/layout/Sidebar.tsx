import { useState } from 'react'
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom'
import { IconArchive, IconBot, IconBox, IconCheck, IconChevronRight, IconChevronUpDown, IconCompose, IconCrown, IconCube, IconDelete, IconDesktop, IconMail, IconMoon, IconMore, IconPanelLeftClose, IconPin, IconRename, IconSettings, IconSignOut, IconSun, IconSupport, IconUnarchive, IconUnpin } from '@/icons'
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
import { COLOR_THEMES, setColorTheme, useColorTheme } from '@/lib/colorTheme'
import Spinner from '@/components/ui/Spinner'
import { useAuth } from '@/hooks/useAuth'
import { useGithubStatus } from '@/hooks/useGithub'
import { useGetMe } from '@/hooks/useMe'
import { useCredentials } from '@/hooks/useProviders'
import { useDeleteTask, useTasks, useUpdateTask, type TaskSummary } from '@/hooks/useTasks'
import { apiErrorMessage } from '@/lib/apiError'
import { ONBOARDING_STEPS, onboardingProgress } from '@/lib/onboarding'
import { shortAge } from '@/lib/time'
import { toast } from '@/lib/toast'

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
  const pinned = (tasks.data ?? []).filter((t) => t.pinned)
  const running = (tasks.data ?? []).filter((t) => !t.pinned && t.status === 'RUNNING')
  const others = (tasks.data ?? []).filter((t) => !t.pinned && t.status !== 'RUNNING')
  const rest = others.slice(0, shown)
  const hasMore = others.length > shown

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
        </Link>
        <span className="flex-1" />
        {onCollapse && (
          <IconButton label="Hide sidebar" onClick={onCollapse}>
            <IconPanelLeftClose />
          </IconButton>
        )}
      </div>

      <nav className="flex flex-col gap-0.5 px-2 pt-2" onClick={onNavigate}>
        <NavLink to="/tasks/new" className={navClass}>
          <IconCompose /> New task
        </NavLink>
        <NavLink to="/environments" className={navClass}>
          <IconCube /> Environments
        </NavLink>
        <NavLink to="/agents" className={navClass}>
          <IconBot /> Agents
        </NavLink>
        <NavLink to="/sandboxes" className={navClass}>
          <IconBox /> Sandboxes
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
            {running.length > 0 && <TaskGroup label="In progress" tasks={running} />}
            <TaskGroup label="Threads" tasks={rest} empty="No threads yet. Start one above." />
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

      <SetupProgress onNavigate={onNavigate} />
      <PlanButton />
      <UserRow />
    </div>
  )
}

/** Threads shown at first, and added by each Show more. */
const THREADS_PAGE = 20

function TaskGroup({ label, tasks, empty }: { label: string; tasks: TaskSummary[]; empty?: string }) {
  return (
    <section className="mb-4">
      <h2 className="flex items-center px-2.5 pt-2 pb-1.5 text-[12.5px] font-semibold text-fg-muted">{label}</h2>
      {tasks.length === 0 ? (
        empty && <p className="px-2.5 py-1 text-[12.5px] text-fg-faint">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      )}
    </section>
  )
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
    'flex h-8 items-center gap-2 rounded-[6px] px-2.5 text-[13.5px] transition-colors duration-150',
    // Active shows in the color only: a bolder title would be wider and shift.
    active || menuOpen ? 'bg-wash-strong text-foreground' : 'text-fg-muted group-hover:bg-wash group-hover:text-foreground',
  )

  return (
    <li className="group relative">
      {renaming ? (
        <div className={itemClass}>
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
        <Link to={`/tasks/${task.id}`} title={`${task.title}\n${task.repoFullName}`} className={cx(itemClass, 'pr-9')}>
          {running && <StatusIcon status={task.status} />}
          <span className="min-w-0 flex-1 truncate">{task.title}</span>
        </Link>
      )}

      {!renaming && (
        <>
          {/* The age makes way for the options button on hover. */}
          <span
            className={cx(
              'pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[12px] text-fg-faint tabular-nums transition-opacity duration-150',
              'group-focus-within:opacity-0 group-hover:opacity-0 [@media(hover:none)]:opacity-0',
              menuOpen && 'opacity-0',
            )}
          >
            {task.pinned ? <IconPin className="size-3.5" /> : shortAge(task.updatedAt)}
          </span>
          <Menu
            className="absolute top-1/2 right-1 flex -translate-y-1/2"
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

export function StatusIcon({ status }: { status: TaskSummary['status'] }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center">
      {status === 'RUNNING' ? (
        <Spinner className="size-3.5 text-info" label="Running" />
      ) : status === 'FAILED' ? (
        <span className="size-1.5 rounded-full bg-danger" role="img" aria-label="Failed" />
      ) : (
        <span className="size-1.5 rounded-full bg-fg-faint" aria-hidden />
      )}
    </span>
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

function SetupProgress({ onNavigate }: { onNavigate?: () => void }) {
  const credentials = useCredentials()
  const github = useGithubStatus()
  if (!credentials.data || github.isLoading) return null

  const progress = onboardingProgress(credentials.data, github.data)
  const done = ONBOARDING_STEPS.filter((step) => progress[step]).length
  if (done === ONBOARDING_STEPS.length) return null

  return (
    <Link
      to="/setup"
      onClick={onNavigate}
      className="mx-2 mb-2 flex flex-col gap-2 rounded-xl bg-surface px-3 py-2.5 shadow-card transition-shadow hover:shadow-card-hover dark:bg-primary"
    >
      <span className="flex items-center justify-between text-[12.5px] font-medium">
        Finish setup
        <span className="text-fg-subtle tabular-nums">
          {done} of {ONBOARDING_STEPS.length}
        </span>
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-tray">
        <span
          className="block h-full rounded-full bg-foreground transition-[width] duration-[1100ms] ease-soft"
          style={{ width: `${(done / ONBOARDING_STEPS.length) * 100}%` }}
        />
      </span>
    </Link>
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
        className="mx-2 mb-1.5 flex h-8 items-center justify-between gap-2 rounded-[6px] bg-brand px-2.5 text-[12.5px] font-medium text-[#1a1a1a] transition-[filter] hover:brightness-105"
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
