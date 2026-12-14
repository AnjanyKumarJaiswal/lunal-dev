import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { FaGithub } from 'react-icons/fa'
import { IconAdd, IconArrowUpRight, IconChevronDown, IconError } from '@/icons'
import { CredentialForm, KeysLink } from '@/components/providers/ConnectProviderDialog'
import { Installations } from '@/components/providers/GithubSection'
import ProviderMark from '@/components/providers/ProviderMark'
import { Notice } from '@/components/ui/Card'
import { buttonClass } from '@/components/ui/classes'
import { cx } from '@/components/ui/cx'
import type { GithubStatus } from '@/hooks/useGithub'
import type { ConnectorInfo, Credential, CredentialKind } from '@/hooks/useProviders'
import { setGithubReturnTo } from '@/lib/githubReturn'
import { ONBOARDING_STEPS as ORDER, type OnboardingProgress, type StepId } from '@/lib/onboarding'

export default function Onboarding({
  progress,
  providers,
  agents,
  credentials,
  github,
}: {
  progress: OnboardingProgress
  providers: ConnectorInfo[]
  agents: ConnectorInfo[]
  credentials: Credential[]
  github: GithubStatus | undefined
}) {
  const next = ORDER.find((id) => !progress[id]) ?? null
  const [open, setOpen] = useState<StepId | null>(next)
  const [lastNext, setLastNext] = useState(next)
  const done = ORDER.filter((id) => progress[id]).length

  // Finishing a step moves on to the next one.
  if (next !== lastNext) {
    setLastNext(next)
    setOpen(next)
  }

  const toggle = (id: StepId) => setOpen((current) => (current === id ? null : id))

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl leading-7 font-semibold tracking-[-0.015em]">Set up your workspace</h1>
          <p className="mt-1 text-[13.5px] leading-5 text-fg-muted">
            Three steps and your agents can start coding in the cloud. Everything runs on your own accounts.
          </p>
        </div>
        <span className="shrink-0 text-[13px] font-medium text-fg-muted tabular-nums">
          <span className="text-foreground">{done}</span> of {ORDER.length}
        </span>
      </div>
      <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-tray shadow-[inset_0_0_0_var(--hairline)_var(--border)]">
        <motion.div
          className="relative h-full overflow-hidden rounded-full bg-foreground"
          initial={false}
          animate={{ width: `${(done / ORDER.length) * 100}%` }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="absolute inset-0 animate-sheen bg-linear-to-r from-transparent via-white/35 to-transparent" />
        </motion.div>
      </div>

      <ol className="mt-6 flex flex-col gap-2">
        <Step
          number={1}
          title="Choose a sandbox provider"
          subtitle="The VMs your agents run in. They bill to your provider account."
          done={progress.sandbox}
          open={open === 'sandbox'}
          onToggle={() => toggle('sandbox')}
          summary={<CredentialSummary kind="SANDBOX" credentials={credentials} catalog={providers} />}
        >
          <ConnectorPicker kind="SANDBOX" catalog={providers} />
        </Step>

        <Step
          number={2}
          title="Connect GitHub"
          subtitle="Pick which repos agents can clone and open pull requests on."
          done={progress.github}
          open={open === 'github'}
          onToggle={() => toggle('github')}
          summary={github?.configured && github.connected ? `@${github.account.login}` : undefined}
        >
          <GithubStep status={github} />
        </Step>

        <Step
          number={3}
          title="Add a coding agent"
          subtitle="Claude Code, with your Claude subscription or an API key."
          done={progress.agent}
          open={open === 'agent'}
          onToggle={() => toggle('agent')}
          summary={<CredentialSummary kind="AGENT" credentials={credentials} catalog={agents} />}
        >
          <ConnectorPicker kind="AGENT" catalog={agents} />
        </Step>
      </ol>
    </section>
  )
}

