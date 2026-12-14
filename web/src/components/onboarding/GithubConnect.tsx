import { FaGithub } from 'react-icons/fa'
import { Notice } from '@/components/ui/Card'
import { buttonClass } from '@/components/ui/classes'
import { cx } from '@/components/ui/cx'
import { IconAdd, IconCheck, IconError, IconLock, IconPullRequest, IconBranch } from '@/icons'
import type { GithubStatus } from '@/hooks/useGithub'
import { setGithubReturnTo } from '@/lib/githubReturn'

/**
 * Onboarding's GitHub step: Lunal and GitHub joined by a line that fills in
 * once they're connected, a card with the two things to do (sign in, then
 * pick repos), each with its own button, and what the access allows.
 * GitHub sends you back to `returnTo`.
 */
export default function GithubConnect({ status, returnTo }: { status: GithubStatus | undefined; returnTo: string }) {
  if (!status) return <p className="text-[13px] text-fg-muted">Couldn't load GitHub. Refresh to try again.</p>

  if (!status.configured) {
    return (
      <Notice tone="warning" icon={<IconError />}>
        GitHub isn't set up on this server. You can carry on: agents just can't clone repos or open pull requests yet.
      </Notice>
    )
  }

  const back = () => setGithubReturnTo(returnTo)
  const signedIn = status.connected && !status.needsReconnect
  const installations = status.connected ? status.installations : []
  const installed = signedIn && installations.length > 0

  return (
    <div className="flex flex-col gap-5">
      <Bridge connected={installed} />

      <div className="rounded-xl bg-surface shadow-card">
        <Task
          number={1}
          done={signedIn}
          title={status.connected && status.needsReconnect ? 'Reconnect GitHub' : 'Sign in with GitHub'}
          description={
            signedIn
              ? 'Agents act as you, only on the repos you allow.'
              : status.connected
                ? 'Your GitHub access expired.'
                : 'So agents can work on your repos as you.'
          }
          action={
            signedIn && status.connected ? (
              <span className="flex items-center gap-2 text-[13px] font-medium">
                {status.account.avatarUrl ? (
                  <img src={status.account.avatarUrl} alt="" className="size-5 rounded-full" />
                ) : (
                  <FaGithub className="size-4" />
                )}
                @{status.account.login}
              </span>
            ) : (
              <a href={status.connectUrl} onClick={back} className={buttonClass({ variant: 'primary', size: 'sm' })}>
                <FaGithub /> {status.connected ? 'Reconnect' : 'Connect'}
              </a>
            )
          }
        />
        <Task
          number={2}
          done={installed}
          title="Choose repositories"
          description={
            installed
              ? installations.map((installation) => installation.account).join(', ')
              : 'Install the Lunal app on your account or an organization.'
          }
          action={
            installed ? (
              <a href={status.installUrl} onClick={back} className={buttonClass({ size: 'sm' })}>
                <IconAdd /> Add
              </a>
            ) : signedIn ? (
              <a href={status.installUrl} onClick={back} className={buttonClass({ variant: 'primary', size: 'sm' })}>
                Choose repos
              </a>
            ) : (
              <span className={buttonClass({ size: 'sm', className: 'pointer-events-none opacity-50' })} aria-disabled>
                Choose repos
              </span>
            )
          }
        />
      </div>

      <ul className="flex flex-col gap-2 text-[12.5px] leading-5 text-fg-muted">
        <Perk icon={<IconBranch />}>Clones only the repos you pick, and works on its own branches.</Perk>
        <Perk icon={<IconPullRequest />}>Pushes those branches and opens pull requests for you to review.</Perk>
        <Perk icon={<IconLock />}>Change or remove access any time in your GitHub settings.</Perk>
      </ul>
    </div>
  )
}

/** Lunal and GitHub, joined by a dashed line that turns solid with a check once they're connected. */
function Bridge({ connected }: { connected: boolean }) {
  const tile = 'grid size-11 shrink-0 place-items-center rounded-xl bg-surface shadow-card'
  return (
    <div className="flex items-center justify-center py-1" aria-hidden>
      <span className={tile}>
        <img src="/logo-48.webp" srcSet="/logo-48.webp 2x, /logo-72.webp 3x" alt="" width={24} height={24} className="size-6 rounded-sm" />
      </span>
      <span className="relative mx-2 flex w-24 items-center">
        <span
          className={cx(
            'h-px w-full transition-colors duration-500',
            connected ? 'bg-success' : 'bg-[repeating-linear-gradient(90deg,var(--border-strong)_0_4px,transparent_4px_8px)]',
          )}
        />
        <span
          className={cx(
            'absolute left-1/2 grid size-5 -translate-x-1/2 place-items-center rounded-full transition-[background-color,color,box-shadow] duration-500',
            connected ? 'bg-success text-background' : 'bg-surface text-fg-subtle shadow-[inset_0_0_0_var(--hairline)_var(--border)]',
          )}
        >
          {connected ? <IconCheck className="size-3" /> : <span className="size-1 rounded-full bg-current" />}
        </span>
      </span>
      <span className={tile}>
        <FaGithub className="size-6" />
      </span>
    </div>
  )
}

/** One thing to do: its number (a check once done), what it is, and its button or result. */
function Task({
  number,
  done,
  title,
  description,
  action,
}: {
  number: number
  done: boolean
  title: string
  description: string
  action: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
      <span
        className={cx(
          'grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-medium tabular-nums transition-colors duration-300',
          done ? 'bg-foreground text-background' : 'bg-wash text-fg-muted',
        )}
      >
        {done ? <IconCheck className="size-3.5" /> : number}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] leading-5 font-medium">{title}</span>
        <span className="block truncate text-[12.5px] leading-[18px] text-fg-muted">{description}</span>
      </span>
      <span className="shrink-0">{action}</span>
    </div>
  )
}

function Perk({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-fg-subtle">
      {icon}
      <span>{children}</span>
    </li>
  )
}
