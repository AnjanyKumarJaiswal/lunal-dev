import { useEffect, useState } from 'react'
import { FaGithub } from 'react-icons/fa'
import { LuBraces } from 'react-icons/lu'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEnvironmentsBase } from '@/hooks/useEnvironmentsBase'
import { IconAdd, IconBranch, IconChevronRight, IconClose, IconCube, IconDelete, IconEye, IconEyeOff, IconFile, IconGlobe, IconReload, IconSearch } from '@/icons'
import ChipSelect from '@/components/tasks/ChipSelect'
import Button, { IconButton } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Card'
import { cardClass, rowsClass, SettingRow, SettingsSection } from '@/components/settings/SettingsFrame'
import ProviderMark from '@/components/providers/ProviderMark'
import Dialog from '@/components/ui/Dialog'
import { Loading } from '@/components/ui/Spinner'
import { buttonClass, fieldClass } from '@/components/ui/classes'
import { cx } from '@/components/ui/cx'
import { useGithubRepos, useGithubStatus } from '@/hooks/useGithub'
import {
  useBuildEnvironment,
  useCreateEnvironment,
  useDeleteEnvironment,
  useEnvironment,
  useUpdateEnvironment,
  type Environment,
  type EnvironmentSnapshot,
} from '@/hooks/useEnvironments'
import { useCredentials, useProviderCatalog } from '@/hooks/useProviders'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiError'
import { confirm } from '@/components/ui/ConfirmDialog'
import { parseDotenv } from '@/lib/dotenv'
import { toast } from '@/lib/toast'

/** /environments/new, or /environments/:id to edit one. */
export default function EnvironmentPage() {
  const base = useEnvironmentsBase()
  const { environmentId } = useParams()
  const environment = useEnvironment(environmentId)

  if (!environmentId) return <EnvironmentForm />
  if (environment.isLoading) return <Loading className="py-32" />
  if (!environment.data) {
    return (
      <EmptyState title="Environment not found" description={apiErrorMessage(environment.error, 'It may have been deleted.')}>
        <Link to={base} className="text-sm font-medium underline underline-offset-4">
          All environments
        </Link>
      </EmptyState>
    )
  }
  // Keyed: the form starts from what's saved.
  return <EnvironmentForm key={environment.data.updatedAt} environment={environment.data} />
}

/** A variable: shared by every repo (repo ''), or one repo's own ("owner/name"), written to a .env in its folder. */
type VarRow = { id: string; key: string; value: string; saved: boolean; repo: string }
/** Each row's own identity (for showing its value): never its name, which new rows share (empty). */
const newRowId = () => crypto.randomUUID()
const rowId = (row: Pick<VarRow, 'id'>) => row.id
type RepoRow = { fullName: string; branch: string }

const VAR_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/
/** Repos one environment can hold (the server's limit). */
const MAX_REPOS = 10