function Step({
  number,
  title,
  subtitle,
  done,
  open,
  onToggle,
  summary,
  children,
}: {
  number: number
  title: string
  subtitle: string
  done: boolean
  open: boolean
  onToggle: () => void
  summary?: React.ReactNode
  children: React.ReactNode
}) {
  const panelId = `onboarding-step-${number}`
  return (
    <li className={cx('rounded-[16px] p-1 transition-colors duration-200', open ? 'bg-tray' : 'bg-transparent')}>
      <div
        className={cx(
          'rounded-2xl bg-surface transition-shadow duration-200',
          open ? 'shadow-card' : 'shadow-card hover:shadow-card-hover',
        )}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left focus-visible:outline-offset-[-2px] sm:px-5"
        >
          <span
            className={cx(
              'flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-medium tabular-nums transition-colors duration-200',
              done
                ? 'bg-foreground text-background'
                : open
                  ? 'bg-surface text-foreground shadow-[inset_0_0_0_1.5px_var(--foreground)]'
                  : 'bg-tray text-fg-muted shadow-[inset_0_0_0_var(--hairline)_var(--border)]',
            )}
          >
            {done ? (
              <svg viewBox="0 0 16 16" fill="none" className="draw size-3.5" aria-label="Done">
                <path
                  d="M3.5 8.5 6.5 11.5 12.5 4.5"
                  pathLength={1}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              number
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium tracking-[-0.01em]">{title}</span>
            <span className="block truncate text-[13px] leading-5 text-fg-muted">
              {done && summary && !open ? summary : subtitle}
            </span>
          </span>
          <IconChevronDown
            className={cx('size-4 shrink-0 text-fg-subtle transition-transform duration-300 ease-soft', open && 'rotate-180')}
          />
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id={panelId}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="border-t border-border px-4 py-5 sm:px-5">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </li>
  )
}

export function CredentialSummary({
  kind,
  credentials,
  catalog,
}: {
  kind: CredentialKind
  credentials: Credential[]
  catalog: ConnectorInfo[]
}) {
  const names = new Map(catalog.map((c) => [c.id, c.name]))
  const connected = [
    ...new Set(credentials.filter((c) => c.kind === kind && c.status === 'VALID').map((c) => names.get(c.provider) ?? c.provider)),
  ]
  return <>{connected.join(', ')}</>
}

export function ConnectorPicker({ kind, catalog }: { kind: CredentialKind; catalog: ConnectorInfo[] }) {
  const [selected, setSelected] = useState<string | null>(null)
  const connector = catalog.find((c) => c.id === selected) ?? null

  return (
    <div>
      <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
        {catalog.map((item) => {
          const active = item.id === selected
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(active ? null : item.id)}
              className={cx(
                'flex items-start gap-3 rounded-xl p-3 text-left transition-[box-shadow,background-color] duration-150',
                active
                  ? 'bg-tray shadow-[0_0_0_1.5px_var(--foreground)]'
                  : 'bg-surface shadow-card hover:shadow-card-hover',
              )}
            >
              <ProviderMark id={item.id} name={item.name} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] leading-5 font-medium">{item.name}</span>
                <span className="line-clamp-2 text-[12.5px] leading-[18px] text-fg-muted">{item.description}</span>
              </span>
            </button>
          )
        })}
      </div>

      <AnimatePresence initial={false} mode="wait">
        {connector && (
          <motion.div
            key={connector.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 rounded-[16px] bg-tray p-1"
          >
            <div className="flex items-center justify-between gap-3 px-3 pt-1.5 pb-2">
              <h3 className="text-sm font-medium">Connect {connector.name}</h3>
              <KeysLink provider={connector} />
            </div>
            <CredentialForm
              className="rounded-2xl bg-surface p-4 shadow-card"
              provider={connector}
              kind={kind}
              submitLabel={`Connect ${connector.name}`}
              onDone={() => setSelected(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Connecting GitHub: sign in, then install the app on the repos. GitHub sends you back to `returnTo`. */
export function GithubStep({ status, returnTo = '/setup' }: { status: GithubStatus | undefined; returnTo?: string }) {
  const back = () => setGithubReturnTo(returnTo)

  if (!status) return <p className="text-[13px] text-fg-muted">Couldn't load GitHub status. Refresh to try again.</p>

  if (!status.configured) {
    return (
      <Notice tone="warning" icon={<IconError />}>
        GitHub isn't set up on this server yet. Add the GitHub App settings to the API's environment and restart it.
      </Notice>
    )
  }

  if (!status.connected || status.needsReconnect) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-[13px] leading-5 text-fg-muted">
          {status.connected
            ? 'Your GitHub access expired. Reconnect to keep cloning and pushing.'
            : 'Sign in with GitHub so agents can work on your repos. You choose exactly which repos in the next step.'}
        </p>
        <a href={status.connectUrl} onClick={back} className={buttonClass({ variant: 'primary', className: 'self-start' })}>
          <FaGithub /> {status.connected ? 'Reconnect GitHub' : 'Connect GitHub'}
        </a>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {status.account.avatarUrl ? (
          <img src={status.account.avatarUrl} alt="" className="size-9 rounded-full shadow-control" />
        ) : (
          <FaGithub className="size-9" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">@{status.account.login}</p>
          <p className="text-[12.5px] text-success">Signed in</p>
        </div>
      </div>

      {status.installations.length === 0 ? (
        <>
          <p className="text-[13px] leading-5 text-fg-muted">
            Now install the app on your account or an organization and pick the repos agents can use.
          </p>
          <a href={status.installUrl} onClick={back} className={buttonClass({ variant: 'primary', className: 'self-start' })}>
            Install on GitHub <IconArrowUpRight />
          </a>
        </>
      ) : (
        <>
          <Installations installations={status.installations} />
          <a href={status.installUrl} onClick={back} className={buttonClass({ size: 'sm', className: 'self-start' })}>
            <IconAdd /> Add account or repos
          </a>
        </>
      )}
    </div>
  )
}
