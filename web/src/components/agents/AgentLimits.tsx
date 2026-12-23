import type { AgentLimits as Limits, LimitWindow } from '@lunal/shared'
import { cx } from '@/components/ui/cx'
import { shortAge } from '@/lib/time'

/** "in 3h 12m", "in 4d 2h", "Dec 23": when a limit starts over. */
export const resetIn = (at: number, now = Date.now()) => {
  const minutes = Math.round((at - now) / 60_000)
  if (minutes <= 0) return 'now'
  if (minutes < 60) return `in ${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `in ${hours}h ${minutes % 60}m`
  const days = Math.floor(hours / 24)
  return days < 7 ? `in ${days}d ${hours % 24}h` : new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const barTone = (used: number) => (used >= 95 ? 'bg-danger' : used >= 80 ? 'bg-warning' : 'bg-foreground/70')
const textTone = (used: number) => (used >= 95 ? 'text-danger' : used >= 80 ? 'text-warning' : 'text-fg-muted')

/** "free" → "Free", "plus" → "Plus", "copilot_pro" → "Copilot pro". */
export const planName = (plan: string) => (plan[0]!.toUpperCase() + plan.slice(1)).replaceAll('_', ' ')

/** When the numbers were read: "just now", "5h ago". */
export const limitsAge = (limits: Limits) => {
  const age = shortAge(new Date(limits.at).toISOString())
  return age === 'now' ? 'just now' : `${age} ago`
}

/**
 * One limit as a line: its name, a thin bar, the percent, then when it starts
 * over (or, `compact`, that only on hover).
 */
export function WindowRow({ window, compact = false }: { window: LimitWindow; compact?: boolean }) {
  const used = Math.round(window.usedPercent)
  const reset = window.resetsAt !== undefined ? `Resets ${resetIn(window.resetsAt)}` : undefined
  return (
    <div
      className={cx(
        'grid items-center gap-2.5 text-[12px]',
        compact ? 'grid-cols-[4.5rem_1fr_2.5rem]' : 'grid-cols-[4.5rem_1fr_2.5rem] sm:grid-cols-[5.5rem_1fr_2.5rem_7.5rem] sm:gap-3',
      )}
    >
      <span className="truncate text-fg-subtle" title={compact ? reset : undefined}>
        {window.label}
      </span>
      <div className="h-1 overflow-hidden rounded-full bg-wash-strong">
        <div
          className={cx('h-full rounded-full transition-[width] duration-500', barTone(used))}
          style={{ width: `${Math.max(used, 1.5)}%` }}
        />
      </div>
      <span className={cx('text-right font-medium tabular-nums', textTone(used))}>{used}%</span>
      {!compact && <span className="hidden truncate text-right text-fg-faint tabular-nums sm:inline">{reset ?? ''}</span>}
    </div>
  )
}

/** An agent account's usage limits: a line per window, then credits and any block. */
export default function AgentLimits({ limits, className }: { limits: Limits; className?: string }) {
  if (!limits.windows.length && !limits.credits) return null
  return (
    <div className={cx('flex flex-col gap-2', className)}>
      {limits.windows.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {limits.windows.map((window) => (
            <WindowRow key={window.id} window={window} />
          ))}
        </div>
      )}
      {(limits.blocked || limits.credits) && (
        <p className="text-[12px] text-fg-subtle">
          {limits.blocked && <span className="text-danger">Limit reached{limits.credits ? ' · ' : ''}</span>}
          {limits.credits}
        </p>
      )}
    </div>
  )
}
