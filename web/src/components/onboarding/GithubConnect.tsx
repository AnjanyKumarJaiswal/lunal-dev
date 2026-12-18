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
  // One account: straight to its repo settings on GitHub. More: GitHub's account picker.
  const changeUrl = installations.length === 1 ? installations[0]!.settingsUrl : status.installUrl

  return (
    <div className="flex flex-col gap-3">
      <Bridge connected={installed} />
      <div className="rounded-xl bg-surface shadow-card">
        {/* One row, one button: sign in, then (if no account has the app yet) pick repos. */}
        <Task
          done={installed}
          title={status.connected && status.needsReconnect ? 'Reconnect GitHub' : 'Connect GitHub'}
          description={
            installed ? (
              <>
                Repos from {installations.map((installation) => installation.account).join(', ')} ·{' '}
                <a href={changeUrl} onClick={back} className="font-medium text-foreground hover:underline">
                  Change repos
                </a>
              </>
            ) : signedIn ? (
              'Now pick the repos agents can use.'
            ) : status.connected ? (
              'Your GitHub access expired.'
            ) : (
              'So agents can work on your repos as you.'
            )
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

/**
 * Lunal and GitHub side by side, joined by a hairline: dashes running toward
 * GitHub while they aren't connected; once they are, a green line fading out
 * at both ends, with a small soft-green check in the middle.
 */
function Bridge({ connected }: { connected: boolean }) {
  const tile = 'grid size-14 shrink-0 place-items-center rounded-2xl bg-surface shadow-card'
  return (
    <div className="flex items-center justify-center pt-1 pb-3" aria-hidden>
      <span className={tile}>
        <img src="/logo-80.webp" srcSet="/logo-80.webp 2x, /logo-120.webp 3x" alt="" width={32} height={32} className="size-8 rounded-md" />
      </span>
      <span className="relative mx-3 flex h-6 w-28 items-center">
        {connected ? (
          <span className="h-px w-full bg-linear-to-r from-transparent via-success/70 to-transparent" />
        ) : (
          <span className="h-px w-full animate-bridge-flow bg-[repeating-linear-gradient(90deg,var(--border-strong)_0_6px,transparent_6px_12px)] bg-[length:12px_1px] motion-reduce:animate-none" />
        )}
        {/* On a solid disc of the card's color, so the line stops at its edge. */}
        <span className="absolute left-1/2 -translate-x-1/2 rounded-full bg-surface p-1">
          <span
            className={cx(
              'grid size-5 place-items-center rounded-full transition-[background-color,color,box-shadow] duration-500',
              connected
                ? 'bg-success-soft text-success shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--success)_35%,transparent)]'
                : 'text-fg-subtle shadow-[inset_0_0_0_var(--hairline)_var(--border-strong)]',
            )}
          >
            {connected ? <IconCheck className="size-3" /> : <span className="size-1 rounded-full bg-current" />}
          </span>
        </span>
      </span>
      <span className={tile}>
        <FaGithub className="size-8" />
      </span>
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
  description: React.ReactNode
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