function EnvironmentForm({ environment }: { environment?: Environment }) {
  const base = useEnvironmentsBase()
  const navigate = useNavigate()
  const github = useGithubStatus()
  const githubReady = github.data?.configured === true && github.data.connected && !github.data.needsReconnect
  const repos = useGithubRepos(githubReady)
  const create = useCreateEnvironment()
  const update = useUpdateEnvironment(environment?.id ?? '')
  const remove = useDeleteEnvironment()

  const [name, setName] = useState(environment?.name ?? '')
  const [repoRows, setRepoRows] = useState<RepoRow[]>(
    environment?.repos.map((r) => ({ fullName: r.fullName, branch: r.baseBranch ?? '' })) ?? [{ fullName: '', branch: '' }],
  )
  const [setupScript, setSetupScript] = useState(environment?.setupScript ?? '')
  const [updateScript, setUpdateScript] = useState(environment?.updateScript ?? '')
  const [importing, setImporting] = useState(false)
  const [vars, setVars] = useState<VarRow[]>(() => [
    ...(environment?.envVarNames.map((key) => ({ id: newRowId(), key, value: '', saved: true, repo: '' })) ?? []),
    ...Object.entries(environment?.repoEnvVarNames ?? {}).flatMap(([repo, keys]) =>
      keys.map((key) => ({ id: newRowId(), key, value: '', saved: true, repo })),
    ),
  ])
  // The saved values, fetched on their own (never cached), filled into rows not touched yet.
  useEffect(() => {
    if (!environment || (!environment.envVarNames.length && !Object.keys(environment.repoEnvVarNames).length)) return
    let cancelled = false
    api
      .get(`/environments/${environment.id}/env-vars`)
      .then(({ data }) => {
        if (cancelled) return
        const { shared, repos } = data.data as { shared: Record<string, string>; repos: Record<string, Record<string, string>> }
        setVars((rows) =>
          rows.map((row) => {
            const value = row.repo ? repos[row.repo]?.[row.key] : shared[row.key]
            return row.saved && !row.value && value !== undefined ? { ...row, value } : row
          }),
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [environment?.id, environment?.envVarNames, environment?.repoEnvVarNames])
  // Values are hidden until you show them, one row at a time.
  const [shown, setShown] = useState<Set<string>>(new Set())
  const [confirmDelete, setConfirmDelete] = useState(false)

  const picked = repoRows.filter((row) => row.fullName)
  const defaultBranch = (fullName: string) => repos.data?.find((r) => r.fullName === fullName)?.defaultBranch ?? 'main'
  const setRow = (index: number, next: Partial<RepoRow>) =>
    setRepoRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...next } : row)))
  const badVar = vars.find((row) => row.key.trim() && !VAR_NAME.test(row.key.trim()))
  // The same name twice for the same repos (or twice shared).
  const twice = vars.find((row, i) => row.key.trim() && vars.findIndex((r) => r.key.trim() === row.key.trim() && r.repo === row.repo) !== i)
  /** Repos a variable can be for: those picked above. */
  const repoNames = picked.map((row) => row.fullName)

  // The variables list: one scope at a time (shared, or a repo's own), filtered by name.
  /** What's open: '' the shared variables, "owner/name" a repo's root .env, "owner/name#core/.env" a file in it. */
  const [scope, setScope] = useState('')
  const [query, setQuery] = useState('')
  // Files added that have no variables yet, so they show in the tree.
  const [newFiles, setNewFiles] = useState<string[]>([])
  /** The repo an "Add file" field is open under, and what's typed in it. */
  const [adding, setAdding] = useState<{ repo: string; path: string } | null>(null)
  const repoOf = (key: string) => key.split('#')[0]!
  // A repo taken out of the environment: back to the shared variables.
  if (scope && !repoNames.includes(repoOf(scope))) setScope('')
  const open = (key: string) => {
    setScope(key)
    setQuery('')
  }
  const countInScope = (key: string) => vars.filter((row) => row.repo === key && row.key.trim()).length
  /** A repo's env files as keys: its root .env, then each other path with variables or just added. */
  const filesOf = (repo: string) => [
    repo,
    ...[
      ...new Set([
        ...vars.filter((row) => row.repo.startsWith(`${repo}#`)).map((row) => row.repo),
        ...newFiles.filter((key) => key.startsWith(`${repo}#`)),
      ]),
    ].sort(),
  ]
  const addFile = () => {
    if (!adding) return
    const path = adding.path.trim().replace(/^\.\//, '')
    const segments = path.split('/')
    if (!path || segments.some((segment) => !segment || segment === '.' || segment === '..') || segments[0] === '.git' || !/^[\w./-]+$/.test(path)) {
      return toast.error('Use a path inside the repo, like core/.env')
    }
    const key = path === '.env' ? adding.repo : `${adding.repo}#${path}`
    if (key !== adding.repo) setNewFiles((files) => [...new Set([...files, key])])
    open(key)
    setAdding(null)
  }
  const removeFile = async (key: string) => {
    const count = countInScope(key)
    const label = scopeLabel(key)
    if (count && !(await confirm({ title: `Remove ${label}?`, description: `Its ${count} variable${count === 1 ? '' : 's'} go with it.`, confirmLabel: 'Remove' }))) return
    setVars((rows) => rows.filter((row) => row.repo !== key))
    setNewFiles((files) => files.filter((f) => f !== key))
    if (scope === key) open(repoOf(key))
  }
  const visible = vars
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => row.repo === scope && (!query || row.key.toLowerCase().includes(query.trim().toLowerCase())))
  const setVar = (index: number, change: Partial<VarRow>) => setVars((rows) => rows.map((r, i) => (i === index ? { ...r, ...change } : r)))
  const addVar = () => {
    setQuery('')
    setVars((rows) => [...rows, { id: newRowId(), key: '', value: '', saved: false, repo: scope }])
  }
  const toggleShown = (row: VarRow) =>
    setShown((current) => {
      const next = new Set(current)
      if (next.has(rowId(row))) next.delete(rowId(row))
      else next.add(rowId(row))
      return next
    })
  const allShown = visible.length > 0 && visible.every(({ row }) => shown.has(rowId(row)))
  const toggleAll = (show: boolean) =>
    setShown((current) => {
      const next = new Set(current)
      for (const { row } of visible) {
        if (show) next.add(rowId(row))
        else next.delete(rowId(row))
      }
      return next
    })
  const saving = create.isPending || update.isPending

  const save = async () => {
    if (!picked.length) return toast.error('Pick a repository')
    if (badVar) return toast.error(`${badVar.key} isn't a valid variable name`)
    if (twice) return toast.error(`${twice.key} is there twice${twice.repo ? ` for ${twice.repo}` : ''}`)
    // A saved variable left blank keeps its value.
    const entry = (row: VarRow) => [row.key.trim(), row.saved && !row.value ? null : row.value] as const
    const named = vars.filter((row) => row.key.trim())
    const envVars = Object.fromEntries(named.filter((row) => !row.repo).map(entry))
    // Only for repos still in the environment.
    // Every file of every repo still in the environment (its root .env too, so emptying it clears it).
    const repoKeys = [
      ...new Set([
        ...repoNames,
        ...named.map((row) => row.repo).filter((key) => key && repoNames.some((repo) => key.startsWith(`${repo}#`))),
      ]),
    ]
    const repoEnvVars = Object.fromEntries(
      repoKeys.map((key) => [key, Object.fromEntries(named.filter((row) => row.repo === key).map(entry))]),
    )
    const input = {
      name: name.trim(),
      repos: picked.map((row) => ({ fullName: row.fullName, baseBranch: row.branch.trim() || null })),
      setupScript,
      updateScript,
      envVars,
      repoEnvVars,
    }
    try {
      if (environment) {
        await update.mutateAsync(input)
        toast.success('Environment saved')
      } else {
        const created = await create.mutateAsync(input)
        toast.success('Environment created', { description: 'The first task in it builds the machine.' })
        navigate(`${base}/${created.id}`, { replace: true })
      }
    } catch (error) {
      toast.error("Couldn't save", { description: apiErrorMessage(error) })
    }
  }

  const onDelete = async () => {
    if (!environment) return
    setConfirmDelete(false)
    navigate(base, { replace: true })
    try {
      await remove.mutateAsync(environment.id)
      toast.success('Environment deleted')
    } catch (error) {
      toast.error("Couldn't delete", { description: apiErrorMessage(error) })
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-8">
      <Link
        to={base}
        className="-ml-2 inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-[13px] text-fg-muted transition-colors hover:bg-wash hover:text-foreground"
      >
        <IconChevronRight className="size-3.5 rotate-180" /> Environments
      </Link>

      <header className="mt-6 flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-wash text-fg-muted [&>svg]:size-5">
          <IconCube />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-[20px] font-semibold tracking-[-0.02em]">{environment ? environment.name : 'New environment'}</h1>
          <p className="text-[13px] text-fg-muted">
            New tasks in it start from a machine with these repos cloned and the setup script already run.
          </p>
        </div>
      </header>

      <SettingsSection>
        <div className={rowsClass}>
          <SettingRow title="Name" description="Shown in the task box. The repos' names when left empty.">
            <input
              id="env-name"
              aria-label="Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={picked.map((row) => row.fullName).join(', ') || 'my-app'}
              maxLength={80}
              className={fieldClass('md', 'w-full max-w-64')}
            />
          </SettingRow>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Repositories"
        description="Each is cloned into its own folder. With more than one, each gets its own pull request."
      >
        <div className={rowsClass}>
          {repoRows.map((row, i) => (
            <div
              key={i}
              className={cx(
                'grid items-center gap-2 py-3',
                repoRows.length > 1 ? 'grid-cols-[1fr_2rem] sm:grid-cols-[1fr_11rem_2rem]' : 'grid-cols-1 sm:grid-cols-[1fr_11rem]',
              )}
            >
              <ChipSelect
                variant="field"
                label={`Repository ${i + 1}`}
                icon={<FaGithub />}
                value={row.fullName}
                onChange={(next) => setRow(i, { fullName: next })}
                placeholder={githubReady ? 'Pick a repository' : 'Connect GitHub first'}
                searchable={(repos.data?.length ?? 0) > 6}
                menuWidth="w-96"
                // A repo is in the list once.
                options={(repos.data ?? [])
                  .filter((r) => r.fullName === row.fullName || !repoRows.some((other) => other.fullName === r.fullName))
                  .map((r) => ({ value: r.fullName, label: r.fullName, hint: r.canPush ? undefined : 'read-only' }))}
              />
              <label className="relative col-start-1 sm:col-start-auto">
                <IconBranch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-fg-subtle" />
                <input
                  aria-label={`Base branch for ${row.fullName || `repository ${i + 1}`}`}
                  value={row.branch}
                  onChange={(event) => setRow(i, { branch: event.target.value })}
                  placeholder={row.fullName ? defaultBranch(row.fullName) : 'main'}
                  spellCheck={false}
                  className={fieldClass('md', 'w-full pl-8 font-mono text-[12.5px]')}
                />
              </label>
              {repoRows.length > 1 && (
                <IconButton
                  label="Remove repository"
                  onClick={() => setRepoRows((rows) => rows.filter((_, j) => j !== i))}
                  className="row-start-1 self-center sm:row-start-auto"
                >
                  <IconClose />
                </IconButton>
              )}
            </div>
          ))}
          <AddRow
            label="Add repository"
            onClick={() => setRepoRows((rows) => [...rows, { fullName: '', branch: '' }])}
            disabled={repoRows.length >= MAX_REPOS}
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Scripts"
        description={
          picked.length > 1
            ? 'Run with bash in the folder that holds the repos (cd into each), with the variables below set.'
            : 'Run with bash in the repo, with the variables below set.'
        }
      >
        <div className={rowsClass}>
          <ScriptRow
            id="env-setup"
            title="Setup script"
            line="Runs once to prepare the machine: install dependencies and tools. Saved, so tasks don't wait for it."
            value={setupScript}
            onChange={setSetupScript}
            placeholder={'pnpm install\npnpm build'}
          />
          <ScriptRow
            id="env-update"
            title="Update script"
            line="Runs when a task starts, after the latest code is pulled. Keep it quick."
            value={updateScript}
            onChange={setUpdateScript}
            placeholder="pnpm install"
            rows={2}
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Environment variables"
        description="Shared ones are set in every sandbox. A repo's own go in env files inside it, at the root or any path (core/.env, site/.env.local), kept out of git. Stored encrypted."
      >
        {/* A tree of where variables go on the left, that place's variables on the right. Built for hundreds. */}
        <div className={cx(cardClass, 'grid overflow-hidden md:grid-cols-[13rem_1fr]')}>
          <nav aria-label="Where variables go" className="flex flex-col gap-0.5 border-b border-border p-2 md:border-r md:border-b-0">
            <TreeItem
              icon={<IconGlobe />}
              label="Shared"
              line="Every repo"
              count={countInScope('')}
              active={scope === ''}
              onClick={() => open('')}
            />
            {repoNames.map((repo) => (
              <div key={repo} className="mt-2">
                <p className="flex items-center gap-1.5 px-2 pb-1 text-[12px] font-medium text-fg-subtle">
                  <FaGithub className="size-3.5 shrink-0" />
                  <span className="truncate">{repo.split('/')[1]}</span>
                </p>
                {filesOf(repo).map((key) => (
                  <TreeItem
                    key={key}
                    icon={<IconFile />}
                    label={key.includes('#') ? key.split('#')[1]! : '.env'}
                    mono
                    count={countInScope(key)}
                    active={scope === key}
                    onClick={() => open(key)}
                  />
                ))}
                {adding?.repo === repo ? (
                  <form
                    className="px-1 py-0.5"
                    onSubmit={(event) => {
                      event.preventDefault()
                      addFile()
                    }}
                  >
                    <input
                      autoFocus
                      value={adding.path}
                      onChange={(event) => setAdding({ repo, path: event.target.value })}
                      onKeyDown={(event) => event.key === 'Escape' && setAdding(null)}
                      onBlur={() => !adding.path.trim() && setAdding(null)}
                      placeholder="core/.env, then Enter"
                      spellCheck={false}
                      aria-label={`Path of a new env file in ${repo}`}
                      className={fieldClass('sm', 'h-7 w-full font-mono text-[12px]')}
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAdding({ repo, path: '' })}
                    className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-[12.5px] text-fg-subtle transition-colors hover:bg-wash hover:text-foreground"
                  >
                    <IconAdd className="size-3.5" /> Add file
                  </button>
                )}
              </div>
            ))}
          </nav>

          <div className="min-w-0 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-[13.5px] font-medium">{scope ? <span className="font-mono">{scopeLabel(scope)}</span> : 'Shared'}</h3>
                <p className="mt-0.5 text-[12.5px] text-fg-muted">
                  {scope ? 'Written to this file in the sandbox, kept out of git.' : 'Set in every sandbox, for every repo.'}
                </p>
              </div>
              {scope.includes('#') && (
                <Button variant="danger-ghost" size="sm" icon={<IconDelete />} onClick={() => void removeFile(scope)}>
                  Remove file
                </Button>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label className={fieldClass('sm', 'flex min-w-0 flex-1 items-center gap-2')}>
                <IconSearch className="size-4 shrink-0 text-fg-subtle" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`Search ${countInScope(scope)} variable${countInScope(scope) === 1 ? '' : 's'}`}
                  spellCheck={false}
                  aria-label="Search variables"
                  className="min-w-0 flex-1 bg-transparent outline-none"
                />
              </label>
              <IconButton label={allShown ? 'Hide values' : 'Show values'} onClick={() => toggleAll(!allShown)}>
                {allShown ? <IconEyeOff /> : <IconEye />}
              </IconButton>
              <Button size="sm" icon={<LuBraces />} onClick={() => setImporting(true)}>
                Raw Editor
              </Button>
              <Button size="sm" icon={<IconAdd />} onClick={addVar}>
                Add
              </Button>
            </div>

            <div className="mt-2">
              {visible.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-fg-subtle">
                  {query ? `No variables match “${query}”.` : 'No variables here yet. Add one, or paste a whole file in the Raw Editor.'}
                </p>
              ) : (
                visible.map(({ row, index }) => (
                  <div key={row.id} className="flex items-center gap-2 py-1">
                    <input
                      value={row.key}
                      onChange={(event) => setVar(index, { key: event.target.value, saved: false })}
                      placeholder="NAME"
                      spellCheck={false}
                      aria-label="Variable name"
                      className={fieldClass(
                        'sm',
                        cx('w-2/5 font-mono text-[12.5px]', row.key.trim() && !VAR_NAME.test(row.key.trim()) && 'text-danger'),
                      )}
                    />
                    <input
                      value={row.value}
                      onChange={(event) => setVar(index, { value: event.target.value })}
                      placeholder={row.saved ? 'Loading…' : 'value'}
                      spellCheck={false}
                      type={shown.has(rowId(row)) ? 'text' : 'password'}
                      autoComplete="off"
                      aria-label={`Value of ${row.key || 'variable'}`}
                      className={fieldClass('sm', 'min-w-0 flex-1 font-mono text-[12.5px]')}
                    />
                    <IconButton label={shown.has(rowId(row)) ? 'Hide value' : 'Show value'} onClick={() => toggleShown(row)}>
                      {shown.has(rowId(row)) ? <IconEyeOff /> : <IconEye />}
                    </IconButton>
                    <IconButton label="Remove variable" onClick={() => setVars((rows) => rows.filter((_, i) => i !== index))}>
                      <IconClose />
                    </IconButton>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </SettingsSection>

      <RawEnvEditor
        open={importing}
        scope={scope}
        rows={vars.filter((row) => row.repo === scope)}
        onClose={() => setImporting(false)}
        onSave={(rows) => setVars((all) => [...all.filter((row) => row.repo !== scope), ...rows])}
      />

      {environment && <SavedMachines environment={environment} />}

      <div className="mt-10 flex items-center gap-2">
        {environment && (
          <Button variant="danger-ghost" size="sm" icon={<IconDelete />} onClick={() => setConfirmDelete(true)}>
            Delete environment
          </Button>
        )}
        <span className="flex-1" />
        <Button variant="primary" size="sm" loading={saving} onClick={save} disabled={!picked.length}>
          {environment ? 'Save changes' : 'Create environment'}
        </Button>
      </div>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete ${environment?.name}?`}
        description="Its saved machines are deleted too. Tasks already in it keep working from their repos."
        width="sm"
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
    </div>
  )
}

/** A row that adds one more of something to the card above it. */
/**
 * One scope's variables as text, NAME=value a line, like Railway's raw editor:
 * paste a whole .env file, or edit the list in place. A line taken out takes
 * the variable out. Applied to the list, then saved with the rest.
 */
function RawEnvEditor({
  open,
  scope,
  rows,
  onClose,
  onSave,
}: {
  open: boolean
  /** '' for the shared variables, else the repo ("owner/name"). */
  scope: string
  rows: VarRow[]
  onClose: () => void
  onSave: (rows: VarRow[]) => void
}) {
  const [text, setText] = useState('')
  // Filled from the list each time it opens.
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setText(rows.filter((row) => row.key.trim()).map(dotenvLine).join('\n'))
  }
  const pairs = parseDotenv(text)
  const saved = new Set(rows.filter((row) => row.saved).map((row) => row.key.trim()))

  const pickFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 256 * 1024) return toast.error('That file is too big for a .env file')
    const added = await file.text()
    setText((current) => (current.trim() ? `${current.trimEnd()}\n${added}` : added))
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="lg"
      title={scope ? `Raw Editor · ${scopeLabel(scope)}` : 'Raw Editor · Shared'}
      description={
        scope
          ? `Written to ${scopeLabel(scope)} in the sandbox. One NAME=value a line; paste the whole file. Remove a line to remove the variable.`
          : 'Variables shared by every repo. One NAME=value a line; paste a whole .env file. Remove a line to remove the variable.'
      }
      footer={
        <>
          <label className="mr-auto">
            <span className={buttonClass({ size: 'sm', variant: 'ghost', className: 'cursor-pointer' })}>
              <IconFile /> Add from file
            </span>
            <input
              type="file"
              className="sr-only"
              onChange={(event) => {
                void pickFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </label>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onSave(
                pairs.map(([key, value]) => ({
                  id: rows.find((row) => row.key.trim() === key)?.id ?? newRowId(),
                  key,
                  value,
                  repo: scope,
                  saved: saved.has(key) && !value,
                })),
              )
              onClose()
            }}
          >
            Update variables
          </Button>
        </>
      }
    >
      <textarea
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        spellCheck={false}
        placeholder={'DATABASE_URL=postgres://…\nAPI_KEY=sk-…'}
        className={fieldClass('md', 'h-80 resize-none py-2.5 font-mono text-[12.5px] leading-5')}
      />
      <p className="mt-2 text-[12px] text-fg-subtle tabular-nums">
        {pairs.length} variable{pairs.length === 1 ? '' : 's'}
      </p>
    </Dialog>
  )
}

/** A value as a .env line keeps it: quoted when it has spaces, a # or a line break, or starts with a quote. */
const dotenvLine = (row: VarRow) => {
  const value = /[\s#]|^['"`]/.test(row.value) ? `"${row.value.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"` : row.value
  return `${row.key.trim()}=${value}`
}

/** A place variables go, in the tree: its icon, name and count; the open one is raised. */
function TreeItem({
  icon,
  label,
  line,
  count,
  mono = false,
  active,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  line?: string
  count: number
  mono?: boolean
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active || undefined}
      className={cx(
        'flex min-h-8 w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors [&>svg]:size-3.5 [&>svg]:shrink-0',
        active ? 'bg-wash-strong text-foreground [&>svg]:text-foreground' : 'text-fg-muted hover:bg-wash hover:text-foreground [&>svg]:text-fg-subtle',
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate', mono ? 'font-mono text-[12px]' : 'text-[13px] font-medium')}>{label}</span>
        {line && <span className="block truncate text-[11.5px] text-fg-subtle">{line}</span>}
      </span>
      {count > 0 && <span className="shrink-0 text-[11.5px] text-fg-subtle tabular-nums">{count}</span>}
    </button>
  )
}

/** A repo scope as a path: "furlo/.env", or "furlo/core/.env" for a file in it. */
const scopeLabel = (key: string) => {
  const [repo = '', path = '.env'] = key.split('#')
  return `${repo.split('/')[1] ?? repo}/${path}`
}

function AddRow({ label, line, onClick, disabled }: { label: string; line?: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center gap-3 py-3 text-left text-[13px] text-fg-muted transition-colors last:rounded-b-[inherit] hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-wash">
        <IconAdd className="size-3.5" />
      </span>
      <span className="font-medium">{label}</span>
      {line && <span className="truncate text-fg-subtle">{line}</span>}
    </button>
  )
}

function ScriptRow({
  id,
  title,
  line,
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  id: string
  title: string
  line: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  rows?: number
}) {
  return (
    <div className="py-4">
      <label htmlFor={id} className="text-sm font-medium tracking-[-0.01em]">
        {title} <span className="font-normal text-fg-subtle">Optional</span>
      </label>
      <p className="mt-0.5 text-[13px] leading-5 text-fg-muted">{line}</p>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        spellCheck={false}
        className={fieldClass('md', 'mt-3 h-auto w-full resize-y py-2.5 font-mono text-[12.5px] leading-5')}
      />
    </div>
  )
}

/** The environment's saved machine for each sandbox key that can save one. */
function SavedMachines({ environment }: { environment: Environment }) {
  const credentials = useCredentials()
  const providers = useProviderCatalog()
  const build = useBuildEnvironment(environment.id)
  const keys = (credentials.data ?? []).filter((c) => c.kind === 'SANDBOX' && c.status === 'VALID')
  const providerOf = (id: string) => providers.data?.find((p) => p.id === id)

  const onBuild = async (credentialId: string) => {
    try {
      await build.mutateAsync(credentialId)
      toast.info('Building the machine', { description: 'This runs the setup script; it can take a few minutes.' })
    } catch (error) {
      toast.error("Couldn't start the build", { description: apiErrorMessage(error) })
    }
  }

  return (
    <SettingsSection
      title="Saved machine"
      description="Built the first time a task needs it, and again when the repos, branches, setup script or variables change."
    >
      <div className={rowsClass}>
        {keys.length === 0 ? (
          <p className="py-4 text-[13px] text-fg-subtle">Add a sandbox provider to build one.</p>
        ) : (
          keys.map((key) => {
            const provider = providerOf(key.provider)
            const snapshot = environment.snapshots.find((s) => s.credentialId === key.id)
            const canSave = provider?.capabilities.snapshots ?? false
            return (
              <div key={key.id} className="flex flex-col gap-2 py-3">
                <div className="flex items-center gap-3">
                  <ProviderMark id={key.provider} name={provider?.name ?? key.provider} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {provider?.name ?? key.provider} <span className="font-normal text-fg-subtle">· {key.label}</span>
                    </p>
                    <p className="mt-0.5 text-[13px] text-fg-muted">
                      {canSave ? <SnapshotStatus snapshot={snapshot} /> : "Can't save machines: each task runs the setup script."}
                    </p>
                  </div>
                  {canSave && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<IconReload />}
                      loading={snapshot?.status === 'BUILDING' || (build.isPending && build.variables === key.id)}
                      onClick={() => onBuild(key.id)}
                    >
                      {snapshot ? 'Rebuild' : 'Build now'}
                    </Button>
                  )}
                </div>
                {snapshot?.error && <p className="pl-12 text-[12.5px] text-danger">{snapshot.error}</p>}
                {snapshot?.log && (
                  <details className="group pl-12">
                    <summary className="cursor-pointer text-[12.5px] text-fg-subtle select-none hover:text-foreground">
                      Setup output
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto rounded-[9px] bg-wash p-3 font-mono text-[11.5px] leading-[17px] whitespace-pre-wrap text-fg-muted">
                      {snapshot.log}
                    </pre>
                  </details>
                )}
              </div>
            )
          })
        )}
      </div>
    </SettingsSection>
  )
}

function SnapshotStatus({ snapshot }: { snapshot: EnvironmentSnapshot | undefined }) {
  if (!snapshot) return <>Not built yet. The first task builds it.</>
  const when = new Date(snapshot.updatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  if (snapshot.status === 'BUILDING') return <span className="text-info">Building… cloning, running the setup script, saving.</span>
  if (snapshot.status === 'FAILED') return <span className="text-danger">Build failed · {when}</span>
  if (!snapshot.upToDate) return <span className="text-warning">Out of date: the next task rebuilds it.</span>
  return <span className="text-success">Ready · built {when}</span>
}
