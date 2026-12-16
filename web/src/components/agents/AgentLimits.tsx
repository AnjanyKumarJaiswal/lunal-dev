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

const tone = (used: number) => (used >= 95 ? 'bg-danger' : used >= 80 ? 'bg-warning' : 'bg-foreground/70')
const textTone = (used: number) => (used >= 95 ? 'text-danger' : used >= 80 ? 'text-warning' : 'text-foreground')

/** "free" → "Free", "plus" → "Plus", "copilot_pro" → "Copilot pro". */
export const planName = (plan: string) => (plan[0]!.toUpperCase() + plan.slice(1)).replaceAll('_', ' ')

/** When the numbers were read: "just now", "5h ago". */
export const limitsAge = (limits: Limits) => {
  const age = shortAge(new Date(limits.at).toISOString())
  return age === 'now' ? 'just now' : `${age} ago`
}

/** One limit: its name, how much is used, a bar, and when it starts over. */
function Window({ window }: { window: LimitWindow }) {
  const used = Math.round(window.usedPercent)
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-[8px] bg-wash p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[12.5px] font-medium text-fg-muted">{window.label}</span>
        <span className={cx('text-[15px] font-semibold tracking-[-0.01em] tabular-nums', textTone(used))}>{used}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-wash-strong">
        <div className={cx('h-full rounded-full transition-[width] duration-500', tone(used))} style={{ width: `${Math.max(used, 1.5)}%` }} />
      </div>
      <span className="text-[11.5px] text-fg-faint tabular-nums">
        {window.resetsAt !== undefined ? `Resets ${resetIn(window.resetsAt)}` : 'Used'}
      </span>
    </div>
  )
}

/** An agent account's usage limits: a tile per window, side by side and sharing the full width, then credits and any block. */
export default function AgentLimits({ limits, className }: { limits: Limits; className?: string }) {
  if (!limits.windows.length && !limits.credits) return null
  return (
    <div className={cx('flex flex-col gap-2', className)}>
      {limits.windows.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {limits.windows.map((window) => (
            <Window key={window.id} window={window} />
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
