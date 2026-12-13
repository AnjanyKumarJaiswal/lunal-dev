import { Link } from 'react-router-dom'
import { FaGithub } from 'react-icons/fa'
import { IconAdd, IconBranch, IconChevronRight, IconCube } from '@/icons'
import { EmptyState, PageHeader } from '@/components/ui/Card'
import { cardClass } from '@/components/settings/SettingsFrame'
import { buttonClass } from '@/components/ui/classes'
import { cx } from '@/components/ui/cx'
import { useEnvironments, type Environment } from '@/hooks/useEnvironments'
import { useEnvironmentsBase } from '@/hooks/useEnvironmentsBase'

/** One word for where the environment's saved machines stand. */
const machineState = (environment: Environment) => {
  const snapshots = environment.snapshots
  if (snapshots.some((s) => s.status === 'BUILDING')) return { label: 'Building', className: 'text-info' }
  if (snapshots.some((s) => s.status === 'READY' && s.upToDate)) return { label: 'Ready', className: 'text-success' }
  if (snapshots.some((s) => s.status === 'FAILED' && s.upToDate)) return { label: 'Setup failed', className: 'text-danger' }
  if (snapshots.length) return { label: 'Out of date', className: 'text-warning' }
  return { label: 'Builds on first task', className: 'text-fg-subtle' }
}

export default function EnvironmentsPage() {
  const environments = useEnvironments()
  const base = useEnvironmentsBase()

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
      <PageHeader
        title="Environments"
        description="A repo and what it takes to work on it. Set one up once; new tasks start from it with everything installed."
        action={
          <Link to={`${base}/new`} className={buttonClass({ variant: 'primary', size: 'sm' })}>
            <IconAdd /> New environment
          </Link>
        }
      />

      <div className="mt-8">
        {environments.isLoading ? (
          // Rows shaped like the real ones while the list loads.
          <div className={cx(cardClass, 'divide-y divide-border')} aria-busy aria-label="Loading environments">
            {[45, 60, 35].map((width) => (
              <div key={width} className="flex items-center gap-3 px-4 py-3">
                <span className="size-8 shrink-0 animate-pulse rounded-lg bg-wash-strong" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="h-3 w-28 animate-pulse rounded bg-wash-strong" />
                  <span className="h-2.5 animate-pulse rounded bg-wash" style={{ width: `${width}%` }} />
                </div>
                <span className="h-2.5 w-20 animate-pulse rounded bg-wash" />
              </div>
            ))}
          </div>
        ) : !environments.data?.length ? (
          <div className={cardClass}>
            <EmptyState
              icon={<IconCube />}
              title="No environments yet"
              description="Pick a repo, and optionally a setup script and env vars. The first task builds the machine; later ones start from it in seconds."
            >
              <Link to={`${base}/new`} className={buttonClass({ variant: 'primary', size: 'sm' })}>
                <IconAdd /> New environment
              </Link>
            </EmptyState>
          </div>
        ) : (
          <div className={cx(cardClass, 'divide-y divide-border')}>
            {environments.data.map((environment) => {
              const state = machineState(environment)
              return (
                <Link
                  key={environment.id}
                  to={`${base}/${environment.id}`}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors first:rounded-t-[inherit] last:rounded-b-[inherit] hover:bg-wash"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-wash text-fg-muted [&>svg]:size-4">
                    <IconCube />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{environment.name}</p>
                    <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12.5px] text-fg-muted [&>svg]:size-3 [&>svg]:shrink-0">
                      <FaGithub />
                      <span className="truncate">{environment.repos.map((repo) => repo.fullName).join(', ')}</span>
                      {/* The branch shows for a single repo; with several, they're on the environment's page. */}
                      {environment.repos.length === 1 && environment.repos[0]!.baseBranch && (
                        <>
                          <IconBranch />
                          <span className="truncate font-mono text-[12px]">{environment.repos[0]!.baseBranch}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <span className={cx('shrink-0 text-[12.5px] font-medium', state.className)}>{state.label}</span>
                  <IconChevronRight className="size-4 shrink-0 text-fg-faint transition-transform group-hover:translate-x-0.5" />
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
