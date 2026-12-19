import type { ReactNode } from 'react'
import { cx } from './cx'

/**
 * The signature layout: a gray tray holding a white card, with the panel's
 * header in the tray above the card.
 */
export function Panel({
  title,
  description,
  icon,
  action,
  className,
  cardClassName,
  children,
}: {
  title?: ReactNode
  description?: ReactNode
  icon?: ReactNode
  /** Right side of the header. */
  action?: ReactNode
  className?: string
  cardClassName?: string
  children: ReactNode
}) {
  return (
    <section className={cx('rounded-2xl bg-tray p-1', className)}>
      {(title || action) && (
        <header className="flex min-h-10 items-center gap-2 px-3 pt-1.5 pb-1.5">
          {icon && <span className="flex text-fg-subtle [&>svg]:size-4">{icon}</span>}
          <div className="min-w-0 flex-1">
            {title && <h2 className="truncate text-sm font-medium tracking-[-0.01em]">{title}</h2>}
            {description && <p className="text-[12.5px] leading-[18px] text-fg-muted">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <Card className={cardClassName}>{children}</Card>
    </section>
  )
}

/** A white card on a hairline ring. */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-xl bg-surface shadow-card', className)}>{children}</div>
}

/** Page title with a line of muted text under it. */
export function PageHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    // The action sits on the right, level with the bottom of the title and description, like a section's.
    // Where the text would keep less than 12rem beside it (a phone), it goes under them.
    <div className={cx('flex flex-wrap items-end justify-between gap-x-4 gap-y-3', className)}>
      <div className="min-w-48 flex-1">
        <h1 className="text-xl leading-7 font-semibold tracking-[-0.015em]">{title}</h1>
        {description && <p className="mt-1 text-[13.5px] leading-5 text-fg-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/** Centered icon tile, title, one line and actions. */
export function EmptyState({
  icon,
  title,
  description,
  children,
  className,
}: {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex flex-col items-center px-4 py-12 text-center', className)}>
      {icon && (
        <span className="flex size-11 items-center justify-center rounded-xl bg-surface text-fg-muted shadow-control [&>svg]:size-5">
          {icon}
        </span>
      )}
      <p className={cx('font-medium', !!icon && 'mt-4')}>{title}</p>
      {description && (
        <p className="mt-1 max-w-[430px] text-[13.5px] leading-5 text-balance text-fg-muted">{description}</p>
      )}
      {children && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  )
}

/** A soft, tinted note. */
export function Notice({
  tone = 'neutral',
  icon,
  className,
  children,
}: {
  tone?: 'neutral' | 'warning' | 'danger' | 'info' | 'success'
  icon?: ReactNode
  className?: string
  children: ReactNode
}) {
  const tones = {
    neutral: 'bg-tray text-fg-muted',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
    success: 'bg-success-soft text-success',
  }
  return (
    <div className={cx('flex items-start gap-2 rounded-[8px] px-3 py-2.5 text-[13px] leading-5', tones[tone], className)}>
      {icon && <span className="mt-0.5 flex shrink-0 [&>svg]:size-4">{icon}</span>}
      {/* Long paths and URLs in an error wrap instead of running out of the box. */}
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</div>
    </div>
  )
}
