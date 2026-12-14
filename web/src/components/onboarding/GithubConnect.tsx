import { FaGithub } from 'react-icons/fa'
import { Notice } from '@/components/ui/Card'
import { buttonClass } from '@/components/ui/classes'
import { cx } from '@/components/ui/cx'
import { IconCheck, IconError, IconLock } from '@/icons'
import type { GithubStatus } from '@/hooks/useGithub'
import { setGithubReturnTo } from '@/lib/githubReturn'

/**
 * Onboarding's GitHub step: one row with one button, which signs you in, then
 * (if no account has the app yet) asks for the repos. GitHub sends you back to `returnTo`.
 */
/** A fixed width, so the button doesn't jump as its label changes. */
const ACTION = 'w-28 justify-center'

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
    <div className="flex flex-col gap-3">
      <div className="rounded-xl bg-surface shadow-card">
        {/* One row, one button: sign in, then (if no account has the app yet) pick repos. */}
        <Task
          done={installed}
          title={status.connected && status.needsReconnect ? 'Reconnect GitHub' : 'Connect GitHub'}
          description={
            installed
              ? `Repos from ${installations.map((installation) => installation.account).join(', ')}`
              : signedIn
                ? 'Now pick the repos agents can use.'
                : status.connected
                  ? 'Your GitHub access expired.'
                  : 'So agents can work on your repos as you.'
          }
          action={
            installed && status.connected ? (
              <span className="flex items-center gap-2 text-[13px] font-medium">
                {status.account.avatarUrl ? (
                  <img src={status.account.avatarUrl} alt="" className="size-5 rounded-full" />
                ) : (
                  <FaGithub className="size-4" />
                )}
                @{status.account.login}
              </span>
            ) : signedIn ? (
              <a href={status.installUrl} onClick={back} className={buttonClass({ variant: 'primary', size: 'sm', className: ACTION })}>
                Choose repos
              </a>
            ) : (
              <a href={status.connectUrl} onClick={back} className={buttonClass({ variant: 'primary', size: 'sm', className: ACTION })}>
                <FaGithub /> {status.connected ? 'Reconnect' : 'Connect'}
              </a>
            )
          }
        />
      </div>

      <p className="flex items-center gap-2 px-1 text-[12.5px] text-fg-subtle">
        <IconLock className="size-3.5 shrink-0" />
        Change or remove access any time in your GitHub settings.
      </p>
    </div>
  )
}

/** The thing to do: GitHub's mark (a check once done), what it is, and its button or result. */
function Task({
  done,
  title,
  description,
  action,
}: {
  done: boolean
  title: string
  description: string
  action: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span
        className={cx(
          'grid size-8 shrink-0 place-items-center rounded-lg transition-colors duration-300',
          done ? 'bg-foreground text-background' : 'bg-wash text-foreground',
        )}
      >
        {done ? <IconCheck className="size-4" /> : <FaGithub className="size-4" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] leading-5 font-medium">{title}</span>
        <span className="block truncate text-[12.5px] leading-[18px] text-fg-muted">{description}</span>
      </span>
      <span className="shrink-0">{action}</span>
    </div>
  )
}
