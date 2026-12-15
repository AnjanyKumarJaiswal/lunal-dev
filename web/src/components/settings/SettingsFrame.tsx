import type { ReactNode } from 'react'
import { PageHeader } from '@/components/ui/Card'
import { cx } from '@/components/ui/cx'

/** A settings page: its title and line, then its sections. */
export function SettingsFrame({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
      <PageHeader title={title} description={description} />
      {children}
    </div>
  )
}

/** A titled group of settings: plain rows between hairlines. */
export function SettingsSection({
  title,
  description,
  id,
  className,
  action,
  children,
}: {
  title?: ReactNode
  description?: ReactNode
  id?: string
  className?: string
  /** A small button on the right of the title and description. */
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className={cx('mt-10 first:mt-8', className)}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          {title && <h2 className="text-sm font-medium tracking-[-0.01em]">{title}</h2>}
          {description && <p className="mt-0.5 text-[13px] leading-5 text-fg-muted">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className={cx(title || description ? 'mt-3' : undefined)}>{children}</div>
    </section>
  )
}

/** One setting: its name and what it does on the left, the control on the right. */
export function SettingRow({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-4">
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-medium tracking-[-0.01em]">{title}</h3>
        {description && <p className="mt-0.5 text-[13px] leading-5 text-fg-muted">{description}</p>}
      </div>
      {children}
    </div>
  )
}

/** A section's card: a light surface with a hairline edge, its rows between lines. */
export const cardClass = 'rounded-xl bg-surface shadow-card'
/** Rows of a section on its card, each padded in from the card's edge. */
export const rowsClass = `${cardClass} divide-y divide-border [&>*]:px-4`
