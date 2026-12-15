import { useEffect, useState } from 'react'
import { FaGithub } from 'react-icons/fa'
import { LuBraces } from 'react-icons/lu'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEnvironmentsBase } from '@/hooks/useEnvironmentsBase'
import { IconAdd, IconBranch, IconChevronRight, IconClose, IconCube, IconDelete, IconEye, IconEyeOff, IconFile, IconReload } from '@/icons'
import ChipSelect from '@/components/tasks/ChipSelect'
import Button, { IconButton } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Card'
import { rowsClass, SettingRow, SettingsSection } from '@/components/settings/SettingsFrame'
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

type VarRow = { key: string; value: string; saved: boolean }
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
  const [vars, setVars] = useState<VarRow[]>(environment?.envVarNames.map((key) => ({ key, value: '', saved: true })) ?? [])
  // The saved values, fetched on their own (never cached), filled into rows not touched yet.
  useEffect(() => {
    if (!environment?.envVarNames.length) return
    let cancelled = false
    api
      .get(`/environments/${environment.id}/env-vars`)
      .then(({ data }) => {
        if (cancelled) return
        const values = data.data as Record<string, string>
        setVars((rows) => rows.map((row) => (row.saved && !row.value && values[row.key] !== undefined ? { ...row, value: values[row.key]! } : row)))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [environment?.id, environment?.envVarNames])
  // Values are hidden until you show them, one row at a time.
  const [shown, setShown] = useState<Set<string>>(new Set())
  const [confirmDelete, setConfirmDelete] = useState(false)

  const picked = repoRows.filter((row) => row.fullName)
  const defaultBranch = (fullName: string) => repos.data?.find((r) => r.fullName === fullName)?.defaultBranch ?? 'main'
  const setRow = (index: number, next: Partial<RepoRow>) =>
    setRepoRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...next } : row)))
  const badVar = vars.find((row) => row.key.trim() && !VAR_NAME.test(row.key.trim()))
  const saving = create.isPending || update.isPending

  const save = async () => {
    if (!picked.length) return toast.error('Pick a repository')
    if (badVar) return toast.error(`${badVar.key} isn't a valid variable name`)
    const envVars = Object.fromEntries(
      vars
        .filter((row) => row.key.trim())
        // A saved variable left blank keeps its value.
        .map((row) => [row.key.trim(), row.saved && !row.value ? null : row.value]),
    )
    const input = {
      name: name.trim(),
      repos: picked.map((row) => ({ fullName: row.fullName, baseBranch: row.branch.trim() || null })),
      setupScript,
      updateScript,
      envVars,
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
        description="Set in every sandbox for this environment. Stored encrypted."
        action={
          <Button size="sm" variant="ghost" icon={<LuBraces />} onClick={() => setImporting(true)}>
            Raw Editor
          </Button>
        }
      >
        <div className={rowsClass}>
          {vars.map((row, index) => (
            <div key={index} className="flex items-center gap-2 py-3">
              <input
                value={row.key}
                onChange={(event) =>
                  setVars((rows) => rows.map((r, i) => (i === index ? { ...r, key: event.target.value, saved: false } : r)))
                }
                placeholder="NAME"
                spellCheck={false}
                aria-label="Variable name"
                className={fieldClass(
                  'md',
                  cx('w-2/5 font-mono text-[12.5px]', row.key.trim() && !VAR_NAME.test(row.key.trim()) && 'text-danger'),
                )}
              />
              <input
                value={row.value}
                onChange={(event) => setVars((rows) => rows.map((r, i) => (i === index ? { ...r, value: event.target.value } : r)))}
                placeholder={row.saved ? 'Loading…' : 'value'}
                spellCheck={false}
                type={shown.has(row.key) ? 'text' : 'password'}
                autoComplete="off"
                aria-label={`Value of ${row.key || 'variable'}`}
                className={fieldClass('md', 'min-w-0 flex-1 font-mono text-[12.5px]')}
              />
              <IconButton
                label={shown.has(row.key) ? 'Hide value' : 'Show value'}
                onClick={() =>
                  setShown((current) => {
                    const next = new Set(current)
                    if (next.has(row.key)) next.delete(row.key)
                    else next.add(row.key)
                    return next
                  })
                }
              >
                {shown.has(row.key) ? <IconEyeOff /> : <IconEye />}
              </IconButton>
              <IconButton label="Remove variable" onClick={() => setVars((rows) => rows.filter((_, i) => i !== index))}>
                <IconClose />
              </IconButton>
            </div>
          ))}
          <AddRow
            label={vars.length ? 'Add variable' : 'Add a variable'}
            line={vars.length ? undefined : 'API keys and URLs your code needs.'}
            onClick={() => setVars((rows) => [...rows, { key: '', value: '', saved: false }])}
          />
        </div>
      </SettingsSection>

      <RawEnvEditor
        open={importing}
        rows={vars}
        onClose={() => setImporting(false)}
        onSave={setVars}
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
 * Every variable as text, NAME=value a line, like Railway's raw editor: paste
 * a whole .env file, or edit the list in place. A line taken out takes the
 * variable out. Applied to the list, then saved with the rest.
 */
function RawEnvEditor({
  open,
  rows,
  onClose,
  onSave,
}: {
  open: boolean
  rows: VarRow[]
  onClose: () => void
  onSave: (rows: VarRow[]) => void
}) {
  const [text, setText] = useState('')
  // Filled from the list each time it opens.
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setText(toDotenv(rows))
  }
  const pairs = parseDotenv(text)
  const savedNames = new Set(rows.filter((row) => row.saved).map((row) => row.key.trim()))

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
      title="Raw Editor"
      description="One NAME=value a line; paste a whole .env file. Remove a line to remove the variable."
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
              onSave(pairs.map(([key, value]) => ({ key, value, saved: savedNames.has(key) && !value })))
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
        className={fieldClass('md', 'h-72 resize-none py-2.5 font-mono text-[12.5px] leading-5')}
      />
      <p className="mt-2 text-[12px] text-fg-subtle tabular-nums">
        {pairs.length} variable{pairs.length === 1 ? '' : 's'}
      </p>
    </Dialog>
  )
}

/** The list as .env text: values with spaces, quotes or line breaks in double quotes. */
const toDotenv = (rows: VarRow[]) =>
  rows
    .filter((row) => row.key.trim())
    .map((row) => {
      // Quoted when it has spaces, a # or a line break, or starts with a quote; dotenv reads \n and \" back.
      const value = /[\s#]|^['"`]/.test(row.value) ? `"${row.value.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"` : row.value
      return `${row.key.trim()}=${value}`
    })
    .join('\n')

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
