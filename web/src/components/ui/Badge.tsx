import type { ReactNode } from 'react'
import { cx } from './cx'

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

const TONES: Record<Tone, string> = {
  neutral: 'bg-tray text-fg-muted shadow-[inset_0_0_0_var(--hairline)_var(--border)]',
  info: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

/** A tinted pill: soft background, same-hue text. */
export default function Badge({
  tone = 'neutral',
  dot = false,
  live = false,
  icon,
  className,
  children,
  title,
}: {
  tone?: Tone
  /** A leading dot in the tone's color. */
  dot?: boolean
  /** The dot pulses, for something running. */
  live?: boolean
  icon?: ReactNode
  className?: string
  children: ReactNode
  title?: string
}) {
  return (
    <span
      title={title}
      className={cx(
        'inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] leading-4 font-medium whitespace-nowrap tabular-nums [&>svg]:size-3',
        TONES[tone],
        className,
      )}
    >
      {(dot || live) && <Dot live={live} />}
      {icon}
      {children}
    </span>
  )
}

/** A 6px status dot; `live` adds a ring that keeps pulsing out. */
export function Dot({ live = false, className }: { live?: boolean; className?: string }) {
  return (
    <span className={cx('relative inline-flex size-1.5 shrink-0 rounded-full bg-current', className)} aria-hidden>
      {live && <span className="absolute inset-0 animate-live rounded-full bg-current" />}
    </span>
  )
}
