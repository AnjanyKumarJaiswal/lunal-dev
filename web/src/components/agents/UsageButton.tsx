import { Link } from 'react-router-dom'
import type { LimitWindow } from '@lunal/shared'
import AgentLogo from '@/components/agents/AgentLogo'
import { limitsAge, planName, resetIn } from '@/components/agents/AgentLimits'
import { cx } from '@/components/ui/cx'
import { useHarnesses } from '@/hooks/useHarnesses'
import { IconArrowRight, IconGauge } from '@/icons'

const barTone = (used: number) => (used >= 95 ? 'bg-danger' : used >= 80 ? 'bg-warning' : 'bg-foreground/70')
const textTone = (used: number) => (used >= 95 ? 'text-danger' : used >= 80 ? 'text-warning' : 'text-fg-muted')

/** One limit as a line: its name, a thin bar, the percent, and when it starts over. */
function WindowRow({ window }: { window: LimitWindow }) {
  const used = Math.round(window.usedPercent)
  return (
    <div className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-2.5 text-[12px]">
      <span className="truncate text-fg-subtle" title={window.resetsAt !== undefined ? `Resets ${resetIn(window.resetsAt)}` : undefined}>
        {window.label}
      </span>
      <div className="h-1 overflow-hidden rounded-full bg-wash-strong">
        <div className={cx('h-full rounded-full', barTone(used))} style={{ width: `${Math.max(used, 1.5)}%` }} />
      </div>
      <span className={cx('text-right font-medium tabular-nums', textTone(used))}>{used}%</span>
    </div>
  )
}

/**
 * A quiet pill that shows, on hover or focus, how much of each connected agent
 * account's limits is used. Hidden until an agent key is connected.
 */
export default function UsageButton({ className }: { className?: string }) {
  const { harnesses } = useHarnesses()
  const connected = harnesses.filter((h) => !h.disabled)
  if (!connected.length) return null

  const worst = Math.max(0, ...connected.flatMap((h) => h.limits?.windows.map((w) => w.usedPercent) ?? []))
  const blocked = connected.some((h) => h.limits?.blocked)
  const alert = blocked || worst >= 95 ? 'bg-danger' : worst >= 80 ? 'bg-warning' : null

  return (
    <div className={cx('group/usage z-20', className)}>
      <Link
        to="/agents"
        aria-label="Agent usage"
        className="relative flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface/90 px-3 text-[12.5px] font-medium text-fg-muted shadow-card backdrop-blur transition-colors hover:text-foreground group-focus-within/usage:text-foreground"
      >
        <IconGauge className="size-3.5" />
        Usage
        {alert && <span className={cx('absolute top-1 right-1 size-1.5 rounded-full', alert)} aria-hidden />}
      </Link>
      {/* The top padding bridges the gap, so moving the pointer down keeps it open. */}
      <div className="pointer-events-none invisible absolute top-full right-0 w-80 pt-2 opacity-0 transition-[opacity,visibility] duration-150 ease-soft group-focus-within/usage:pointer-events-auto group-focus-within/usage:visible group-focus-within/usage:opacity-100 group-hover/usage:pointer-events-auto group-hover/usage:visible group-hover/usage:opacity-100">
        <div role="tooltip" className="rounded-[14px] bg-tray p-1 shadow-popover">
          <div className="flex flex-col gap-1 rounded-[11px] bg-surface p-1 shadow-card">
            {connected.map((h) => {
              const limits = h.limits
              return (
                <div key={h.id} className="flex flex-col gap-2 rounded-[8px] px-2.5 py-2">
                  <div className="flex items-center gap-2">
                    <AgentLogo agent={h.agent} name={h.label} className="size-3.5" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">{h.label}</span>
                    {limits?.blocked ? (
                      <span className="text-[11.5px] font-medium text-danger">Limit reached</span>
                    ) : limits?.plan ? (
                      <span className="rounded-full border border-border px-1.5 py-px text-[11px] text-fg-muted">{planName(limits.plan)}</span>
                    ) : null}
                  </div>
                  {limits?.windows.length ? (
                    <div className="flex flex-col gap-1.5">
                      {limits.windows.map((window) => (
                        <WindowRow key={window.id} window={window} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[12px] text-fg-faint">{limits ? 'No limits reported.' : 'No usage yet: shows after its first task.'}</p>
                  )}
                  {limits && (
                    <p className="text-[11px] text-fg-faint">
                      {limits.credits ? `${limits.credits} · ` : ''}Updated {limitsAge(limits)}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
          <Link
            to="/agents"
            className="flex items-center justify-between px-2.5 pt-2 pb-1.5 text-[12px] font-medium text-fg-subtle transition-colors hover:text-foreground"
          >
            Manage agents
            <IconArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
